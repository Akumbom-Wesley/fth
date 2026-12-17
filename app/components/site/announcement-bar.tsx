import { ArrowRight } from "lucide-react";
import { useSiteSettings } from "~/content/use-settings";
import { useLocale } from "~/i18n";

/** The optional strip above every public page, set in the Website CMS. */
export function AnnouncementBar() {
  const { announcement: a } = useSiteSettings();
  const locale = useLocale();
  const text = (locale === "fr" ? a.textFr || a.textEn : a.textEn || a.textFr).trim();
  if (!a.enabled || !text) return null;
  const inner = (
    <>
      <span>{text}</span>
      {a.link && <ArrowRight className="size-4 shrink-0" aria-hidden="true" />}
    </>
  );
  const className =
    "flex min-h-10 items-center justify-center gap-2 bg-brand px-4 py-2 text-center text-sm font-semibold text-white";
  return a.link ? (
    <a href={a.link} className={`${className} hover:bg-brand-hover`}>
      {inner}
    </a>
  ) : (
    <p className={className}>{inner}</p>
  );
}
