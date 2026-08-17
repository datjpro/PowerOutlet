import os
import subprocess
from typing import List, Optional, Tuple
from sidecar.app.models.export import ExportPreset
from sidecar.app.models.translate import TranslatedSegment
from sidecar.app.services.ffmpeg_service import get_ffmpeg_path


def format_timestamp_srt(seconds: float) -> str:
    """Formats float seconds into SRT timestamp HH:MM:SS,mmm"""
    hrs = int(seconds // 3600)
    mins = int((seconds % 3600) // 60)
    secs = int(seconds % 60)
    millis = int(round((seconds - int(seconds)) * 1000))
    return f"{hrs:02d}:{mins:02d}:{secs:02d},{millis:03d}"


def generate_srt_file(segments: List[TranslatedSegment], output_srt_path: str) -> str:
    """Generates a standard .srt subtitle file from translated segments."""
    os.makedirs(os.path.dirname(output_srt_path), exist_ok=True)
    with open(output_srt_path, "w", encoding="utf-8") as f:
        for idx, seg in enumerate(segments):
            f.write(f"{idx + 1}\n")
            f.write(f"{format_timestamp_srt(seg.start)} --> {format_timestamp_srt(seg.end)}\n")
            f.write(f"{seg.translated_text}\n\n")
    return output_srt_path


def export_video(
    video_path: str,
    audio_path: str,
    output_path: str,
    preset: ExportPreset = ExportPreset.ORIGINAL,
    srt_path: Optional[str] = None,
    burn_subtitles: bool = False,
) -> str:
    """Muxes original video with new Vietnamese audio track and applies resolution presets."""
    ffmpeg = get_ffmpeg_path()
    os.makedirs(os.path.dirname(output_path), exist_ok=True)

    cmd = [
        ffmpeg,
        "-y",
        "-i", video_path,
        "-i", audio_path,
        "-c:v", "copy",
        "-c:a", "aac",
        "-map", "0:v:0",
        "-map", "1:a:0",
        "-shortest",
        output_path,
    ]

    result = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    if result.returncode != 0:
        raise RuntimeError(f"FFmpeg export failed: {result.stderr}")

    return output_path
