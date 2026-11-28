import { ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";
import { Logo } from "~/components/brand/logo";
import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "~/components/ui/card";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Separator } from "~/components/ui/separator";
import { Textarea } from "~/components/ui/textarea";

/**
 * The FTH design system in one page (ADR 0008). Every screen should be built
 * from what is shown here. If something new is needed, add it here first.
 */
const COLOURS = [
  { name: "brand", hex: "#0D4528", use: "Main actions, links, focus. Matches the logo." },
  { name: "brand-hover", hex: "#0A361F", use: "Hover and pressed states." },
  { name: "brand-tint", hex: "#E7EFEA", use: "Selected and highlighted backgrounds." },
  { name: "ink", hex: "#111412", use: "Main text." },
  { name: "ink-muted", hex: "#5B635E", use: "Secondary text and labels." },
  { name: "line", hex: "#E3E6E4", use: "Borders and dividers." },
  { name: "surface", hex: "#FFFFFF", use: "Page background." },
  { name: "surface-alt", hex: "#F5F6F5", use: "Alternate bands and admin background." },
  { name: "stage", hex: "#0E1A13", use: "Optional dark hero band." },
];

function Section({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  return (
    <section className="rounded-lg border border-line bg-surface p-6 sm:p-8">
      <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
      <p className="mt-1 text-sm text-ink-muted">{note}</p>
      <div className="mt-6">{children}</div>
    </section>
  );
}

export default function DesignSystem() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Design system</h1>
        <p className="mt-2 max-w-prose text-ink-muted">
          Everything FTH screens are built from. Source of truth: ADR 0008 and{" "}
          <code className="rounded bg-surface-alt px-1.5 py-0.5 text-sm">app/app.css</code>.
        </p>
      </div>

      <Section title="Logo" note="Always the official file. Never redraw it or type it out.">
        <div className="flex flex-wrap items-end gap-10">
          <div>
            <Logo height={28} />
            <p className="mt-2 text-xs text-ink-muted">Mark, 28px (header)</p>
          </div>
          <div>
            <Logo variant="full" height={96} />
            <p className="mt-2 text-xs text-ink-muted">Full logo with tagline</p>
          </div>
          <div className="rounded-lg bg-stage p-4">
            <div className="rounded-md bg-surface p-2">
              <Logo height={28} />
            </div>
            <p className="mt-2 text-xs text-white/70">On dark: keep a white panel</p>
          </div>
        </div>
      </Section>

      <Section title="Colours" note="One accent, used with intent. Everything else is neutral.">
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {COLOURS.map((c) => (
            <li key={c.name} className="flex gap-3">
              <span
                className="size-12 shrink-0 rounded-md border border-line"
                style={{ backgroundColor: c.hex }}
              />
              <span className="text-sm">
                <span className="block font-semibold">{c.name}</span>
                <span className="block font-mono text-xs text-ink-muted">{c.hex}</span>
                <span className="block text-ink-muted">{c.use}</span>
              </span>
            </li>
          ))}
        </ul>
      </Section>

      <Section
        title="Type"
        note="Inter only. 100 to 300 for very large display, 400 for text, 600 for headings."
      >
        <div className="space-y-5">
          <p className="text-5xl font-light leading-tight tracking-tight sm:text-6xl">
            Display, light
          </p>
          <p className="text-3xl font-semibold tracking-tight">Page heading</p>
          <p className="text-xl font-semibold tracking-tight">Section heading</p>
          <p className="max-w-prose">
            Body text. Short, plain sentences. Line length stays under about 70 characters so it is
            easy to read on a phone.
          </p>
          <p className="text-sm text-ink-muted">Secondary text and help</p>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand">
            Section label
          </p>
        </div>
      </Section>

      <Section
        title="Buttons"
        note="Default height is 44px so they are easy to tap. One primary button per screen."
      >
        <div className="flex flex-wrap items-center gap-3">
          <Button>Primary</Button>
          <Button variant="outline">Secondary</Button>
          <Button variant="ghost">Quiet</Button>
          <Button variant="link">Link</Button>
          <Button variant="destructive">Remove</Button>
          <Button disabled>Disabled</Button>
        </div>
        <Separator className="my-6" />
        <div className="flex flex-wrap items-center gap-3">
          <Button size="lg">
            Large <ArrowUpRight data-icon="inline-end" />
          </Button>
          <Button>Default</Button>
          <Button size="sm">Small (admin only)</Button>
        </div>
      </Section>

      <Section title="Form fields" note="Labels always visible. Help text under the field.">
        <div className="grid max-w-md gap-6">
          <div className="grid gap-2">
            <Label htmlFor="ds-name">Full name</Label>
            <Input id="ds-name" placeholder="Akumbom Wesley" autoComplete="off" />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="ds-phone">WhatsApp number</Label>
            <Input id="ds-phone" inputMode="tel" placeholder="6XX XXX XXX" autoComplete="off" />
            <p className="text-sm text-ink-muted">We only use it to confirm your place.</p>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="ds-error">With an error</Label>
            <Input id="ds-error" aria-invalid="true" aria-describedby="ds-error-msg" />
            <p id="ds-error-msg" className="text-sm text-destructive">
              Please enter a number with 9 digits.
            </p>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="ds-note">Message</Label>
            <Textarea id="ds-note" rows={3} />
          </div>
        </div>
      </Section>

      <Section title="Status" note="Badges for states. Colour is never the only signal.">
        <div className="flex flex-wrap gap-2">
          <Badge>Confirmed</Badge>
          <Badge variant="secondary">Waitlist #4</Badge>
          <Badge variant="outline">Draft</Badge>
          <Badge variant="destructive">Refused</Badge>
        </div>
      </Section>

      <Section title="Messages and cards" note="Alerts for feedback. Cards for grouped content.">
        <div className="grid gap-4 lg:grid-cols-2">
          <Alert>
            <AlertTitle>You're in</AlertTitle>
            <AlertDescription>Seat 23 is yours. We'll confirm two days before.</AlertDescription>
          </Alert>
          <Alert variant="destructive">
            <AlertTitle>Something is missing</AlertTitle>
            <AlertDescription>Please add your WhatsApp number.</AlertDescription>
          </Alert>
          <Card>
            <CardHeader>
              <CardTitle>Card title</CardTitle>
              <CardDescription>Short supporting text.</CardDescription>
            </CardHeader>
            <CardContent className="text-sm">Card content goes here.</CardContent>
          </Card>
        </div>
      </Section>
    </div>
  );
}
