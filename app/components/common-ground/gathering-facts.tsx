import { useT } from "~/i18n";
import { cn } from "~/lib/utils";

/** When, where and places, as a small list. Empty rows are left out. */
export function GatheringFacts({
  when,
  venue,
  places,
  className,
}: {
  when: string;
  venue?: string;
  places?: string;
  className?: string;
}) {
  const t = useT();
  const rows = [
    [t("cg.when"), when],
    [t("cg.where"), venue],
    [t("cg.places"), places],
  ].filter((r): r is [string, string] => Boolean(r[1]));

  return (
    <dl className={cn("grid gap-3 text-sm sm:grid-cols-[6rem_1fr]", className)}>
      {rows.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="font-semibold text-ink-muted">{label}</dt>
          <dd className="-mt-2 first-letter:uppercase sm:mt-0">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
