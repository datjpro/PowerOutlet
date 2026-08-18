"use client";

import React from "react";
import { usePipelineStore } from "@/stores/usePipelineStore";
import { PipelineStep } from "@/types/pipeline";
import { CheckCircle2, FileVideo, Mic, Languages, Volume2, Film } from "lucide-react";

interface StepItem {
  id: PipelineStep;
  label: string;
  sub: string;
  icon: React.ElementType;
}

const STEPS: StepItem[] = [
  { id: "prepare", label: "1. Chuẩn bị", sub: "Nhập video / URL", icon: FileVideo },
  { id: "transcribe", label: "2. Nhận dạng", sub: "Whisper STT", icon: Mic },
  { id: "translate", label: "3. Dịch thuật", sub: "LLM Context", icon: Languages },
  { id: "tts", label: "4. Lồng tiếng", sub: "TTS Audio Sync", icon: Volume2 },
  { id: "export", label: "5. Xuất bản", sub: "Muxing & SRT", icon: Film },
];

export const PipelineStepper: React.FC = () => {
  const { currentStep, setCurrentStep, audioPath, segments, isProcessing } =
    usePipelineStore();

  const getStepIndex = (step: PipelineStep) =>
    STEPS.findIndex((s) => s.id === step);

  const currentIndex = getStepIndex(currentStep);

  const isStepAvailable = (step: PipelineStep) => {
    if (step === "prepare") return true;
    if (step === "transcribe") return !!audioPath;
    if (step === "translate") return segments.length > 0;
    if (step === "tts") return segments.some((s) => s.translatedText);
    if (step === "export") return true;
    return false;
  };

  return (
    <div className="w-full bg-slate-900/40 border-b border-slate-800/80 px-6 py-3">
      <div className="max-w-5xl mx-auto flex items-center justify-between gap-2 overflow-x-auto pb-1">
        {STEPS.map((step, idx) => {
          const Icon = step.icon;
          const isActive = currentStep === step.id;
          const isPassed = idx < currentIndex;
          const canClick = isStepAvailable(step.id) && !isProcessing;

          return (
            <React.Fragment key={step.id}>
              <button
                onClick={() => canClick && setCurrentStep(step.id)}
                disabled={!canClick}
                className={`flex items-center gap-3 px-3 py-2 rounded-xl transition-all text-left flex-shrink-0 ${
                  isActive
                    ? "bg-blue-600/15 border border-blue-500/40 shadow-sm"
                    : canClick
                    ? "hover:bg-slate-800/60 border border-transparent cursor-pointer"
                    : "opacity-40 border border-transparent cursor-not-allowed"
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-semibold ${
                    isActive
                      ? "bg-blue-500 text-white shadow-blue-500/20 shadow-md"
                      : isPassed
                      ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                      : "bg-slate-800 text-slate-400 border border-slate-700"
                  }`}
                >
                  {isPassed ? <CheckCircle2 className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
                </div>
                <div>
                  <div
                    className={`text-xs font-medium ${
                      isActive
                        ? "text-blue-300 font-semibold"
                        : isPassed
                        ? "text-slate-200"
                        : "text-slate-400"
                    }`}
                  >
                    {step.label}
                  </div>
                  <div className="text-[10px] text-slate-500">{step.sub}</div>
                </div>
              </button>

              {idx < STEPS.length - 1 && (
                <div
                  className={`h-0.5 flex-1 min-w-4 max-w-12 rounded transition-colors ${
                    idx < currentIndex ? "bg-emerald-500/40" : "bg-slate-800"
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
