import json
import os
import shutil
import subprocess
from typing import Any, Dict, List, Optional, Tuple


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


def change_audio_speed(input_audio: str, output_audio: str, speed_factor: float) -> bool:
    """Changes tempo/speed of audio without altering pitch using FFmpeg atempo."""
    ffmpeg = get_ffmpeg_path()
    os.makedirs(os.path.dirname(os.path.abspath(output_audio)), exist_ok=True)

    # atempo filter accepts values between 0.5 and 2.0
    factor = max(0.5, min(2.0, speed_factor))
    cmd = [
        ffmpeg,
        "-y",
        "-i", input_audio,
        "-filter:a", f"atempo={factor:.3f}",
        "-vn",
        output_audio,
    ]
    result = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    if result.returncode != 0:
        raise RuntimeError(f"FFmpeg change_audio_speed failed: {result.stderr}")
    return True


def create_silence_wav(duration_sec: float, output_wav: str, sample_rate: int = 24000) -> bool:
    """Generates silent audio of exact duration in seconds."""
    ffmpeg = get_ffmpeg_path()
    os.makedirs(os.path.dirname(os.path.abspath(output_wav)), exist_ok=True)
    dur = max(0.01, duration_sec)
    cmd = [
        ffmpeg,
        "-y",
        "-f", "lavfi",
        "-i", f"anullsrc=r={sample_rate}:cl=mono",
        "-t", f"{dur:.3f}",
        "-c:a", "pcm_s16le",
        output_wav,
    ]
    result = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    if result.returncode != 0:
        raise RuntimeError(f"FFmpeg create_silence_wav failed: {result.stderr}")
    return True


def concat_audio_files(file_list: List[str], output_wav: str) -> bool:
    """Concatenates a list of audio files seamlessly using FFmpeg concat demuxer."""
    ffmpeg = get_ffmpeg_path()
    os.makedirs(os.path.dirname(os.path.abspath(output_wav)), exist_ok=True)
    
    list_file_path = output_wav + ".txt"
    with open(list_file_path, "w", encoding="utf-8") as f:
        for file in file_list:
            escaped_path = file.replace("\\", "/")
            f.write(f"file '{escaped_path}'\n")

    cmd = [
        ffmpeg,
        "-y",
        "-f", "concat",
        "-safe", "0",
        "-i", list_file_path,
        "-c:a", "pcm_s16le",
        output_wav,
    ]
    result = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    
    if os.path.exists(list_file_path):
        try:
            os.remove(list_file_path)
        except Exception:
            pass

    if result.returncode != 0:
        raise RuntimeError(f"FFmpeg concat_audio_files failed: {result.stderr}")
    return True
