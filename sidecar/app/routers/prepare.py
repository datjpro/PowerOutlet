import asyncio
import os
import uuid
from fastapi import APIRouter, HTTPException
from sidecar.app.models.pipeline import JobStatus, ProgressMessage
from sidecar.app.models.prepare import PrepareRequest, PrepareResponse
from sidecar.app.routers.ws import ws_manager
from sidecar.app.services.download_service import download_video
from sidecar.app.services.ffmpeg_service import extract_audio_16k_mono, get_media_metadata

router = APIRouter(prefix="/prepare", tags=["Prepare"])


@router.post("", response_model=PrepareResponse)
async def prepare_media(request: PrepareRequest):
    if not request.video_path and not request.url:
        raise HTTPException(status_code=400, detail="video_path hoặc url bắt buộc phải được cung cấp")

    job_id = str(uuid.uuid4())
    output_dir = os.path.abspath(os.path.normpath(request.output_dir or os.path.join(os.getcwd(), "temp", job_id)))
    os.makedirs(output_dir, exist_ok=True)

    input_video = os.path.abspath(os.path.normpath(request.video_path)) if request.video_path else None
    video_title = None

    # Step 1: Download if URL is provided
    if not input_video and request.url:
        await ws_manager.broadcast_progress(
            ProgressMessage(
                job_id=job_id,
                step="prepare",
                progress=0.0,
                message="Bắt đầu phân tích và tải video từ URL...",
                status=JobStatus.PROCESSING,
            )
        )

        loop = asyncio.get_event_loop()

        def progress_cb(pct: float, msg: str):
            # Run coroutine safely from sync callback
            asyncio.run_coroutine_threadsafe(
                ws_manager.broadcast_progress(
                    ProgressMessage(
                        job_id=job_id,
                        step="prepare",
                        progress=round(pct * 0.7, 1),  # 0 - 70% is downloading
                        message=msg,
                        status=JobStatus.PROCESSING,
                    )
                ),
                loop,
            )

        try:
            downloaded_path, meta = await loop.run_in_executor(
                None,
                download_video,
                request.url,
                output_dir,
                job_id,
                progress_cb,
            )
            input_video = os.path.abspath(os.path.normpath(downloaded_path))
            video_title = meta.get("title")
        except Exception as e:
            await ws_manager.broadcast_progress(
                ProgressMessage(
                    job_id=job_id,
                    step="prepare",
                    progress=0.0,
                    message=f"Lỗi khi tải video: {str(e)}",
                    status=JobStatus.FAILED,
                )
            )
            raise HTTPException(status_code=500, detail=f"Lỗi khi tải video từ URL: {str(e)}")

    if not input_video or not os.path.exists(input_video):
        raise HTTPException(status_code=404, detail=f"Không tìm thấy file video: {input_video}")

    # Step 2: Extract 16kHz mono WAV audio
    await ws_manager.broadcast_progress(
        ProgressMessage(
            job_id=job_id,
            step="prepare",
            progress=75.0,
            message="Đang trích xuất âm thanh 16kHz mono qua FFmpeg...",
            status=JobStatus.PROCESSING,
        )
    )

    output_wav = os.path.abspath(os.path.normpath(os.path.join(output_dir, "audio_16k_mono.wav")))
    try:
        loop = asyncio.get_event_loop()
        await loop.run_in_executor(None, extract_audio_16k_mono, input_video, output_wav)
        metadata = await loop.run_in_executor(None, get_media_metadata, input_video)

        await ws_manager.broadcast_progress(
            ProgressMessage(
                job_id=job_id,
                step="prepare",
                progress=100.0,
                message="Chuẩn bị dữ liệu và trích xuất âm thanh thành công",
                status=JobStatus.COMPLETED,
                data={
                    "audio_path": output_wav,
                    "video_path": input_video,
                    "duration": metadata.get("duration", 0.0),
                },
            )
        )

        return PrepareResponse(
            success=True,
            job_id=job_id,
            audio_path=output_wav,
            video_path=input_video,
            duration=metadata.get("duration", 0.0),
            title=video_title,
            width=metadata.get("width"),
            height=metadata.get("height"),
            fps=metadata.get("fps"),
            message="Trích xuất âm thanh 16kHz mono thành công",
        )
    except Exception as e:
        await ws_manager.broadcast_progress(
            ProgressMessage(
                job_id=job_id,
                step="prepare",
                progress=0.0,
                message=f"Lỗi trích xuất âm thanh: {str(e)}",
                status=JobStatus.FAILED,
            )
        )
        raise HTTPException(status_code=500, detail=f"Lỗi trích xuất âm thanh: {str(e)}")
