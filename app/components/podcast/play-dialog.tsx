import { X } from "lucide-react";
import { type ReactNode, useRef, useState } from "react";
import { useT } from "~/i18n";
import { embedUrl } from "~/podcast/youtube";

/**
 * A Play button that opens the episode in a full-screen player on the same
 * page (like Acquired's Play). Without JavaScript it is a plain link to the
 * episode page. Closing the player stops the video.
 */
export function PlayDialog({
  videoId,
  title,
  href,
  className,
  children,
}: {
  videoId: string;
  title: string;
  href: string;
  className?: string;
  children: ReactNode;
}) {
  const t = useT();
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  return (
    <>
      <a
        href={href}
        className={className}
        onClick={(event) => {
          if (!dialog.current?.showModal) return;
          event.preventDefault();
          setOpen(true);
          dialog.current.showModal();
        }}
      >
        {children}
      </a>
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: clicking the dimmed backdrop closes it; keyboard users have Escape (built into <dialog>) and the Close button */}
      <dialog
        ref={dialog}
        aria-label={title}
        onClose={() => setOpen(false)}
        onClick={(event) => {
          if (event.target === dialog.current) dialog.current?.close();
        }}
        className="m-auto w-[min(94vw,1280px)] bg-transparent p-0 backdrop:bg-black/85 backdrop:backdrop-blur-sm"
      >
        <div className="flex justify-end pb-3">
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            className="inline-flex min-h-11 items-center gap-2 rounded-sm px-3 text-sm font-semibold text-white hover:bg-white/10"
          >
            <X className="size-5" aria-hidden="true" />
            {t("episodes.close")}
          </button>
        </div>
        <div className="aspect-video overflow-hidden rounded-sm bg-black">
          {open && (
            <iframe
              src={embedUrl(videoId)}
              title={title}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
              className="size-full"
            />
          )}
        </div>
      </dialog>
    </>
  );
}
