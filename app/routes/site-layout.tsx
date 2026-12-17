import { data, Outlet } from "react-router";
import { AnnouncementBar } from "~/components/site/announcement-bar";
import { PreviewBanner } from "~/components/site/preview-banner";
import { SiteFooter } from "~/components/site/site-footer";
import { SiteHeader } from "~/components/site/site-header";
import { useT } from "~/i18n";
import { useReveal } from "~/lib/use-reveal";
import type { Route } from "./+types/site-layout";

/**
 * Wraps every public page. The optional ":lang" segment is only valid as
 * "fr"; anything else (for example "/en" or "/xyz") is a 404.
 */
export function loader({ params, request }: Route.LoaderArgs) {
  if (params.lang !== undefined && params.lang !== "fr") {
    throw data(null, { status: 404 });
  }
  // Used by pages for full addresses in share previews and the sitemap.
  return { origin: new URL(request.url).origin };
}

export default function SiteLayout() {
  const t = useT();
  useReveal();
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-surface focus:px-4 focus:py-2 focus:shadow"
      >
        {t("site.skipToContent")}
      </a>
      <PreviewBanner />
      <AnnouncementBar />
      <SiteHeader />
      <main id="main" className="flex flex-1 flex-col">
        <Outlet />
      </main>
      <SiteFooter />
    </div>
  );
}
