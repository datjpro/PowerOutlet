# Phase 3 — Text-To-Speech (TTS) & Audio Synchronization

## Overview
Phase 3 converts translated Vietnamese segments into natural voiceover audio and aligns each segment to the video timeline.

## Supported TTS Engines
- **Edge-TTS (Default Free & High Quality):** Microsoft Neural Vietnamese voices (`vi-VN-HoaiMyNeural` for female, `vi-VN-NamMinhNeural` for male).
- **Google Cloud TTS / gTTS:** Google Neural2 / standard voice models.
- **OpenAI TTS:** `tts-1` / `tts-1-hd` voices (`alloy`, `echo`, `fable`, `onyx`, `nova`, `shimmer`).
- **Azure Neural / ElevenLabs / FPT.AI:** Custom API key configuration.

## Synchronization Algorithm
1. For segment $i$ with interval $[T_{start}, T_{end}]$ (target duration $\Delta T = T_{end} - T_{start}$):
2. Synthesize audio waveform and measure generated duration $D_{tts}$.
3. If $D_{tts} > \Delta T$: Apply FFmpeg `atempo` tempo adjustment (up to 1.5x) so audio fits segment window.
4. Silence padding: Calculate interval gap between current segment end and next segment start.
5. Master track concatenation: Produce a single continuous audio track spanning 00:00 to video completion.
