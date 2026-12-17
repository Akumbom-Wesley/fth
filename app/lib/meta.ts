import { imageUrl } from "~/content/settings";
import {
  getTranslator,
  localeFromPath,
  localizePath,
  type MessageKey,
  type TextOverrides,
} from "~/i18n";

type Match = { id: string; data?: unknown } | undefined;

/** The site's address (https://...), provided by the public layout's loader. */
export function siteOrigin(matches: readonly Match[]): string {
  const layout = matches.find((m) => m?.id === "routes/site-layout");
  const origin = (layout?.data as { origin?: string } | undefined)?.origin;
  return origin ?? "";
}

/** The texts the team has edited, from the root loader. */
export function siteTexts(matches: readonly Match[]): TextOverrides | undefined {
  const root = matches.find((m) => m?.id === "root");
  return (root?.data as { texts?: TextOverrides } | undefined)?.texts;
}

/** Address and edited texts together, for pageMeta's options. */
export const siteBits = (matches: readonly Match[]) => {
  const origin = siteOrigin(matches);
  const root = matches.find((m) => m?.id === "root");
  const share = (root?.data as { settings?: { shareImage?: string | null } } | undefined)?.settings
    ?.shareImage;
  return {
    origin,
    texts: siteTexts(matches),
    ...(share ? { image: `${origin}${imageUrl(share)}` } : {}),
  };
};

/**
 * Title, description, EN/FR alternate links and share previews (WhatsApp,
 * Facebook, LinkedIn read the og: tags) for a public page.
 */
export function pageMeta(
  pathname: string,
  title: MessageKey | { text: string },
  description?: MessageKey | { text: string },
  opts: {
    noindex?: boolean;
    origin?: string;
    image?: string;
    type?: "website" | "video.episode";
    texts?: TextOverrides;
  } = {},
) {
  const locale = localeFromPath(pathname);
  const t = getTranslator(locale, opts.texts);
  const say = (v: MessageKey | { text: string }) => (typeof v === "string" ? t(v) : v.text);
  const titleText = say(title);
  const descText = description ? say(description) : undefined;

  if (opts.noindex) {
    return [{ title: titleText }, { name: "robots", content: "noindex, nofollow" }];
  }
  const origin = opts.origin ?? "";
  const image = opts.image ?? `${origin}/brand/fth-logo.png`;
  return [
    { title: titleText },
    ...(descText ? [{ name: "description", content: descText }] : []),
    { tagName: "link", rel: "canonical", href: `${origin}${pathname}` },
    {
      tagName: "link",
      rel: "alternate",
      hrefLang: "en",
      href: `${origin}${localizePath(pathname, "en")}`,
    },
    {
      tagName: "link",
      rel: "alternate",
      hrefLang: "fr",
      href: `${origin}${localizePath(pathname, "fr")}`,
    },
    { property: "og:site_name", content: "Further Than Here" },
    { property: "og:type", content: opts.type ?? "website" },
    { property: "og:title", content: titleText },
    ...(descText ? [{ property: "og:description", content: descText }] : []),
    { property: "og:url", content: `${origin}${pathname}` },
    { property: "og:image", content: image },
    { property: "og:locale", content: locale === "fr" ? "fr_FR" : "en_GB" },
    { name: "twitter:card", content: "summary_large_image" },
  ];
}
