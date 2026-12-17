import { imageUrl } from "~/content/settings";
import { useSiteSettings } from "~/content/use-settings";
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
  /** Where it sits on the public site: a logo uploaded in the Website CMS replaces it there. */
  slot?: "header" | "footer";
};

export function Logo({ variant = "mark", height = 28, className, slot }: LogoProps) {
  const settings = useSiteSettings();
  const custom =
    slot === "header" ? settings.logoHeader : slot === "footer" ? settings.logoFooter : null;
  if (custom) {
    return (
      <img
        src={imageUrl(custom)}
        alt="Further Than Here"
        className={cn("block w-auto", className)}
        style={{ height }}
      />
    );
  }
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
