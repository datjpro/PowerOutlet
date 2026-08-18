"use client";

import React, { useEffect, useState } from "react";
import { sidecarApi } from "@/lib/api/sidecarClient";
import { RotateCcw, Settings as SettingsIcon, Folder, Zap } from "lucide-react";
import { usePipelineStore } from "@/stores/usePipelineStore";

export const Header: React.FC = () => {
  const [isOnline, setIsOnline] = useState<boolean | null>(null);
  const { resetPipeline, isProcessing, setSettingsOpen, storageDirectory, setStorageDirectory } = usePipelineStore();

  useEffect(() => {
    let mounted = true;

    const check = async () => {
      const res = await sidecarApi.checkHealth();
      if (mounted) {
        setIsOnline(res.online);
        if (res.online && !storageDirectory) {
          sidecarApi.getSettings().then((s) => {
            if (mounted && s.storage_directory) {
              setStorageDirectory(s.storage_directory);
            }
          }).catch(() => {});
        }
      }
    };

    check();
    const interval = setInterval(check, 5000);
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, [storageDirectory, setStorageDirectory]);

  return (
    <header className="h-14 border-b border-zinc-800/80 bg-[#0d0d11]/90 backdrop-blur-md px-6 flex items-center justify-between sticky top-0 z-30">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-blue-600/15 border border-blue-500/30 flex items-center justify-center text-blue-400 font-bold text-sm shadow-sm select-none">
          <Zap className="w-4 h-4 fill-blue-400" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-sm font-bold text-zinc-100 tracking-tight">
              PowerOutlet
            </h1>
            <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400 font-semibold border border-zinc-700">
              Studio
            </span>
          </div>
          <p className="text-[11px] text-zinc-400 leading-none mt-0.5">
            Video Localization & Multilingual Dubbing Engine
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* Storage directory indicator */}
        {storageDirectory && (
          <button
            onClick={() => setSettingsOpen(true)}
            className="hidden md:flex items-center gap-1.5 px-3 py-1 text-xs text-zinc-400 hover:text-zinc-200 bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-800 rounded-lg transition-colors max-w-xs truncate cursor-pointer"
            title={`Thư mục lưu trữ: ${storageDirectory}`}
          >
            <Folder className="w-3.5 h-3.5 text-blue-400 shrink-0" />
            <span className="truncate text-[11px] font-mono">{storageDirectory}</span>
          </button>
        )}

        {/* Settings button */}
        <button
          onClick={() => setSettingsOpen(true)}
          className="flex items-center gap-1.5 px-3 py-1 text-xs text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 rounded-lg transition-colors cursor-pointer border border-transparent hover:border-zinc-700"
          title="Cài đặt lưu trữ & API"
        >
          <SettingsIcon className="w-3.5 h-3.5" />
          <span className="hidden sm:inline font-medium">Cài đặt</span>
        </button>

        <button
          onClick={() => {
            if (confirm("Bạn có chắc muốn làm mới toàn bộ tiến trình hiện tại không?")) {
              resetPipeline();
            }
          }}
          disabled={isProcessing}
          className="flex items-center gap-1.5 px-3 py-1 text-xs text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 rounded-lg transition-colors disabled:opacity-40 cursor-pointer border border-transparent hover:border-zinc-700"
          title="Đặt lại pipeline"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span className="hidden sm:inline font-medium">Làm mới</span>
        </button>

        <div className="h-4 w-px bg-zinc-800" />

        <div className="flex items-center gap-2 px-3 py-1 bg-zinc-950 rounded-full border border-zinc-800 text-xs">
          <span
            className={`w-2 h-2 rounded-full ${
              isOnline === true
                ? "bg-emerald-500"
                : isOnline === false
                ? "bg-rose-500"
                : "bg-amber-500"
            }`}
          />
          <span className="text-zinc-300 font-mono text-[11px]">
            {isOnline === true
              ? "Sidecar: Online"
              : isOnline === false
              ? "Sidecar: Offline"
              : "Sidecar: Kết nối..."}
          </span>
        </div>
      </div>
    </header>
  );
};
