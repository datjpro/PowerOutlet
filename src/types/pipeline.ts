export type PipelineStep =
  | "prepare"
  | "transcribe"
  | "translate"
  | "tts"
  | "export";

export interface WordTimestamp {
  word: string;
  start: number;
  end: number;
  probability: number;
}

export interface Segment {
  id: number;
  start: number;
  end: number;
  originalText: string;
  translatedText: string;
  words?: WordTimestamp[];
}

export type ExportPreset = "original" | "tiktok_9_16" | "youtube_16_9";

export type TTSProvider = "google" | "azure" | "elevenlabs" | "fpt";

export interface PipelineState {
  currentStep: PipelineStep;
  // Step 1: Prepare
  videoPath: string;
  videoUrl: string;
  audioPath: string;
  duration: number;
  // Step 2: Transcribe
  sourceLanguage: string;
  whisperModel: string;
  segments: Segment[];
  // Step 3: Translate
  targetLanguage: string;
  llmProvider: "openai" | "anthropic" | "gemini" | "google_translate";
  llmModel: string;
  // Step 4: TTS
  ttsProvider: TTSProvider;
  ttsVoiceId: string;
  ttsSpeedRate: number;
  ttsAudioPath: string;
  // Step 5: Export
  exportPreset: ExportPreset;
  burnSubtitles: boolean;
  exportVideoPath: string;
  exportSrtPath: string;
  // General status
  isProcessing: boolean;
  progressPercent: number;
  statusMessage: string;
  errorMessage: string | null;
}
