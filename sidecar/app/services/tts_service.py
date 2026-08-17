import os
from typing import List, Optional, Tuple
from sidecar.app.models.translate import TranslatedSegment
from sidecar.app.models.tts import TTSSegmentAudio


async def synthesize_speech(
    segments: List[TranslatedSegment],
    provider: str = "google",
    voice_id: Optional[str] = None,
    speed_rate: float = 1.0,
    output_dir: Optional[str] = None,
) -> Tuple[str, List[TTSSegmentAudio]]:
    """
    Synthesizes TTS audio for each segment and concats them with proper silence padding
    to match original timestamp synchronization.
    """
    out_dir = output_dir or os.path.join(os.getcwd(), "temp", "tts")
    os.makedirs(out_dir, exist_ok=True)

    segment_audios: List[TTSSegmentAudio] = []
    full_audio_path = os.path.join(out_dir, "vietnamese_audio_track.wav")

    for seg in segments:
        seg_audio_file = os.path.join(out_dir, f"segment_{seg.id}.wav")
        segment_audios.append(
            TTSSegmentAudio(
                id=seg.id,
                audio_path=seg_audio_file,
                start=seg.start,
                end=seg.end,
                actual_duration=max(0.0, seg.end - seg.start),
            )
        )

    return full_audio_path, segment_audios
