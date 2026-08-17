import os
from typing import Dict, List, Optional, Tuple
from sidecar.app.models.transcribe import TranscribeSegment, WordTimestamp


class WhisperManager:
    _instance: Optional["WhisperManager"] = None

    def __init__(self) -> None:
        self.model = None
        self.current_model_size: Optional[str] = None
        self.device: str = os.getenv("WHISPER_DEVICE", "auto")
        self.compute_type: str = os.getenv("WHISPER_COMPUTE_TYPE", "default")

    @classmethod
    def get_instance(cls) -> "WhisperManager":
        if cls._instance is None:
            cls._instance = cls()
        return cls._instance

    def load_model(self, model_size: str = "large-v3-turbo") -> None:
        """Loads Whisper model once into memory if not already loaded or size changed."""
        if self.model is not None and self.current_model_size == model_size:
            return

        try:
            from faster_whisper import WhisperModel
            self.model = WhisperModel(
                model_size_or_path=model_size,
                device=self.device,
                compute_type=self.compute_type,
            )
            self.current_model_size = model_size
        except Exception as e:
            # Fallback or log error
            print(f"[WhisperManager] Failed to load model {model_size}: {e}")
            raise

    def transcribe(
        self,
        audio_path: str,
        language: Optional[str] = None,
        model_size: str = "large-v3-turbo",
    ) -> Tuple[str, float, List[TranscribeSegment]]:
        """Transcribes audio file and returns detected language, duration, and segments with word timestamps."""
        if self.model is None or self.current_model_size != model_size:
            self.load_model(model_size)

        segments_raw, info = self.model.transcribe(
            audio_path,
            language=language,
            word_timestamps=True,
            vad_filter=True,
        )

        segments: List[TranscribeSegment] = []
        for idx, seg in enumerate(segments_raw):
            words = [
                WordTimestamp(
                    word=w.word,
                    start=w.start,
                    end=w.end,
                    probability=w.probability,
                )
                for w in (seg.words or [])
            ]
            segments.append(
                TranscribeSegment(
                    id=idx + 1,
                    start=seg.start,
                    end=seg.end,
                    text=seg.text.strip(),
                    words=words,
                )
            )

        return info.language, info.duration, segments
