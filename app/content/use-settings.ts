import { useRouteLoaderData } from "react-router";
import { contactOf, DEFAULT_SETTINGS, normalizeSettings, type SiteSettings } from "./settings";

/** The site settings for this page view, from the root loader. */
export function useSiteSettings(): SiteSettings {
  const data = useRouteLoaderData("root") as { settings?: SiteSettings } | undefined;
  return data?.settings ? normalizeSettings(data.settings) : DEFAULT_SETTINGS;
}

/** WhatsApp, email, YouTube and social links, as edited in the Website CMS. */
export function useContact() {
  return contactOf(useSiteSettings());
}
