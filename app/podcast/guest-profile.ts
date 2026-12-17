/**
 * Guest profiles (Sprint 4 addition): page addresses and follow links.
 */
export function guestSlug(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/, "");
}

export type LinkKind =
  | "instagram"
  | "linkedin"
  | "x"
  | "facebook"
  | "tiktok"
  | "youtube"
  | "whatsapp"
  | "website";

/** What kind of link this is, from its address, for the icon. */
export function linkKind(url: string): LinkKind {
  let host = "";
  try {
    host = new URL(url).hostname.replace(/^www\.|^m\./, "");
  } catch {
    return "website";
  }
  if (host.endsWith("instagram.com")) return "instagram";
  if (host.endsWith("linkedin.com")) return "linkedin";
  if (host === "x.com" || host.endsWith("twitter.com")) return "x";
  if (host.endsWith("facebook.com") || host === "fb.com") return "facebook";
  if (host.endsWith("tiktok.com")) return "tiktok";
  if (host.endsWith("youtube.com") || host === "youtu.be") return "youtube";
  if (host === "wa.me" || host.endsWith("whatsapp.com")) return "whatsapp";
  return "website";
}

/**
 * A safe, full web address from what the team typed: "afriqcm.com" becomes
 * "https://afriqcm.com". Anything that isn't http(s) is refused.
 */
export function cleanUrl(input: string): string | null {
  const raw = input.trim();
  if (!raw) return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`;
  try {
    const url = new URL(withScheme);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (!url.hostname.includes(".")) return null;
    return url.toString();
  } catch {
    return null;
  }
}

/** A name for comparing: lower case, no accents, single spaces. */
export const nameKey = (name: string) =>
  name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
