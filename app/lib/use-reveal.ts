import { type CSSProperties, useEffect } from "react";
import { useLocation } from "react-router";

/**
 * "Pull up" as you scroll (ADR 0008 motion): any element with the class
 * "reveal" starts lower and faded, and pulls up into place when it comes
 * into view. Works in every browser.
 *
 * Elements are only hidden once this has run (html.reveal-ready), so the
 * page is never blank without JavaScript, and nothing moves for people who
 * ask their device for less motion.
 */
export function useReveal() {
  const { pathname, search } = useLocation();
  // biome-ignore lint/correctness/useExhaustiveDependencies: re-run when the page or its filters change, so new content gets the pull-up too
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!("IntersectionObserver" in window)) return;
    document.documentElement.classList.add("reveal-ready");
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -12% 0px", threshold: 0 },
    );
    for (const el of document.querySelectorAll(".reveal:not(.is-visible)")) observer.observe(el);
    return () => observer.disconnect();
  }, [pathname, search]);
}

/** Staggers elements in the same section: revealDelay(150) starts 150 ms later. */
export const revealDelay = (ms: number) => ({ "--reveal-delay": `${ms}ms` }) as CSSProperties;
