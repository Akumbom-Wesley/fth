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
}: {
  videoId: string;
  title: string;
  thumb: string;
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
        alt=""
        width={640}
        height={360}
        fetchPriority="high"
        className="size-full object-cover opacity-90 transition-opacity duration-200 group-hover:opacity-100"
      />
      <span className="absolute inset-0 flex items-center justify-center">
        <span className="flex size-16 items-center justify-center rounded-full bg-brand text-white shadow-lg transition-transform duration-200 group-hover:scale-105 sm:size-20 motion-reduce:transition-none">
          <Play className="ml-1 size-7 fill-current sm:size-8" aria-hidden="true" />
        </span>
      </span>
    </a>
  );
}
