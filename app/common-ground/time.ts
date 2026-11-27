/**
 * Bamenda runs on West Africa Time (Africa/Douala): UTC+1 all year, no
 * daylight saving. The database stores UTC; the team types Bamenda time.
 */
export const TIME_ZONE = "Africa/Douala";
const OFFSET_MS = 60 * 60 * 1000;

/** "2027-01-17T14:00" typed in Bamenda time -> UTC ISO string, or null. */
export function fromBamendaInput(value: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const [, y, mo, d, h, mi] = match.map(Number);
  const utc = Date.UTC(y, mo - 1, d, h, mi) - OFFSET_MS;
  const date = new Date(utc);
  // Reject impossible dates such as 31 February.
  const back = new Date(utc + OFFSET_MS);
  if (back.getUTCMonth() !== mo - 1 || back.getUTCDate() !== d) return null;
  return date.toISOString();
}

/** UTC ISO string -> "2027-01-17T14:00" in Bamenda time, for date inputs. */
export function toBamendaInput(iso: string): string {
  const shifted = new Date(new Date(iso).getTime() + OFFSET_MS);
  return shifted.toISOString().slice(0, 16);
}

/** "Sunday 17 January 2027, 14:00" in the page's language. */
export function formatBamendaDateTime(iso: string, locale: "en" | "fr"): string {
  return new Intl.DateTimeFormat(locale === "fr" ? "fr-FR" : "en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: TIME_ZONE,
  }).format(new Date(iso));
}
