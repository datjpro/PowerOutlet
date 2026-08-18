import json
import os
import shutil
import subprocess
from typing import Any, Dict, Optional, Tuple


# Audio format required for faster-whisper STT
TARGET_SAMPLE_RATE = 16000
TARGET_CHANNELS = 1


def get_ffmpeg_path() -> str:
    """Finds ffmpeg binary from PATH or local bundle directory."""
    ffmpeg = shutil.which("ffmpeg")
    if ffmpeg:
        return ffmpeg
    # Check current or parent binaries folder
    possible_paths = [
        os.path.join(os.getcwd(), "binaries", "ffmpeg.exe"),
        os.path.join(os.path.dirname(__file__), "..", "..", "binaries", "ffmpeg.exe"),
    ]
    for path in possible_paths:
        if os.path.exists(path):
            return os.path.abspath(path)
    return "ffmpeg"


def get_ffprobe_path() -> str:
    """Finds ffprobe binary from PATH or local bundle directory."""
    ffprobe = shutil.which("ffprobe")
    if ffprobe:
        return ffprobe
    possible_paths = [
        os.path.join(os.getcwd(), "binaries", "ffprobe.exe"),
        os.path.join(os.path.dirname(__file__), "..", "..", "binaries", "ffprobe.exe"),
    ]
    for path in possible_paths:
        if os.path.exists(path):
            return os.path.abspath(path)
    return "ffprobe"


def extract_audio_16k_mono(input_path: str, output_wav_path: str) -> bool:
    """
    Extracts 16kHz mono WAV audio from a video/audio file for Whisper STT.
    Per AGENTS.md: ffmpeg -vn -acodec pcm_s16le -ar 16000 -ac 1
    """
    ffmpeg = get_ffmpeg_path()
    os.makedirs(os.path.dirname(os.path.abspath(output_wav_path)), exist_ok=True)

    cmd = [
        ffmpeg,
        "-y",
        "-i", input_path,
        "-vn",
        "-acodec", "pcm_s16le",
        "-ar", str(TARGET_SAMPLE_RATE),
        "-ac", str(TARGET_CHANNELS),
        output_wav_path,
    ]

    result = subprocess.run(
        cmd,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
        encoding="utf-8",
        errors="replace",
    )
    if result.returncode != 0:
        raise RuntimeError(f"FFmpeg audio extraction failed: {result.stderr}")

    return True


def get_media_metadata(file_path: str) -> Dict[str, Any]:
    """Gets detailed media metadata (duration, width, height, fps) using ffprobe."""
    ffprobe = get_ffprobe_path()
    cmd = [
        ffprobe,
        "-v", "quiet",
        "-print_format", "json",
        "-show_format",
        "-show_streams",
        file_path,
    ]
    try:
        result = subprocess.run(
            cmd,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            encoding="utf-8",
            errors="replace",
            check=True,
        )
        data = json.loads(result.stdout)
        duration = float(data.get("format", {}).get("duration", 0.0) or 0.0)
        
        # Look for video stream
        video_stream = next((s for s in data.get("streams", []) if s.get("codec_type") == "video"), None)
        width = int(video_stream.get("width", 0)) if video_stream else 0
        height = int(video_stream.get("height", 0)) if video_stream else 0
        fps_str = video_stream.get("r_frame_rate", "0/1") if video_stream else "0/1"
        try:
            num, den = fps_str.split("/")
            fps = round(float(num) / float(den), 2) if float(den) != 0 else 0.0
        except Exception:
            fps = 0.0

        return {
            "duration": duration,
            "width": width,
            "height": height,
            "fps": fps,
        }
    except Exception:
        # Fallback to duration only
        return {
            "duration": get_media_duration(file_path),
            "width": 0,
            "height": 0,
            "fps": 0.0,
        }


def get_media_duration(file_path: str) -> float:
    """Gets duration of a media file in seconds using ffprobe."""
    ffprobe = get_ffprobe_path()
    cmd = [
        ffprobe,
        "-v", "error",
        "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1",
        file_path,
    ]
    try:
        result = subprocess.run(
            cmd,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            encoding="utf-8",
            errors="replace",
            check=True,
        )
        return float(result.stdout.strip())
    except Exception:
        return 0.0
