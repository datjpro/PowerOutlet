from typing import List, Optional
from pydantic import BaseModel, Field


class TranslatedSegment(BaseModel):
    id: int
    start: float = Field(..., description="Start timestamp in seconds")
    end: float = Field(..., description="End timestamp in seconds")
    original_text: str = Field(..., description="Original transcribed text")
    translated_text: str = Field(..., description="Translated text in target language (Vietnamese)")


class TranslateRequest(BaseModel):
    segments: List[TranslatedSegment] = Field(..., description="List of segments to translate")
    source_language: Optional[str] = Field("zh", description="Source language code")
    target_language: str = Field("vi", description="Target language code")
    provider: Optional[str] = Field("openai", description="LLM provider: openai, anthropic, gemini, google_translate")
    model_name: Optional[str] = Field(None, description="Specific model name e.g. gpt-4o, claude-3-5-sonnet")
    custom_prompt: Optional[str] = Field(None, description="Custom translation instructions or tone context")


class TranslateResponse(BaseModel):
    success: bool
    job_id: str
    segments: List[TranslatedSegment] = Field(..., description="Translated segments")
    message: Optional[str] = None
