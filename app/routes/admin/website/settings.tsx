import { ArrowDown, ArrowUp } from "lucide-react";
import { data, Form, redirect, useNavigation } from "react-router";
import { teamMemberContext } from "~/auth/session.server";
import { normalizePhone } from "~/common-ground/phone.server";
import { Alert, AlertDescription } from "~/components/ui/alert";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import {
  HOME_SECTIONS,
  imageUrl,
  type ListItem,
  moveItem,
  NAV_ITEMS,
  type NavId,
  type SectionId,
  type SiteSettings,
} from "~/content/settings";
import {
  discardSettingsDraft,
  editableSettings,
  publishSettings,
  restoreSettings,
  saveSettingsDraft,
  settingsHistory,
} from "~/content/settings.server";
import { getDb } from "~/db";
import { en } from "~/i18n";
import { logAudit, requestIp } from "~/lib/audit.server";
import { listDbMedia, maxUploadBytes, savePhoto } from "~/lib/media.server";
import { cn } from "~/lib/utils";
import { listEpisodes } from "~/podcast/episodes.server";
import { cleanUrl } from "~/podcast/guest-profile";
import { episodeLabel } from "~/podcast/slug";
import type { Route } from "./+types/settings";

/**
 * Website CMS: everything on the public site that isn't text (Sprint 6).
 * One page per area; all areas share one draft, published together.
 */
const AREAS = {
  brand: { title: "Brand and logo", preview: "/" },
  menus: { title: "Menus", preview: "/" },
  home: { title: "Home page layout", preview: "/" },
  contact: { title: "Contact and social", preview: "/about" },
  announcement: { title: "Announcement bar", preview: "/" },
} as const;
type Area = keyof typeof AREAS;
const isArea = (v: string): v is Area => v in AREAS;

const IMAGE_SLOTS = {
  logoHeader: {
    label: "Header logo",
    help: "Top left of every page. Leave on the official logo unless the brand changes.",
  },
  logoFooter: { label: "Footer logo", help: "Bottom of every page." },
  shareImage: {
    label: "Share picture",
    help: "Shown when a page is shared on WhatsApp or social media. Episode pages use their own picture.",
  },
  aboutImage: {
    label: "About photo",
    help: "The photo on the About page and in the home page's About block. Leave on automatic to use the latest episode.",
  },
} as const;
type Slot = keyof typeof IMAGE_SLOTS;
const SLOTS_FOR: Record<Area, Slot[]> = {
  brand: ["logoHeader", "logoFooter", "shareImage"],
  menus: [],
  home: ["aboutImage"],
  contact: [],
  announcement: [],
};

const when = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Douala",
  }).format(new Date(iso));

export const meta = () => [{ title: "Website CMS | Team" }];

export async function loader({ params }: Route.LoaderArgs) {
  if (!isArea(params.area)) throw data(null, { status: 404 });
  const db = getDb();
  const [editable, media, episodes, history] = await Promise.all([
    editableSettings(db),
    SLOTS_FOR[params.area].length ? listDbMedia() : Promise.resolve([]),
    params.area === "home" ? listEpisodes(db) : Promise.resolve([]),
    settingsHistory(db),
  ]);
  return {
    area: params.area,
    title: AREAS[params.area].title,
    ...editable,
    media: media.map((m) => ({ ...m, url: imageUrl(m.key) })),
    maxMb: maxUploadBytes() / 1024 / 1024,
    episodes: episodes
      .filter((e) => e.status === "published")
      .map((e) => ({ id: e.id, label: `${episodeLabel(e.number)} · ${e.title}` })),
    history: history.map((h) => ({ ...h, at: when(h.at) })),
  };
}

/** Rebuilds an ordered list from the form: hidden ids in order, plus "show" ticks. */
function listFrom<T extends string>(form: FormData, name: string, fallback: ListItem<T>[]) {
  const ids = form.getAll(`${name}`).map(String) as T[];
  if (ids.length === 0) return fallback;
  return ids.map((id) => ({ id, visible: form.get(`${name}:show:${id}`) === "on" }));
}

