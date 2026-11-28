import { ArrowUpRight } from "lucide-react";
import { type MessageKey, useT } from "~/i18n";
import { cn } from "~/lib/utils";
import type { LinkKind } from "~/podcast/guest-profile";

const KIND_LABEL: Record<LinkKind, MessageKey> = {
  instagram: "link.instagram",
  linkedin: "link.linkedin",
  x: "link.x",
  facebook: "link.facebook",
  tiktok: "link.tiktok",
  youtube: "link.youtube",
  whatsapp: "link.whatsapp",
  website: "link.website",
};

type Link = { id: string; label: string; url: string; description: string; kind: LinkKind };

const host = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};

/** A guest's links as cards: network, name, what it is, and the address. */
export function FollowLinks({ links, compact = false }: { links: Link[]; compact?: boolean }) {
  const t = useT();
  if (links.length === 0) return null;
  return (
    <ul className={cn("grid gap-3", compact ? "" : "sm:grid-cols-2")}>
      {links.map((l) => (
        <li key={l.id}>
          <a
            href={l.url}
            rel="noopener noreferrer nofollow"
            target="_blank"
            className="group flex h-full items-start justify-between gap-4 rounded-sm bg-surface-alt p-4 transition-colors hover:bg-brand-tint sm:p-5"
          >
            <span className="min-w-0">
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-brand">
                {t(KIND_LABEL[l.kind])}
              </span>
              <span className="mt-1 block font-semibold text-ink">{l.label}</span>
              {l.description && !compact && (
                <span className="mt-1 block text-sm text-ink-muted">{l.description}</span>
              )}
              <span className="mt-1 block truncate text-xs text-ink-muted">{host(l.url)}</span>
            </span>
            <ArrowUpRight
              className="mt-1 size-4 shrink-0 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-brand"
              aria-hidden="true"
            />
          </a>
        </li>
      ))}
    </ul>
  );
}
