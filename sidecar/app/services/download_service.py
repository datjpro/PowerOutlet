import os
import re
from typing import Any, Callable, Dict, Optional, Tuple
import yt_dlp

DEFAULT_USER_AGENT = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
)


def get_base_ydl_options() -> Dict[str, Any]:
    """Returns resilient base options for yt-dlp to avoid HTTP 403 Forbidden and Windows Errno 22."""
    return {
        "quiet": True,
        "no_warnings": True,
        "nocheckcertificate": True,
        "geo_bypass": True,
        "retries": 3,
        "fragment_retries": 3,
        "windowsfilenames": True,
        "restrictfilenames": True,
        "nopart": True,  # Disable .part temporary files to prevent Windows Errno 22 file locking
        "http_headers": {
            "User-Agent": DEFAULT_USER_AGENT,
            "Accept": "*/*",
            "Accept-Language": "en-US,en;q=0.9,vi;q=0.8,zh-CN;q=0.7",
            "Sec-Fetch-Mode": "navigate",
        },
        "extractor_args": {
            "youtube": {
                "player_client": ["ios", "android", "mweb", "web"],
            },
            "tiktok": {
                "app_version": "20.2.1",
            },
        },
    }


def get_video_info(url: str) -> Dict[str, Any]:
    """Extracts metadata from a video URL without downloading."""
    ydl_opts = get_base_ydl_options()
    ydl_opts["skip_download"] = True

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
    Downloads a video from URL to the target directory with anti-403 & Windows Errno 22 safe handling.
    Returns (downloaded_video_filepath, metadata_dict).
    """
    clean_output_dir = os.path.abspath(os.path.normpath(output_dir))
    os.makedirs(clean_output_dir, exist_ok=True)
    out_template = os.path.join(clean_output_dir, f"{job_id}_video.%(ext)s")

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

    ydl_opts = get_base_ydl_options()
    ydl_opts.update({
        "format": "bestvideo[ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]/bestvideo+bestaudio/best",
        "outtmpl": out_template,
        "progress_hooks": [ydl_hook],
        "merge_output_format": "mp4",
    })

    try:
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(url, download=True)
            filename = _resolve_downloaded_file(clean_output_dir, job_id, ydl.prepare_filename(info))
            meta = {
                "title": info.get("title", "Untitled Video"),
                "duration": float(info.get("duration", 0.0) or 0.0),
                "thumbnail": info.get("thumbnail"),
                "uploader": info.get("uploader", "Unknown"),
                "filepath": filename,
            }
            return filename, meta
    except Exception as first_err:
        print(f"[download_service] First download attempt failed ({first_err}), retrying with fallback format...")
        if progress_callback:
            progress_callback(15.0, "Đang thử lại với luồng tương thích thay thế...")

        fallback_opts = get_base_ydl_options()
        fallback_opts.update({
            "format": "best",
            "outtmpl": out_template,
            "progress_hooks": [ydl_hook],
        })
        with yt_dlp.YoutubeDL(fallback_opts) as ydl_fallback:
            info = ydl_fallback.extract_info(url, download=True)
            filename = _resolve_downloaded_file(clean_output_dir, job_id, ydl_fallback.prepare_filename(info))
            meta = {
                "title": info.get("title", "Untitled Video"),
                "duration": float(info.get("duration", 0.0) or 0.0),
                "thumbnail": info.get("thumbnail"),
                "uploader": info.get("uploader", "Unknown"),
                "filepath": filename,
            }
            return filename, meta


def _resolve_downloaded_file(output_dir: str, job_id: str, default_filename: str) -> str:
    """Finds the actual downloaded media file in output_dir by matching the job_id prefix."""
    if os.path.exists(default_filename):
        return os.path.abspath(default_filename)

    base, _ = os.path.splitext(default_filename)
    for ext in [".mp4", ".mkv", ".webm", ".mov", ".m4a", ".mp3"]:
        if os.path.exists(f"{base}{ext}"):
            return os.path.abspath(f"{base}{ext}")

    # Fallback search by prefix in directory
    for f in os.listdir(output_dir):
        if f.startswith(f"{job_id}_video") and not f.endswith(".part") and not f.endswith(".ytdl"):
            return os.path.abspath(os.path.join(output_dir, f))

    return os.path.abspath(default_filename)
