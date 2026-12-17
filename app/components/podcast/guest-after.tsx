import { ChevronLeft, ChevronRight, Download, ExternalLink, X } from "lucide-react";
import { useEffect, useState } from "react";
import { VideoPlayer } from "~/components/podcast/video-player";
import { labelClass } from "~/components/site/blocks";
import { useT } from "~/i18n";

type File = { id: string; kind: string; url: string; name: string };

export type AfterData = {
  video: { id: string; title: string; thumb: string; href: string } | null;
  promo: File[];
  promoLater: boolean;
  photos: File[];
  drive: string;
  photosLater: boolean;
};

const KIND_KEY = {
  poster: "guestPage.kind.poster",
  quote: "guestPage.kind.quote",
  scripture: "guestPage.kind.scripture",
} as const;

const downloadClass =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-sm px-3 text-sm font-semibold ring-1 ring-line ring-inset transition-colors hover:bg-brand hover:text-white hover:ring-brand";

/** The guest page after the recording: episode, promo pack and photos. */
export function AfterRecording({ d }: { d: AfterData }) {
  const t = useT();
  return (
    <>
      {d.video && (
        <section>
          <h2 className={`${labelClass} text-ink-muted`}>{t("guestPage.episodeTitle")}</h2>
          <div className="mt-4">
            <VideoPlayer videoId={d.video.id} title={d.video.title} thumb={d.video.thumb} />
          </div>
          <a
            href={d.video.href}
            className="mt-3 inline-flex items-center gap-1.5 font-semibold text-brand hover:underline"
          >
            {t("guestPage.episodeLink")}
            <ExternalLink className="size-4" aria-hidden="true" />
          </a>
        </section>
      )}

      {(d.promo.length > 0 || d.promoLater) && (
        <section>
          <h2 className="text-2xl font-semibold tracking-tight">{t("guestPage.promoTitle")}</h2>
          {d.promoLater ? (
            <p className="mt-2 text-ink-muted">{t("guestPage.promoLater")}</p>
          ) : (
            <>
              <p className="mt-2 text-ink-muted">{t("guestPage.promoHelp")}</p>
              <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
                {d.promo.map((f) => (
                  <li key={f.id} className="flex flex-col gap-2">
                    <a href={f.url} target="_blank" rel="noopener" className="block">
                      <img
                        src={f.url}
                        alt={t(KIND_KEY[f.kind as keyof typeof KIND_KEY])}
                        loading="lazy"
                        className="aspect-[4/5] w-full rounded-sm bg-surface-alt object-contain"
                      />
                    </a>
                    <p className="text-xs font-semibold text-ink-muted">
                      {t(KIND_KEY[f.kind as keyof typeof KIND_KEY])}
                    </p>
                    <a href={f.url} download={f.name} className={downloadClass}>
                      <Download className="size-4" aria-hidden="true" />
                      {t("guestPage.download")}
                    </a>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      )}

      {(d.photos.length > 0 || d.drive || d.photosLater) && (
        <section>
          <h2 className="text-2xl font-semibold tracking-tight">{t("guestPage.photosTitle")}</h2>
          {d.photosLater ? (
            <p className="mt-2 text-ink-muted">{t("guestPage.photosLater")}</p>
          ) : (
            <>
              {d.photos.length > 0 && <Gallery photos={d.photos} />}
              {d.drive && (
                <a
                  href={d.drive}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-sm px-5 font-semibold ring-1 ring-line ring-inset hover:bg-surface-alt"
                >
                  {t("guestPage.drive")}
                  <ExternalLink className="size-4" aria-hidden="true" />
                </a>
              )}
            </>
          )}
        </section>
      )}
    </>
  );
}

/** Square thumbnails; tapping one opens it full size with Download. */
function Gallery({ photos }: { photos: File[] }) {
  const t = useT();
  const [open, setOpen] = useState<number | null>(null);
  const current = open === null ? null : photos[open];

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight") setOpen((i) => (i === null ? i : (i + 1) % photos.length));
      if (e.key === "ArrowLeft")
        setOpen((i) => (i === null ? i : (i - 1 + photos.length) % photos.length));
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, photos.length]);

  return (
    <>
      <ul className="mt-6 grid grid-cols-3 gap-1.5 sm:grid-cols-4">
        {photos.map((p, i) => (
          <li key={p.id}>
            {/* Without JavaScript, the link opens the photo itself. */}
            <a
              href={p.url}
              onClick={(e) => {
                e.preventDefault();
                setOpen(i);
              }}
              aria-label={`${t("guestPage.view")} ${i + 1}`}
              className="block"
            >
              <img
                src={p.url}
                alt=""
                loading="lazy"
                className="aspect-square w-full rounded-sm bg-surface-alt object-cover transition-opacity hover:opacity-85"
              />
            </a>
          </li>
        ))}
      </ul>

      {current && open !== null && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex flex-col bg-black/95 text-white"
        >
          <div className="flex items-center justify-between gap-3 p-3">
            <span className="px-2 text-sm text-white/70 tabular-nums">
              {open + 1} / {photos.length}
            </span>
            <div className="flex gap-2">
              <a
                href={current.url}
                download={current.name}
                className="inline-flex min-h-10 items-center gap-2 rounded-sm bg-white px-4 text-sm font-semibold text-ink"
              >
                <Download className="size-4" aria-hidden="true" />
                {t("guestPage.download")}
              </a>
              <button
                type="button"
                onClick={() => setOpen(null)}
                aria-label={t("guestPage.close")}
                className="inline-flex size-10 items-center justify-center rounded-sm ring-1 ring-white/30 ring-inset hover:bg-white/10"
              >
                <X className="size-5" aria-hidden="true" />
              </button>
            </div>
          </div>
          <div className="relative flex min-h-0 flex-1 items-center justify-center px-2 pb-4">
            <img
              src={current.url}
              alt=""
              className="max-h-full max-w-full rounded-sm object-contain"
            />
            {photos.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => setOpen((open - 1 + photos.length) % photos.length)}
                  aria-label="Previous"
                  className="absolute top-1/2 left-2 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 hover:bg-black/70"
                >
                  <ChevronLeft className="size-6" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setOpen((open + 1) % photos.length)}
                  aria-label="Next"
                  className="absolute top-1/2 right-2 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 hover:bg-black/70"
                >
                  <ChevronRight className="size-6" aria-hidden="true" />
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
