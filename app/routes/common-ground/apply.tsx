import { env } from "cloudflare:workers";
import { data, Form, Link, redirect, useNavigation } from "react-router";
import { linkKey } from "~/auth/link-key.server";
import { submitApplication } from "~/common-ground/applicant.server";
import {
  type ApplyErrors,
  type ApplyValues,
  emptyApplyValues,
  OCCUPATIONS,
} from "~/common-ground/apply-form";
import { parseApplyForm } from "~/common-ground/apply-form.server";
import { countsFor, getGathering } from "~/common-ground/gatherings.server";
import { countryOptions } from "~/common-ground/phone.server";
import { localeOf, publicGathering } from "~/common-ground/public.server";
import { ipHash, tooManyFrom } from "~/common-ground/spam.server";
import { acceptsApplications, gatheringState } from "~/common-ground/state";
import { GatheringFacts } from "~/components/common-ground/gathering-facts";
import { Field } from "~/components/forms/field";
import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { useContact } from "~/content/use-settings";
import { getDb } from "~/db";
import { localizePath, type MessageKey, useLocale, useT } from "~/i18n";
import { logAudit } from "~/lib/audit.server";
import { pageMeta, siteBits } from "~/lib/meta";
import { cn } from "~/lib/utils";
import type { Route } from "./+types/apply";

export const meta = ({ location, matches }: Route.MetaArgs) =>
  pageMeta(location.pathname, "apply.metaTitle", "cg.metaDescription", {
    ...siteBits(matches),
  });

export async function loader({ params }: Route.LoaderArgs) {
  const locale = localeOf(params.lang);
  const gathering = await publicGathering(getDb(), locale);
  return {
    gathering,
    open: gathering ? acceptsApplications(gathering.state) : false,
    countries: countryOptions(locale),
    values: emptyApplyValues(gathering?.id),
  };
}

type ActionResult =
  | { kind: "invalid"; errors: ApplyErrors; values: ApplyValues }
  | { kind: "problem"; message: MessageKey; values: ApplyValues }
  | { kind: "already" };

export async function action({ request, params }: Route.ActionArgs) {
  const locale = localeOf(params.lang);
  const back = localizePath("/common-ground", locale);
  const parsed = parseApplyForm(await request.formData());

  // A bot filled in the hidden field. Act as if nothing happened.
  if (parsed.kind === "trap") throw redirect(back);
  if (parsed.kind === "invalid") {
    return data<ActionResult>(
      { kind: "invalid", errors: parsed.errors, values: parsed.values },
      { status: 400 },
    );
  }

  const db = getDb();
  const input = parsed.data;
  const keep: ApplyValues = {
    ...emptyApplyValues(input.gatheringId),
    name: input.name,
    phone: input.phoneE164,
    country: "",
    occupation: input.occupation ?? "",
    filming: input.filmingConsent ? "yes" : "no",
    adult: "on",
    rules: "on",
  };

  const g = await getGathering(db, input.gatheringId);
  if (!g || !acceptsApplications(gatheringState(g, await countsFor(db, g.id)))) {
    return data<ActionResult>({ kind: "problem", message: "apply.errClosed", values: keep }, 409);
  }

  const hash = await ipHash(env.DB, request.headers.get("CF-Connecting-IP"));
  if (await tooManyFrom(env.DB, hash)) {
    return data<ActionResult>({ kind: "problem", message: "apply.errTooMany", values: keep }, 429);
  }

  const { outcome, token } = await submitApplication(env.DB, {
    ...input,
    language: locale,
    ipHash: hash,
    startsAt: g.startsAt,
    linkKey: linkKey(),
  });

  if (outcome.kind === "already_applied") return data<ActionResult>({ kind: "already" }, 409);
  if (outcome.kind === "full" || !token) {
    return data<ActionResult>({ kind: "problem", message: "apply.errFull", values: keep }, 409);
  }

  await logAudit(db, {
    actorType: "anonymous",
    action: "application.submitted",
    targetType: "gathering",
    targetId: g.id,
    details: { number: g.number, status: outcome.kind },
  });
  throw redirect(localizePath(`/a/${token}`, locale));
}

