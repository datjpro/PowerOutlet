import os
import subprocess
import shutil
from typing import Optional, Tuple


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


def extract_audio_16k_mono(input_path: str, output_wav_path: str) -> bool:
    """Extracts 16kHz mono WAV audio from a video/audio file for Whisper STT."""
    ffmpeg = get_ffmpeg_path()
    os.makedirs(os.path.dirname(output_wav_path), exist_ok=True)
    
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
    
    result = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    if result.returncode != 0:
        raise RuntimeError(f"FFmpeg audio extraction failed: {result.stderr}")
    
    return True


def get_media_duration(file_path: str) -> float:
    """Gets duration of a media file in seconds using ffprobe."""
    ffprobe = shutil.which("ffprobe") or "ffprobe"
    cmd = [
        ffprobe,
        "-v", "error",
        "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1",
        file_path,
    ]
    try:
        result = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, check=True)
        return float(result.stdout.strip())
    except Exception:
        return 0.0
