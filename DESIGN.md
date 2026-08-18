# DESIGN.md — VidTranslate Desktop Design System & Guidelines

## 1. Visual Aesthetics & Philosophy
VidTranslate Desktop delivers a modern, tactile, and highly functional dark workspace inspired by professional creator tools (Linear, DaVinci Resolve, CapCut).

- **Theme Base:** Deep Slate / Charcoal (`#020617` background, `#0f172a` surfaces, `#1e293b` borders).
- **Primary Accents:**
  - Action Blue: `#3B82F6` (Primary buttons, active indicators)
  - Emerald Green: `#10B981` (Completed steps, successful jobs)
  - Amber Orange: `#F59E0B` (Warnings, pending manual edits)
  - Rose Red: `#EF4444` (Errors, cancellation)
- **Typography:** Inter / sans-serif with crisp hierarchy and legible monospace timestamp badges.

---

## 2. Layout Structure
- **Global Header (60px height):** App logo, current project title, quick storage path badge, sidecar health indicator, settings drawer trigger.
- **Pipeline Stepper (72px height):** Interactive 5-step progress bar with step number, icon, label, and completion checkmarks.
- **Main Workspace (Dynamic):**
  - **Step 1 (Prepare):** Dual input (Local video drag-and-drop or Online URL fetch) + video metadata cards.
  - **Step 2 (Transcribe):** Whisper model selector + interactive transcript timeline with word timestamps.
  - **Step 3 (Translate):** Side-by-side translation grid (Original vs Vietnamese) with batch LLM actions and segment-level edit fields.
  - **Step 4 (TTS):** Voice audition cards, pitch/speed controllers, per-segment audio preview buttons, master dub track generator.
  - **Step 5 (Export):** Platform ratio visual cards (TikTok 9:16 vs YouTube 16:9), subtitle styling toggles, audio ducking sliders, one-click export with real-time FFmpeg progress, and final video player.
