import { z } from "zod";
import { fromBamendaInput } from "./time";

/** The team's gathering form. Times are typed in Bamenda time. */
const text = (max: number, label: string) =>
  z.string().trim().max(max, `${label} is too long (max ${max} characters).`);

const required = (max: number, label: string) => text(max, label).min(1, `${label} is required.`);

const bamendaTime = (label: string) =>
  z.string().transform((v, ctx) => {
    const iso = fromBamendaInput(v);
    if (!iso) {
      ctx.addIssue({ code: "custom", message: `${label}: pick a date and time.` });
      return z.NEVER;
    }
    return iso;
  });

const int = (min: number, max: number, label: string) =>
  z.coerce
    .number({ message: `${label} must be a number.` })
    .int(`${label} must be a whole number.`)
    .min(min, `${label} must be at least ${min}.`)
    .max(max, `${label} must be at most ${max}.`);

export const gatheringSchema = z
  .object({
    number: int(1, 9999, "Number"),
    titleEn: required(120, "English title"),
    titleFr: required(120, "French title"),
    topicEn: text(500, "English topic"),
    topicFr: text(500, "French topic"),
    promptsEn: text(2000, "English prompt questions"),
    promptsFr: text(2000, "French prompt questions"),
    venue: text(200, "Venue"),
    startsAt: bamendaTime("Start"),
    durationMinutes: int(30, 480, "Length"),
    capacity: int(1, 500, "Places"),
    waitlistLimit: int(0, 500, "Waitlist size"),
    applicationsOpenAt: bamendaTime("Applications open"),
    applicationsCloseAt: bamendaTime("Applications close"),
    status: z.enum(["draft", "published", "cancelled"], { message: "Choose a status." }),
    noAnswerPolicy: z.preprocess(
      (v) => (v === "" ? "hold" : v),
      z.enum(["hold", "release"], { message: "Choose what happens." }),
    ),
    whatsappGroupUrl: text(300, "WhatsApp group link").refine(
      (v) => v === "" || /^https:\/\/\S+$/.test(v),
      "Use the full link, starting with https://",
    ),
  })
  .superRefine((g, ctx) => {
    if (g.applicationsOpenAt >= g.applicationsCloseAt) {
      ctx.addIssue({
        code: "custom",
        path: ["applicationsCloseAt"],
        message: "Applications must close after they open.",
      });
    }
    if (g.applicationsCloseAt > g.startsAt) {
      ctx.addIssue({
        code: "custom",
        path: ["applicationsCloseAt"],
        message: "Applications must close before the gathering starts.",
      });
    }
  });

export type GatheringInput = z.infer<typeof gatheringSchema>;
export type FieldErrors = Partial<Record<keyof GatheringInput, string>>;

export function parseGatheringForm(
  form: FormData,
):
  | { ok: true; data: GatheringInput }
  | { ok: false; errors: FieldErrors; values: Record<string, string> } {
  // Every known field, as text. Missing fields count as empty.
  const values = Object.fromEntries(
    Object.keys(gatheringSchema.shape).map((k) => {
      const v = form.get(k);
      return [k, typeof v === "string" ? v : ""];
    }),
  );
  const result = gatheringSchema.safeParse(values);
  if (result.success) return { ok: true, data: result.data };
  const errors: FieldErrors = {};
  for (const issue of result.error.issues) {
    const key = issue.path[0] as keyof GatheringInput;
    if (key && !errors[key]) errors[key] = issue.message;
  }
  return { ok: false, errors, values };
}
