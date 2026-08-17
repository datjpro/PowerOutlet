"use client";

import React, { useEffect, useState } from "react";
import { usePipelineStore } from "@/stores/usePipelineStore";
import { PipelineStepper } from "@/components/pipeline/PipelineStepper";
import { PrepareStep } from "@/components/pipeline/PrepareStep";
import { TranscribeStep } from "@/components/pipeline/TranscribeStep";
import { TranslateStep } from "@/components/pipeline/TranslateStep";
import { TtsStep } from "@/components/pipeline/TtsStep";
import { ExportStep } from "@/components/pipeline/ExportStep";
import { sidecarApi } from "@/lib/api/sidecarClient";
import { Zap, RotateCcw, AlertTriangle, Activity } from "lucide-react";

export default function Home() {
  const currentStep = usePipelineStore((state) => state.currentStep);
  const errorMessage = usePipelineStore((state) => state.errorMessage);
  const resetPipeline = usePipelineStore((state) => state.resetPipeline);
  const [sidecarOnline, setSidecarOnline] = useState<boolean | null>(null);

  useEffect(() => {
    // Check sidecar health on mount
    sidecarApi
      .checkHealth()
      .then(() => setSidecarOnline(true))
      .catch(() => setSidecarOnline(false));
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Top Application Bar */}
      <header className="h-16 border-b border-slate-800/80 bg-slate-900/60 px-6 flex items-center justify-between backdrop-blur-md sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-blue-500/30">
            <Zap className="w-5 h-5 text-white fill-white" />
          </div>
          <div>
            <h1 className="text-base font-bold tracking-tight text-white flex items-center gap-2 m-0 text-left">
              PowerOutlet
              <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20">
                Desktop
              </span>
            </h1>
            <p className="text-[11px] text-slate-400">Video Localization & AI Dubbing Pipeline</p>
          </div>
        </div>

        {/* Sidecar status & actions */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs">
            <Activity className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-slate-400">Engine Sidecar:</span>
            {sidecarOnline === null ? (
              <span className="text-slate-500 font-medium">Đang kiểm tra...</span>
            ) : sidecarOnline ? (
              <span className="text-emerald-400 font-medium flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" /> Sẵn sàng
              </span>
            ) : (
              <span className="text-amber-400 font-medium flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-400" /> Offline (Port 8000)
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={resetPipeline}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-800 border border-slate-700/60 text-xs font-semibold text-slate-300 hover:text-white transition-all cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Làm mới Pipeline
          </button>
        </div>
      </header>

      {/* Stepper Navigation */}
      <PipelineStepper />

      {/* Main Content Area */}
      <main className="flex-1 p-6 max-w-7xl w-full mx-auto space-y-6">
        {/* Error Alert */}
        {errorMessage && (
          <div className="max-w-4xl mx-auto bg-rose-950/40 border border-rose-800/60 text-rose-300 p-4 rounded-xl flex items-start gap-3 shadow-lg">
            <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
            <div className="text-xs">
              <p className="font-semibold text-rose-200">Đã xảy ra lỗi:</p>
              <p className="mt-0.5 text-rose-300">{errorMessage}</p>
            </div>
          </div>
        )}

        {/* Step Views */}
        {currentStep === "prepare" && <PrepareStep />}
        {currentStep === "transcribe" && <TranscribeStep />}
        {currentStep === "translate" && <TranslateStep />}
        {currentStep === "tts" && <TtsStep />}
        {currentStep === "export" && <ExportStep />}
      </main>
    </div>
  );
}
