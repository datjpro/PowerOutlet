"use client";

import React, { useEffect } from "react";
import { Header } from "@/components/Header";
import { PipelineStepper } from "@/components/PipelineStepper";
import { StepPrepare } from "@/components/StepPrepare";
import { StepTranscribe } from "@/components/StepTranscribe";
import { StepPlaceholder } from "@/components/StepPlaceholder";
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
        {currentStep === "translate" && (
          <StepPlaceholder
            stepNumber={3}
            title="Dịch thuật thông minh (LLM Translation)"
            description="Module dịch thuật ngữ cảnh theo từng segment (OpenAI / Claude / Gemini / Google Translate) sẽ được kích hoạt trong Phase 2."
            prevStep="transcribe"
          />
        )}
        {currentStep === "tts" && (
          <StepPlaceholder
            stepNumber={4}
            title="Lồng tiếng Audio Đồng bộ (TTS Synchronization)"
            description="Module lồng tiếng giọng đọc AI (Google / Azure / ElevenLabs / FPT.AI) kèm căn chỉnh tốc độ và silence padding sẽ được kích hoạt trong Phase 3."
            prevStep="translate"
          />
        )}
        {currentStep === "export" && (
          <StepPlaceholder
            stepNumber={5}
            title="Xuất bản Video & Phụ đề (FFmpeg Export)"
            description="Module ghép video, burn sub và xuất chuẩn preset TikTok 9:16 / YouTube 16:9 sẽ được kích hoạt trong Phase 4."
            prevStep="tts"
          />
        )}
      </main>
    </div>
  );
}
