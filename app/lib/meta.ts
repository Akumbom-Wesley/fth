import { getTranslator, localeFromPath, localizePath, type MessageKey } from "~/i18n";

/** Title, description and EN/FR alternate links for a public page. */
export function pageMeta(
  pathname: string,
  title: MessageKey,
  description?: MessageKey,
  { noindex = false }: { noindex?: boolean } = {},
) {
  const t = getTranslator(localeFromPath(pathname));
  return [
    { title: t(title) },
    ...(description ? [{ name: "description", content: t(description) }] : []),
    ...(noindex
      ? [{ name: "robots", content: "noindex, nofollow" }]
      : [
          { tagName: "link", rel: "alternate", hrefLang: "en", href: localizePath(pathname, "en") },
          { tagName: "link", rel: "alternate", hrefLang: "fr", href: localizePath(pathname, "fr") },
        ]),
  ];
}
