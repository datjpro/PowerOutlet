from typing import List, Optional
from pydantic import BaseModel, Field


class WordTimestamp(BaseModel):
    word: str
    start: float = Field(..., description="Start timestamp in seconds")
    end: float = Field(..., description="End timestamp in seconds")
    probability: float = Field(..., ge=0.0, le=1.0, description="Word confidence score")


class TranscribeSegment(BaseModel):
    id: int
    start: float = Field(..., description="Start timestamp in seconds")
    end: float = Field(..., description="End timestamp in seconds")
    text: str = Field(..., description="Transcribed text in original language")
    words: Optional[List[WordTimestamp]] = Field(default_factory=list, description="Word-level timestamps")


class TranscribeRequest(BaseModel):
    audio_path: str = Field(..., description="Absolute path to 16kHz mono WAV file")
    language: Optional[str] = Field(None, description="Original audio language code, e.g., 'zh', 'en'. None for auto-detect")
    model_size: Optional[str] = Field("large-v3-turbo", description="Whisper model size: large-v3, large-v3-turbo, medium, etc.")


class TranscribeResponse(BaseModel):
    success: bool
    job_id: str
    language: str = Field(..., description="Detected or specified source language code")
    duration: float = Field(..., description="Total audio duration in seconds")
    segments: List[TranscribeSegment] = Field(..., description="List of transcribed segments")
    message: Optional[str] = None
