/**
 * The guest pipeline (ARCHITECTURE section 5.8, Sprint 5).
 */
export const STAGES = [
  "prospect",
  "request_sent",
  "accepted",
  "declined",
  "no_reply",
  "scheduled",
  "recorded",
  "released",
] as const;
export type Stage = (typeof STAGES)[number];

export const STAGE_NAME: Record<Stage, string> = {
  prospect: "Prospect",
  request_sent: "Request sent",
  accepted: "Accepted",
  declined: "Declined",
  no_reply: "No reply",
  scheduled: "Scheduled",
  recorded: "Recorded",
  released: "Released",
};

/** Board columns. Declined and no reply share one column. */
export const COLUMNS: { title: string; stages: Stage[] }[] = [
  { title: "Prospects", stages: ["prospect"] },
  { title: "Request sent", stages: ["request_sent"] },
  { title: "Accepted", stages: ["accepted"] },
  { title: "Scheduled", stages: ["scheduled"] },
  { title: "Recorded", stages: ["recorded"] },
  { title: "Released", stages: ["released"] },
  { title: "Declined or no reply", stages: ["declined", "no_reply"] },
];

/** A request is open while we wait for an answer or a recording. */
export const OPEN_STAGES: Stage[] = ["request_sent", "accepted", "scheduled"];

export const isStage = (v: string): v is Stage => (STAGES as readonly string[]).includes(v);

export type PastedRow = {
  line: number;
  name: string;
  phone: string;
  role: string;
  language: "en" | "fr";
};

/**
 * Rows pasted by the team: "Name, phone" per line, or tab-separated
 * columns copied from a spreadsheet. Optional third column: role or
 * organisation. Optional fourth column: language (en or fr). Empty lines
 * and a header row ("name, phone") are skipped.
 */
export function parseRecipients(text: string): PastedRow[] {
  const rows: PastedRow[] = [];
  text.split(/\r?\n/).forEach((raw, i) => {
    const line = raw.trim();
    if (!line) return;
    const cells = (line.includes("\t") ? line.split("\t") : line.split(",")).map((c) => c.trim());
    const [name = "", phone = "", role = "", lang = ""] = cells;
    if (i === 0 && /^name$/i.test(name) && /phone|number|whatsapp/i.test(phone)) return;
    rows.push({
      line: i + 1,
      name: name.replace(/\s+/g, " ").slice(0, 120),
      phone: phone.slice(0, 30),
      role: role.slice(0, 150),
      language: /^fr/i.test(lang) ? "fr" : "en",
    });
  });
  return rows;
}

export const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? name;
