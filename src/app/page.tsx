"use client";

import { useEffect, useState } from "react";
import { sidecarApi } from "@/lib/api/sidecarClient";

export default function Home() {
  const [sidecarStatus, setSidecarStatus] = useState<string>("Checking...");

  useEffect(() => {
    sidecarApi
      .checkHealth()
      .then(() => setSidecarStatus("Online (Connected)"))
      .catch(() => setSidecarStatus("Offline (Check port 8000)"));
  }, []);

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center space-y-4 shadow-xl">
        <h1 className="text-2xl font-bold text-white tracking-tight">
          ⚡ PowerOutlet Desktop
        </h1>
        <p className="text-sm text-slate-400">
          Core skeleton & dependencies successfully initialized.
        </p>

        <div className="p-4 bg-slate-950 rounded-xl border border-slate-800/80 text-xs text-left space-y-2 font-mono">
          <div className="flex justify-between">
            <span className="text-slate-400">Frontend:</span>
            <span className="text-blue-400">Next.js + TypeScript + Tailwind</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">State:</span>
            <span className="text-indigo-400">Zustand</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Desktop Shell:</span>
            <span className="text-emerald-400">Tauri v2 (Rust)</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Sidecar API:</span>
            <span
              className={
                sidecarStatus.includes("Online")
                  ? "text-emerald-400"
                  : "text-amber-400"
              }
            >
              {sidecarStatus}
            </span>
          </div>
        </div>
      </div>
    </main>
  );
}
