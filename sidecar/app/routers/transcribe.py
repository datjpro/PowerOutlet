import asyncio
import os
import uuid
from fastapi import APIRouter, HTTPException
from sidecar.app.models.pipeline import JobStatus, ProgressMessage
from sidecar.app.models.transcribe import TranscribeRequest, TranscribeResponse, TranscribeSegment
from sidecar.app.routers.ws import ws_manager
from sidecar.app.services.whisper_service import WhisperManager

router = APIRouter(prefix="/transcribe", tags=["Transcribe"])


@router.post("", response_model=TranscribeResponse)
async def transcribe_audio(request: TranscribeRequest):
    if not os.path.exists(request.audio_path):
        raise HTTPException(status_code=404, detail=f"Không tìm thấy file audio: {request.audio_path}")

    job_id = str(uuid.uuid4())
    whisper = WhisperManager.get_instance()
    loop = asyncio.get_event_loop()

    await ws_manager.broadcast_progress(
        ProgressMessage(
            job_id=job_id,
            step="transcribe",
            progress=0.0,
            message="Khởi tạo quá trình nhận diện giọng nói (STT)...",
            status=JobStatus.PROCESSING,
        )
    )

    def progress_cb(pct: float, msg: str, segment: TranscribeSegment = None):
        data = {"latest_segment": segment.model_dump()} if segment else None
        asyncio.run_coroutine_threadsafe(
            ws_manager.broadcast_progress(
                ProgressMessage(
                    job_id=job_id,
                    step="transcribe",
                    progress=pct,
                    message=msg,
                    status=JobStatus.PROCESSING if pct < 100.0 else JobStatus.COMPLETED,
                    data=data,
                )
            ),
            loop,
        )

    try:
        lang, duration, segments = await loop.run_in_executor(
            None,
            lambda: whisper.transcribe(
                audio_path=request.audio_path,
                language=request.language,
                model_size=request.model_size or "large-v3-turbo",
                progress_callback=progress_cb,
            ),
        )

        await ws_manager.broadcast_progress(
            ProgressMessage(
                job_id=job_id,
                step="transcribe",
                progress=100.0,
                message=f"Hoàn thành nhận diện {len(segments)} đoạn thoại",
                status=JobStatus.COMPLETED,
            )
        )

        return TranscribeResponse(
            success=True,
            job_id=job_id,
            language=lang,
            duration=duration,
            segments=segments,
            message="Nhận diện giọng nói thành công",
        )
    except Exception as e:
        await ws_manager.broadcast_progress(
            ProgressMessage(
                job_id=job_id,
                step="transcribe",
                progress=0.0,
                message=f"Lỗi khi chạy Whisper STT: {str(e)}",
                status=JobStatus.FAILED,
            )
        )
        raise HTTPException(status_code=500, detail=f"Lỗi khi chạy Whisper STT: {str(e)}")
