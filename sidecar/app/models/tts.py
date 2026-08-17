from typing import List, Optional
from pydantic import BaseModel, Field
from sidecar.app.models.translate import TranslatedSegment


class TTSSegmentAudio(BaseModel):
    id: int
    audio_path: str = Field(..., description="Path to generated segment audio file")
    start: float = Field(..., description="Target start timestamp")
    end: float = Field(..., description="Target end timestamp")
    actual_duration: float = Field(..., description="Actual generated audio duration")


class TTSRequest(BaseModel):
    segments: List[TranslatedSegment] = Field(..., description="Segments with translated text to synthesize")
    provider: str = Field("google", description="TTS Provider: google, azure, elevenlabs, fpt")
    voice_id: Optional[str] = Field(None, description="Voice identifier for the chosen provider")
    speed_rate: float = Field(1.0, description="Speech rate adjustment multiplier")
    output_dir: Optional[str] = Field(None, description="Output directory for audio files")


class TTSResponse(BaseModel):
    success: bool
    job_id: str
    full_audio_path: str = Field(..., description="Path to combined synced Vietnamese audio track")
    segment_audios: List[TTSSegmentAudio] = Field(default_factory=list, description="Per-segment generated audio items")
    message: Optional[str] = None
