import { ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";
import { revealDelay } from "~/lib/use-reveal";
import { cn } from "~/lib/utils";

/**
 * Shared building blocks for public pages (ADR 0008, after acquired.fm and
 * SoundCloud): every section gets a small label and a heading, steps are
 * numbered cards, and pages end on a solid green call to action.
 */
export const labelClass = "text-xs font-semibold uppercase tracking-[0.18em]";

export function SectionHeading({
  id,
  label,
  title,
  className,
  tone = "light",
}: {
  id: string;
  label: string;
  title: string;
  className?: string;
  tone?: "light" | "dark";
}) {
  return (
    <div className={cn("reveal", className)}>
      <p className={cn(labelClass, tone === "dark" ? "text-brand-glow" : "text-brand")}>{label}</p>
      <h2 id={id} className="mt-3 text-3xl font-light tracking-[-0.03em] sm:text-4xl">
        {title}
      </h2>
    </div>
  );
}

/** Numbered cards in a row (two per row on tablets, up to four on desktop). */
export function Steps({ steps, columns = 4 }: { steps: string[]; columns?: 3 | 4 }) {
  return (
    <ol
      className={cn(
        "grid gap-4 sm:grid-cols-2",
        columns === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3",
      )}
    >
      {steps.map((text, i) => (
        <li
          key={text}
          className="reveal flex flex-col rounded-sm bg-surface-alt p-5 sm:p-8"
          style={revealDelay(i * 100)}
        >
          <span className="text-4xl font-extralight tracking-tight text-brand">
            {String(i + 1).padStart(2, "0")}
          </span>
          <p className="mt-6 leading-relaxed text-ink">{text}</p>
        </li>
      ))}
    </ol>
  );
}

/** The closing band: a short title, one line and one action, on FTH green. */
export function CtaBand({
  label,
  title,
  body,
  action,
  href,
}: {
  label: string;
  title: string;
  body: string;
  action: string;
  href: string;
}) {
  return (
    <section className="mx-auto w-full max-w-page px-5 pb-20 sm:px-8 sm:pb-28">
      <div className="reveal flex flex-col gap-8 rounded-sm bg-brand p-6 text-white sm:p-12 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className={cn(labelClass, "text-brand-glow")}>{label}</p>
          <h2 className="mt-3 text-3xl font-light tracking-[-0.03em] sm:text-4xl">{title}</h2>
          <p className="mt-4 text-white/80">{body}</p>
        </div>
        <a
          href={href}
          rel="noopener noreferrer"
          className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-sm bg-white px-6 py-3 text-center font-semibold text-stage transition-colors hover:bg-white/90 sm:w-auto sm:self-start lg:shrink-0 lg:self-auto"
        >
          {action}
          <ArrowUpRight className="size-4" aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}

/** The dark opening band used at the top of public pages. */
export function PageHero({
  label,
  title,
  intro,
  children,
  aside,
  overlap = false,
}: {
  label: string;
  title: string;
  intro: string;
  children?: ReactNode;
  aside?: ReactNode;
  /** Extra space at the bottom for a card that sits across the band's edge. */
  overlap?: boolean;
}) {
  return (
    <section className="bg-stage text-white">
      <div
        className={cn(
          "mx-auto grid w-full max-w-page gap-10 px-5 pt-16 sm:px-8 sm:pt-24",
          overlap ? "pb-36 sm:pb-44" : "pb-16 sm:pb-24",
          aside ? "lg:grid-cols-2 lg:items-center lg:gap-16" : "",
        )}
      >
        <div>
          <p className={cn(labelClass, "animate-rise text-brand-glow")}>{label}</p>
          <h1
            className="mt-4 max-w-3xl animate-rise text-4xl font-extralight leading-[1.05] tracking-[-0.04em] sm:text-6xl"
            style={{ animationDelay: "120ms" }}
          >
            {title}
          </h1>
          <p
            className="mt-6 max-w-xl animate-rise text-white/75 sm:text-lg"
            style={{ animationDelay: "280ms" }}
          >
            {intro}
          </p>
          {children && (
            <div className="mt-8 animate-rise" style={{ animationDelay: "420ms" }}>
              {children}
            </div>
          )}
        </div>
        {aside && (
          <div className="animate-rise" style={{ animationDelay: "360ms" }}>
            {aside}
          </div>
        )}
      </div>
    </section>
  );
}
