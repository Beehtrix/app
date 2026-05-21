import type { ChannelPlatform } from "@/generated/prisma/enums";

// Strip an optional leading "@" so callers can write either `@arjancodes` or
// `arjancodes` in the handle field.
function bareHandle(handle: string): string {
  return handle.trim().replace(/^@/, "");
}

/**
 * Derive the canonical channel URL from a platform + handle. Returns null when
 * the handle is empty or the platform is `other` (no known URL pattern — the
 * caller should let the user enter a URL manually in that case).
 */
export function buildChannelUrl(
  platform: ChannelPlatform,
  handle: string,
): string | null {
  const h = bareHandle(handle);
  if (!h) return null;
  switch (platform) {
    case "youtube":
      return `https://youtube.com/@${h}`;
    case "instagram":
      return `https://instagram.com/${h}`;
    case "tiktok":
      return `https://tiktok.com/@${h}`;
    case "twitter":
      return `https://x.com/${h}`;
    case "substack":
      return `https://${h}.substack.com`;
    case "linkedin":
      return `https://linkedin.com/in/${h}`;
    case "other":
      return null;
  }
}
