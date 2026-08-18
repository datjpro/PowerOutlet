import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { PipelineState, PipelineStep, Segment, ExportPreset, TTSProvider } from "@/types/pipeline";

interface PipelineActions {
  setCurrentStep: (step: PipelineStep) => void;
  setPrepareData: (data: { videoPath: string; videoUrl?: string; audioPath: string; duration: number }) => void;
  setTranscribeData: (data: { sourceLanguage: string; whisperModel: string; segments: Segment[] }) => void;
  updateSegmentOriginalText: (id: number, text: string) => void;
  updateSegmentTranslatedText: (id: number, text: string) => void;
  updateSegmentTimestamp: (id: number, start: number, end: number) => void;
  setTranslateData: (data: { targetLanguage: string; llmProvider: PipelineState["llmProvider"]; segments: Segment[] }) => void;
  setTTSData: (data: { ttsProvider: TTSProvider; ttsVoiceId: string; ttsSpeedRate: number; ttsAudioPath: string }) => void;
  setExportSettings: (data: { exportPreset?: ExportPreset; burnSubtitles?: boolean; exportVideoPath?: string; exportSrtPath?: string }) => void;
  setProcessing: (isProcessing: boolean, progress?: number, message?: string) => void;
  setError: (errorMessage: string | null) => void;
  resetPipeline: () => void;
}

const initialState: PipelineState = {
  currentStep: "prepare",
  videoPath: "",
  videoUrl: "",
  audioPath: "",
  duration: 0,
  sourceLanguage: "zh",
  whisperModel: "large-v3-turbo",
  segments: [],
  targetLanguage: "vi",
  llmProvider: "openai",
  llmModel: "gpt-4o",
  ttsProvider: "google",
  ttsVoiceId: "vi-VN-Standard-A",
  ttsSpeedRate: 1.0,
  ttsAudioPath: "",
  exportPreset: "original",
  burnSubtitles: false,
  exportVideoPath: "",
  exportSrtPath: "",
  isProcessing: false,
  progressPercent: 0,
  statusMessage: "",
  errorMessage: null,
};

export const usePipelineStore = create<PipelineState & PipelineActions>()(
  persist(
    (set) => ({
      ...initialState,

      setCurrentStep: (step) => set({ currentStep: step }),

      setPrepareData: (data) =>
        set({
          videoPath: data.videoPath,
          videoUrl: data.videoUrl || "",
          audioPath: data.audioPath,
          duration: data.duration,
          errorMessage: null,
        }),

      setTranscribeData: (data) =>
        set({
          sourceLanguage: data.sourceLanguage,
          whisperModel: data.whisperModel,
          segments: data.segments,
          errorMessage: null,
        }),

      updateSegmentOriginalText: (id, text) =>
        set((state) => ({
          segments: state.segments.map((seg) =>
            seg.id === id ? { ...seg, originalText: text } : seg
          ),
        })),

      updateSegmentTranslatedText: (id, text) =>
        set((state) => ({
          segments: state.segments.map((seg) =>
            seg.id === id ? { ...seg, translatedText: text } : seg
          ),
        })),

      updateSegmentTimestamp: (id, start, end) =>
        set((state) => ({
          segments: state.segments.map((seg) =>
            seg.id === id ? { ...seg, start, end } : seg
          ),
        })),

      setTranslateData: (data) =>
        set({
          targetLanguage: data.targetLanguage,
          llmProvider: data.llmProvider,
          segments: data.segments,
          errorMessage: null,
        }),

      setTTSData: (data) =>
        set({
          ttsProvider: data.ttsProvider,
          ttsVoiceId: data.ttsVoiceId,
          ttsSpeedRate: data.ttsSpeedRate,
          ttsAudioPath: data.ttsAudioPath,
          errorMessage: null,
        }),

      setExportSettings: (data) =>
        set((state) => ({
          ...state,
          ...data,
          errorMessage: null,
        })),

      setProcessing: (isProcessing, progress = 0, message = "") =>
        set({
          isProcessing,
          progressPercent: progress,
          statusMessage: message,
        }),

      setError: (errorMessage) => set({ errorMessage, isProcessing: false }),

      resetPipeline: () => {
        set(initialState);
        if (typeof window !== "undefined") {
          localStorage.removeItem("vidtranslate_pipeline_storage");
        }
      },
    }),
    {
      name: "vidtranslate_pipeline_storage",
      storage: createJSONStorage(() => localStorage),
      // Only persist persistent pipeline data, discard temporary runtime processing flags
      partialize: (state) => ({
        currentStep: state.currentStep,
        videoPath: state.videoPath,
        videoUrl: state.videoUrl,
        audioPath: state.audioPath,
        duration: state.duration,
        sourceLanguage: state.sourceLanguage,
        whisperModel: state.whisperModel,
        segments: state.segments,
        targetLanguage: state.targetLanguage,
        llmProvider: state.llmProvider,
        llmModel: state.llmModel,
        ttsProvider: state.ttsProvider,
        ttsVoiceId: state.ttsVoiceId,
        ttsSpeedRate: state.ttsSpeedRate,
        ttsAudioPath: state.ttsAudioPath,
        exportPreset: state.exportPreset,
        burnSubtitles: state.burnSubtitles,
        exportVideoPath: state.exportVideoPath,
        exportSrtPath: state.exportSrtPath,
      }),
    }
  )
);
