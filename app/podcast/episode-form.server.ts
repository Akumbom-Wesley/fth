import { z } from "zod";
import { TOPICS } from "./topics";
import { videoIdFrom } from "./youtube";

/** The team's episode form. Episode text is English; French is optional. */
const text = (max: number, label: string) =>
  z.string().trim().max(max, `${label} is too long (max ${max} characters).`);
const required = (max: number, label: string) => text(max, label).min(1, `${label} is required.`);

export const episodeSchema = z.object({
  number: z.coerce
    .number({ message: "Number must be a number." })
    .int("Number must be a whole number.")
    .min(1, "Number must be at least 1.")
    .max(9999, "Number is too big."),
  title: required(150, "Title"),
  guestName: required(120, "Guest name"),
  guestRole: text(150, "Guest role"),
  guestBioEn: text(1500, "Guest bio"),
  guestBioFr: text(1500, "French guest bio"),
  summaryEn: text(5000, "Summary"),
  summaryFr: text(5000, "French summary"),
  youtube: z
    .string()
    .trim()
    .transform((v, ctx) => {
      if (v === "") return null;
      const id = videoIdFrom(v);
      if (!id) {
        ctx.addIssue({ code: "custom", message: "Paste a YouTube link or video ID." });
        return z.NEVER;
      }
      return id;
    }),
  releasedOn: z
    .string()
    .trim()
    .refine((v) => v === "" || /^\d{4}-\d{2}-\d{2}$/.test(v), "Pick a date.")
    .transform((v) => (v === "" ? null : v)),
  status: z.enum(["draft", "published"], { message: "Choose a status." }),
  topic: z.enum(["", ...TOPICS], { message: "Choose a topic." }),
});

export type EpisodeInput = z.infer<typeof episodeSchema>;
export type EpisodeErrors = Partial<Record<keyof EpisodeInput, string>>;

export const EPISODE_FIELDS = Object.keys(episodeSchema.shape) as (keyof EpisodeInput)[];

export function parseEpisodeForm(
  form: FormData,
):
  | { ok: true; data: EpisodeInput }
  | { ok: false; errors: EpisodeErrors; values: Record<string, string> } {
  const values = Object.fromEntries(
    EPISODE_FIELDS.map((k) => {
      const v = form.get(k);
      return [k, typeof v === "string" ? v : ""];
    }),
  );
  const parsed = episodeSchema.safeParse(values);
  if (parsed.success) {
    if (parsed.data.status === "published" && !parsed.data.youtube) {
      return {
        ok: false,
        errors: { youtube: "Add the YouTube video before publishing." },
        values,
      };
    }
    return { ok: true, data: parsed.data };
  }
  const errors: EpisodeErrors = {};
  for (const issue of parsed.error.issues) {
    const key = issue.path[0] as keyof EpisodeInput;
    if (key && !errors[key]) errors[key] = issue.message;
  }
  return { ok: false, errors, values };
}
