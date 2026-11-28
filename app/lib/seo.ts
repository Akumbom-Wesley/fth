import { localizePath } from "~/i18n";

/**
 * Search-engine basics (Sprint 4): /robots.txt and /sitemap.xml. Private
 * pages (team area, sign-in, applicants' links) are kept out.
 */
export const PUBLIC_PAGES = ["/", "/episodes", "/guests", "/common-ground", "/about", "/privacy"];

const escapeXml = (s: string) =>
  s.replace(
    /[<>&'"]/g,
    (c) => `&${{ "<": "lt", ">": "gt", "&": "amp", "'": "apos", '"': "quot" }[c]};`,
  );

export function robots(origin: string) {
  return [
    "User-agent: *",
    "Disallow: /admin",
    "Disallow: /auth",
    "Disallow: /a/",
    "Disallow: /fr/a/",
    "Disallow: /r/",
    "Disallow: /fr/r/",
    "",
    `Sitemap: ${origin}/sitemap.xml`,
    "",
  ].join("\n");
}

export function sitemap(origin: string, paths: { path: string; lastmod?: string }[]) {
  const urls = paths.map(({ path, lastmod }) => {
    const en = `${origin}${localizePath(path, "en")}`;
    const fr = `${origin}${localizePath(path, "fr")}`;
    const alternates = `<xhtml:link rel="alternate" hreflang="en" href="${escapeXml(en)}"/><xhtml:link rel="alternate" hreflang="fr" href="${escapeXml(fr)}"/>`;
    const mod = lastmod ? `<lastmod>${lastmod}</lastmod>` : "";
    return [en, fr]
      .map((loc) => `<url><loc>${escapeXml(loc)}</loc>${mod}${alternates}</url>`)
      .join("");
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls.join("")}</urlset>\n`;
}
