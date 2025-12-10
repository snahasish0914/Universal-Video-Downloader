import { NextResponse } from "next/server";
import { detectPlatformKey, type PlatformKey } from "@/lib/platform";

type ApiQuality = { id: string; label: string };
type ApiFormats = { video: string[]; audio: string[] };
type ApiMetadata = {
  platform: PlatformKey;
  pageUrl: string;
  title?: string;
  author?: string;
  thumbnail?: string;
  duration?: number; // seconds
  availableQualities: ApiQuality[];
  formats: ApiFormats;
  contentType?: string | null;
  contentLength?: number | null;
};

const DEFAULT_FORMATS: ApiFormats = {
  video: ["MP4", "WEBM"],
  audio: ["MP3", "M4A", "AAC"],
};

function qualitiesFor(platform: PlatformKey, isDirect: boolean, contentType?: string | null): ApiQuality[] {
  if (isDirect) {
    const isAudio = contentType?.startsWith("audio/");
    if (isAudio) {
      return [{ id: "audio", label: "Audio only" }];
    }
    return [
      { id: "best", label: "Auto (Best)" },
      { id: "1080p", label: "1080p (Full HD)" },
      { id: "720p", label: "720p (HD)" },
      { id: "480p", label: "480p (SD)" },
      { id: "360p", label: "360p" },
      { id: "audio", label: "Audio only" },
    ];
  }

  switch (platform) {
    case "youtube":
    case "vimeo":
      return [
        { id: "best", label: "Auto (Best)" },
        { id: "2160p", label: "2160p (4K)" },
        { id: "1440p", label: "1440p (QHD)" },
        { id: "1080p", label: "1080p (Full HD)" },
        { id: "720p", label: "720p (HD)" },
        { id: "480p", label: "480p (SD)" },
        { id: "360p", label: "360p" },
        { id: "audio", label: "Audio only" },
      ];
    case "instagram":
    case "tiktok":
    case "facebook":
    case "twitter":
    case "reddit":
      return [
        { id: "best", label: "Auto (Best)" },
        { id: "1080p", label: "1080p (Full HD)" },
        { id: "720p", label: "720p (HD)" },
        { id: "480p", label: "480p (SD)" },
        { id: "360p", label: "360p" },
        { id: "audio", label: "Audio only" },
      ];
    default:
      return [
        { id: "best", label: "Auto (Best)" },
        { id: "1080p", label: "1080p (Full HD)" },
        { id: "720p", label: "720p (HD)" },
        { id: "480p", label: "480p (SD)" },
        { id: "360p", label: "360p" },
        { id: "audio", label: "Audio only" },
      ];
  }
}

async function headForDirect(url: string): Promise<{ contentType: string | null; contentLength: number | null }> {
  try {
    const res = await fetch(url, { method: "HEAD" });
    const ctype = res.headers.get("content-type");
    const clen = res.headers.get("content-length");
    return {
      contentType: ctype,
      contentLength: clen ? Number(clen) : null,
    };
  } catch {
    return { contentType: null, contentLength: null };
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const target = searchParams.get("url");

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
  const isDirect = platform === "direct";

  // Attempt to gather metadata via noembed for many platforms
  let title: string | undefined;
  let author: string | undefined;
  let thumbnail: string | undefined;
  let duration: number | undefined;
  let contentType: string | null = null;
  let contentLength: number | null = null;

  if (isDirect) {
    const head = await headForDirect(target);
    contentType = head.contentType;
    contentLength = head.contentLength;
    // For direct links, we don't have title/thumbnail; leave undefined
  } else {
    try {
      const noembedUrl = `https://noembed.com/embed?url=${encodeURIComponent(target)}`;
      const res = await fetch(noembedUrl, { next: { revalidate: 3600 } });
      if (res.ok) {
        const data = (await res.json()) as {
          title?: string;
          author_name?: string;
          thumbnail_url?: string;
          duration?: number | string;
        };
        title = data.title;
        author = data.author_name;
        thumbnail = data.thumbnail_url;
        const d = data.duration;
        if (typeof d === "string") {
          const n = Number(d);
          if (!Number.isNaN(n)) duration = n;
        } else if (typeof d === "number") {
          duration = d;
        }
      }
    } catch {
      // ignore metadata errors
    }
  }

  const availableQualities = qualitiesFor(platform, isDirect, contentType);
  const body: ApiMetadata = {
    platform,
    pageUrl: target,
    title,
    author,
    thumbnail,
    duration,
    availableQualities,
    formats: DEFAULT_FORMATS,
    contentType,
    contentLength,
  };

  return NextResponse.json(body);
}
