import {
  isRouteErrorResponse,
  Link,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  useLocation,
  useRouteLoaderData,
} from "react-router";

import type { Route } from "./+types/root";
import "./app.css";
import { LoadingBar } from "~/components/site/loading-bar";
import { getSignedInMember } from "./auth/session.server";
import { SiteFooter } from "./components/site/site-footer";
import { SiteHeader } from "./components/site/site-header";
import { DEFAULT_SETTINGS, type SiteSettings } from "./content/settings";
import { loadSettings } from "./content/settings.server";
import { loadTextOverrides, wantsPreview } from "./content/texts.server";
import { getDb } from "./db";
import type { TextOverrides } from "./i18n";
import { localeFromPath, localizePath, useLocale, useT } from "./i18n";
import { nonceContext } from "./lib/nonce";

export const links: Route.LinksFunction = () => [
  { rel: "icon", href: "/favicon.ico", sizes: "32x32 48x48" },
  { rel: "icon", href: "/favicon-32.png", type: "image/png", sizes: "32x32" },
  { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
  { rel: "manifest", href: "/site.webmanifest" },
];

/**
 * Hands this request's CSP nonce to the inline scripts below, and loads the
 * texts the team has edited (Team > Website). Team members in preview see
 * drafts; everyone else sees what's published.
 */
export async function loader({ context, request }: Route.LoaderArgs) {
  const preview = wantsPreview(request) && Boolean(await getSignedInMember(request));
  let texts: TextOverrides = {};
  let settings: SiteSettings = DEFAULT_SETTINGS;
  try {
    [texts, settings] = await Promise.all([
      loadTextOverrides(getDb(), preview),
      loadSettings(getDb(), preview),
    ]);
  } catch (error) {
    // Never let the CMS take the site down: fall back to the built-in content.
    console.error("loading website content failed", error);
  }
  return { nonce: context.get(nonceContext), texts, settings, preview };
}

export function Layout({ children }: { children: React.ReactNode }) {
  const nonce = useRouteLoaderData<typeof loader>("root")?.nonce || undefined;
  const lang = localeFromPath(useLocation().pathname);
  return (
    <html lang={lang}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#0D4528" />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration nonce={nonce} />
        <Scripts nonce={nonce} />
      </body>
    </html>
  );
}

export default function App() {
  return (
    <>
      <LoadingBar />
      <Outlet />
    </>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const t = useT();
  const locale = useLocale();
  const notFound = isRouteErrorResponse(error) && error.status === 404;
  const title = notFound ? t("error.notFoundTitle") : t("error.genericTitle");
  const details = notFound ? t("error.notFoundBody") : t("error.genericBody");
  const stack = import.meta.env.DEV && error instanceof Error ? error.stack : undefined;

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main id="main" className="mx-auto w-full max-w-prose flex-1 px-5 py-24">
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-4 text-ink-muted">{details}</p>
        <Link
          to={localizePath("/", locale)}
          className="mt-8 inline-block font-semibold text-brand hover:underline"
        >
          {t("error.backHome")}
        </Link>
        {stack && (
          <pre className="mt-8 w-full overflow-x-auto rounded-lg bg-surface-alt p-4 text-xs">
            <code>{stack}</code>
          </pre>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
