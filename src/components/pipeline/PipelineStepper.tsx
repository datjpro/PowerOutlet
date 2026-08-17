"use client";

import React from "react";
import { usePipelineStore } from "@/stores/usePipelineStore";
import { PipelineStep } from "@/types/pipeline";
import { Film, Mic, Languages, Volume2, Share2, Check } from "lucide-react";

interface StepItem {
  id: PipelineStep;
  label: string;
  sublabel: string;
  icon: React.ElementType;
}

const STEPS: StepItem[] = [
  { id: "prepare", label: "1. Chuẩn bị", sublabel: "Tải & tách âm thanh", icon: Film },
  { id: "transcribe", label: "2. Nhận diện", sublabel: "Whisper STT", icon: Mic },
  { id: "translate", label: "3. Dịch thuật", sublabel: "LLM Segment", icon: Languages },
  { id: "tts", label: "4. Lồng tiếng", sublabel: "Giọng đọc AI", icon: Volume2 },
  { id: "export", label: "5. Xuất bản", sublabel: "Ghép video & SRT", icon: Share2 },
];

export const PipelineStepper: React.FC = () => {
  const currentStep = usePipelineStore((state) => state.currentStep);
  const setCurrentStep = usePipelineStore((state) => state.setCurrentStep);
  const audioPath = usePipelineStore((state) => state.audioPath);
  const segments = usePipelineStore((state) => state.segments);
  const ttsAudioPath = usePipelineStore((state) => state.ttsAudioPath);
  const exportVideoPath = usePipelineStore((state) => state.exportVideoPath);

  const isStepCompleted = (step: PipelineStep) => {
    switch (step) {
      case "prepare":
        return !!audioPath;
      case "transcribe":
        return segments.length > 0;
      case "translate":
        return segments.some((s) => !!s.translatedText);
      case "tts":
        return !!ttsAudioPath;
      case "export":
        return !!exportVideoPath;
      default:
        return false;
    }
  };

  const currentIdx = STEPS.findIndex((s) => s.id === currentStep);

  return (
    <div className="w-full bg-slate-900/80 border-b border-slate-800 backdrop-blur-md px-6 py-4">
      <div className="max-w-6xl mx-auto flex items-center justify-between gap-2">
        {STEPS.map((step, idx) => {
          const Icon = step.icon;
          const isActive = step.id === currentStep;
          const completed = isStepCompleted(step.id);

          return (
            <React.Fragment key={step.id}>
              <button
                type="button"
                onClick={() => setCurrentStep(step.id)}
                className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-left transition-all duration-200 ${
                  isActive
                    ? "bg-blue-600 text-white shadow-lg shadow-blue-600/25 ring-2 ring-blue-400/30"
                    : completed
                    ? "bg-slate-800/80 text-emerald-400 hover:bg-slate-800"
                    : "bg-slate-800/40 text-slate-400 hover:bg-slate-800/70 hover:text-slate-200"
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-lg flex items-center justify-center font-semibold text-sm transition-all ${
                    isActive
                      ? "bg-white/20 text-white"
                      : completed
                      ? "bg-emerald-500/20 text-emerald-400"
                      : "bg-slate-700/50 text-slate-400"
                  }`}
                >
                  {completed && !isActive ? <Check className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider">{step.label}</p>
                  <p className={`text-[11px] ${isActive ? "text-blue-100" : "text-slate-500"}`}>
                    {step.sublabel}
                  </p>
                </div>
              </button>

              {idx < STEPS.length - 1 && (
                <div
                  className={`flex-1 h-[2px] mx-1 transition-all rounded ${
                    idx < currentIdx ? "bg-emerald-500/60" : "bg-slate-800"
                  }`}
                />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};
