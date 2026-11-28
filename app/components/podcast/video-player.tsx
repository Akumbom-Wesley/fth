import { Play } from "lucide-react";
import { useState } from "react";
import { useT } from "~/i18n";
import { embedUrl, watchUrl } from "~/podcast/youtube";

/**
 * Click-to-load video (ARCHITECTURE section 5.9). The page shows only a
 * picture; the YouTube player (about 1 MB) loads when someone taps it.
 * Without JavaScript the picture is a plain link to YouTube.
 */
export function VideoPlayer({
  videoId,
  title,
  thumb,
  thumbHd,
  pulse = false,
}: {
  videoId: string;
  title: string;
  thumb: string;
  /** A sharper picture for wide screens. */
  thumbHd?: string;
  /** A slow pulse around the play button, for the home page. */
  pulse?: boolean;
}) {
  const t = useT();
  const [playing, setPlaying] = useState(false);

  if (playing) {
    return (
      <div className="aspect-video overflow-hidden rounded-lg bg-stage">
        <iframe
          src={embedUrl(videoId)}
          title={title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className="size-full"
        />
      </div>
    );
  }

  return (
    <a
      href={watchUrl(videoId)}
      rel="noopener noreferrer"
      onClick={(event) => {
        event.preventDefault();
        setPlaying(true);
      }}
      aria-label={t("episodes.play", { title })}
      className="group relative block aspect-video overflow-hidden rounded-lg bg-stage"
    >
      <img
        src={thumb}
        srcSet={thumbHd ? `${thumb} 640w, ${thumbHd} 1280w` : undefined}
        sizes={thumbHd ? "(min-width: 1024px) 1000px, 100vw" : undefined}
        alt=""
        width={640}
        height={360}
        fetchPriority="high"
        className="shimmer-dark size-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02] motion-reduce:transition-none"
      />
      <span className="absolute inset-0 bg-stage/10 transition-colors duration-300 group-hover:bg-stage/0" />
      <span className="absolute inset-0 flex items-center justify-center">
        {pulse && (
          <span
            aria-hidden="true"
            className="absolute size-16 animate-pulse-ring rounded-full bg-brand-glow sm:size-20"
          />
        )}
        <span className="relative flex size-16 items-center justify-center rounded-full bg-brand text-white shadow-lg transition-transform duration-200 group-hover:scale-105 sm:size-20 motion-reduce:transition-none">
          <Play className="ml-1 size-7 fill-current sm:size-8" aria-hidden="true" />
        </span>
      </span>
    </a>
  );
}
