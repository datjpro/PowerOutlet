import { Segment, WordTimestamp } from "@/types/pipeline";

const BASE_URL = process.env.NEXT_PUBLIC_SIDECAR_URL || "http://127.0.0.1:8000/api";
const WS_URL = process.env.NEXT_PUBLIC_SIDECAR_WS || "ws://127.0.0.1:8000/ws";

export interface ApiPreparePayload {
  video_path?: string;
  url?: string;
  output_dir?: string;
}

export interface ApiPrepareResponse {
  success: boolean;
  job_id: string;
  audio_path: string;
  video_path: string;
  duration: number;
  title?: string;
  width?: number;
  height?: number;
  fps?: number;
  message?: string;
}

export interface ApiTranscribePayload {
  audio_path: string;
  language?: string;
  model_size?: string;
}

export interface ApiTranscribeResponse {
  success: boolean;
  job_id: string;
  language: string;
  duration: number;
  segments: {
    id: number;
    start: number;
    end: number;
    text: string;
    words: WordTimestamp[];
  }[];
  message?: string;
}

export interface ProgressMessage {
  job_id: string;
  step: string;
  progress: number;
  message: string;
  status: "pending" | "processing" | "completed" | "failed";
  data?: Record<string, any>;
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  try {
    const res = await fetch(`${BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({ detail: res.statusText }));
      throw new Error(errorData.detail || `Lỗi từ máy chủ sidecar: ${res.status}`);
    }

    return await res.json();
  } catch (err: any) {
    console.error(`[API Error ${endpoint}]:`, err);
    throw new Error(err.message || "Không thể kết nối đến Python Sidecar");
  }
}

export const sidecarApi = {
  checkHealth: () => request<{ status: string; version: string }>("/health", { method: "GET" }),

  prepareMedia: (payload: ApiPreparePayload) =>
    request<ApiPrepareResponse>("/prepare", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  transcribeAudio: (payload: ApiTranscribePayload) =>
    request<ApiTranscribeResponse>("/transcribe", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  subscribeProgress: (
    onMessage: (msg: ProgressMessage) => void,
    onError?: (err: Event) => void
  ): (() => void) => {
    let ws: WebSocket | null = null;
    try {
      ws = new WebSocket(WS_URL);
      ws.onmessage = (event) => {
        try {
          const data: ProgressMessage = JSON.parse(event.data);
          onMessage(data);
        } catch (e) {
          console.error("[WebSocket Parse Error]", e);
        }
      };
      ws.onerror = (err) => {
        console.warn("[WebSocket Error]", err);
        if (onError) onError(err);
      };
    } catch (e) {
      console.error("[WebSocket Init Error]", e);
    }

    return () => {
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.close();
      }
    };
  },
};
