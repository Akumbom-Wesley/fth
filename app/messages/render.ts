/**
 * Message placeholders (ARCHITECTURE section 7). Unknown or missing
 * placeholders are left as typed, so "{link}" can be filled in later, at the
 * moment the team opens WhatsApp.
 */
export const PLACEHOLDERS: Record<string, string> = {
  name: "The person's name",
  number: "Gathering number, e.g. 1",
  date: "Gathering date and time, or the proposed recording date for guest requests",
  venue: "Venue",
  link: "Their private link",
  group: "The gathering's WhatsApp group link",
};

export function renderMessage(body: string, vars: Record<string, string | number | undefined>) {
  return body.replace(/\{(\w+)\}/g, (whole, key: string) => {
    const value = vars[key];
    return value === undefined ? whole : String(value);
  });
}

/** Placeholders a template uses that we don't know. Shown as a warning. */
export function unknownPlaceholders(body: string): string[] {
  const found = [...body.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
  return [...new Set(found.filter((k) => !(k in PLACEHOLDERS)))];
}

/** WhatsApp click-to-chat link: opens the chat with the text typed in. */
export function waLink(phoneE164: string, text: string): string {
  return `https://wa.me/${phoneE164.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;
}
