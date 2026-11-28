import { useNavigation } from "react-router";
import { cn } from "~/lib/utils";

/**
 * A thin bar across the top of the screen while a page loads or a form is
 * sending, on every page (public and team). It waits 150 ms before showing,
 * so quick loads don't flicker.
 */
export function LoadingBar() {
  const busy = useNavigation().state !== "idle";
  return (
    <div
      role="progressbar"
      aria-hidden={!busy}
      aria-label="Loading"
      className={cn(
        "pointer-events-none fixed inset-x-0 top-0 z-[100] h-[3px] overflow-hidden transition-opacity duration-300",
        busy ? "opacity-100 delay-150" : "opacity-0",
      )}
    >
      {busy && (
        <div className="h-full w-1/3 animate-loading-bar bg-brand-glow shadow-[0_0_8px_var(--color-brand-glow)]" />
      )}
    </div>
  );
}
