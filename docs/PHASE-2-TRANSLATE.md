# Phase 2 — Context-Aware Translation

## Overview
Phase 2 translates transcription segments from source language (Chinese, English, etc.) to Vietnamese while maintaining strict segment IDs and timing alignments.

## Key Features
1. **Multi-Engine Support:**
   - Free Google Translate integration (direct fallback without mandatory API key).
   - OpenAI GPT-4o / GPT-4o-mini.
   - Anthropic Claude 3.5 Sonnet.
   - Google Gemini 1.5/2.0 Flash & Pro.
2. **Context-Aware Translation:**
   - Translates per segment with preceding and subsequent context windows.
   - Preserves slang, colloquial expressions, and short-video pacing.
3. **Editable UI:**
   - Dual-pane side-by-side editor with inline segment editing, replay, and regeneration.
