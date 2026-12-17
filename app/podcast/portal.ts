import { cleanUrl } from "./guest-profile";
import type { Stage } from "./pipeline";

/**
 * The guest page (Sprint 7): what a guest sees on their private link.
 * Pure helpers, shared by the page, the team form and the tests.
 */

/** Where the guest is in the journey, which decides what the page shows. */
export type PortalPhase = "waiting" | "upcoming" | "after";

/** Today in Bamenda as YYYY-MM-DD. */
export function bamendaToday(now = new Date()) {
  // Bamenda is UTC+1 all year (no daylight saving).
  return new Date(now.getTime() + 3600_000).toISOString().slice(0, 10);
}

export function portalPhase(
  status: Stage,
  recordingDate: string | null,
  today = bamendaToday(),
): PortalPhase {
  if (status === "recorded" || status === "released") return "after";
  if (!recordingDate) return "waiting";
  return recordingDate < today ? "after" : "upcoming";
}

/** Non-empty lines, for "what to bring" and the question guide. */
export function lines(text: string) {
  return text
    .split(/\r?\n/)
    .map((l) => l.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").trim())
    .filter(Boolean);
}

/** A Maps link: the team's own link, or a search for the venue. */
export function mapLink(venue: string, mapUrl: string) {
  if (mapUrl) return mapUrl;
  if (!venue.trim()) return null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venue.trim())}`;
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** "Saturday 9 January 2027" in the guest's language. */
export function formatDay(isoDay: string, language: "en" | "fr") {
  return new Intl.DateTimeFormat(language === "fr" ? "fr-FR" : "en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${isoDay}T00:00:00Z`));
}

/** "10:00" in English, "10 h 00" in French. */
export function formatTime(time: string, language: "en" | "fr") {
  return language === "fr" ? time.replace(":", " h ") : time;
}

/** The {date} in the guest page message: day, plus the time when set. */
export function recordingWhen(day: string, time: string | null, language: "en" | "fr") {
  const d = formatDay(day, language);
  if (!time) return d;
  return language === "fr" ? `${d} à ${formatTime(time, "fr")}` : `${d} at ${time}`;
}

export type PrepInput = {
  recordingDate: string | null;
  recordingTime: string | null;
  venue: string;
  venueMapUrl: string;
  bring: string;
  brief: string;
  questions: string;
  shareQuestions: boolean;
};

/** Reads and checks the team's "Recording and guest page" form. */
export function parsePrepForm(form: FormData):
  | { ok: true; data: PrepInput }
  | {
      ok: false;
      errors: Record<string, string>;
    } {
  const text = (k: string, max: number) =>
    String(form.get(k) ?? "")
      .trim()
      .slice(0, max);
  const errors: Record<string, string> = {};
  const day = text("recordingDate", 10);
  const time = text("recordingTime", 5);
  const rawMap = text("venueMapUrl", 500);
  const map = rawMap ? cleanUrl(rawMap) : "";
  if (day && !DAY.test(day)) errors.recordingDate = "Pick a date.";
  if (time && !TIME.test(time)) errors.recordingTime = "Use a time like 10:00.";
  if (time && !day) errors.recordingTime = "Pick the date too.";
  if (rawMap && !map) errors.venueMapUrl = "Paste the full Maps link.";
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    data: {
      recordingDate: day || null,
      recordingTime: time || null,
      venue: text("venue", 200),
      venueMapUrl: map || "",
      bring: text("bring", 1500),
      brief: text("brief", 3000),
      questions: text("questions", 3000),
      shareQuestions: form.get("shareQuestions") === "on",
    },
  };
}

/**
 * Where "I'll be there" moves the guest: Scheduled (the Booked column),
 * from any earlier stage. Null when already there or past the recording.
 */
export function stageAfterConfirm(status: Stage): Stage | null {
  return status === "scheduled" || status === "recorded" || status === "released"
    ? null
    : "scheduled";
}

// ---- After the recording: promo pack and photos (Sprint 7, part B) -------

export const ASSET_KINDS = ["poster", "quote", "scripture", "photo"] as const;
export type AssetKind = (typeof ASSET_KINDS)[number];
export const isAssetKind = (v: string): v is AssetKind =>
  (ASSET_KINDS as readonly string[]).includes(v);

/** Team names for each kind. */
export const KIND_NAME: Record<AssetKind, string> = {
  poster: "Poster",
  quote: "Quote card",
  scripture: "Scripture card",
  photo: "Photo",
};

export type Visibility = "now" | "published";

/** Whether the guest sees a group yet: now, or once the episode is out. */
export const canSee = (visible: Visibility, episodePublished: boolean) =>
  visible === "now" || episodePublished;

/** The file name the guest saves, e.g. "FTH-EP05-poster-2.jpg". */
export function downloadName(
  kind: AssetKind,
  n: number,
  episodeNumber: number | null,
  key: string,
) {
  const ext = /\.(jpg|png|webp)$/.exec(key)?.[1] ?? "jpg";
  const ep = episodeNumber === null ? "" : `-EP${String(episodeNumber).padStart(2, "0")}`;
  return `FTH${ep}-${kind}-${n}.${ext}`;
}
