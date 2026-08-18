"use client";

import React, { useEffect } from "react";
import { Header } from "@/components/Header";
import { PipelineStepper } from "@/components/PipelineStepper";
import { StepPrepare } from "@/components/StepPrepare";
import { StepTranscribe } from "@/components/StepTranscribe";
import { StepTranslate } from "@/components/StepTranslate";
import { StepTTS } from "@/components/StepTTS";
import { StepExport } from "@/components/StepExport";
import { SettingsModal } from "@/components/SettingsModal";
import { usePipelineStore } from "@/stores/usePipelineStore";
import { sidecarApi, ProgressMessage } from "@/lib/api/sidecarClient";

export default function Home() {
  const { currentStep, setProcessing, setError } = usePipelineStore();

  // Establish live WebSocket connection to sidecar for progress streaming
  useEffect(() => {
    const unsubscribe = sidecarApi.subscribeProgress((msg: ProgressMessage) => {
      if (msg.status === "failed") {
        setError(msg.message);
      } else if (msg.status === "completed") {
        setProcessing(false, 100, msg.message);
      } else {
        setProcessing(true, msg.progress, msg.message);
      }
    });

    return () => {
      unsubscribe();
    };
  }, [setProcessing, setError]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col antialiased selection:bg-blue-500/30 selection:text-blue-200">
      {/* Top App Header */}
      <Header />

      {/* Pipeline 5-Step Navigation */}
      <PipelineStepper />

      {/* Main Active Step Content */}
      <main className="flex-1 p-6 overflow-y-auto">
        {currentStep === "prepare" && <StepPrepare />}
        {currentStep === "transcribe" && <StepTranscribe />}
        {currentStep === "translate" && <StepTranslate />}
        {currentStep === "tts" && <StepTTS />}
        {currentStep === "export" && <StepExport />}
      </main>

      {/* Global Settings Modal */}
      <SettingsModal />
    </div>
  );
}
