import { Eye } from "lucide-react";
import { useLocation, useRouteLoaderData } from "react-router";

/** Shown on public pages while a team member previews unpublished text. */
export function PreviewBanner() {
  const preview = (useRouteLoaderData("root") as { preview?: boolean } | undefined)?.preview;
  const { pathname } = useLocation();
  if (!preview) return null;
  return (
    <div className="sticky top-0 z-50 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 bg-amber-400 px-4 py-2 text-center text-sm font-semibold text-stage">
      <span className="inline-flex items-center gap-2">
        <Eye className="size-4" aria-hidden="true" />
        Preview: you're seeing unpublished text. Only the team sees this.
      </span>
      <span className="flex gap-3">
        <a href="/admin/website" className="underline">
          Back to editing
        </a>
        <a
          href={`/admin/website/preview?on=0&to=${encodeURIComponent(pathname)}`}
          className="underline"
        >
          Exit preview
        </a>
      </span>
    </div>
  );
}
