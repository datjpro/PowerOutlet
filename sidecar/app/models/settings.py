import os
from pydantic import BaseModel, Field
from typing import Optional


class AppSettings(BaseModel):
    storage_directory: str = Field(
        default_factory=lambda: os.path.abspath(os.path.join(os.getcwd(), "temp", "storage"))
    )
    openai_api_key: Optional[str] = ""
    anthropic_api_key: Optional[str] = ""
    gemini_api_key: Optional[str] = ""
    default_tts_provider: str = "edge_tts"
    default_tts_voice: str = "vi-VN-HoaiMyNeural"
    default_export_preset: str = "original"
    audio_ducking_enabled: bool = True
    audio_ducking_volume_percent: int = 15
    whisper_default_model: str = "base"


class UpdateSettingsRequest(BaseModel):
    storage_directory: Optional[str] = None
    openai_api_key: Optional[str] = None
    anthropic_api_key: Optional[str] = None
    gemini_api_key: Optional[str] = None
    default_tts_provider: Optional[str] = None
    default_tts_voice: Optional[str] = None
    default_export_preset: Optional[str] = None
    audio_ducking_enabled: Optional[bool] = None
    audio_ducking_volume_percent: Optional[int] = None
    whisper_default_model: Optional[str] = None


class ValidateDirectoryRequest(BaseModel):
    directory_path: str


class ValidateDirectoryResponse(BaseModel):
    valid: bool
    exists: bool
    writable: bool
    path: str
    message: str
