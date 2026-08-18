"use client";

import React from "react";
import { usePipelineStore } from "@/stores/usePipelineStore";
import { PipelineStep } from "@/types/pipeline";
import { Check, FileVideo, Mic, Languages, Volume2, Film } from "lucide-react";

interface StepItem {
  id: PipelineStep;
  label: string;
  sub: string;
  icon: React.ElementType;
}

const STEPS: StepItem[] = [
  { id: "prepare", label: "1. Chuẩn bị", sub: "Video / URL", icon: FileVideo },
  { id: "transcribe", label: "2. Nhận dạng", sub: "Whisper STT", icon: Mic },
  { id: "translate", label: "3. Dịch thuật", sub: "LLM / Google", icon: Languages },
  { id: "tts", label: "4. Lồng tiếng", sub: "TTS & Sync", icon: Volume2 },
  { id: "export", label: "5. Xuất bản", sub: "Muxing & Sub", icon: Film },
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
    <div className="w-full bg-[#0d0d11]/60 border-b border-zinc-800/80 px-6 py-2.5">
      <div className="max-w-5xl mx-auto flex items-center justify-between gap-2 overflow-x-auto pb-0.5">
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
                className={`flex items-center gap-3 px-3.5 py-2 rounded-xl transition-all text-left flex-shrink-0 border ${
                  isActive
                    ? "bg-zinc-800/90 border-blue-500/50 shadow-sm text-zinc-100"
                    : canClick
                    ? "hover:bg-zinc-800/40 border-transparent text-zinc-400 hover:text-zinc-200 cursor-pointer"
                    : "opacity-40 border-transparent text-zinc-600 cursor-not-allowed"
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-semibold ${
                    isActive
                      ? "bg-blue-600 text-white shadow-sm"
                      : isPassed
                      ? "bg-emerald-600/20 text-emerald-400 border border-emerald-500/30"
                      : "bg-zinc-800 text-zinc-400 border border-zinc-700"
                  }`}
                >
                  {isPassed ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : <Icon className="w-3.5 h-3.5" />}
                </div>
                <div>
                  <div
                    className={`text-xs font-semibold ${
                      isActive
                        ? "text-zinc-100"
                        : isPassed
                        ? "text-zinc-300"
                        : "text-zinc-400"
                    }`}
                  >
                    {step.label}
                  </div>
                  <div className="text-[10px] text-zinc-500 font-mono">{step.sub}</div>
                </div>
              </button>

              {idx < STEPS.length - 1 && (
                <div
                  className={`h-0.5 flex-1 min-w-4 max-w-10 rounded transition-colors ${
                    idx < currentIndex ? "bg-emerald-500/40" : "bg-zinc-800"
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
