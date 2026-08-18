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

export type TTSProvider = "edge_tts" | "google" | "azure" | "elevenlabs" | "openai" | "fpt";

export type LLMProvider = "google_translate" | "openai" | "anthropic" | "gemini";

export interface AppSettings {
  storage_directory: string;
  openai_api_key?: string;
  anthropic_api_key?: string;
  gemini_api_key?: string;
  default_tts_provider?: string;
  default_tts_voice?: string;
  default_export_preset?: string;
  audio_ducking_enabled?: boolean;
  audio_ducking_volume_percent?: number;
  whisper_default_model?: string;
}

export interface PipelineState {
  currentStep: PipelineStep;
  // Step 1: Prepare
  videoPath: string;
  videoUrl: string;
  audioPath: string;
  duration: number;
  width?: number;
  height?: number;
  fps?: number;
  // Step 2: Transcribe
  sourceLanguage: string;
  whisperModel: string;
  segments: Segment[];
  // Step 3: Translate
  targetLanguage: string;
  llmProvider: LLMProvider;
  llmModel: string;
  customPrompt: string;
  // Step 4: TTS
  ttsProvider: TTSProvider;
  ttsVoiceId: string;
  ttsSpeedRate: number;
  ttsAudioPath: string;
  // Step 5: Export
  exportPreset: ExportPreset;
  burnSubtitles: boolean;
  duckOriginalAudio: boolean;
  duckVolumePercent: number;
  exportVideoPath: string;
  exportSrtPath: string;
  // Settings & Directory
  storageDirectory: string;
  isSettingsOpen: boolean;
  // General status
  isProcessing: boolean;
  progressPercent: number;
  statusMessage: string;
  errorMessage: string | null;
}
