import type { MessageKey } from "~/i18n";

/**
 * Site settings managed in Team > Website CMS (Sprint 6): logos, menus, the
 * home page layout, contact and social links, and the announcement bar.
 * Client-safe: no database code here.
 */
export const NAV_ITEMS = {
  episodes: { path: "/episodes", label: "nav.episodes" },
  guests: { path: "/guests", label: "nav.guests" },
  "common-ground": { path: "/common-ground", label: "nav.commonGround" },
  about: { path: "/about", label: "nav.about" },
  privacy: { path: "/privacy", label: "privacy.title" },
} as const satisfies Record<string, { path: string; label: MessageKey }>;
export type NavId = keyof typeof NAV_ITEMS;

export const HOME_SECTIONS = {
  hero: "Opening (latest episode and Play)",
  about: "About the show (photo and mission)",
  guests: "Guest ribbons",
  reviews: "Reviews wall",
  involved: "Join the conversation (Common Ground and Subscribe)",
} as const;
export type SectionId = keyof typeof HOME_SECTIONS;

export type ListItem<T extends string> = { id: T; visible: boolean };

export type SiteSettings = {
  /** Image keys from the media library; null = the official FTH logo / automatic picture. */
  logoHeader: string | null;
  logoFooter: string | null;
  shareImage: string | null;
  aboutImage: string | null;
  headerMenu: ListItem<NavId>[];
  footerMenu: ListItem<NavId>[];
  homeSections: ListItem<SectionId>[];
  /** "latest", or an episode id. */
  featuredEpisode: string;
  contact: {
    whatsapp: string;
    email: string;
    youtube: string;
    instagram: string;
    tiktok: string;
    facebook: string;
    linkedin: string;
  };
  announcement: { enabled: boolean; textEn: string; textFr: string; link: string };
};

export const DEFAULT_SETTINGS: SiteSettings = {
  logoHeader: null,
  logoFooter: null,
  shareImage: null,
  aboutImage: null,
  headerMenu: (["episodes", "guests", "common-ground", "about"] as NavId[]).map((id) => ({
    id,
    visible: true,
  })),
  footerMenu: (["episodes", "guests", "common-ground", "about", "privacy"] as NavId[]).map(
    (id) => ({ id, visible: true }),
  ),
  homeSections: (Object.keys(HOME_SECTIONS) as SectionId[]).map((id) => ({ id, visible: true })),
  featuredEpisode: "latest",
  contact: {
    whatsapp: "+237653358563",
    email: "furtherthanhere29@gmail.com",
    youtube: "https://www.youtube.com/@FurtherThanHere",
    instagram: "",
    tiktok: "",
    facebook: "",
    linkedin: "",
  },
  announcement: { enabled: false, textEn: "", textFr: "", link: "" },
};

const str = (v: unknown, max: number, fallback = "") =>
  typeof v === "string" ? v.trim().slice(0, max) : fallback;
const key = (v: unknown) =>
  typeof v === "string" && /^(db|public)\/[a-z0-9/_.-]+$/.test(v) ? v : null;

function list<T extends string>(raw: unknown, known: readonly T[], defaults: ListItem<T>[]) {
  const seen = new Set<T>();
  const out: ListItem<T>[] = [];
  if (Array.isArray(raw)) {
    for (const item of raw) {
      const id = (item as { id?: unknown })?.id as T;
      if (!known.includes(id) || seen.has(id)) continue;
      seen.add(id);
      out.push({ id, visible: (item as { visible?: unknown }).visible !== false });
    }
  }
  // Anything new (added to the site later) appears at the end, shown.
  for (const d of defaults) if (!seen.has(d.id)) out.push(d);
  return out;
}

/** Saved settings, cleaned and completed with defaults. Never throws. */
export function normalizeSettings(raw: unknown): SiteSettings {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const c = (r.contact && typeof r.contact === "object" ? r.contact : {}) as Record<
    string,
    unknown
  >;
  const a = (r.announcement && typeof r.announcement === "object" ? r.announcement : {}) as Record<
    string,
    unknown
  >;
  const d = DEFAULT_SETTINGS;
  return {
    logoHeader: key(r.logoHeader),
    logoFooter: key(r.logoFooter),
    shareImage: key(r.shareImage),
    aboutImage: key(r.aboutImage),
    headerMenu: list(r.headerMenu, Object.keys(NAV_ITEMS) as NavId[], d.headerMenu),
    footerMenu: list(r.footerMenu, Object.keys(NAV_ITEMS) as NavId[], d.footerMenu),
    homeSections: list(r.homeSections, Object.keys(HOME_SECTIONS) as SectionId[], d.homeSections),
    featuredEpisode: str(r.featuredEpisode, 80, "latest") || "latest",
    contact: {
      whatsapp: str(c.whatsapp, 30, d.contact.whatsapp) || d.contact.whatsapp,
      email: str(c.email, 200, d.contact.email) || d.contact.email,
      youtube: str(c.youtube, 300, d.contact.youtube) || d.contact.youtube,
      instagram: str(c.instagram, 300),
      tiktok: str(c.tiktok, 300),
      facebook: str(c.facebook, 300),
      linkedin: str(c.linkedin, 300),
    },
    announcement: {
      enabled: a.enabled === true,
      textEn: str(a.textEn, 200),
      textFr: str(a.textFr, 200),
      link: str(a.link, 300),
    },
  };
}

/** Moves one item up or down in an ordered list. */
export function moveItem<T extends string>(items: ListItem<T>[], id: T, dir: "up" | "down") {
  const i = items.findIndex((x) => x.id === id);
  const j = dir === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= items.length) return items;
  const copy = [...items];
  [copy[i], copy[j]] = [copy[j], copy[i]];
  return copy;
}

/** Contact details in the forms the pages need. */
export function contactOf(s: SiteSettings) {
  const digits = s.contact.whatsapp.replace(/\D/g, "");
  const pretty =
    digits.startsWith("237") && digits.length === 12
      ? `+237 ${digits.slice(3, 6)} ${digits.slice(6, 9)} ${digits.slice(9)}`
      : `+${digits}`;
  return {
    email: s.contact.email,
    phoneDisplay: pretty,
    whatsappUrl: `https://wa.me/${digits}`,
    youtube: s.contact.youtube,
    socials: (
      [
        ["Instagram", s.contact.instagram],
        ["TikTok", s.contact.tiktok],
        ["Facebook", s.contact.facebook],
        ["LinkedIn", s.contact.linkedin],
      ] as const
    ).filter(([, url]) => url),
  };
}
export type Contact = ReturnType<typeof contactOf>;

/** Where a stored image lives (client-safe copy of the server rule). */
export const imageUrl = (key: string) =>
  key.startsWith("public/") ? `/${key.slice("public/".length)}` : `/media/${key}`;
