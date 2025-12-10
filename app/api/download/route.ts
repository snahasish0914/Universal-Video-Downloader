import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function sanitizeFilename(name: string, fallback = "video") {
  const cleaned = name.replace(/[<>:"/\\|?*\x00-\x1F]/g, " ").trim();
  return cleaned.length > 0 ? cleaned : fallback;
}

function guessExtFromContentType(ct?: string | null): string {
  if (!ct) return "";
  if (ct.includes("mp4")) return ".mp4";
  if (ct.includes("webm")) return ".webm";
  if (ct.includes("x-matroska") || ct.includes("mkv")) return ".mkv";
  if (ct.includes("quicktime") || ct.includes("mov")) return ".mov";
  if (ct.startsWith("audio/")) {
    if (ct.includes("mpeg")) return ".mp3";
    if (ct.includes("aac")) return ".aac";
    if (ct.includes("m4a")) return ".m4a";
    if (ct.includes("wav")) return ".wav";
  }
  return "";
}

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      url?: string;
      filename?: string;
    };

    const target = body.url ?? "";
    if (!target) {
      return NextResponse.json({ error: "Missing url" }, { status: 400 });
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

    // Fetch the resource
    const upstream = await fetch(target, {
      method: "GET",
      // avoid caching on our side
      cache: "no-store",
      redirect: "follow",
    });

    if (!upstream.ok || !upstream.body) {
      return NextResponse.json(
        { error: `Unable to fetch resource (${upstream.status})` },
        { status: 502 }
      );
    }

    const ctype = upstream.headers.get("content-type");
    const clen = upstream.headers.get("content-length");

    // Only proxy likely media types to prevent saving HTML pages as files
    const mediaLike =
      !!ctype &&
      (ctype.startsWith("video/") ||
        ctype.startsWith("audio/") ||
        ctype === "application/octet-stream");

    if (!mediaLike) {
      return NextResponse.json(
        {
          error:
            "This link does not appear to be a direct media file. Support for page URLs will be added in the next steps.",
        },
        { status: 415 }
      );
    }

    // Build filename
    const urlPath = parsed.pathname.split("/").filter(Boolean);
    const urlName = urlPath[urlPath.length - 1] ?? "video";
    const baseProvided = body.filename
      ? sanitizeFilename(body.filename)
      : sanitizeFilename(decodeURIComponent(urlName));
    const extFromCT = guessExtFromContentType(ctype);
    const hasExt = /\.[a-z0-9]{2,4}$/i.test(baseProvided);
    const filename = hasExt ? baseProvided : baseProvided + extFromCT;

    const headers = new Headers();
    if (ctype) headers.set("Content-Type", ctype);
    if (clen) headers.set("Content-Length", clen);
    headers.set(
      "Content-Disposition",
      `attachment; filename="${filename || "download"}"`
    );
    headers.set("Cache-Control", "no-store");

    return new Response(upstream.body, {
      status: 200,
      headers,
    });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Unexpected error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
