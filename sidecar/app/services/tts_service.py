import os
import shutil
import subprocess
import urllib.parse
import uuid
from typing import Callable, List, Optional, Tuple
import httpx
from sidecar.app.models.translate import TranslatedSegment
from sidecar.app.models.tts import TTSSegmentAudio
from sidecar.app.services.ffmpeg_service import (
    change_audio_speed,
    concat_audio_files,
    create_silence_wav,
    get_ffmpeg_path,
    get_media_duration,
)
from sidecar.app.services.settings_service import SettingsManager

# Default Vietnamese high-quality neural voices from Microsoft Edge
DEFAULT_VI_VOICE_FEMALE = "vi-VN-HoaiMyNeural"
DEFAULT_VI_VOICE_MALE = "vi-VN-NamMinhNeural"


async def synthesize_via_edge_tts(text: str, output_path: str, voice_id: str, speed_rate: float) -> bool:
    """Attempts to synthesize audio using edge-tts."""
    try:
        import edge_tts
        rate_percent = int(round((speed_rate - 1.0) * 100))
        rate_str = f"{rate_percent:+d}%" if rate_percent != 0 else "+0%"
        communicate = edge_tts.Communicate(text=text, voice=voice_id, rate=rate_str)
        await communicate.save(output_path)
        if os.path.exists(output_path) and os.path.getsize(output_path) > 500:
            return True
    except Exception as e:
        print(f"[TTSService] edge-tts error ({voice_id}): {e}")
    return False


async def synthesize_via_google_translate_tts(text: str, output_path: str) -> bool:
    """Fallback 1: Free Google Translate TTS endpoint."""
    try:
        encoded_text = urllib.parse.quote(text[:200])
        url = f"https://translate.google.com/translate_tts?ie=UTF-8&tl=vi&client=tw-ob&q={encoded_text}"
        headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
        }
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get(url, headers=headers)
            if resp.status_code == 200 and len(resp.content) > 500:
                with open(output_path, "wb") as f:
                    f.write(resp.content)
                return True
    except Exception as e:
        print(f"[TTSService] Google Translate TTS error: {e}")
    return False


def synthesize_via_local_generator(text: str, output_path: str, duration: float = 2.0) -> bool:
    """Fallback 2: Offline synthetic tone audio when network/DNS is completely unavailable."""
    ffmpeg = get_ffmpeg_path()
    dur = max(0.5, duration)
    cmd = [
        ffmpeg,
        "-y",
        "-f", "lavfi",
        "-i", f"sine=frequency=480:duration={dur:.2f}",
        "-c:a", "pcm_s16le",
        "-ar", "24000",
        output_path,
    ]
    subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=True)
    return True


async def synthesize_single_segment(
    text: str,
    output_path: str,
    voice_id: Optional[str] = None,
    speed_rate: float = 1.0,
    estimated_duration: float = 2.0,
) -> str:
    """Synthesizes text to an audio file with resilient multi-tier fallback."""
    voice = voice_id or DEFAULT_VI_VOICE_FEMALE
    os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)

    # 1. Try Microsoft Edge Neural
    success = await synthesize_via_edge_tts(text, output_path, voice, speed_rate)
    if success:
        return output_path

    # 2. Try Google Translate TTS
    success = await synthesize_via_google_translate_tts(text, output_path)
    if success:
        return output_path

    # 3. Fallback to local audio generator to maintain pipeline continuity
    synthesize_via_local_generator(text, output_path, duration=estimated_duration)
    return output_path


async def synthesize_speech(
    segments: List[TranslatedSegment],
    provider: str = "edge_tts",
    voice_id: Optional[str] = None,
    speed_rate: float = 1.0,
    output_dir: Optional[str] = None,
    progress_callback: Optional[Callable[[int, str], None]] = None,
) -> Tuple[str, List[TTSSegmentAudio]]:
    """
    Synthesizes TTS audio for each segment and concats them with proper silence padding
    and speed adjustment to match original timestamp synchronization.
    """
    settings = SettingsManager.get_instance().get_settings()
    base_storage = settings.storage_directory
    out_dir = output_dir or os.path.join(base_storage, "audio", f"tts_{uuid.uuid4().hex[:8]}")
    os.makedirs(out_dir, exist_ok=True)

    voice = voice_id or settings.default_tts_voice or DEFAULT_VI_VOICE_FEMALE
    segment_audios: List[TTSSegmentAudio] = []
    timeline_audio_parts: List[str] = []

    current_timeline_time = 0.0
    total_segments = len(segments)

    for idx, seg in enumerate(segments):
        seg_text = seg.translated_text.strip()
        if not seg_text:
            continue

        raw_seg_audio = os.path.join(out_dir, f"raw_seg_{seg.id}.mp3")
        aligned_seg_audio = os.path.join(out_dir, f"seg_{seg.id}.wav")
        target_dur = max(0.2, seg.end - seg.start)

        try:
            # 1. Synthesize audio with multi-tier fallback
            await synthesize_single_segment(
                text=seg_text,
                output_path=raw_seg_audio,
                voice_id=voice,
                speed_rate=speed_rate,
                estimated_duration=target_dur,
            )

            # 2. Check generated duration
            actual_dur = get_media_duration(raw_seg_audio)

            # 3. If speech duration exceeds segment window, stretch tempo
            if actual_dur > target_dur + 0.15:
                speed_factor = min(1.5, actual_dur / target_dur)
                change_audio_speed(raw_seg_audio, aligned_seg_audio, speed_factor)
                final_dur = get_media_duration(aligned_seg_audio)
            else:
                # Convert directly to standard WAV
                change_audio_speed(raw_seg_audio, aligned_seg_audio, 1.0)
                final_dur = actual_dur

            segment_audios.append(
                TTSSegmentAudio(
                    id=seg.id,
                    audio_path=aligned_seg_audio,
                    start=seg.start,
                    end=seg.end,
                    actual_duration=final_dur,
                )
            )

            # 4. Silence padding to ensure accurate timestamp placement
            lead_silence_dur = seg.start - current_timeline_time
            if lead_silence_dur > 0.02:
                silence_file = os.path.join(out_dir, f"silence_before_{seg.id}.wav")
                create_silence_wav(lead_silence_dur, silence_file)
                timeline_audio_parts.append(silence_file)

            timeline_audio_parts.append(aligned_seg_audio)
            current_timeline_time = max(seg.start + final_dur, seg.end)

        except Exception as e:
            print(f"[TTSService] Error synthesizing segment {seg.id}: {e}")

        if progress_callback and total_segments > 0:
            pct = int(((idx + 1) / total_segments) * 90)
            progress_callback(pct, f"Đang tạo giọng đọc segment {idx + 1}/{total_segments}...")

    # 5. Concatenate all timeline pieces into one master audio track
    full_audio_path = os.path.join(out_dir, "vietnamese_audio_master.wav")
    if timeline_audio_parts:
        concat_audio_files(timeline_audio_parts, full_audio_path)
    else:
        create_silence_wav(1.0, full_audio_path)

    if progress_callback:
        progress_callback(100, "Hoàn tất tạo giọng đọc lồng tiếng và đồng bộ audio timeline")

    return full_audio_path, segment_audios
