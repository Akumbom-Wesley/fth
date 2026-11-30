import { data, Form, redirect, useNavigation } from "react-router";
import { teamMemberContext } from "~/auth/session.server";
import { Alert, AlertDescription } from "~/components/ui/alert";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Textarea } from "~/components/ui/textarea";
import { GROUPS, keysFor, placeholderProblem, TEXT_MAX } from "~/content/groups";
import {
  discardDrafts,
  publishDrafts,
  restoreVersion,
  saveDrafts,
  textHistory,
  textStates,
} from "~/content/texts.server";
import { getDb } from "~/db";
import { en, fr, type MessageKey } from "~/i18n";
import { logAudit, requestIp } from "~/lib/audit.server";
import type { Route } from "./+types/group";

export const meta = () => [{ title: "Edit website texts | Team" }];

const when = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Douala",
  }).format(new Date(iso));

function findGroup(id: string) {
  const group = GROUPS.find((g) => g.id === id);
  if (!group) throw data(null, { status: 404 });
  return group;
}

export async function loader({ params, request }: Route.LoaderArgs) {
  const group = findGroup(params.group);
  const db = getDb();
  const historyFor = new URL(request.url).searchParams.get("history");
  const keys = keysFor(group);
  return {
    group: {
      id: group.id,
      title: group.title,
      description: group.description,
      previewPath: group.previewPath,
    },
    texts: await textStates(db, keys),
    history:
      historyFor && keys.includes(historyFor as MessageKey)
        ? {
            key: historyFor,
            versions: (await textHistory(db, historyFor)).map((v) => ({ ...v, at: when(v.at) })),
          }
        : null,
  };
}

export async function action({ request, params, context }: Route.ActionArgs) {
  const member = context.get(teamMemberContext);
  if (!member) throw redirect("/auth/sign-in");
  const group = findGroup(params.group);
  const keys = keysFor(group);
  const db = getDb();
  const form = await request.formData();
  const intent = String(form.get("intent") ?? "save");
  const audit = (action: string, details: Record<string, number | string>) =>
    logAudit(db, {
      actorType: "team",
      actorId: member.id,
      action,
      targetType: "website",
      targetId: group.id,
      details,
      ip: requestIp(request),
    });

  if (intent === "discard") {
    await discardDrafts(db, keys);
    await audit("website.drafts_discarded", { group: group.id });
    return { notice: "Drafts discarded. The live texts are unchanged." };
  }
  if (intent === "restore") {
    const key = await restoreVersion(db, Number(form.get("historyId")), member.id);
    if (key) await audit("website.version_restored", { key });
    return { notice: "That version is back as a draft. Preview it, then publish." };
  }

  // Save (and maybe preview): every text in the group, as typed.
  const errors: Record<string, string> = {};
  const edits = keys.map((key) => {
    const reset = form.get(`reset:${key}`) === "1";
    const enText = reset ? null : String(form.get(`en:${key}`) ?? "").trim();
    const frText = reset ? null : String(form.get(`fr:${key}`) ?? "").trim();
    return { key, enText, frText };
  });
  const cleaned: { key: MessageKey; en: string; fr: string }[] = [];
  for (const e of edits) {
    const enValue = e.enText === null ? en[e.key] : e.enText || en[e.key];
    const frValue = e.frText === null ? fr[e.key] : e.frText || fr[e.key];
    if (enValue.length > TEXT_MAX || frValue.length > TEXT_MAX) {
      errors[e.key] = `Too long (max ${TEXT_MAX} characters).`;
      continue;
    }
    const problem = placeholderProblem(e.key, enValue) ?? placeholderProblem(e.key, frValue);
    if (problem) {
      errors[e.key] = problem;
      continue;
    }
    cleaned.push({ key: e.key, en: enValue, fr: frValue });
  }
  if (Object.keys(errors).length > 0) return { errors };
  const changed = await saveDrafts(db, cleaned, member.id);
  if (changed > 0) await audit("website.draft_saved", { texts: changed });

  if (intent === "publish") {
    const n = await publishDrafts(db, keys, member.id);
    await audit("website.published", { texts: n });
    return {
      notice:
        n === 0
          ? "Nothing to publish."
          : `Published ${n} text${n === 1 ? "" : "s"}. They're live now.`,
    };
  }
  if (intent === "preview" && group.previewPath) {
    throw redirect(`/admin/website/preview?on=1&to=${encodeURIComponent(group.previewPath)}`);
  }
  return {
    notice:
      changed === 0
        ? "No changes to save."
        : `Saved ${changed} draft${changed === 1 ? "" : "s"}. Preview, then publish to put them live.`,
  };
}

