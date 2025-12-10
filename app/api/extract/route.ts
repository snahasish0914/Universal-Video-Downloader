import { NextResponse } from "next/server";
import type { ExtractResponse, ExtractStream } from "@/lib/extractor/types";
import { detectPlatformKey, type PlatformKey } from "@/lib/platform";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type NormalizedResponse = {
  title?: string;
  duration?: number;
  thumbnail?: string;
  author?: string;
  platform?: PlatformKey | string;
  streams: ExtractStream[];
  requiresAuth?: boolean;
  error?: string;
};

function normalizeStreams(input: unknown): ExtractStream[] {
  if (!Array.isArray(input)) return [];
  return input
    .map((s: any): ExtractStream | null => {
      if (!s || typeof s.url !== "string") return null;
      const size =
        typeof s.size === "number"
          ? s.size
          : typeof s.contentLength === "number"
            ? s.contentLength
            : null;
      const format =
        typeof s.format === "string"
          ? s.format
          : typeof s.container === "string"
            ? s.container
            : "";
      return {
        url: s.url,
        qualityLabel: s.qualityLabel || s.quality || s.resolution || undefined,
        format,
        isAudioOnly: Boolean(s.isAudioOnly || (!s.hasVideo && s.hasAudio)),
        hasAudio: s.hasAudio ?? true,
        hasVideo: s.hasVideo ?? true,
        codec: s.codec || s.codecs || undefined,
        size,
      };
    })
    .filter(Boolean) as ExtractStream[];
}

function normalizeResponse(data: any, platform: PlatformKey | string): NormalizedResponse {
  const title = data?.title;
  const duration = typeof data?.duration === "number" ? data.duration : undefined;
  const thumbnail = data?.thumbnail || data?.thumbnail_url || undefined;
  const author = data?.author || data?.author_name || undefined;
  const requiresAuth =
    Boolean(data?.requiresAuth) ||
    /private|login required|authorization|forbidden/i.test(String(data?.error || ""));
  const streams = normalizeStreams(data?.streams || data?.formats || []);
  const error = data?.error ? String(data.error) : undefined;

  return {
    title,
    duration,
    thumbnail,
    author,
    platform,
    streams,
    requiresAuth,
    error,
  };
}

export async function GET(req: Request) {
  const urlObj = new URL(req.url);
  const target = urlObj.searchParams.get("url");

  if (!target) {
    return NextResponse.json({ error: "Missing url parameter" }, { status: 400 });
  }

  let parsed: URL;
  try {
    parsed = new URL(target);
    if (!/^https?:$/.test(parsed.protocol)) {
      return NextResponse.json({ error: "Only http(s) URLs are supported" }, { status: 400 });
    }
  } catch {
    return NextResponse.json({ error: "Invalid URL" }, { status: 400 });
  }

  const platform = detectPlatformKey(target);

  const endpoint = process.env.EXTRACTOR_ENDPOINT;
  const token = process.env.EXTRACTOR_TOKEN;

  if (!endpoint || !token) {
    // Graceful fallback: keep the API success to avoid alarming error banners in UI.
    const friendly: ExtractResponse = {
      title: undefined,
      duration: undefined,
      thumbnail: undefined,
      author: undefined,
      platform,
      streams: [],
      requiresAuth: false,
      error:
        "Advanced extraction is not enabled. Set EXTRACTOR_ENDPOINT and EXTRACTOR_TOKEN on the server to unlock multi-quality streams, format conversion, and audio-only extraction.",
    };
    return NextResponse.json<ExtractResponse>(friendly, { status: 200 });
  }

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ url: target }),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      const isAuth =
        res.status === 401 ||
        res.status === 403 ||
        /private|login required|authorization|forbidden/i.test(text);
      const normalized: NormalizedResponse = {
        title: undefined,
        duration: undefined,
        thumbnail: undefined,
        author: undefined,
        platform,
        streams: [],
        requiresAuth: isAuth,
        error:
          isAuth
            ? "This content is private or requires login. We do not bypass access controls."
            : `Extractor error (${res.status})`,
      };
      return NextResponse.json<ExtractResponse>(normalized, { status: isAuth ? 403 : 502 });
    }

    const raw = await res.json().catch(() => ({}));
    const normalized = normalizeResponse(raw, platform);

    if (normalized.requiresAuth) {
      return NextResponse.json<ExtractResponse>(
        {
          ...normalized,
          error: "This content is private or requires login. We do not bypass access controls.",
        },
        { status: 403 }
      );
    }

    return NextResponse.json<ExtractResponse>(normalized);
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Unexpected extractor error";
    return NextResponse.json<ExtractResponse>(
      {
        title: undefined,
        duration: undefined,
        thumbnail: undefined,
        author: undefined,
        platform,
        streams: [],
        requiresAuth: false,
        error: msg,
      },
      { status: 500 }
    );
  }
}
