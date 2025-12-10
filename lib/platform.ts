export type PlatformKey =
  | "youtube"
  | "instagram"
  | "facebook"
  | "twitter"
  | "tiktok"
  | "vimeo"
  | "reddit"
  | "direct"
  | "unknown";

export function detectPlatformKey(input: string): PlatformKey {
  let parsed: URL | null = null;
  try {
    parsed = new URL(input);
  } catch {
    // ignore
  }

  const href = input.toLowerCase();
  const host = parsed?.hostname.toLowerCase() ?? "";

  const isDirect = /\.(mp4|webm|mkv|mov|m4v|avi|mp3|m4a|aac|wav)(\?.*)?$/.test(href);
  if (isDirect) return "direct";
  if (host.includes("youtu") || /youtu\.be/.test(href)) return "youtube";
  if (host.includes("instagram") || /instagr\.am/.test(href)) return "instagram";
  if (host.includes("facebook") || host === "fb.com" || host.includes("fb.watch") || host.includes("m.facebook"))
    return "facebook";
  if (host.includes("twitter") || host.includes("x.com")) return "twitter";
  if (host.includes("tiktok")) return "tiktok";
  if (host.includes("vimeo")) return "vimeo";
  if (host.includes("reddit") || host.includes("redd.it")) return "reddit";
  return "unknown";
}
