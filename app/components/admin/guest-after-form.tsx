import { ArrowLeft, ArrowRight, Trash2 } from "lucide-react";
import { Form, Link, useNavigation } from "react-router";
import { ActionStrip, FormActions, Panel } from "~/components/admin/panel";
import { Field } from "~/components/forms/field";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { ASSET_KINDS, type AssetKind, KIND_NAME } from "~/podcast/portal";

export type GuestAfterData = {
  assets: { id: string; kind: AssetKind; url: string }[];
  promoVisible: "now" | "published";
  photosVisible: "now" | "published";
  driveUrl: string;
  episodePublished: boolean;
  maxMb: number;
  canSend: boolean;
  waiting: boolean;
};

const select = "h-11 w-full rounded-md border border-input bg-surface px-3 text-base";

/** The "After the recording" tab: uploads, who sees what, and sending. */
export function GuestAfterForm({
  p,
  errors,
  uploadErrors,
}: {
  p: GuestAfterData;
  errors: Record<string, string>;
  uploadErrors: string[];
}) {
  const busy = useNavigation().state !== "idle";
  const seen = (v: "now" | "published") =>
    v === "now"
      ? "The guest sees these now."
      : p.episodePublished
        ? "The episode is out, so the guest sees these."
        : "Hidden from the guest until the episode is published.";
  const promo = p.assets.filter((a) => a.kind !== "photo");
  const photos = p.assets.filter((a) => a.kind === "photo");

  return (
    <>
      <Panel
        title="Upload"
        description="Posters, cards and photos the guest downloads from their page."
      >
        <Form method="post" encType="multipart/form-data" className="grid gap-6">
          <div className="grid gap-6 sm:grid-cols-[14rem_1fr]">
            <Field id="assetKind" label="Type">
              {(a) => (
                <select {...a} name="kind" defaultValue="poster" className={select}>
                  {ASSET_KINDS.map((k) => (
                    <option key={k} value={k}>
                      {KIND_NAME[k]}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            <Field
              id="assetFiles"
              label="Images"
              help={`JPG, PNG or WebP, up to ${p.maxMb} MB each. Up to 10 at a time.`}
            >
              {(a) => (
                <input
                  {...a}
                  type="file"
                  name="files"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  className={fileInput}
                />
              )}
            </Field>
          </div>
          {uploadErrors.length > 0 && (
            <ul className="grid gap-1 text-sm text-destructive">
              {uploadErrors.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          )}
          <FormActions>
            <Button type="submit" name="intent" value="upload" disabled={busy}>
              {busy ? "Uploading..." : "Upload"}
            </Button>
          </FormActions>
        </Form>
      </Panel>

      <Panel title={`Promo pack (${promo.length})`} description={seen(p.promoVisible)}>
        <AssetGrid items={promo} busy={busy} empty="No posters or cards yet." />
      </Panel>

      <Panel title={`Photos (${photos.length})`} description={seen(p.photosVisible)}>
        <AssetGrid items={photos} busy={busy} empty="No photos yet." />
      </Panel>

      <Panel title="When the guest sees them">
        <Form method="post" className="grid gap-6" noValidate>
          <div className="grid gap-6 sm:grid-cols-2">
            <Field id="promoVisible" label="Promo pack">
              {(a) => (
                <select {...a} name="promoVisible" defaultValue={p.promoVisible} className={select}>
                  <option value="published">When the episode is published</option>
                  <option value="now">Now</option>
                </select>
              )}
            </Field>
            <Field id="photosVisible" label="Photos">
              {(a) => (
                <select
                  {...a}
                  name="photosVisible"
                  defaultValue={p.photosVisible}
                  className={select}
                >
                  <option value="now">Now</option>
                  <option value="published">When the episode is published</option>
                </select>
              )}
            </Field>
          </div>
          <Field
            id="driveUrl"
            label="Google Drive folder (optional)"
            help="For a big set of photos. Share the folder with anyone who has the link. It shows with the photos."
            error={errors.driveUrl}
          >
            {(a) => <Input {...a} name="driveUrl" defaultValue={p.driveUrl} />}
          </Field>
          <FormActions>
            <Button type="submit" name="intent" value="afterSettings" disabled={busy}>
              Save
            </Button>
          </FormActions>
        </Form>
      </Panel>

      <Panel title="Tell the guest">
        <ActionStrip
          title="Send the promo pack"
          text={
            p.waiting
              ? "A message to this guest is already waiting in the send queue."
              : !p.canSend
                ? "Add their WhatsApp number first (Pipeline tab)."
                : "Tells the guest their episode is out, with the link to their page."
          }
        >
          <Form method="post" className="flex flex-wrap gap-2">
            <Button
              type="submit"
              name="intent"
              value="sendPromo"
              size="sm"
              disabled={busy || !p.canSend || p.waiting}
            >
              Send the promo pack
            </Button>
            {p.waiting && (
              <Button asChild size="sm" variant="outline">
                <Link to="/admin/queue">Open the send queue</Link>
              </Button>
            )}
          </Form>
        </ActionStrip>
      </Panel>
    </>
  );
}

/** A file picker the same height and border as the other boxes. */
export const fileInput =
  "h-11 w-full cursor-pointer rounded-md border border-input bg-surface pr-3 text-sm leading-[2.6rem] text-ink-muted file:mr-3 file:h-full file:cursor-pointer file:border-0 file:border-input file:border-r file:bg-surface-alt file:px-4 file:font-semibold file:text-ink";

const iconButton =
  "inline-flex size-8 items-center justify-center rounded-md text-ink-muted hover:bg-surface-alt hover:text-ink disabled:pointer-events-none disabled:opacity-30";

/** Uploaded images as equal tiles: picture, type, then move and remove. */
function AssetGrid({
  items,
  busy,
  empty,
}: {
  items: GuestAfterData["assets"];
  busy: boolean;
  empty: string;
}) {
  if (items.length === 0) return <p className="text-sm text-ink-muted">{empty}</p>;
  return (
    <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {items.map((a) => {
        const same = items.filter((x) => x.kind === a.kind);
        const i = same.indexOf(a);
        return (
          <li key={a.id} className="flex flex-col overflow-hidden rounded-md border border-line">
            <a href={a.url} target="_blank" rel="noopener" className="block bg-surface-alt">
              <img
                src={a.url}
                alt=""
                loading="lazy"
                className="aspect-square w-full object-cover"
              />
            </a>
            <div className="flex items-center justify-between gap-1 px-2 py-1.5">
              <span className="min-w-0 truncate text-xs font-medium text-ink-muted">
                {KIND_NAME[a.kind]}
              </span>
              <Form method="post" className="flex shrink-0 items-center">
                <input type="hidden" name="assetId" value={a.id} />
                <button
                  type="submit"
                  name="intent"
                  value="assetUp"
                  disabled={busy || i === 0}
                  aria-label="Move earlier"
                  title="Move earlier"
                  className={iconButton}
                >
                  <ArrowLeft className="size-4" aria-hidden="true" />
                </button>
                <button
                  type="submit"
                  name="intent"
                  value="assetDown"
                  disabled={busy || i === same.length - 1}
                  aria-label="Move later"
                  title="Move later"
                  className={iconButton}
                >
                  <ArrowRight className="size-4" aria-hidden="true" />
                </button>
                <button
                  type="submit"
                  name="intent"
                  value="assetRemove"
                  disabled={busy}
                  aria-label="Remove"
                  title="Remove"
                  onClick={(e) => {
                    if (!window.confirm("Remove this image?")) e.preventDefault();
                  }}
                  className={`${iconButton} text-destructive hover:bg-destructive/10 hover:text-destructive`}
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </button>
              </Form>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
