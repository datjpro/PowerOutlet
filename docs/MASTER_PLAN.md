# MASTER PLAN — VidTranslate Desktop

## 1. Executive Summary & Vision
VidTranslate Desktop is an all-in-one desktop localization studio designed for Vietnamese content creators. It bridges the workflow gap between international video content (Chinese/Douyin, YouTube, TikTok) and high-quality Vietnamese dubbing, video adaptation, and subtitle generation.

The core design philosophy revolves around an **editable 5-step pipeline** where every step is independent, deterministic, and inspectable by the creator before moving to subsequent processing.

```
Prepare (yt-dlp/ffmpeg) -> Transcribe (faster-whisper) -> Translate (LLM/Google) -> TTS & Audio Sync -> Export (FFmpeg)
```

---

## 2. Pipeline Phase Breakdown

### Phase 0: System Architecture & IPC Setup
- **Desktop Shell:** Tauri v2 (Rust) providing OS-level window management, file dialogs, and native lifecycle hooks.
- **Frontend UI:** Next.js (App Router) + TailwindCSS + Zustand state store.
- **AI/Media Engine:** Python FastAPI sidecar running as a persistent background daemon, communicating via HTTP REST + WebSocket for real-time progress events.
- **Persistence & Storage:** Centralized configuration management (`config.json`) allowing users to designate custom video storage and output directories.

### Phase 1: Video Preparation & Speech-To-Text (STT)
- **Input:** Local video file (`.mp4`, `.mov`, `.mkv`, `.webm`) or Online URL (Douyin, TikTok, YouTube via `yt-dlp`).
- **Processing:**
  - FFmpeg extraction of 16,000Hz mono PCM 16-bit WAV audio track.
  - Video probe to extract dimensions, duration, and frame rate.
  - `faster-whisper` (CTranslate2) execution with word-level timestamps and GPU/CPU auto-detection.
- **Output:** Transcript segments `[{ id, start, end, text, words }]`.

### Phase 2: Context-Aware Translation
- **Input:** Transcript segments from Phase 1.
- **Processing:**
  - Multi-provider support: Free Google Translate engine + LLM APIs (OpenAI GPT-4o, Anthropic Claude, Google Gemini).
  - Contextual segment translation preserving timestamp constraints.
  - Custom glossary, Vietnamese spoken tone presets (Reviewer/Storytelling/Humorous/Standard).
- **Output:** Translated segments with synchronized `[start, end]` ranges.

### Phase 3: Text-To-Speech (TTS) & Audio-Timeline Synchronization
- **Input:** Translated Vietnamese segments.
- **Processing:**
  - High-fidelity Vietnamese neural voices (`edge-tts`: `vi-VN-HoaiMyNeural`, `vi-VN-NamMinhNeural`, Google TTS, Azure, OpenAI TTS).
  - Individual segment audio generation.
  - **Dynamic Audio Time-Stretching & Padding:** If generated speech duration exceeds segment timestamp window ($T_{tts} > T_{target}$), automatic FFmpeg `atempo` filter scaling is applied.
  - Silence padding insertion so audio cues hit exact timestamps.
- **Output:** Full synchronized Vietnamese master audio track.

### Phase 4: Video Processing, Subtitles & Export
- **Input:** Original video + Synchronized Vietnamese audio track + Translated segments.
- **Processing:**
  - SRT / Styled ASS subtitle generation.
  - Platform presets:
    - **Original:** Direct audio mux with stream copy or re-encode.
    - **TikTok / Shorts (9:16):** 1080x1920 crop or blurred background fill.
    - **YouTube (16:9):** 1920x1080 scale and pad.
  - Audio mixing: Background original audio ducking (-18dB) + Dubbing speech (100%).
  - Hardcoded Subtitle burning (optional).
- **Output:** Final localized video file saved in user-specified output folder.

---

## 3. Data Flow & Storage Structure
All project artifacts, downloads, temporary audio segments, and exports are organized neatly under the configured storage directory:

```
<Storage Directory>/
├── config.json               # Persistent user settings and API configurations
├── downloads/                # Raw downloaded videos from yt-dlp
├── audio/                    # Extracted 16kHz mono WAV & intermediate TTS clips
├── transcripts/              # JSON transcriptions and translations
└── exports/                  # Final exported MP4 files and .srt subtitles
```