export async function action({ request, params, context }: Route.ActionArgs) {
  const member = context.get(teamMemberContext);
  if (!member) throw redirect("/auth/sign-in");
  if (!isArea(params.area)) throw data(null, { status: 404 });
  const area = params.area;
  const db = getDb();
  const form = await request.formData();
  const intent = String(form.get("intent") ?? "save");
  const audit = (action: string, details: Record<string, string | number> = {}) =>
    logAudit(db, {
      actorType: "team",
      actorId: member.id,
      action,
      targetType: "website",
      targetId: area,
      details,
      ip: requestIp(request),
    });

  if (intent === "discard") {
    await discardSettingsDraft(db);
    await audit("website.settings_discarded");
    return { notice: "Draft discarded. The live site is unchanged." };
  }
  if (intent === "restore") {
    await restoreSettings(db, Number(form.get("historyId")), member.id);
    await audit("website.settings_restored");
    return { notice: "That version is back as a draft. Preview it, then publish." };
  }

  const { settings: current } = await editableSettings(db);
  const next: SiteSettings = structuredClone(current);
  const errors: Record<string, string> = {};

  // Image slots: choose from the library, or upload a new one into the slot.
  for (const slot of SLOTS_FOR[area]) {
    const file = form.get(`upload:${slot}`);
    if (file instanceof File && file.size > 0) {
      const saved = await savePhoto("site", file, {
        label: IMAGE_SLOTS[slot].label,
        createdBy: member.id,
      });
      if (!saved.ok) errors[slot] = saved.error;
      else next[slot] = saved.key;
    } else {
      const chosen = String(form.get(slot) ?? "");
      next[slot] = chosen || null;
    }
  }

  if (area === "menus") {
    next.headerMenu = listFrom<NavId>(form, "headerMenu", current.headerMenu);
    next.footerMenu = listFrom<NavId>(form, "footerMenu", current.footerMenu);
  }
  if (area === "home") {
    next.homeSections = listFrom<SectionId>(form, "homeSections", current.homeSections);
    next.featuredEpisode = String(form.get("featuredEpisode") ?? "latest") || "latest";
  }
  if (area === "contact") {
    const t = (k: string) => String(form.get(k) ?? "").trim();
    const phone = normalizePhone("CM", t("whatsapp"));
    if (!phone.ok) errors.whatsapp = "That doesn't look like a WhatsApp number.";
    else next.contact.whatsapp = phone.e164;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t("email")))
      errors.email = "That email doesn't look right.";
    else next.contact.email = t("email");
    for (const k of ["youtube", "instagram", "tiktok", "facebook", "linkedin"] as const) {
      const raw = t(k);
      if (!raw) {
        if (k === "youtube") errors.youtube = "The YouTube link is needed.";
        else next.contact[k] = "";
        continue;
      }
      const url = cleanUrl(raw);
      if (!url) errors[k] = "Add a full web address.";
      else next.contact[k] = url;
    }
  }
  if (area === "announcement") {
    const t = (k: string) => String(form.get(k) ?? "").trim();
    next.announcement.enabled = form.get("enabled") === "on";
    next.announcement.textEn = t("textEn").slice(0, 200);
    next.announcement.textFr = t("textFr").slice(0, 200);
    const link = t("link");
    if (!link) next.announcement.link = "";
    else if (link.startsWith("/") && !link.startsWith("//")) next.announcement.link = link;
    else {
      const url = cleanUrl(link);
      if (!url)
        errors.link = "Use a page on this site (like /common-ground) or a full web address.";
      else next.announcement.link = url;
    }
    if (next.announcement.enabled && !next.announcement.textEn && !next.announcement.textFr) {
      errors.textEn = "Write the announcement before switching it on.";
    }
  }

  // Moving an item up or down in a list.
  const move = /^move:(headerMenu|footerMenu|homeSections):([\w-]+):(up|down)$/.exec(intent);
  if (move) {
    const [, list, id, dir] = move as unknown as [
      string,
      "headerMenu" | "footerMenu" | "homeSections",
      string,
      "up" | "down",
    ];
    (next as Record<string, unknown>)[list] = moveItem(next[list] as ListItem<string>[], id, dir);
  }

  if (Object.keys(errors).length > 0) return { errors };
  await saveSettingsDraft(db, next, member.id);
  if (move) return { notice: "Moved. Saved as a draft." };

  if (intent === "publish") {
    await publishSettings(db, member.id);
    await audit("website.settings_published");
    return { notice: "Published. The changes are live." };
  }
  await audit("website.settings_saved");
  if (intent === "preview") {
    throw redirect(`/admin/website/preview?on=1&to=${encodeURIComponent(AREAS[area].preview)}`);
  }
  return { notice: "Saved as a draft. Preview, then publish to put it live." };
}

