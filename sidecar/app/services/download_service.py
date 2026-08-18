import os
import asyncio
from typing import Any, Callable, Dict, Optional, Tuple
import yt_dlp


def get_video_info(url: str) -> Dict[str, Any]:
    """Extracts metadata from a video URL without downloading."""
    ydl_opts = {
        "quiet": True,
        "no_warnings": True,
        "skip_download": True,
    }
    with yt_dlp.YoutubeDL(ydl_opts) as ydl:
        info = ydl.extract_info(url, download=False)
        return {
            "title": info.get("title", "Untitled Video"),
            "duration": float(info.get("duration", 0.0) or 0.0),
            "thumbnail": info.get("thumbnail"),
            "uploader": info.get("uploader", "Unknown"),
            "ext": info.get("ext", "mp4"),
        }


def download_video(
    url: str,
    output_dir: str,
    job_id: str,
    progress_callback: Optional[Callable[[float, str], None]] = None,
) -> Tuple[str, Dict[str, Any]]:
    """
    Downloads a video from URL to the target directory.
    Returns (downloaded_video_filepath, metadata_dict).
    """
    os.makedirs(output_dir, exist_ok=True)
    out_template = os.path.join(output_dir, f"{job_id}_%(title).50s.%(ext)s")

    def ydl_hook(d: Dict[str, Any]) -> None:
        if progress_callback and d.get("status") == "downloading":
            total_bytes = d.get("total_bytes") or d.get("total_bytes_estimate") or 0
            downloaded = d.get("downloaded_bytes") or 0
            pct = 0.0
            if total_bytes > 0:
                pct = round((downloaded / total_bytes) * 100.0, 1)
            eta = d.get("eta", 0)
            msg = f"Đang tải video: {pct}% (ETA: {eta}s)" if eta else f"Đang tải video: {pct}%"
            progress_callback(pct, msg)
        elif progress_callback and d.get("status") == "finished":
            progress_callback(100.0, "Tải video hoàn tất, chuẩn bị trích xuất âm thanh...")

    ydl_opts = {
        "format": "bestvideo[ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]/best",
        "outtmpl": out_template,
        "quiet": True,
        "no_warnings": True,
        "progress_hooks": [ydl_hook],
        "merge_output_format": "mp4",
    }

    with yt_dlp.YoutubeDL(ydl_opts) as ydl:
        info = ydl.extract_info(url, download=True)
        filename = ydl.prepare_filename(info)
        # In case merge changed extension to mp4
        base, _ = os.path.splitext(filename)
        if os.path.exists(f"{base}.mp4"):
            filename = f"{base}.mp4"

        meta = {
            "title": info.get("title", "Untitled Video"),
            "duration": float(info.get("duration", 0.0) or 0.0),
            "thumbnail": info.get("thumbnail"),
            "uploader": info.get("uploader", "Unknown"),
            "filepath": os.path.abspath(filename),
        }
        return os.path.abspath(filename), meta
