import { ArrowUpRight } from "lucide-react";
import { Button } from "~/components/ui/button";
import type { Route } from "./+types/home";

export function meta(_: Route.MetaArgs) {
  return [
    { title: "Further Than Here — Listen. Model. Grow." },
    {
      name: "description",
      content:
        "Further Than Here is a podcast from Bamenda, Cameroon: long-form conversations with people further ahead, and FTH Common Ground, a community where everyone gets to be heard.",
    },
  ];
}

/**
 * Sprint 0 placeholder: proves the deploy pipeline, fonts and tokens.
 * Replaced by the real home page (ADR 0008 page patterns) in a later sprint.
 */
export default function Home() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-page items-center justify-between px-5 py-6 sm:px-8">
        <span className="text-lg font-semibold tracking-tight text-brand">FTH</span>
        <span className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">
          Bamenda, Cameroon
        </span>
      </header>

      <main className="mx-auto flex w-full max-w-page flex-1 flex-col justify-center px-5 py-16 sm:px-8">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand">
          Further Than Here
        </p>
        <h1 className="mt-5 max-w-3xl text-5xl font-light leading-[1.05] tracking-tight sm:text-7xl">
          Listen. Model. <span className="font-semibold text-brand">Grow.</span>
        </h1>
        <p className="mt-6 max-w-prose text-lg text-ink-muted">
          Long-form conversations with people further ahead, and a community where everyone beside
          you gets to be heard. Our new home is being built.
        </p>
        <div className="mt-10 flex flex-wrap gap-3">
          <Button asChild size="lg" className="h-11 px-5 text-base">
            <a href="https://www.youtube.com/@FurtherThanHere" rel="noopener noreferrer">
              Watch on YouTube
              <ArrowUpRight data-icon="inline-end" />
            </a>
          </Button>
          <Button asChild size="lg" variant="outline" className="h-11 px-5 text-base">
            <a href="mailto:furtherthanhere29@gmail.com">Contact us</a>
          </Button>
        </div>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex w-full max-w-page flex-wrap items-center justify-between gap-2 px-5 py-6 text-sm text-ink-muted sm:px-8">
          <span>© {new Date().getFullYear()} Further Than Here</span>
          <span>Podcast · Common Ground</span>
        </div>
      </footer>
    </div>
  );
}