function OrderList<T extends string>({
  name,
  items,
  labelOf,
  busy,
}: {
  name: string;
  items: ListItem<T>[];
  labelOf: (id: T) => string;
  busy: boolean;
}) {
  return (
    <ol className="grid gap-2">
      {items.map((item, i) => (
        <li
          key={item.id}
          className={cn(
            "flex items-center gap-3 rounded-md border border-line bg-surface px-3 py-2",
            !item.visible && "opacity-60",
          )}
        >
          <input type="hidden" name={name} value={item.id} />
          <span className="w-5 text-xs font-semibold text-ink-muted">{i + 1}</span>
          <span className="min-w-0 flex-1 truncate text-sm font-medium">{labelOf(item.id)}</span>
          <label className="flex items-center gap-1.5 text-xs text-ink-muted">
            <input
              type="checkbox"
              name={`${name}:show:${item.id}`}
              defaultChecked={item.visible}
              className="size-4 accent-brand"
            />
            Show
          </label>
          <span className="flex">
            <Button
              type="submit"
              name="intent"
              value={`move:${name}:${item.id}:up`}
              size="icon"
              variant="ghost"
              disabled={busy || i === 0}
              aria-label={`Move ${labelOf(item.id)} up`}
              className="size-8"
            >
              <ArrowUp className="size-4" />
            </Button>
            <Button
              type="submit"
              name="intent"
              value={`move:${name}:${item.id}:down`}
              size="icon"
              variant="ghost"
              disabled={busy || i === items.length - 1}
              aria-label={`Move ${labelOf(item.id)} down`}
              className="size-8"
            >
              <ArrowDown className="size-4" />
            </Button>
          </span>
        </li>
      ))}
    </ol>
  );
}

const box = "grid gap-4 rounded-lg border border-line bg-surface p-5";

