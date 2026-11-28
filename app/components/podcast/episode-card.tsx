import { Link } from "react-router";
import { localizePath, useLocale } from "~/i18n";
import { cn } from "~/lib/utils";

type CardEpisode = {
  label: string;
  slug: string;
  title: string;
  guestName: string;
  guestRole: string;
  thumb: string;
};

/** An episode in a grid: picture, number, title, guest. The whole card is the link. */
export function EpisodeCard({ e, className }: { e: CardEpisode; className?: string }) {
  const locale = useLocale();
  return (
    <Link
      to={localizePath(`/episodes/${e.slug}`, locale)}
      className={cn("group block rounded-lg focus-visible:outline-offset-4", className)}
    >
      <div className="overflow-hidden rounded-lg bg-surface-alt">
        <img
          src={e.thumb}
          alt=""
          width={480}
          height={270}
          loading="lazy"
          decoding="async"
          className="shimmer aspect-video w-full object-cover transition-transform duration-200 ease-out group-hover:scale-[1.02] motion-reduce:transition-none"
        />
      </div>
      <p className="mt-4 text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">
        {e.label}
      </p>
      <h3 className="mt-1 text-lg font-semibold leading-snug tracking-tight group-hover:text-brand">
        {e.title}
      </h3>
      <p className="mt-1 text-sm text-ink-muted">
        {e.guestName}
        {e.guestRole ? `, ${e.guestRole}` : ""}
      </p>
    </Link>
  );
}
