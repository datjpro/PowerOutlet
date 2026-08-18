import uuid
from fastapi import APIRouter, HTTPException
from sidecar.app.models.translate import TranslateRequest, TranslateResponse
from sidecar.app.routers.ws import broadcast_progress
from sidecar.app.services.translate_service import translate_segments

router = APIRouter(prefix="/translate", tags=["Translate"])


@router.post("", response_model=TranslateResponse)
async def translate_text(request: TranslateRequest):
    if not request.segments:
        raise HTTPException(status_code=400, detail="Danh sách segment cần dịch không được để trống")

    job_id = str(uuid.uuid4())
    try:
        def on_progress(pct: int, msg: str):
            broadcast_progress(
                job_id=job_id,
                step="translate",
                progress=pct,
                message=msg,
                status="processing" if pct < 100 else "completed",
            )

        translated_segments = await translate_segments(
            segments=request.segments,
            source_language=request.source_language or "zh",
            target_language=request.target_language or "vi",
            provider=request.provider or "google_translate",
            model_name=request.model_name,
            custom_prompt=request.custom_prompt,
            progress_callback=on_progress,
        )
        return TranslateResponse(
            success=True,
            job_id=job_id,
            segments=translated_segments,
            message="Dịch thuật các segment thành công",
        )
    except Exception as e:
        broadcast_progress(
            job_id=job_id,
            step="translate",
            progress=0,
            message=f"Lỗi dịch thuật: {str(e)}",
            status="failed",
        )
        raise HTTPException(status_code=500, detail=f"Lỗi khi gọi API dịch thuật: {str(e)}")
