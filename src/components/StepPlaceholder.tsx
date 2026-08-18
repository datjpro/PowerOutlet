"use client";

import React from "react";
import { usePipelineStore } from "@/stores/usePipelineStore";
import { ArrowLeft, Clock, Sparkles } from "lucide-react";

interface Props {
  stepNumber: number;
  title: string;
  description: string;
  prevStep: "prepare" | "transcribe" | "translate" | "tts";
}

export const StepPlaceholder: React.FC<Props> = ({
  stepNumber,
  title,
  description,
  prevStep,
}) => {
  const { setCurrentStep } = usePipelineStore();

  return (
    <div className="max-w-2xl mx-auto text-center py-12 px-6 bg-slate-900/40 border border-slate-800 rounded-2xl space-y-4">
      <div className="w-12 h-12 rounded-2xl bg-blue-600/10 border border-blue-500/20 text-blue-400 mx-auto flex items-center justify-center">
        <Sparkles className="w-6 h-6" />
      </div>
      <div>
        <div className="text-[11px] font-semibold text-blue-400 uppercase tracking-wider">
          Bước {stepNumber} / 5
        </div>
        <h3 className="text-lg font-bold text-slate-100 mt-1">{title}</h3>
        <p className="text-xs text-slate-400 max-w-md mx-auto mt-1">
          {description}
        </p>
      </div>

      <div className="pt-4 flex justify-center">
        <button
          onClick={() => setCurrentStep(prevStep)}
          className="flex items-center gap-1.5 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded-xl transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Quay lại bước trước</span>
        </button>
      </div>
    </div>
  );
};
