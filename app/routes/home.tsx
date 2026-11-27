import { ArrowUpRight } from "lucide-react";
import { Logo } from "~/components/brand/logo";
import { Button } from "~/components/ui/button";
import type { Route } from "./+types/home";

export function meta(_: Route.MetaArgs) {
  return [
    { title: "Further Than Here | Listen. Model. Grow." },
    {
      name: "description",
      content:
        "A podcast from Bamenda, Cameroon. Honest conversations with people who are further along the road.",
    },
  ];
}

/**
 * Sprint 0 placeholder. It proves deploys, fonts, tokens and the logo work.
 * The real home page comes in a later sprint.
 */
export default function Home() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-page items-center justify-between px-5 py-5 sm:px-8">
        <a href="/" aria-label="Further Than Here, home">
          <Logo height={40} />
        </a>
        <span className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">
          Bamenda, Cameroon
        </span>
      </header>

      <main className="mx-auto flex w-full max-w-page flex-1 flex-col justify-center px-5 py-16 sm:px-8">
        <h1 className="max-w-3xl text-5xl font-light leading-[1.05] tracking-tight sm:text-7xl">
          Listen. Model. <span className="font-semibold text-brand">Grow.</span>
        </h1>
        <p className="mt-6 max-w-prose text-lg text-ink-muted">
          Honest conversations with people from Bamenda who are further along the road. Our new
          website is on its way. In the meantime, you can watch every episode on YouTube.
        </p>
        <div className="mt-10 flex flex-wrap gap-3">
          <Button asChild size="lg" className="h-11 px-5 text-base">
            <a href="https://www.youtube.com/@FurtherThanHere" rel="noopener noreferrer">
              Watch on YouTube
              <ArrowUpRight data-icon="inline-end" />
            </a>
          </Button>
          <Button asChild size="lg" variant="outline" className="h-11 px-5 text-base">
            <a href="mailto:furtherthanhere29@gmail.com">Email us</a>
          </Button>
        </div>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex w-full max-w-page flex-wrap items-center justify-between gap-2 px-5 py-6 text-sm text-ink-muted sm:px-8">
          <span>© {new Date().getFullYear()} Further Than Here</span>
          <span>Bamenda, Cameroon</span>
        </div>
      </footer>
    </div>
  );
}
