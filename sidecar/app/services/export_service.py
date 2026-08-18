import os
import subprocess
import uuid
from typing import Callable, List, Optional
from sidecar.app.models.export import ExportPreset
from sidecar.app.models.translate import TranslatedSegment
from sidecar.app.services.ffmpeg_service import get_ffmpeg_path, get_media_metadata
from sidecar.app.services.settings_service import SettingsManager


def format_timestamp_srt(seconds: float) -> str:
    """Formats float seconds into SRT timestamp HH:MM:SS,mmm"""
    hrs = int(seconds // 3600)
    mins = int((seconds % 3600) // 60)
    secs = int(seconds % 60)
    millis = int(round((seconds - int(seconds)) * 1000))
    if millis >= 1000:
        secs += 1
        millis = 0
    return f"{hrs:02d}:{mins:02d}:{secs:02d},{millis:03d}"


def generate_srt_file(segments: List[TranslatedSegment], output_srt_path: str) -> str:
    """Generates a standard .srt subtitle file from translated segments."""
    os.makedirs(os.path.dirname(os.path.abspath(output_srt_path)), exist_ok=True)
    with open(output_srt_path, "w", encoding="utf-8") as f:
        for idx, seg in enumerate(segments):
            f.write(f"{idx + 1}\n")
            f.write(f"{format_timestamp_srt(seg.start)} --> {format_timestamp_srt(seg.end)}\n")
            f.write(f"{seg.translated_text}\n\n")
    return output_srt_path


def export_video(
    video_path: str,
    audio_path: str,
    output_path: Optional[str] = None,
    output_dir: Optional[str] = None,
    preset: ExportPreset = ExportPreset.ORIGINAL,
    segments: Optional[List[TranslatedSegment]] = None,
    burn_subtitles: bool = False,
    duck_original_audio: bool = True,
    duck_volume_percent: int = 15,
    progress_callback: Optional[Callable[[int, str], None]] = None,
) -> str:
    """
    Muxes video with new Vietnamese audio track, applies presets (TikTok 9:16 / YouTube 16:9),
    burns subtitles (optional), and mixes background audio ducking.
    """
    ffmpeg = get_ffmpeg_path()
    settings = SettingsManager.get_instance().get_settings()
    
    final_output_dir = output_dir or os.path.join(settings.storage_directory, "exports")
    os.makedirs(final_output_dir, exist_ok=True)

    if not output_path:
        base_name = os.path.splitext(os.path.basename(video_path))[0]
        output_path = os.path.join(final_output_dir, f"{base_name}_vi_dubbed_{preset.value}.mp4")

    os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)

    srt_path = None
    if segments:
        srt_path = os.path.splitext(output_path)[0] + ".srt"
        generate_srt_file(segments, srt_path)

    if progress_callback:
        progress_callback(20, "Đang chuẩn bị bộ lọc hình ảnh và âm thanh...")

    # Build video filter chain
    vf_filters = []
    if preset == ExportPreset.TIKTOK_9_16:
        # Scale and pad to 1080x1920 (9:16)
        vf_filters.append("scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2:black")
    elif preset == ExportPreset.YOUTUBE_16_9:
        # Scale and pad to 1920x1080 (16:9)
        vf_filters.append("scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:black")

    if burn_subtitles and srt_path and os.path.exists(srt_path):
        # Escape path for FFmpeg subtitles filter on Windows
        escaped_srt = srt_path.replace("\\", "/").replace(":", "\\:")
        vf_filters.append(f"subtitles='{escaped_srt}':force_style='FontSize=22,PrimaryColour=&H00FFFFFF,OutlineColour=&H00000000,BorderStyle=3,Outline=2,Shadow=1,MarginV=30'")

    video_filter_arg = ",".join(vf_filters) if vf_filters else None

    # Determine audio mixing strategy
    # If ducking is enabled and original video has audio track:
    duck_vol = max(0.0, min(1.0, duck_volume_percent / 100.0))

    cmd = [ffmpeg, "-y", "-i", video_path, "-i", audio_path]

    if duck_original_audio and duck_vol > 0:
        # Filter complex: [0:a]volume=duck_vol[a0]; [1:a]volume=1.0[a1]; [a0][a1]amix=inputs=2:duration=first:dropout_transition=2[aout]
        filter_complex = f"[0:a]volume={duck_vol:.2f}[a0];[1:a]volume=1.0[a1];[a0][a1]amix=inputs=2:duration=first:dropout_transition=2[aout]"
        cmd.extend(["-filter_complex", filter_complex, "-map", "0:v:0", "-map", "[aout]"])
    else:
        # Direct replacement with new Vietnamese audio
        cmd.extend(["-map", "0:v:0", "-map", "1:a:0"])

    if video_filter_arg:
        cmd.extend(["-vf", video_filter_arg, "-c:v", "libx264", "-preset", "fast", "-crf", "22"])
    else:
        # Fast copy if no video filter required
        cmd.extend(["-c:v", "libx264", "-preset", "fast", "-crf", "22"])

    cmd.extend(["-c:a", "aac", "-b:a", "192k", "-shortest", output_path])

    if progress_callback:
        progress_callback(50, "Đang mã hóa video và hòa âm track lồng tiếng...")

    result = subprocess.run(
        cmd,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
        encoding="utf-8",
        errors="replace",
    )

    if result.returncode != 0:
        raise RuntimeError(f"FFmpeg export video failed: {result.stderr}")

    if progress_callback:
        progress_callback(100, "Xuất bản video thành công")

    return output_path