export default function SettingsArea({ loaderData, actionData }: Route.ComponentProps) {
  const d = loaderData;
  const s = d.settings;
  const busy = useNavigation().state !== "idle";
  const errors: Record<string, string> =
    (actionData && "errors" in actionData && actionData.errors) || {};
  const navLabel = (id: NavId) => en[NAV_ITEMS[id].label];

  return (
    <div className="max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">{d.title}</h1>
        {d.hasDraft && (
          <Badge className="bg-amber-500 text-white hover:bg-amber-500">Draft not published</Badge>
        )}
      </div>

      {actionData && "notice" in actionData && (
        <Alert className="mt-5">
          <AlertDescription>{actionData.notice}</AlertDescription>
        </Alert>
      )}
      {Object.keys(errors).length > 0 && (
        <Alert variant="destructive" className="mt-5">
          <AlertDescription>Something needs a fix below. Nothing was saved.</AlertDescription>
        </Alert>
      )}

      <Form method="post" encType="multipart/form-data" className="mt-6 grid gap-5">
        {SLOTS_FOR[d.area].map((slot) => (
          <fieldset key={slot} className={box}>
            <legend className="sr-only">{IMAGE_SLOTS[slot].label}</legend>
            <div>
              <p className="font-semibold">{IMAGE_SLOTS[slot].label}</p>
              <p className="text-sm text-ink-muted">{IMAGE_SLOTS[slot].help}</p>
            </div>
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
              <label className="cursor-pointer">
                <input
                  type="radio"
                  name={slot}
                  value=""
                  defaultChecked={!s[slot]}
                  className="peer sr-only"
                />
                <span className="flex aspect-square items-center justify-center rounded-md border-2 border-line bg-surface-alt p-2 text-center text-xs font-semibold text-ink-muted peer-checked:border-brand peer-checked:text-brand">
                  {slot.startsWith("logo") ? "Official FTH logo" : "Automatic"}
                </span>
              </label>
              {d.media.map((m) => (
                <label key={m.key} className="cursor-pointer">
                  <input
                    type="radio"
                    name={slot}
                    value={m.key}
                    defaultChecked={s[slot] === m.key}
                    className="peer sr-only"
                  />
                  <img
                    src={m.url}
                    alt={m.label || "Uploaded image"}
                    className="aspect-square w-full rounded-md border-2 border-line bg-surface-alt object-contain p-1 peer-checked:border-brand"
                  />
                </label>
              ))}
            </div>
            <label className="grid gap-1 text-sm">
              <span className="font-medium">Or upload a new one</span>
              <input
                type="file"
                name={`upload:${slot}`}
                accept="image/jpeg,image/png,image/webp"
                className="max-w-full text-sm file:mr-3 file:rounded-md file:border-0 file:bg-surface-alt file:px-3 file:py-2 file:font-semibold"
              />
              <span className="text-xs text-ink-muted">
                JPG, PNG or WebP, up to {d.maxMb} MB. For logos, a PNG with a transparent background
                works best.
              </span>
            </label>
            {errors[slot] && <p className="text-sm text-destructive">{errors[slot]}</p>}
          </fieldset>
        ))}

        {d.area === "menus" && (
          <>
            <fieldset className={box}>
              <legend className="font-semibold">Header menu</legend>
              <OrderList name="headerMenu" items={s.headerMenu} labelOf={navLabel} busy={busy} />
            </fieldset>
            <fieldset className={box}>
              <legend className="font-semibold">Footer links</legend>
              <OrderList name="footerMenu" items={s.footerMenu} labelOf={navLabel} busy={busy} />
            </fieldset>
            <p className="text-sm text-ink-muted">
              The link names are edited in Website CMS, Menu, footer and site name.
            </p>
          </>
        )}

        {d.area === "home" && (
          <>
            <fieldset className={box}>
              <legend className="font-semibold">Sections, top to bottom</legend>
              <OrderList
                name="homeSections"
                items={s.homeSections}
                labelOf={(id: SectionId) => HOME_SECTIONS[id]}
                busy={busy}
              />
            </fieldset>
            <fieldset className={box}>
              <legend className="font-semibold">Featured episode</legend>
              <select
                name="featuredEpisode"
                defaultValue={s.featuredEpisode}
                aria-label="Featured episode"
                className="h-11 w-full rounded-md border border-input bg-surface px-3 text-base"
              >
                <option value="latest">Always the latest episode</option>
                {d.episodes.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.label}
                  </option>
                ))}
              </select>
            </fieldset>
          </>
        )}

        {d.area === "contact" && (
          <fieldset className={box}>
            <legend className="sr-only">Contact and social</legend>
            {(
              [
                [
                  "whatsapp",
                  "WhatsApp number",
                  s.contact.whatsapp,
                  "Used for every WhatsApp button and the footer.",
                ],
                ["email", "Email", s.contact.email, ""],
                ["youtube", "YouTube channel", s.contact.youtube, ""],
                [
                  "instagram",
                  "Instagram (optional)",
                  s.contact.instagram,
                  "Shown in the footer when filled in.",
                ],
                ["tiktok", "TikTok (optional)", s.contact.tiktok, ""],
                ["facebook", "Facebook (optional)", s.contact.facebook, ""],
                ["linkedin", "LinkedIn (optional)", s.contact.linkedin, ""],
              ] as const
            ).map(([name, label, value, help]) => (
              <label key={name} htmlFor={`c-${name}`} className="grid gap-1 text-sm font-medium">
                {label}
                <Input
                  id={`c-${name}`}
                  name={name}
                  defaultValue={value}
                  aria-invalid={errors[name] ? true : undefined}
                />
                {help && <span className="text-xs font-normal text-ink-muted">{help}</span>}
                {errors[name] && (
                  <span className="font-normal text-destructive">{errors[name]}</span>
                )}
              </label>
            ))}
          </fieldset>
        )}

        {d.area === "announcement" && (
          <fieldset className={box}>
            <legend className="sr-only">Announcement bar</legend>
            <label className="flex items-center gap-3 text-sm font-semibold">
              <input
                type="checkbox"
                name="enabled"
                defaultChecked={s.announcement.enabled}
                className="size-5 accent-brand"
              />
              Show the announcement bar on every page
            </label>
            <label htmlFor="a-textEn" className="grid gap-1 text-sm font-medium">
              Text in English
              <Input
                id="a-textEn"
                name="textEn"
                maxLength={200}
                defaultValue={s.announcement.textEn}
                placeholder="Common Ground #1 applications are open"
              />
              {errors.textEn && (
                <span className="font-normal text-destructive">{errors.textEn}</span>
              )}
            </label>
            <label htmlFor="a-textFr" className="grid gap-1 text-sm font-medium">
              Text in French
              <Input
                id="a-textFr"
                name="textFr"
                maxLength={200}
                defaultValue={s.announcement.textFr}
                placeholder="Les inscriptions à Common Ground #1 sont ouvertes"
              />
            </label>
            <label htmlFor="a-link" className="grid gap-1 text-sm font-medium">
              Link (optional)
              <Input
                id="a-link"
                name="link"
                defaultValue={s.announcement.link}
                placeholder="/common-ground"
              />
              <span className="text-xs font-normal text-ink-muted">
                A page on this site, like /common-ground, or a full web address.
              </span>
              {errors.link && <span className="font-normal text-destructive">{errors.link}</span>}
            </label>
          </fieldset>
        )}

        <div className="sticky bottom-0 -mx-1 flex flex-wrap gap-2 border-t border-line bg-surface-alt/95 px-1 py-3 backdrop-blur">
          <Button type="submit" name="intent" value="save" disabled={busy}>
            Save draft
          </Button>
          <Button type="submit" name="intent" value="preview" variant="outline" disabled={busy}>
            Save and preview
          </Button>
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
          {d.hasDraft && (
            <Button type="submit" name="intent" value="discard" variant="ghost" disabled={busy}>
              Discard draft
            </Button>
          )}
        </div>
      </Form>

      {d.history.length > 0 && (
        <details className="mt-8 rounded-lg border border-line bg-surface p-4">
          <summary className="cursor-pointer text-sm font-semibold">History</summary>
          <ul className="mt-3 grid gap-2">
            {d.history.map((h) => (
              <li key={h.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="text-ink-muted">
                  Published {h.at}
                  {h.by ? ` by ${h.by}` : ""}
                </span>
                <Form method="post">
                  <input type="hidden" name="historyId" value={h.id} />
                  <Button
                    type="submit"
                    name="intent"
                    value="restore"
                    size="sm"
                    variant="outline"
                    disabled={busy}
                  >
                    Bring back as draft
                  </Button>
                </Form>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
