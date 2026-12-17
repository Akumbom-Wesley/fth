import { en, type MessageKey } from "~/i18n";

/**
 * The website's texts, grouped by page for Team > Website (Sprint 6). Every
 * text in app/i18n/messages belongs to exactly one group.
 */
export type TextGroup = {
  id: string;
  title: string;
  description: string;
  prefixes: string[];
  /** Where Preview opens. Null for private pages (applicant links, reviews). */
  previewPath: string | null;
};

export const GROUPS: TextGroup[] = [
  {
    id: "home",
    title: "Home page",
    description: "The opening, the mission, guests, reviews and the closing cards.",
    prefixes: ["home."],
    previewPath: "/",
  },
  {
    id: "episodes",
    title: "Episodes",
    description: "The episodes list and episode pages.",
    prefixes: ["episodes."],
    previewPath: "/episodes",
  },
  {
    id: "guests",
    title: "Guests",
    description: "The guests list and guest profiles.",
    prefixes: ["guests.", "link."],
    previewPath: "/guests",
  },
  {
    id: "reviews",
    title: "Reviews",
    description: "Reviews on episode pages and the review form.",
    prefixes: ["reviews."],
    previewPath: "/episodes",
  },
  {
    id: "guestPage",
    title: "Guest page",
    description:
      "What guests see on their private link: recording details, preparation and their review.",
    prefixes: ["guestPage.", "guestReview."],
    previewPath: null,
  },
  {
    id: "about",
    title: "About",
    description: "The About page.",
    prefixes: ["about."],
    previewPath: "/about",
  },
  {
    id: "cg",
    title: "Common Ground",
    description: "The Common Ground page.",
    prefixes: ["cg."],
    previewPath: "/common-ground",
  },
  {
    id: "apply",
    title: "Application form",
    description: "The Common Ground application form, consent and ground rules.",
    prefixes: ["apply."],
    previewPath: "/common-ground/apply",
  },
  {
    id: "status",
    title: "Applicant page",
    description: "What applicants see on their private link.",
    prefixes: ["status."],
    previewPath: null,
  },
  {
    id: "privacy",
    title: "Privacy notice",
    description: "The privacy page.",
    prefixes: ["privacy."],
    previewPath: "/privacy",
  },
  {
    id: "site",
    title: "Menu, footer and site name",
    description: "The header menu, footer, language switch and site name.",
    prefixes: ["site.", "nav.", "footer.", "lang."],
    previewPath: "/",
  },
  {
    id: "errors",
    title: "Error pages",
    description: "Page not found and other errors.",
    prefixes: ["error."],
    previewPath: null,
  },
];

export const ALL_KEYS = Object.keys(en) as MessageKey[];

export function keysFor(group: TextGroup): MessageKey[] {
  return ALL_KEYS.filter((k) => group.prefixes.some((p) => k.startsWith(p)));
}

export function groupOf(key: string): TextGroup | undefined {
  return GROUPS.find((g) => g.prefixes.some((p) => key.startsWith(p)));
}

const placeholders = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(",");

/**
 * An edited text must keep the original's {placeholders}, or values like a
 * name or a date would stop appearing. Returns the missing or extra ones.
 */
export function placeholderProblem(key: MessageKey, text: string): string | null {
  const want = placeholders(en[key]);
  const got = placeholders(text);
  if (want === got) return null;
  const need = want ? want.split(",").join(" ") : "none";
  return `Keep these placeholders exactly: ${need}`;
}

export const TEXT_MAX = 3000;
