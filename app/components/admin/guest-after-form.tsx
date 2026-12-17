import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { Form, Link, useNavigation } from "react-router";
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

const GROUPS: { title: string; kinds: AssetKind[] }[] = [
  { title: "Promo pack", kinds: ["poster", "quote", "scripture"] },
  { title: "Photos", kinds: ["photo"] },
];

const select = "h-11 w-full rounded-md border border-input bg-surface px-3 text-base";

/** Promo pack and photos for the guest page, and when the guest sees them. */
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
  const visibleText = (v: "now" | "published") =>
    v === "now"
      ? "The guest sees these now."
      : p.episodePublished
        ? "The episode is out, so the guest sees these."
        : "Hidden until the episode is published.";

  return (
    <section className="mb-8 grid gap-6 rounded-lg border border-line bg-surface p-6">
      <div>
        <h2 className="font-semibold">After the recording</h2>
        <p className="mt-1 text-sm text-ink-muted">
          Posters, cards and photos the guest downloads from their page.
        </p>
      </div>

      <Form
        method="post"
        encType="multipart/form-data"
        className="grid gap-4 rounded-md bg-surface-alt p-4 sm:grid-cols-[12rem_1fr_auto] sm:items-end"
      >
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
              className="max-w-full text-sm file:mr-3 file:rounded-md file:border-0 file:bg-surface file:px-3 file:py-2 file:font-semibold"
            />
          )}
        </Field>
        <Button type="submit" name="intent" value="upload" disabled={busy}>
          {busy ? "Uploading..." : "Upload"}
        </Button>
        {uploadErrors.length > 0 && (
          <ul className="grid gap-1 text-sm text-destructive sm:col-span-3">
            {uploadErrors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        )}
      </Form>

      {GROUPS.map((group) => {
        const items = p.assets.filter((a) => group.kinds.includes(a.kind));
        return (
          <div key={group.title}>
            <h3 className="text-sm font-semibold">
              {group.title} <span className="font-normal text-ink-muted">({items.length})</span>
            </h3>
            {items.length === 0 ? (
              <p className="mt-2 text-sm text-ink-muted">Nothing uploaded yet.</p>
            ) : (
              <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {items.map((a) => {
                  const same = items.filter((x) => x.kind === a.kind);
                  const i = same.indexOf(a);
                  return (
                    <li key={a.id} className="rounded-md border border-line p-2">
                      <a href={a.url} target="_blank" rel="noopener">
                        <img
                          src={a.url}
                          alt=""
                          loading="lazy"
                          className="aspect-square w-full rounded-sm bg-surface-alt object-cover"
                        />
                      </a>
                      <div className="mt-2 flex items-center justify-between gap-1">
                        <span className="truncate text-xs font-medium text-ink-muted">
                          {KIND_NAME[a.kind]}
                        </span>
                        <Form method="post" className="flex shrink-0">
                          <input type="hidden" name="assetId" value={a.id} />
                          <button
                            type="submit"
                            name="intent"
                            value="assetUp"
                            disabled={busy || i === 0}
                            aria-label="Move earlier"
                            className="inline-flex size-7 items-center justify-center rounded text-ink-muted hover:bg-surface-alt disabled:opacity-30"
                          >
                            <ArrowUp className="size-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="submit"
                            name="intent"
                            value="assetDown"
                            disabled={busy || i === same.length - 1}
                            aria-label="Move later"
                            className="inline-flex size-7 items-center justify-center rounded text-ink-muted hover:bg-surface-alt disabled:opacity-30"
                          >
                            <ArrowDown className="size-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="submit"
                            name="intent"
                            value="assetRemove"
                            disabled={busy}
                            aria-label="Remove"
                            onClick={(e) => {
                              if (!window.confirm("Remove this image?")) e.preventDefault();
                            }}
                            className="inline-flex size-7 items-center justify-center rounded text-destructive hover:bg-destructive/10"
                          >
                            <Trash2 className="size-3.5" aria-hidden="true" />
                          </button>
                        </Form>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        );
      })}

      <Form method="post" className="grid gap-6 border-line border-t pt-6" noValidate>
        <div className="grid gap-6 sm:grid-cols-2">
          <Field
            id="promoVisible"
            label="Guest sees the promo pack"
            help={visibleText(p.promoVisible)}
          >
            {(a) => (
              <select {...a} name="promoVisible" defaultValue={p.promoVisible} className={select}>
                <option value="published">When the episode is published</option>
                <option value="now">Now</option>
              </select>
            )}
          </Field>
          <Field
            id="photosVisible"
            label="Guest sees the photos"
            help={visibleText(p.photosVisible)}
          >
            {(a) => (
              <select {...a} name="photosVisible" defaultValue={p.photosVisible} className={select}>
                <option value="now">Now</option>
                <option value="published">When the episode is published</option>
              </select>
            )}
          </Field>
        </div>
        <Field
          id="driveUrl"
          label="Google Drive folder (optional)"
          help="For a big set of photos. Make sure the folder is shared with anyone who has the link."
          error={errors.driveUrl}
        >
          {(a) => <Input {...a} name="driveUrl" defaultValue={p.driveUrl} />}
        </Field>
        <div>
          <Button type="submit" name="intent" value="afterSettings" disabled={busy}>
            Save
          </Button>
        </div>
      </Form>

      <div className="rounded-md bg-surface-alt p-4">
        <p className="text-sm font-semibold">Send the promo pack</p>
        <p className="mt-1 text-sm text-ink-muted">
          {p.waiting
            ? "A message to this guest is already waiting in the send queue."
            : !p.canSend
              ? "Add their WhatsApp number first."
              : "Tells the guest their episode is out, with the link to their page."}
        </p>
        <Form method="post" className="mt-3 flex flex-wrap gap-2">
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
      </div>
    </section>
  );
}