const control =
  "h-11 w-full rounded-md border border-input bg-surface px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive";

/** A tickable row with a big touch target. */
function Choice({
  type,
  name,
  value,
  checked,
  invalid,
  describedBy,
  children,
}: {
  type: "radio" | "checkbox";
  name: string;
  value: string;
  checked: boolean;
  invalid?: boolean;
  describedBy?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border border-line bg-surface px-4 py-3 transition-colors hover:border-brand/40 has-checked:border-brand has-checked:bg-brand-tint/50">
      <input
        type={type}
        name={name}
        value={value}
        defaultChecked={checked}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        className="mt-0.5 size-5 shrink-0 accent-brand"
      />
      <span className="text-sm leading-6">{children}</span>
    </label>
  );
}

function ErrorText({ id, message }: { id: string; message?: MessageKey }) {
  const t = useT();
  if (!message) return null;
  return (
    <p id={id} className="text-sm text-destructive">
      {t(message)}
    </p>
  );
}

export default function Apply({ loaderData, actionData }: Route.ComponentProps) {
  const CONTACT = useContact();
  const t = useT();
  const locale = useLocale();
  const busy = useNavigation().state === "submitting";
  const { gathering: g, open, countries } = loaderData;
  const result = actionData as ActionResult | undefined;
  const errors: ApplyErrors = result?.kind === "invalid" ? result.errors : {};
  const values: ApplyValues =
    result && "values" in result ? { ...loaderData.values, ...result.values } : loaderData.values;
  const backTo = localizePath("/common-ground", locale);

  return (
    <div className="mx-auto w-full max-w-2xl px-5 py-10 sm:px-8 sm:py-16">
      <Link to={backTo} className="text-sm font-semibold text-brand hover:underline">
        {t("apply.back")}
      </Link>

      {!g || !open ? (
        <div className="mt-6">
          <h1 className="text-3xl font-semibold tracking-tight">
            {g ? g.title : t("cg.noneTitle")}
          </h1>
          <p className="mt-4 text-ink-muted">{g ? t("apply.errClosed") : t("cg.noneBody")}</p>
        </div>
      ) : (
        <>
          <h1 className="mt-6 text-3xl font-semibold tracking-tight sm:text-4xl">
            {t("apply.title", { number: g.number })}
          </h1>
          <p className="mt-2 text-lg">{g.title}</p>
          <GatheringFacts className="mt-5" when={g.when} venue={g.venue} />
          <p className="mt-6 text-ink-muted">
            {g.state === "waitlist" ? t("cg.stateWaitlist") : t("apply.intro")}
          </p>

          {result?.kind === "already" && (
            <Alert className="mt-8 border-brand/30 bg-brand-tint/40">
              <AlertTitle>{t("apply.alreadyTitle")}</AlertTitle>
              <AlertDescription>
                <p>{t("apply.alreadyBody")}</p>
                <a
                  href={CONTACT.whatsappUrl}
                  rel="noopener noreferrer"
                  className="mt-2 inline-block font-semibold text-brand underline"
                >
                  {t("cg.messageUs")}
                </a>
              </AlertDescription>
            </Alert>
          )}
          {result?.kind === "problem" && (
            <Alert variant="destructive" className="mt-8">
              <AlertDescription>{t(result.message)}</AlertDescription>
            </Alert>
          )}
          {result?.kind === "invalid" && (
            <Alert variant="destructive" className="mt-8">
              <AlertDescription>{t("apply.errSummary")}</AlertDescription>
            </Alert>
          )}

          <Form method="post" className="mt-8 grid gap-8" noValidate>
            <input type="hidden" name="gatheringId" value={g.id} />

            {/* Trap for bots. Hidden from people and screen readers. */}
            <div aria-hidden="true" className="absolute -left-[10000px] h-px w-px overflow-hidden">
              <label>
                Website
                <input
                  type="text"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  defaultValue=""
                />
              </label>
            </div>

            <Field
              id="name"
              label={t("apply.name")}
              help={t("apply.nameHelp")}
              error={errors.name && t(errors.name)}
            >
              {(p) => (
                <Input
                  {...p}
                  name="name"
                  autoComplete="given-name"
                  maxLength={120}
                  defaultValue={values.name}
                  required
                />
              )}
            </Field>

            <Field
              id="phone"
              label={t("apply.phone")}
              help={t("apply.phoneHelp")}
              error={errors.phone && t(errors.phone)}
            >
              {(p) => (
                <div className="grid grid-cols-[minmax(0,9rem)_1fr] gap-2">
                  <select
                    name="country"
                    aria-label={t("apply.country")}
                    defaultValue={values.country || "CM"}
                    className={cn(control, "pr-2 text-sm")}
                  >
                    {countries.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.dial} {c.label}
                      </option>
                    ))}
                  </select>
                  <Input
                    {...p}
                    name="phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel-national"
                    maxLength={30}
                    defaultValue={values.phone}
                    placeholder="6XX XX XX XX"
                    required
                  />
                </div>
              )}
            </Field>

            <fieldset className="grid gap-3">
              <legend className="mb-3 text-sm font-medium">{t("apply.occupation")}</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {OCCUPATIONS.map((o) => (
                  <Choice
                    key={o}
                    type="radio"
                    name="occupation"
                    value={o}
                    checked={values.occupation === o}
                  >
                    {t(`apply.occ${o[0].toUpperCase()}${o.slice(1)}` as MessageKey)}
                  </Choice>
                ))}
              </div>
            </fieldset>

            <fieldset className="grid gap-3">
              <legend className="mb-3 text-sm font-medium">{t("apply.filming")}</legend>
              <ErrorText id="filming-error" message={errors.filming} />
              <Choice
                type="radio"
                name="filming"
                value="yes"
                checked={values.filming === "yes"}
                invalid={Boolean(errors.filming)}
                describedBy="filming-help"
              >
                {t("apply.filmingYes")}
              </Choice>
              <Choice
                type="radio"
                name="filming"
                value="no"
                checked={values.filming === "no"}
                invalid={Boolean(errors.filming)}
                describedBy="filming-help"
              >
                {t("apply.filmingNo")}
              </Choice>
              <p id="filming-help" className="text-sm text-ink-muted">
                {t("apply.filmingHelp")}
              </p>
            </fieldset>

            <section aria-labelledby="rules" className="rounded-xl bg-surface-alt p-5 sm:p-6">
              <h2 id="rules" className="font-semibold">
                {t("apply.rulesTitle")}
              </h2>
              <ol className="mt-3 grid list-decimal gap-2 pl-5 text-sm text-ink-muted">
                {(
                  [
                    "apply.rule1",
                    "apply.rule2",
                    "apply.rule3",
                    "apply.rule4",
                    "apply.rule5",
                  ] as const
                ).map((k) => (
                  <li key={k}>{t(k)}</li>
                ))}
              </ol>
            </section>

            <div className="grid gap-3">
              <ErrorText id="adult-error" message={errors.adult} />
              <Choice
                type="checkbox"
                name="adult"
                value="on"
                checked={values.adult === "on"}
                invalid={Boolean(errors.adult)}
                describedBy={errors.adult ? "adult-error" : undefined}
              >
                {t("apply.adult")}
              </Choice>
              <ErrorText id="rules-error" message={errors.rules} />
              <Choice
                type="checkbox"
                name="rules"
                value="on"
                checked={values.rules === "on"}
                invalid={Boolean(errors.rules)}
                describedBy={errors.rules ? "rules-error" : undefined}
              >
                {t("apply.agreeRules")}
              </Choice>
            </div>

            <p className="text-sm text-ink-muted">
              {t("apply.privacyNote")}{" "}
              <Link
                to={localizePath("/privacy", locale)}
                className="font-semibold text-brand underline"
              >
                {t("apply.privacyLink")}
              </Link>
            </p>

            <Button type="submit" size="lg" disabled={busy} className="w-full sm:w-auto">
              {t("apply.submit")}
            </Button>
          </Form>
        </>
      )}
    </div>
  );
}
