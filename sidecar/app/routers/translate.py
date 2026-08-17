import uuid
from fastapi import APIRouter, HTTPException
from sidecar.app.models.translate import TranslateRequest, TranslateResponse
from sidecar.app.services.translate_service import translate_segments

router = APIRouter(prefix="/translate", tags=["Translate"])


@router.post("", response_model=TranslateResponse)
async def translate_text(request: TranslateRequest):
    if not request.segments:
        raise HTTPException(status_code=400, detail="Danh sach segment can dich khong duoc de trong")

    job_id = str(uuid.uuid4())
    try:
        translated_segments = await translate_segments(
            segments=request.segments,
            source_language=request.source_language or "zh",
            target_language=request.target_language or "vi",
            provider=request.provider or "openai",
            model_name=request.model_name,
            custom_prompt=request.custom_prompt,
        )
        return TranslateResponse(
            success=True,
            job_id=job_id,
            segments=translated_segments,
            message="Dich thuat cac segment thanh cong",
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Loi khi goi API dich thuat: {str(e)}")
