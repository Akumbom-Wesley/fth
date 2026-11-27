import { cn } from "~/lib/utils";

/**
 * The official FTH logo (from docs/FTH-Logo.jpg). Never redraw or replace it.
 * "mark" is the FTH wordmark with the arrow. "full" adds the
 * "Listen. Model. Grow" tagline and is for larger placements only.
 */
const LOGOS = {
  mark: { src: "/brand/fth-logo-mark", width: 247, height: 96 },
  full: { src: "/brand/fth-logo", width: 960, height: 498 },
} as const;

type LogoProps = {
  variant?: keyof typeof LOGOS;
  /** Rendered height in pixels. Width follows the logo's proportions. */
  height?: number;
  className?: string;
};

export function Logo({ variant = "mark", height = 40, className }: LogoProps) {
  const logo = LOGOS[variant];
  const width = Math.round((logo.width / logo.height) * height);
  return (
    <picture>
      <source srcSet={`${logo.src}.webp`} type="image/webp" />
      <img
        src={`${logo.src}.png`}
        width={width}
        height={height}
        alt="Further Than Here"
        className={cn("block h-auto", className)}
        style={{ height, width }}
      />
    </picture>
  );
}
