import asyncio
import os
from typing import Callable, Dict, List, Optional, Tuple
from sidecar.app.models.transcribe import TranscribeSegment, WordTimestamp


class WhisperManager:
    _instance: Optional["WhisperManager"] = None

    def __init__(self) -> None:
        self.model = None
        self.current_model_size: Optional[str] = None
        self.device: str = os.getenv("WHISPER_DEVICE", "auto")
        self.compute_type: str = os.getenv("WHISPER_COMPUTE_TYPE", "default")
        self.cpu_threads: int = min(os.cpu_count() or 4, 8)
        self._resolve_device()

    def _resolve_device(self) -> None:
        """Determines best device and compute type if set to auto."""
        if self.device == "auto":
            try:
                import ctranslate2
                if ctranslate2.get_cuda_device_count() > 0:
                    self.device = "cuda"
                    self.compute_type = "float16"
                else:
                    self.device = "cpu"
                    self.compute_type = "int8"
            except Exception:
                self.device = "cpu"
                self.compute_type = "int8"

    @classmethod
    def get_instance(cls) -> "WhisperManager":
        if cls._instance is None:
            cls._instance = cls()
        return cls._instance

    def load_model(self, model_size: str = "large-v3-turbo") -> None:
        """Loads Whisper model once into memory with CPU multi-threading optimization."""
        if self.model is not None and self.current_model_size == model_size:
            return

        try:
            from faster_whisper import WhisperModel
            print(f"[WhisperManager] Loading model '{model_size}' on {self.device} ({self.compute_type}) with {self.cpu_threads} CPU threads...")
            self.model = WhisperModel(
                model_size_or_path=model_size,
                device=self.device,
                compute_type=self.compute_type,
                cpu_threads=self.cpu_threads,
                num_workers=2,
            )
            self.current_model_size = model_size
            print(f"[WhisperManager] Model '{model_size}' ready in memory.")
        except Exception as e:
            if self.device == "cuda":
                print(f"[WhisperManager] CUDA load failed: {e}. Falling back to CPU with int8 and {self.cpu_threads} threads...")
                self.device = "cpu"
                self.compute_type = "int8"
                from faster_whisper import WhisperModel
                self.model = WhisperModel(
                    model_size_or_path=model_size,
                    device="cpu",
                    compute_type="int8",
                    cpu_threads=self.cpu_threads,
                    num_workers=2,
                )
                self.current_model_size = model_size
                print(f"[WhisperManager] Model '{model_size}' loaded on CPU successfully.")
            else:
                print(f"[WhisperManager] Failed to load model {model_size}: {e}")
                raise

    def transcribe(
        self,
        audio_path: str,
        language: Optional[str] = None,
        model_size: str = "large-v3-turbo",
        progress_callback: Optional[Callable[[float, str, Optional[TranscribeSegment]], None]] = None,
    ) -> Tuple[str, float, List[TranscribeSegment]]:
        """
        Transcribes audio file and returns detected language, duration, and segments with word timestamps.
        Emits progress via progress_callback as segments are yielded.
        Includes automatic CPU fallback if CUDA DLLs are missing at runtime.
        """
        if self.model is None or self.current_model_size != model_size:
            if progress_callback:
                progress_callback(5.0, f"Đang nạp model Whisper ({model_size}) vào RAM...", None)
            self.load_model(model_size)

        if progress_callback:
            progress_callback(10.0, "Bắt đầu quét và nhận diện âm thanh...", None)

        try:
            segments_raw, info = self.model.transcribe(
                audio_path,
                language=language,
                word_timestamps=True,
                vad_filter=True,
                vad_parameters=dict(min_silence_duration_ms=500),
                beam_size=3,  # Optimized beam size for high speed & accuracy balance
            )
            # Trigger generator evaluation to verify device execution
            return self._process_segments(segments_raw, info, progress_callback)
        except RuntimeError as err:
            err_msg = str(err)
            if self.device == "cuda" and ("cublas" in err_msg.lower() or "cudnn" in err_msg.lower() or "cuda" in err_msg.lower()):
                print(f"[WhisperManager] CUDA execution failed ({err_msg}). Falling back to CPU (int8)...")
                self.device = "cpu"
                self.compute_type = "int8"
                self.model = None  # Force reload
                self.load_model(model_size)
                if progress_callback:
                    progress_callback(10.0, f"Chuyển sang CPU ({self.cpu_threads} threads, int8)...", None)
                segments_raw, info = self.model.transcribe(
                    audio_path,
                    language=language,
                    word_timestamps=True,
                    vad_filter=True,
                    vad_parameters=dict(min_silence_duration_ms=500),
                    beam_size=3,
                )
                return self._process_segments(segments_raw, info, progress_callback)
            else:
                raise

    def _process_segments(
        self,
        segments_raw,
        info,
        progress_callback: Optional[Callable[[float, str, Optional[TranscribeSegment]], None]] = None,
    ) -> Tuple[str, float, List[TranscribeSegment]]:
        total_duration = max(info.duration, 0.001)
        detected_language = info.language

        segments: List[TranscribeSegment] = []
        for idx, seg in enumerate(segments_raw):
            words = [
                WordTimestamp(
                    word=w.word,
                    start=round(w.start, 3),
                    end=round(w.end, 3),
                    probability=round(w.probability, 3),
                )
                for w in (seg.words or [])
            ]
            segment_obj = TranscribeSegment(
                id=idx + 1,
                start=round(seg.start, 3),
                end=round(seg.end, 3),
                text=seg.text.strip(),
                words=words,
            )
            segments.append(segment_obj)

            if progress_callback and total_duration > 0:
                current_pct = min(98.0, 10.0 + (seg.end / total_duration) * 88.0)
                progress_callback(
                    round(current_pct, 1),
                    f"Đang nhận diện: đoạn #{idx + 1} ({round(seg.start, 1)}s - {round(seg.end, 1)}s)",
                    segment_obj,
                )

        if progress_callback:
            progress_callback(100.0, f"Hoàn tất nhận diện {len(segments)} đoạn phụ đề", None)

        return detected_language, total_duration, segments
