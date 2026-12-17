import type { ReactNode } from "react";
import { Alert, AlertDescription } from "~/components/ui/alert";
import { cn } from "~/lib/utils";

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
}: {
  title: string;
  description?: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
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
      <div className="grid gap-6 p-5 sm:p-6">{children}</div>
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
