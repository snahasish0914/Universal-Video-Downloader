"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { detectPlatformKey, type PlatformKey } from "@/lib/platform";
import { createClient as createSbClient } from "@/lib/supabase/client";
import type { ExtractResponse, ExtractStream } from "@/lib/extractor/types";

type PlatformInfo = {
  key: PlatformKey;
  name: string;
  accent: string; // tailwind color class suffix (e.g., 'violet', 'rose')
  gradient: string; // tailwind gradient classes
  icon: React.ReactNode;
};

const PLATFORM_MAP: Record<PlatformKey, PlatformInfo> = {
  youtube: {
    key: "youtube",
    name: "YouTube",
    accent: "red",
    gradient: "from-red-500/20 via-rose-500/10 to-transparent",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="currentColor"
          d="M23.5 6.2a3.1 3.1 0 0 0-2.2-2.2C19.4 3.5 12 3.5 12 3.5s-7.4 0-9.3.5A3.1 3.1 0 0 0 .5 6.2 32.7 32.7 0 0 0 0 12a32.7 32.7 0 0 0 .5 5.8 3.1 3.1 0 0 0 2.2 2.2c1.9.5 9.3.5 9.3.5s7.4 0 9.3-.5a3.1 3.1 0 0 0 2.2-2.2A32.7 32.7 0 0 0 24 12a32.7 32.7 0 0 0-.5-5.8zM9.75 15.5v-7L16 12z"
        />
      </svg>
    ),
  },
  instagram: {
    key: "instagram",
    name: "Instagram",
    accent: "fuchsia",
    gradient: "from-fuchsia-500/20 via-pink-500/10 to-transparent",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="currentColor"
          d="M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5m0 2a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3V7a3 3 0 0 0-3-3zm5 3.5A5.5 5.5 0 1 1 6.5 13 5.5 5.5 0 0 1 12 7.5m0 2A3.5 3.5 0 1 0 15.5 13 3.5 3.5 0 0 0 12 9.5M18 6.3a1.2 1.2 0 1 1-1.2 1.2A1.2 1.2 0 0 1 18 6.3"
        />
      </svg>
    ),
  },
  facebook: {
    key: "facebook",
    name: "Facebook",
    accent: "blue",
    gradient: "from-blue-500/20 via-sky-500/10 to-transparent",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="currentColor"
          d="M13.5 9H16l.5-3h-3V4.2C13.5 3.4 14 3 15.2 3H17V0h-2.2C11.7 0 10 1.6 10 4.5V6H7v3h3v12h3.5z"
        />
      </svg>
    ),
  },
  twitter: {
    key: "twitter",
    name: "X / Twitter",
    accent: "neutral",
    gradient: "from-neutral-500/20 via-zinc-500/10 to-transparent",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="currentColor"
          d="M18.9 1H22l-7.7 8.8L23.5 23H16l-5.5-7L4 23H.9l8.3-9.5L.7 1H8l5 6.6zM16.8 21h1.9L7.3 3H5.4z"
        />
      </svg>
    ),
  },
  tiktok: {
    key: "tiktok",
    name: "TikTok",
    accent: "teal",
    gradient: "from-teal-500/20 via-cyan-500/10 to-transparent",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="currentColor"
          d="M21 8.1a8.1 8.1 0 0 1-5.1-1.8v8.2a6.5 6.5 0 1 1-6.5-6.5 6.7 6.7 0 0 1 1.4.2v3.7a3.1 3.1 0 0 0-1.4-.3 3 3 0 1 0 3 3V0h3.2a8.2 8.2 0 0 0 5.4 5.1z"
        />
      </svg>
    ),
  },
  vimeo: {
    key: "vimeo",
    name: "Vimeo",
    accent: "cyan",
    gradient: "from-cyan-500/20 via-sky-400/10 to-transparent",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="currentColor"
          d="M23.7 6.6c-.2 4-2.9 8.2-5.1 10.9-2.6 3-5 4.5-7.2 4.5-3.1 0-5.4-2.9-7.1-8.7l3.8-1.8c1 3.4 1.9 5.1 2.7 5.1.7 0 1.9-1.1 3.5-3.2 1.6-2.1 2.5-3.8 2.6-5.1.1-1.2-.4-1.8-1.5-1.8-.9 0-2 1.1-3.3 3.3L7 7.6C8.8 4.8 10.8 3.4 13 3.4c3.1 0 4.6 1.9 4.6 5.7"
        />
      </svg>
    ),
  },
  reddit: {
    key: "reddit",
    name: "Reddit",
    accent: "orange",
    gradient: "from-orange-500/20 via-amber-500/10 to-transparent",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="currentColor"
          d="M22 12.3c0-1-.8-1.9-1.9-1.9-.6 0-1.2.3-1.6.7-1.5-1-3.5-1.6-5.7-1.6l1-4.7 3.2.7a1.9 1.9 0 1 0 .2-1l-3.8-.8a.7.7 0 0 0-.8.5l-1.2 5.8c-2.2 0-4.2.7-5.7 1.6-.4-.4-1-.7-1.6-.7A1.9 1.9 0 0 0 2 12.3c0 .7.4 1.3 1 1.6v.2c0 2.9 4 5.2 9 5.2s9-2.3 9-5.2v-.2c.6-.3 1-1 1-1.6M8.8 14a1.4 1.4 0 1 1-1.4-1.4A1.4 1.4 0 0 1 8.8 14m7.8 0a1.4 1.4 0 1 1-1.4-1.4A1.4 1.4 0 0 1 16.6 14M12 18.6c-1.5 0-2.7-.5-3.4-1.3a.5.5 0 0 1 .7-.7c.6.6 1.6 1 2.7 1s2.1-.4 2.7-1a.5.5 0 0 1 .7.7c-.7.8-1.9 1.3-3.4 1.3"
        />
      </svg>
    ),
  },
  direct: {
    key: "direct",
    name: "Direct media",
    accent: "emerald",
    gradient: "from-emerald-500/20 via-green-500/10 to-transparent",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="currentColor"
          d="M10 16.5v-9l7 4.5zm11-9c0-2.2-1.8-4-4-4H7C4.8 3.5 3 5.3 3 7.5v9c0 2.2 1.8 4 4 4h10c2.2 0 4-1.8 4-4z"
        />
      </svg>
    ),
  },
  unknown: {
    key: "unknown",
    name: "Unknown source",
    accent: "zinc",
    gradient: "from-zinc-500/20 via-neutral-500/10 to-transparent",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="currentColor"
          d="M10.5 17h3v3h-3zm1.5-15A7.5 7.5 0 0 0 4.5 9h3a4.5 4.5 0 1 1 9 0c0 3-3 3.75-3 6h-3c0-3 3-3.75 3-6A4.5 4.5 0 0 0 12 2"
        />
      </svg>
    ),
  },
};

