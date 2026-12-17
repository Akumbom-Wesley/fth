import type { ReactNode } from "react";
import { Alert, AlertDescription } from "~/components/ui/alert";
import { cn } from "~/lib/utils";

/**
 * Team area page layout (Akumbom, 17 Dec 2026: same spacing everywhere).
 *
 *   <Page width="form">          one column of forms (max 56rem)
 *   <Page width="wide">          detail pages, lists and tables (max 80rem)
 *   <Page width="full">          boards and dashboards (whole width)
 *
 * Pages are centred in the space beside the menu, so a wide screen has
 * even margins instead of an empty band on the right.
 *
 * Inside: a PageHeader, then Panels, all 24px apart.
 */
const WIDTH = { form: "max-w-4xl", wide: "max-w-7xl", full: "" } as const;

export function Page({
  width = "wide",
  children,
}: {
  width?: keyof typeof WIDTH;
  children: ReactNode;
}) {
  return <div className={cn("mx-auto grid w-full min-w-0 gap-6", WIDTH[width])}>{children}</div>;
}

/** The top of every team page: small label, title, one line, buttons on the right. */
export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        {eyebrow && (
          <p className="mb-1 text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">
            {eyebrow}
          </p>
        )}
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="mt-1 text-sm text-ink-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

/** A dashed box for "nothing here yet". */
export function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-lg border border-line border-dashed bg-surface p-8 text-center text-sm text-ink-muted">
      {children}
    </p>
  );
}

/**
 * One box on a team page: a header (title, short line, optional badge or
 * link on the right) and a body. Every box uses the same padding and gaps,
 * so pages line up.
 */
export function Panel({
  title,
  description,
  aside,
  children,
  className,
  flush = false,
}: {
  title: ReactNode;
  description?: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
  /** No padding inside: for tables and lists that run edge to edge. */
  flush?: boolean;
}) {
  return (
    <section className={cn("rounded-lg border border-line bg-surface", className)}>
      <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 border-line border-b px-5 py-4 sm:px-6">
        <div className="min-w-0">
          <h2 className="font-semibold">{title}</h2>
          {description && <p className="mt-0.5 text-sm text-ink-muted">{description}</p>}
        </div>
        {aside && <div className="shrink-0">{aside}</div>}
      </header>
      {flush ? (
        <div className="overflow-x-auto">{children}</div>
      ) : (
        <div className="grid gap-6 p-5 sm:p-6">{children}</div>
      )}
    </section>
  );
}

/** A grey strip inside a panel for an action: a heading, a line, buttons. */
export function ActionStrip({
  title,
  text,
  children,
}: {
  title: string;
  text: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-3 rounded-md bg-surface-alt p-4 sm:grid-cols-[1fr_auto] sm:items-center">
      <div className="min-w-0">
        <p className="text-sm font-semibold">{title}</p>
        <p className="mt-0.5 text-sm text-ink-muted">{text}</p>
      </div>
      <div className="flex flex-wrap gap-2 sm:justify-end">{children}</div>
    </div>
  );
}

/** The green "Saved" line after a form is sent. */
export function Notice({ result }: { result: unknown }) {
  const notice =
    result && typeof result === "object" && "notice" in result
      ? (result as { notice?: string }).notice
      : undefined;
  if (!notice) return null;
  return (
    <Alert>
      <AlertDescription>{notice}</AlertDescription>
    </Alert>
  );
}

/** Buttons at the end of a form, separated from the fields. */
export function FormActions({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap gap-2 border-line border-t pt-5">{children}</div>;
}
