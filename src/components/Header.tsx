"use client";

import React, { useEffect, useState } from "react";
import { sidecarApi } from "@/lib/api/sidecarClient";
import { RotateCcw } from "lucide-react";
import { usePipelineStore } from "@/stores/usePipelineStore";

export const Header: React.FC = () => {
  const [isOnline, setIsOnline] = useState<boolean | null>(null);
  const { resetPipeline, isProcessing } = usePipelineStore();

  useEffect(() => {
    let mounted = true;

    const check = async () => {
      const res = await sidecarApi.checkHealth();
      if (mounted) {
        setIsOnline(res.online);
      }
    };

    check();
    const interval = setInterval(check, 6000);
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  return (
    <header className="h-14 border-b border-slate-800/80 bg-slate-900/60 backdrop-blur-md px-6 flex items-center justify-between sticky top-0 z-30">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400 font-bold text-base shadow-sm select-none">
          ⚡
        </div>
        <div>
          <h1 className="text-sm font-semibold text-slate-100 leading-tight">
            VidTranslate Desktop
          </h1>
          <p className="text-[11px] text-slate-400 leading-tight">
            Video Localization & Dubbing Engine
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={() => {
            if (confirm("Bạn có chắc muốn đặt lại toàn bộ tiến trình hiện tại không?")) {
              resetPipeline();
            }
          }}
          disabled={isProcessing}
          className="flex items-center gap-1.5 px-2.5 py-1 text-xs text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-md transition-colors disabled:opacity-40 cursor-pointer"
          title="Đặt lại pipeline"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Làm mới</span>
        </button>

        <div className="h-4 w-px bg-slate-800" />

        <div className="flex items-center gap-2 px-2.5 py-1 bg-slate-950/60 rounded-full border border-slate-800 text-xs">
          <span
            className={`w-2 h-2 rounded-full ${
              isOnline === true
                ? "bg-emerald-500 animate-pulse"
                : isOnline === false
                ? "bg-rose-500"
                : "bg-amber-500"
            }`}
          />
          <span className="text-slate-300 font-mono text-[11px]">
            {isOnline === true
              ? "Sidecar: Online"
              : isOnline === false
              ? "Sidecar: Offline (Port 8000)"
              : "Sidecar: Đang kết nối..."}
          </span>
        </div>
      </div>
    </header>
  );
};