const DEFAULT_QUALITY_PRESETS = [
  { id: "best", label: "Auto (Best)" },
  { id: "2160p", label: "2160p (4K)" },
  { id: "1440p", label: "1440p (QHD)" },
  { id: "1080p", label: "1080p (Full HD)" },
  { id: "720p", label: "720p (HD)" },
  { id: "480p", label: "480p (SD)" },
  { id: "360p", label: "360p" },
  { id: "audio", label: "Audio only" },
] as const;

type QualityOption = { id: string; label: string };

const VIDEO_FORMATS = ["MP4", "WEBM"] as const;
const AUDIO_FORMATS = ["MP3", "M4A", "AAC"] as const;

const STORAGE_KEYS = {
  theme: "uvd-theme",
  history: "uvd-history",
} as const;

type HistoryItem = {
  id: string;
  url: string;
  platform: PlatformKey;
  quality: string;
  format: string;
  createdAt: number;
  title?: string;
};

type ApiMetadata = {
  platform: PlatformKey;
  pageUrl: string;
  title?: string;
  author?: string;
  thumbnail?: string;
  duration?: number;
  availableQualities: QualityOption[];
  formats: { video: string[]; audio: string[] };
  contentType?: string | null;
  contentLength?: number | null;
};

function formatDuration(totalSeconds?: number): string | null {
  if (!totalSeconds || totalSeconds <= 0) return null;
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = Math.floor(totalSeconds % 60);
  if (h > 0) return `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function formatBytes(n?: number | null): string {
  if (!n || n <= 0) return "—";
  const units = ["B", "KB", "MB", "GB", "TB"] as const;
  let i = 0;
  let val = n;
  while (val >= 1024 && i < units.length - 1) {
    val /= 1024;
    i++;
  }
  return `${val.toFixed(val >= 100 ? 0 : val >= 10 ? 1 : 2)} ${units[i]}`;
}

function suggestFileName(metadata: ApiMetadata | null, url: string): string {
  const title = metadata?.title;
  if (title) return title;
  try {
    const u = new URL(url);
    const parts = u.pathname.split("/").filter(Boolean);
    return decodeURIComponent(parts[parts.length - 1] || u.hostname);
  } catch {
    return "video";
  }
}

function getSupabaseSafeClient() {
  const hasUrl =
    typeof process !== "undefined" &&
    (process as any).env &&
    (process as any).env.NEXT_PUBLIC_SUPABASE_URL;
  const hasKey =
    typeof process !== "undefined" &&
    (process as any).env &&
    (process as any).env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!hasUrl || !hasKey) return null;
  try {
    return createSbClient();
  } catch {
    return null;
  }
}

export default function Home() {
  const [url, setUrl] = useState<string>("");
  const [quality, setQuality] = useState<string>("best");
  const [qualityOptions, setQualityOptions] = useState<QualityOption[]>(
    DEFAULT_QUALITY_PRESETS.map((q) => ({ id: q.id, label: q.label }))
  );
  const [format, setFormat] = useState<string>("MP4");
  const [accepted, setAccepted] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [status, setStatus] = useState<
    "idle" | "preparing" | "ready" | "downloading" | "done" | "error"
  >("idle");
  const [message, setMessage] = useState<string>("");
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [metaLoading, setMetaLoading] = useState<boolean>(false);
  const [metaError, setMetaError] = useState<string>("");
  const [metadata, setMetadata] = useState<ApiMetadata | null>(null);
  const [activeTab, setActiveTab] = useState<"quick" | "advanced">("quick");
  const [extractLoading, setExtractLoading] = useState<boolean>(false);
  const [extractError, setExtractError] = useState<string>("");
  const [streams, setStreams] = useState<ExtractStream[]>([]);
  const preparingRef = useRef<number | null>(null);
  const debounceRef = useRef<number | undefined>(undefined);
  const downloadAbortRef = useRef<AbortController | null>(null);

  const platformKey: PlatformKey = useMemo(() => detectPlatformKey(url.trim()), [url]);
  const platform = PLATFORM_MAP[platformKey];

  const isValidUrl = useMemo(() => {
    if (!url.trim()) return false;
    try {
      new URL(url.trim());
      return true;
    } catch {
      return false;
    }
  }, [url]);

  const isAudioOnly = quality === "audio";
  const allowedFormats = isAudioOnly ? AUDIO_FORMATS : VIDEO_FORMATS;
  useEffect(() => {
    if (!allowedFormats.includes(format as any)) {
      setFormat(allowedFormats[0]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAudioOnly]);

  // Theme boot + persist
  useEffect(() => {
    const saved = (localStorage.getItem(STORAGE_KEYS.theme) as "light" | "dark" | null) ?? null;
    const prefersDark =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: dark)").matches;
    const next = saved ?? (prefersDark ? "dark" : "light");
    setTheme(next);
    document.documentElement.classList.toggle("dark", next === "dark");
  }, []);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    localStorage.setItem(STORAGE_KEYS.theme, next);
    document.documentElement.classList.toggle("dark", next === "dark");
  };

  // History load
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.history);
      if (raw) {
        const parsed = JSON.parse(raw) as HistoryItem[];
        setHistory(parsed.slice(0, 8));
      }
    } catch {
      // ignore
    }
  }, []);

  const saveHistory = (item: HistoryItem) => {
    const next = [item, ...history].slice(0, 8);
    setHistory(next);
    try {
      localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) setUrl(text.trim());
    } catch {
      setMessage("Clipboard access denied. Please paste manually.");
      setStatus("error");
      window.setTimeout(() => setStatus("idle"), 2000);
    }
  };

  const canDownload = isValidUrl && accepted && status !== "downloading";

  const resetStatus = () => {
    setStatus("idle");
    setProgress(0);
    setMessage("");
    if (preparingRef.current) {
      window.clearInterval(preparingRef.current);
      preparingRef.current = null;
    }
    if (downloadAbortRef.current) {
      downloadAbortRef.current.abort();
      downloadAbortRef.current = null;
    }
  };

  // Fetch metadata when URL changes
  useEffect(() => {
    // Clear previous metadata and extraction on change
    setMetaError("");
    setMetadata(null);
    setQualityOptions(DEFAULT_QUALITY_PRESETS.map((q) => ({ id: q.id, label: q.label })));
    setProgress(0);
    setStatus("idle");
    setStreams([]);
    setExtractError("");
    setExtractLoading(false);
    setActiveTab("quick");

    if (!isValidUrl) {
      setMetaLoading(false);
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
      return;
    }

    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    setMetaLoading(true);
    const controller = new AbortController();

    debounceRef.current = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/metadata?url=${encodeURIComponent(url.trim())}`, {
          signal: controller.signal,
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err?.error || `Failed to load metadata (${res.status})`);
        }
        const data = (await res.json()) as ApiMetadata;
        setMetadata(data);
        // Update quality options from API
        const apiOptions = (data.availableQualities || []).filter(Boolean);
        if (apiOptions.length > 0) {
          setQualityOptions(apiOptions);
          const validIds = new Set(apiOptions.map((o) => o.id));
          if (!validIds.has(quality)) {
            const next = validIds.has("best") ? "best" : apiOptions[0].id;
            setQuality(next);
          }
        }
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : "Unable to fetch metadata";
        setMetaError(msg);
      } finally {
        setMetaLoading(false);
      }
    }, 400);

    return () => {
      controller.abort();
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, isValidUrl]);

  // Supabase helpers updated to match provided table shape
  const sbInsertDownload = async (record: {
    id: string;
    url: string;
    platform: string;
    quality: string;
    format: string;
    title?: string | null;
    content_length?: number | null;
  }) => {
    try {
      const sb = getSupabaseSafeClient();
      if (!sb) return;
      await (sb as any).from("downloads").insert({
        id: record.id,
        url: record.url,
        platform: record.platform,
        quality: record.quality,
        format: record.format,
        title: record.title ?? null,
        status: "started",
        progress: 0,
        content_length: record.content_length ?? null,
      });
    } catch {
      // ignore
    }
  };

  const sbUpdateProgress = async (
    id: string,
    progressPct: number,
    status?: string,
    error?: string | null
  ) => {
    try {
      const sb = getSupabaseSafeClient();
      if (!sb) return;
      await (sb as any)
        .from("downloads")
        .update({
          progress: Math.max(0, Math.min(100, Math.round(progressPct))),
          status: status ?? "downloading",
          error: error ?? null,
        })
        .eq("id", id);
    } catch {
      // ignore
    }
  };

  const startDirectDownload = async () => {
    if (!canDownload || !isValidUrl) return;
    setStatus("downloading");
    setMessage("");
    setProgress(0);

    const id = crypto.randomUUID();
    const expected = metadata?.contentLength ?? null;
    await sbInsertDownload({
      id,
      url: url.trim(),
      platform: platform.key,
      quality,
      format,
      title: metadata?.title ?? null,
      content_length: expected,
    });

    const ac = new AbortController();
    downloadAbortRef.current = ac;

    try {
      const filenameBase = suggestFileName(metadata, url);
      const res = await fetch("/api/download", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: url.trim(),
          filename: filenameBase,
        }),
        signal: ac.signal,
      });

      if (!res.ok || !res.body) {
        const err = await res.json().catch(() => ({} as any));
        throw new Error(err?.error || `Download failed (${res.status})`);
      }

      const total =
        Number(res.headers.get("Content-Length") || metadata?.contentLength || 0) || 0;

      const reader = res.body.getReader();
      const chunks: Uint8Array[] = [];
      let received = 0;
      let lastUpdate = Date.now();

      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          chunks.push(value);
          received += value.byteLength;
          const pct = total > 0 ? Math.min(100, Math.round((received / total) * 100)) : 0;
          setProgress(total > 0 ? pct : Math.min(99, progress + 1));
          const now = Date.now();
          if (now - lastUpdate > 300) {
            lastUpdate = now;
            // eslint-disable-next-line @typescript-eslint/no-floating-promises
            sbUpdateProgress(id, total > 0 ? (received / total) * 100 : 0, "downloading");
          }
        }
      }

      const blob = new Blob(chunks, { type: res.headers.get("Content-Type") || "application/octet-stream" });
      const cd = res.headers.get("Content-Disposition") || "";
      const match = /filename\*?=(?:UTF-8''|")?([^\";]+)/i.exec(cd);
      const filename = match ? decodeURIComponent(match[1]) : filenameBase;

      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(blobUrl);

      setProgress(100);
      setStatus("done");
      setMessage("Download completed.");
      await sbUpdateProgress(id, 100, "completed", null);

      const item: HistoryItem = {
        id,
        url: url.trim(),
        platform: platform.key,
        quality,
        format,
        createdAt: Date.now(),
        title: metadata?.title ?? undefined,
      };
      saveHistory(item);
    } catch (e: unknown) {
      const aborted =
        e instanceof DOMException && (e.name === "AbortError" || e.message.includes("aborted"));
      const msg = aborted ? "Download canceled." : (e instanceof Error ? e.message : "Unexpected error");
      setStatus("error");
      setMessage(msg);
      // eslint-disable-next-line @typescript-eslint/no-floating-promises
      sbUpdateProgress(id, 0, "error", msg);
    } finally {
      downloadAbortRef.current = null;
    }
  };

  const runAdvancedExtract = async () => {
    if (!isValidUrl) return;
    setExtractLoading(true);
    setExtractError("");
    setStreams([]);
    try {
      const res = await fetch(`/api/extract?url=${encodeURIComponent(url.trim())}`);
      const data = (await res.json().catch(() => ({}))) as ExtractResponse;
      // Treat non-configured extractor as a friendly info state (not a hard error)
      if (!res.ok) {
        if (res.status === 403 && data?.error) {
          // Private/login-gated case
          setExtractError(data.error);
        } else {
          setExtractError(data?.error || `Extractor error (${res.status})`);
        }
        setStreams(data.streams || []);
      } else {
        // Success (or friendly fallback 200 with error message)
        if (data.error && (data.streams ?? []).length === 0) {
          // No streams but configured error: show info, not error banner
          setExtractError(
            "Advanced extractor not enabled on server. Limited preview available; try Quick mode or configure the extractor."
          );
        }
        setStreams(data.streams || []);
      }
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Failed to analyze link.";
      setExtractError(msg);
      setStreams([]);
    } finally {
      setExtractLoading(false);
    }
  };

  const startStreamDownload = async (stream: ExtractStream) => {
    if (!accepted) {
      setMessage("Please confirm you have rights to download this content.");
      return;
    }
    setStatus("downloading");
    setMessage("");
    setProgress(0);

    const id = crypto.randomUUID();
    await sbInsertDownload({
      id,
      url: stream.url,
      platform: platform.key,
      quality: stream.qualityLabel || quality,
      format: stream.format?.toUpperCase?.() || format,
      title: metadata?.title ?? null,
      content_length: stream.size ?? null,
    });

    const ac = new AbortController();
    downloadAbortRef.current = ac;

    try {
      const filenameBase = suggestFileName(metadata, url);
      const res = await fetch("/api/download", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: stream.url,
          filename: `${filenameBase}`,
        }),
        signal: ac.signal,
      });

      if (!res.ok || !res.body) {
        const err = await res.json().catch(() => ({} as any));
        throw new Error(err?.error || `Download failed (${res.status})`);
      }

      const total = Number(res.headers.get("Content-Length") || stream.size || 0) || 0;
      const reader = res.body.getReader();
      const chunks: Uint8Array[] = [];
      let received = 0;
      let lastUpdate = Date.now();

      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          chunks.push(value);
          received += value.byteLength;
          const pct = total > 0 ? Math.min(100, Math.round((received / total) * 100)) : 0;
          setProgress(total > 0 ? pct : Math.min(99, progress + 1));
          const now = Date.now();
          if (now - lastUpdate > 300) {
            lastUpdate = now;
            // eslint-disable-next-line @typescript-eslint/no-floating-promises
            sbUpdateProgress(id, total > 0 ? (received / total) * 100 : 0, "downloading");
          }
        }
      }

      const blob = new Blob(chunks, { type: res.headers.get("Content-Type") || "application/octet-stream" });
      const cd = res.headers.get("Content-Disposition") || "";
      const match = /filename\*?=(?:UTF-8''|")?([^\";]+)/i.exec(cd);
      let filename = match ? decodeURIComponent(match[1]) : filenameBase;
      if (stream.format && !filename.toLowerCase().endsWith(`.${stream.format.toLowerCase()}`)) {
        filename += `.${stream.format.toLowerCase()}`;
      }

      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(blobUrl);

      setProgress(100);
      setStatus("done");
      setMessage("Download completed.");
      await sbUpdateProgress(id, 100, "completed", null);

      const item: HistoryItem = {
        id,
        url: url.trim(),
        platform: platform.key,
        quality: stream.qualityLabel || quality,
        format: stream.format?.toUpperCase?.() || format,
        createdAt: Date.now(),
        title: metadata?.title ?? undefined,
      };
      saveHistory(item);
    } catch (e: unknown) {
      const aborted =
        e instanceof DOMException && (e.name === "AbortError" || e.message.includes("aborted"));
      const msg = aborted ? "Download canceled." : (e instanceof Error ? e.message : "Unexpected error");
      setStatus("error");
      setMessage(msg);
      // eslint-disable-next-line @typescript-eslint/no-floating-promises
      sbUpdateProgress(id, 0, "error", msg);
    } finally {
      downloadAbortRef.current = null;
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Decorative background */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-32 -left-24 h-80 w-80 rounded-full blur-3xl opacity-40 dark:opacity-30 bg-gradient-to-br from-violet-500/30 via-fuchsia-500/20 to-rose-500/20" />
        <div className="absolute -bottom-32 -right-24 h-80 w-80 rounded-full blur-3xl opacity-40 dark:opacity-30 bg-gradient-to-tr from-emerald-500/30 via-cyan-500/20 to-sky-500/20" />
      </div>

      <header className="sticky top-0 z-10 backdrop-blur supports-[backdrop-filter]:bg-white/50 dark:supports-[backdrop-filter]:bg-neutral-900/40 border-b border-neutral-200/60 dark:border-neutral-800">
        <div className="mx-auto max-w-6xl px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center text-white shadow-sm">
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M10 16.5v-9l7 4.5zM3 7.5C3 5.3 4.8 3.5 7 3.5h10c2.2 0 4 1.8 4 4v9c0 2.2-1.8 4-4 4H7c-2.2 0-4-1.8-4-4z"
                />
              </svg>
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight">Universal Video Downloader</h1>
              <p className="text-xs text-neutral-600 dark:text-neutral-400">
                Paste a link. Pick quality. Download in seconds.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white/70 dark:bg-neutral-900/70 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition"
            >
              {theme === "dark" ? (
                <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M12 3a9 9 0 1 0 9 9a7 7 0 0 1-9-9z"
                  />
                </svg>
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M6.76 4.84l-1.8-1.79L3.17 4.84l1.79 1.79zM1 13h3v-2H1zm10 10h2v-3h-2zM19.07 4.84l-1.41-1.41l-1.79 1.79l1.41 1.41zM20 11v2h3v-2zM6.76 19.16l-1.79 1.79l1.41 1.41l1.79-1.79zM16.24 19.16l1.79 1.79l1.41-1.41l-1.79-1.79zM12 7a5 5 0 1 0 5 5a5 5 0 0 0-5-5z"
                  />
                </svg>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10 md:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-8">
          {/* Left: Controls */}
          <section className="rounded-2xl border border-neutral-200/70 dark:border-neutral-800 bg-white/80 dark:bg-neutral-900/60 backdrop-blur p-5 md:p-6 shadow-sm">
            <div className="flex flex-col gap-5">
              <div>
                <label
                  htmlFor="videoUrl"
                  className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2"
                >
                  Video URL
                </label>
                <div className="flex items-stretch gap-2">
                  <div className="relative flex-1">
                    <input
                      id="videoUrl"
                      value={url}
                      onChange={(e) => {
                        setUrl(e.target.value);
                        resetStatus();
                      }}
                      placeholder="Paste a link from Instagram, Facebook, X/Twitter, YouTube, TikTok, Vimeo, Reddit..."
                      className={`w-full h-12 rounded-xl border bg-white dark:bg-neutral-950/80 focus:outline-none focus:ring-2 px-4 pr-11 transition placeholder:text-neutral-400
                        ${
                          url.length === 0
                            ? "border-neutral-200 dark:border-neutral-800 focus:border-violet-500 focus:ring-violet-400/40"
                            : isValidUrl
                            ? "border-emerald-300 dark:border-emerald-800/60 focus:ring-emerald-400/40"
                            : "border-rose-300 dark:border-rose-800/60 focus:ring-rose-400/40"
                        }`}
                      inputMode="url"
                      autoCapitalize="off"
                      autoCorrect="off"
                      autoComplete="off"
                      aria-invalid={url.length > 0 && !isValidUrl}
                    />
                    {url && (
                      <button
                        onClick={() => setUrl("")}
                        aria-label="Clear"
                        className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 inline-flex items-center justify-center text-neutral-500"
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                          <path
                            fill="currentColor"
                            d="M18.3 5.7L12 12l6.3 6.3l-1.4 1.4L10.6 13.4L4.3 19.7l-1.4-1.4L9.2 12L2.9 5.7L4.3 4.3l6.3 6.3l6.3-6.3z"
                          />
                        </svg>
                      </button>
                    )}
                  </div>
                  <button
                    onClick={handlePaste}
                    type="button"
                    className="h-12 px-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition inline-flex items-center gap-2"
                    title="Paste from clipboard"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="currentColor"
                        d="M16 2H8a2 2 0 0 0-2 2H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h8l6-6V4a2 2 0 0 0-2-2m-4 13v5H4V6h2v2h8V6h2v7z"
                      />
                    </svg>
                    Paste
                  </button>
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border bg-gradient-to-r ${platform.gradient} border-neutral-200/60 dark:border-neutral-800`}
                    >
                      <span className={`text-${platform.accent}-600 dark:text-${platform.accent}-400`}>
                        {platform.icon}
                      </span>
                      <span className="text-neutral-700 dark:text-neutral-300">{platform.name}</span>
                    </span>
                    {url && !isValidUrl && (
                      <span className="text-xs text-rose-600 dark:text-rose-400">
                        Invalid URL. Include http(s)://
                      </span>
                    )}
                    {metaLoading && isValidUrl && (
                      <span className="text-xs text-neutral-500">Fetching info…</span>
                    )}
                    {metaError && (
                      <span className="text-xs text-rose-600 dark:text-rose-400 truncate max-w-[260px]">
                        {metaError}
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-neutral-500">
                    Supported: IG, FB, X/Twitter, YouTube, TikTok, Vimeo, Reddit, direct links
                  </span>
                </div>
              </div>

              {/* Tabs: Quick vs Advanced */}
              <div className="flex gap-2">
                <button
                  onClick={() => setActiveTab("quick")}
                  className={[
                    "px-3 py-2 rounded-lg text-sm border transition",
                    activeTab === "quick"
                      ? "bg-violet-600 text-white border-violet-600"
                      : "bg-white dark:bg-neutral-950 border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800",
                  ].join(" ")}
                >
                  Quick
                </button>
                <button
                  onClick={() => setActiveTab("advanced")}
                  className={[
                    "px-3 py-2 rounded-lg text-sm border transition",
                    activeTab === "advanced"
                      ? "bg-violet-600 text-white border-violet-600"
                      : "bg-white dark:bg-neutral-950 border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800",
                  ].join(" ")}
                >
                  Advanced
                </button>
              </div>

              {/* Quality and format selectors */}
              <div>
                <span className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                  Quality
                </span>
                <div className="flex flex-wrap gap-2">
                  {qualityOptions.map((q) => {
                    const active = q.id === quality;
                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => setQuality(q.id)}
                        className={[
                          "px-3 py-2 rounded-lg text-sm border transition",
                          active
                            ? "bg-violet-600 text-white border-violet-600 shadow-sm"
                            : "bg-white dark:bg-neutral-950 border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800",
                        ].join(" ")}
                        aria-pressed={active}
                      >
                        {q.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                    Format
                  </label>
                  <div className="flex items-center gap-2">
                    {(isAudioOnly ? AUDIO_FORMATS : VIDEO_FORMATS).map((fmt) => {
                      const active = fmt === format;
                      return (
                        <button
                          key={fmt}
                          type="button"
                          onClick={() => setFormat(fmt)}
                          className={[
                            "px-3 py-2 rounded-lg text-sm border transition",
                            active
                              ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 border-neutral-900 dark:border-white"
                              : "bg-white dark:bg-neutral-950 border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800",
                          ].join(" ")}
                          aria-pressed={active}
                        >
                          {fmt}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="sm:col-span-1">
                  <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                    Size (est.)
                  </label>
                  <div className="h-10 rounded-lg border border-dashed border-neutral-200 dark:border-neutral-800 px-3 flex items-center text-sm text-neutral-500">
                    {formatBytes(metadata?.contentLength ?? null)}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2">
                <input
                  id="rights"
                  type="checkbox"
                  checked={accepted}
                  onChange={(e) => setAccepted(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-violet-600"
                />
                <label htmlFor="rights" className="text-sm text-neutral-700 dark:text-neutral-300">
                  I confirm I own or have permission to download this content in accordance with the
                  platform's Terms and applicable laws.
                </label>
              </div>

              {/* Actions */}
              {activeTab === "quick" ? (
                <div className="flex items-center gap-2 pt-1">
                  <button
                    disabled={!canDownload}
                    onClick={startDirectDownload}
                    className={[
                      "inline-flex items-center justify-center h-12 px-5 rounded-xl font-medium transition shadow-sm",
                      canDownload
                        ? "bg-gradient-to-r from-violet-600 to-indigo-600 text-white hover:from-violet-500 hover:to-indigo-500"
                        : "bg-neutral-200/80 dark:bg-neutral-800/60 text-neutral-500 cursor-not-allowed",
                    ].join(" ")}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" className="mr-2" aria-hidden="true">
                      <path
                        fill="currentColor"
                        d="M12 16l4-4h-3V4h-2v8H8zm-7 4h14v-2H5z"
                      />
                    </svg>
                    {status === "downloading" ? "Downloading..." : "Download"}
                  </button>
                  {status === "downloading" && (
                    <button
                      onClick={() => {
                        downloadAbortRef.current?.abort();
                      }}
                      className="h-12 px-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition"
                    >
                      Cancel
                    </button>
                  )}
                  {status !== "idle" && status !== "downloading" && (
                    <button
                      onClick={resetStatus}
                      className="h-12 px-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition"
                    >
                      Reset
                    </button>
                  )}
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={runAdvancedExtract}
                      disabled={!isValidUrl || extractLoading}
                      className={[
                        "inline-flex items-center justify-center h-12 px-5 rounded-xl font-medium transition shadow-sm",
                        isValidUrl && !extractLoading
                          ? "bg-gradient-to-r from-violet-600 to-indigo-600 text-white hover:from-violet-500 hover:to-indigo-500"
                          : "bg-neutral-200/80 dark:bg-neutral-800/60 text-neutral-500 cursor-not-allowed",
                      ].join(" ")}
                    >
                      {extractLoading ? "Analyzing…" : "Analyze & Show Options"}
                    </button>
                    {extractError && (
                      <span className="text-xs text-rose-600 dark:text-rose-400">{extractError}</span>
                    )}
                  </div>

                  {/* Streams list */}
                  {streams.length > 0 && (
                    <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 overflow-hidden">
                      <div className="bg-neutral-50 dark:bg-neutral-900/60 px-3 py-2 text-xs text-neutral-600 dark:text-neutral-400">
                        Available downloads (video and audio)
                      </div>
                      <ul className="divide-y divide-neutral-200 dark:divide-neutral-800">
                        {streams.map((s, idx) => {
                          const isAudio = s.isAudioOnly || (!s.hasVideo && s.hasAudio);
                          const label = [
                            s.qualityLabel ? s.qualityLabel.toUpperCase() : isAudio ? "AUDIO" : "UNKNOWN",
                            s.format?.toUpperCase?.() || "—",
                          ]
                            .filter(Boolean)
                            .join(" · ");
                          return (
                            <li key={`${s.url}-${idx}`} className="px-3 py-2 flex items-center justify-between gap-3">
                              <div className="min-w-0">
                                <p className="text-sm font-medium truncate">{label}</p>
                                <p className="text-xs text-neutral-500 truncate">
                                  {s.codec ? `${s.codec} · ` : ""}
                                  {formatBytes(s.size ?? null)}
                                </p>
                              </div>
                              <div className="shrink-0 flex items-center gap-2">
                                <button
                                  onClick={() => startStreamDownload(s)}
                                  disabled={!accepted}
                                  className={[
                                    "text-xs px-3 py-1.5 rounded-lg border transition",
                                    accepted
                                      ? "border-emerald-300 text-emerald-700 dark:text-emerald-300 dark:border-emerald-700 hover:bg-emerald-50/60 dark:hover:bg-emerald-900/20"
                                      : "border-neutral-200 dark:border-neutral-800 text-neutral-500 cursor-not-allowed",
                                  ].join(" ")}
                                >
                                  {isAudio ? "Download audio" : "Download"}
                                </button>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}

                  {!extractLoading && streams.length === 0 && !extractError && (
                    <div className="text-sm text-neutral-600 dark:text-neutral-400">
                      Click "Analyze & Show Options" to fetch multi-quality and audio-only sources where permitted.
                    </div>
                  )}

                  <p className="text-xs text-neutral-500">
                    Note: Private or login-required content is not accessible. We do not bypass DRM or access controls.
                  </p>
                </div>
              )}

              {/* Progress and messages */}
              {(status === "downloading" || status === "error" || status === "done") && (
                <div className="mt-2">
                  <div className="h-2 w-full bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 transition-all"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  {message && (
                    <p
                      className={[
                        "mt-2 text-sm",
                        status === "error"
                          ? "text-rose-600 dark:text-rose-400"
                          : "text-neutral-600 dark:text-neutral-400",
                      ].join(" ")}
                    >
                      {message}
                    </p>
                  )}
                </div>
              )}
            </div>
          </section>

          {/* Right: Preview + History */}
          <section className="rounded-2xl border border-neutral-200/70 dark:border-neutral-800 bg-white/80 dark:bg-neutral-900/60 backdrop-blur p-5 md:p-6 shadow-sm">
            <div className="flex flex-col gap-5">
              <div>
                <h2 className="text-base font-semibold mb-3">Preview</h2>
                <div className="aspect-video rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-100 dark:bg-neutral-800 overflow-hidden relative">
                  {/* Thumbnail */}
                  {metadata?.thumbnail ? (
                    <Image
                      src={metadata.thumbnail}
                      alt={metadata.title ?? "Video thumbnail"}
                      fill
                      className="object-cover"
                      sizes="(max-width: 1024px) 100vw, 50vw"
                      priority
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div
                        className={`h-12 w-12 rounded-2xl bg-${platform.accent}-600/90 text-white flex items-center justify-center shadow`}
                      >
                        {platform.icon}
                      </div>
                    </div>
                  )}

                  {/* Overlay gradient */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent pointer-events-none" />

                  {/* Top-left platform badge */}
                  <div className="absolute top-3 left-3">
                    <span className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full bg-white/90 dark:bg-neutral-900/80 border border-neutral-200 dark:border-neutral-800">
                      <span className={`text-${platform.accent}-600 dark:text-${platform.accent}-400`}>
                        {platform.icon}
                      </span>
                      <span className="text-neutral-800 dark:text-neutral-200">{platform.name}</span>
                    </span>
                  </div>

                  {/* Bottom info */}
                  <div className="absolute bottom-0 left-0 right-0 p-3 md:p-4">
                    <div className="flex items-end justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-white text-sm md:text-base font-medium truncate">
                          {metadata?.title ??
                            (isValidUrl ? "Metadata will appear here…" : "Enter a valid link to see a preview.")}
                        </p>
                        <p className="text-white/80 text-xs truncate">
                          {(() => {
                            try {
                              const u = new URL(url || metadata?.pageUrl || "");
                              return `${u.hostname}${u.pathname}`;
                            } catch {
                              return metadata?.pageUrl ?? "";
                            }
                          })()}
                        </p>
                      </div>
                      <div className="shrink-0">
                        {formatDuration(metadata?.duration) && (
                          <span className="inline-flex items-center px-2 py-1 rounded-md bg-black/60 text-white text-xs">
                            {formatDuration(metadata?.duration)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Loading indicator */}
                  {metaLoading && (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="h-9 w-9 rounded-full border-2 border-white/40 border-t-white/90 animate-spin" />
                    </div>
                  )}
                </div>
                {metaError && (
                  <p className="mt-2 text-xs text-rose-600 dark:text-rose-400">
                    Preview may be limited for this link: {metaError}
                  </p>
                )}
              </div>

              <div>
                <h3 className="text-base font-semibold mb-2">Recent</h3>
                {history.length === 0 ? (
                  <p className="text-sm text-neutral-600 dark:text-neutral-400">
                    Your recent downloads will appear here.
                  </p>
                ) : (
                  <ul className="divide-y divide-neutral-200/70 dark:divide-neutral-800 rounded-xl border border-neutral-200/70 dark:border-neutral-800 overflow-hidden">
                    {history.map((item) => {
                      const info = PLATFORM_MAP[item.platform];
                      return (
                        <li
                          key={item.id}
                          className="bg-white/60 dark:bg-neutral-950/40 hover:bg-neutral-50/80 dark:hover:bg-neutral-900/60 transition"
                        >
                          <div className="p-3 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <div
                                className={`h-9 w-9 rounded-lg bg-${info.accent}-600/90 text-white flex items-center justify-center`}
                              >
                                {info.icon}
                              </div>
                              <div className="min-w-0">
                                <p className="text-sm font-medium truncate">
                                  {item.title ?? new URL(item.url).hostname}
                                </p>
                                <p className="text-xs text-neutral-500 truncate">
                                  {item.quality.toUpperCase()} · {item.format} ·{" "}
                                  {new URL(item.url).pathname}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <a
                                href={item.url}
                                target="_blank"
                                rel="noreferrer"
                                className="text-xs px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800"
                                title={item.url}
                              >
                                Open link
                              </a>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <div className="rounded-xl border border-neutral-200/70 dark:border-neutral-800 p-4 text-xs text-neutral-600 dark:text-neutral-400">
                Advanced mode fetches multiple qualities and audio-only sources where permitted. We do not
                bypass private accounts, paywalls, or DRM.
              </div>
            </div>
          </section>
        </div>

        <section className="mt-8 md:mt-10">
          <div className="rounded-2xl border border-neutral-200/70 dark:border-neutral-800 bg-white/80 dark:bg-neutral-900/60 backdrop-blur p-5 md:p-6">
            <h3 className="text-base font-semibold mb-2">How it works</h3>
            <ol className="list-decimal pl-5 text-sm text-neutral-700 dark:text-neutral-300 space-y-1.5">
              <li>Paste a public video link from a supported platform.</li>
              <li>We fetch title, thumbnail and duration to preview your video.</li>
              <li>Quick tab downloads direct media links. Advanced tab discovers multiple qualities and audio-only when available.</li>
            </ol>
            <p className="mt-3 text-xs text-neutral-500">
              Private or login-required content is not downloadable through this tool. Ensure you have the
              legal right to download before proceeding.
            </p>
          </div>
        </section>
      </main>

      <footer className="mx-auto max-w-6xl px-4 py-6 text-center text-xs text-neutral-500">
        © {new Date().getFullYear()} Universal Video Downloader. For personal, lawful use only.
      </footer>
    </div>
  );
}
