import { Form, useNavigation } from "react-router";
import { fileInput } from "~/components/admin/guest-after-form";
import { Panel } from "~/components/admin/panel";
import { Field } from "~/components/forms/field";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Textarea } from "~/components/ui/textarea";

const BLANK_ROWS = 3;

export type ProfileData = {
  photo: string | null;
  maxMb: number;
  values: { name: string; role: string; organisation: string; bioEn: string; bioFr: string };
  links: { label: string; url: string; description: string }[];
};

/** The Profile tab: photo, who they are, and their links. */
export function GuestProfileForm({
  p,
  errors,
  photoError,
}: {
  p: ProfileData;
  errors: Record<string, string>;
  photoError?: string;
}) {
  const busy = useNavigation().state !== "idle";
  const v = p.values;
  const rows = [
    ...p.links,
    ...Array.from({ length: BLANK_ROWS }, () => ({ label: "", url: "", description: "" })),
  ];

  return (
    <>
      {/* Photo: its own form, so a big upload never loses profile edits */}
      <Panel
        title="Photo"
        description="A clear portrait, square or upright. Without one, the site uses the episode picture."
      >
        <div className="grid gap-5 sm:grid-cols-[7rem_1fr] sm:items-center">
          {p.photo ? (
            <img src={p.photo} alt="" className="aspect-square w-28 rounded-md object-cover" />
          ) : (
            <div className="flex aspect-square w-28 items-center justify-center rounded-md bg-surface-alt text-xs text-ink-muted">
              No photo
            </div>
          )}
          <Form method="post" encType="multipart/form-data" className="grid gap-3">
            <Field
              id="photo"
              label="New photo"
              help={`JPG, PNG or WebP, up to ${p.maxMb} MB.`}
              error={photoError}
            >
              {(a) => (
                <input
                  {...a}
                  type="file"
                  name="photo"
                  accept="image/jpeg,image/png,image/webp"
                  className={fileInput}
                />
              )}
            </Field>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" name="intent" value="photo" size="sm" disabled={busy}>
                Upload photo
              </Button>
              {p.photo && (
                <Button
                  type="submit"
                  name="intent"
                  value="removePhoto"
                  size="sm"
                  variant="ghost"
                  disabled={busy}
                >
                  Remove photo
                </Button>
              )}
            </div>
          </Form>
        </div>
      </Panel>

      <Form method="post" className="grid gap-6" noValidate>
        <Panel title="Profile" description="Shown on their public guest page.">
          <Field id="name" label="Name" error={errors.name}>
            {(a) => <Input {...a} name="name" defaultValue={v.name} />}
          </Field>
          <div className="grid gap-6 sm:grid-cols-2">
            <Field id="role" label="Role" help="For example: Founder">
              {(a) => <Input {...a} name="role" defaultValue={v.role} />}
            </Field>
            <Field id="organisation" label="Organisation" help="For example: AFRIQ">
              {(a) => <Input {...a} name="organisation" defaultValue={v.organisation} />}
            </Field>
          </div>
          <Field id="bioEn" label="Bio" help="A few sentences about who they are and their work.">
            {(a) => <Textarea {...a} name="bioEn" rows={5} defaultValue={v.bioEn} />}
          </Field>
          <Field id="bioFr" label="Bio in French (optional)">
            {(a) => <Textarea {...a} name="bioFr" rows={4} defaultValue={v.bioFr} />}
          </Field>
        </Panel>

        <Panel
          title="Links to follow"
          description="Their own accounts and their organisation's. Empty rows are ignored; clear a row to remove it."
        >
          {errors.links && <p className="text-sm text-destructive">{errors.links}</p>}
          <ol className="grid gap-4">
            {rows.map((l, i) => (
              <li
                // biome-ignore lint/suspicious/noArrayIndexKey: rows are positional form fields
                key={i}
                className="grid gap-4 rounded-md border border-line p-4 sm:grid-cols-2"
              >
                <Field id={`linkLabel${i}`} label="Name">
                  {(a) => <Input {...a} name="linkLabel" defaultValue={l.label} />}
                </Field>
                <Field id={`linkUrl${i}`} label="Web address">
                  {(a) => (
                    <Input
                      {...a}
                      name="linkUrl"
                      defaultValue={l.url}
                      aria-invalid={errors[`link${i}`] ? true : undefined}
                    />
                  )}
                </Field>
                <Field id={`linkDescription${i}`} label="What it is" className="sm:col-span-2">
                  {(a) => <Input {...a} name="linkDescription" defaultValue={l.description} />}
                </Field>
                {errors[`link${i}`] && (
                  <p className="text-sm text-destructive sm:col-span-2">{errors[`link${i}`]}</p>
                )}
              </li>
            ))}
          </ol>
          <p className="text-sm text-ink-muted">
            Need more rows? Save: there are always {BLANK_ROWS} empty rows at the end.
          </p>
        </Panel>

        <div className="flex flex-wrap gap-2">
          <Button type="submit" name="intent" value="profile" disabled={busy}>
            Save profile and links
          </Button>
        </div>
      </Form>
    </>
  );
}
