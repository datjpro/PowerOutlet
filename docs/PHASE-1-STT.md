# Phase 1 — Video Preparation & STT Transcription

## Overview
Phase 1 handles media ingestion (local file or URL) and converts audio speech into structured transcription segments with word-level timestamps.

## Pipeline Details
1. **Video Ingestion & Download (`yt-dlp`):**
   - Supports YouTube, Douyin, TikTok, Bilibili, and direct video links.
   - Extracts video format and streams to local storage.
2. **Audio Extraction (`ffmpeg`):**
   - Command: `ffmpeg -vn -acodec pcm_s16le -ar 16000 -ac 1`
   - Output: 16kHz mono uncompressed WAV.
3. **Transcription (`faster-whisper`):**
   - Loads CTranslate2 optimized model (`tiny`, `base`, `small`, `medium`, `large-v3`, `large-v3-turbo`).
   - Generates segments with word-level timestamps for precise subtitling and dubbing alignment.
   - Streams progress over WebSocket.