export default function EditGroup({ loaderData, actionData }: Route.ComponentProps) {
  const { group, texts, history } = loaderData;
  const busy = useNavigation().state !== "idle";
  const errors: Record<string, string> =
    (actionData && "errors" in actionData && actionData.errors) || {};
  const drafts = texts.filter((t) => t.hasDraft).length;

  return (
    <div className="max-w-5xl">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{group.title}</h1>
          <p className="mt-1 text-sm text-ink-muted">{group.description}</p>
        </div>
        {drafts > 0 && (
          <Badge className="bg-amber-500 text-white hover:bg-amber-500">
            {drafts} draft{drafts === 1 ? "" : "s"} not published
          </Badge>
        )}
      </div>

      {actionData && "notice" in actionData && (
        <Alert className="mt-5">
          <AlertDescription>{actionData.notice}</AlertDescription>
        </Alert>
      )}
      {Object.keys(errors).length > 0 && (
        <Alert variant="destructive" className="mt-5">
          <AlertDescription>
            Some texts need a fix. They're marked below. Nothing was saved.
          </AlertDescription>
        </Alert>
      )}

      {history && (
        <section className="mt-5 rounded-lg border border-line bg-surface p-4">
          <h2 className="text-sm font-semibold">
            Earlier versions of <span className="font-mono">{history.key}</span>
          </h2>
          {history.versions.length === 0 ? (
            <p className="mt-2 text-sm text-ink-muted">Never published yet.</p>
          ) : (
            <ul className="mt-3 grid gap-2">
              {history.versions.map((v) => (
                <li key={v.id} className="rounded-md bg-surface-alt p-3 text-sm">
                  <p className="text-xs text-ink-muted">
                    {v.at}
                    {v.by ? ` · ${v.by}` : ""}
                  </p>
                  <p className="mt-1">{v.en ?? "(original wording)"}</p>
                  <p className="mt-1 text-ink-muted">{v.fr ?? "(texte d'origine)"}</p>
                  <Form method="post" className="mt-2">
                    <input type="hidden" name="historyId" value={v.id} />
                    <Button
                      type="submit"
                      name="intent"
                      value="restore"
                      size="sm"
                      variant="outline"
                      disabled={busy}
                    >
                      Bring this back as a draft
                    </Button>
                  </Form>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <Form method="post" className="mt-6 grid gap-3">
        {texts.map((t) => (
          <fieldset
            key={t.key}
            className={`rounded-lg border bg-surface p-4 ${errors[t.key] ? "border-destructive" : t.hasDraft ? "border-amber-300" : "border-line"}`}
          >
            <legend className="sr-only">{t.key}</legend>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-mono text-ink-muted">{t.key}</span>
              {t.hasDraft && (
                <Badge className="bg-amber-500 text-white hover:bg-amber-500">Draft</Badge>
              )}
              {t.edited && !t.hasDraft && <Badge variant="secondary">Edited</Badge>}
              <span className="ml-auto flex gap-3">
                <a href={`?history=${t.key}`} className="font-semibold text-brand hover:underline">
                  History
                </a>
                {(t.edited || t.hasDraft) && (
                  <label className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-ink-muted">
                    <input
                      type="checkbox"
                      name={`reset:${t.key}`}
                      value="1"
                      className="size-3.5 accent-brand"
                    />
                    Back to original
                  </label>
                )}
              </span>
            </div>
            <div className="mt-2 grid gap-3 md:grid-cols-2">
              <label
                htmlFor={`en-${t.key}`}
                className="grid gap-1 text-xs font-semibold text-ink-muted"
              >
                English
                <Textarea
                  id={`en-${t.key}`}
                  name={`en:${t.key}`}
                  defaultValue={t.en}
                  rows={Math.min(8, Math.max(1, Math.ceil(t.en.length / 70)))}
                  className="min-h-0 text-sm font-normal text-ink"
                />
              </label>
              <label
                htmlFor={`fr-${t.key}`}
                className="grid gap-1 text-xs font-semibold text-ink-muted"
              >
                French
                <Textarea
                  id={`fr-${t.key}`}
                  name={`fr:${t.key}`}
                  defaultValue={t.fr}
                  rows={Math.min(8, Math.max(1, Math.ceil(t.fr.length / 70)))}
                  className="min-h-0 text-sm font-normal text-ink"
                />
              </label>
            </div>
            {errors[t.key] && <p className="mt-2 text-sm text-destructive">{errors[t.key]}</p>}
          </fieldset>
        ))}

        <div className="sticky bottom-0 -mx-1 flex flex-wrap gap-2 border-t border-line bg-surface-alt/95 px-1 py-3 backdrop-blur">
          <Button type="submit" name="intent" value="save" disabled={busy}>
            Save draft
          </Button>
          {group.previewPath && (
            <Button type="submit" name="intent" value="preview" variant="outline" disabled={busy}>
              Save and preview
            </Button>
          )}
          <Button
            type="submit"
            name="intent"
            value="publish"
            variant="outline"
            disabled={busy}
            className="border-brand text-brand"
          >
            Save and publish
          </Button>
          {drafts > 0 && (
            <Button type="submit" name="intent" value="discard" variant="ghost" disabled={busy}>
              Discard drafts
            </Button>
          )}
        </div>
      </Form>
    </div>
  );
}
