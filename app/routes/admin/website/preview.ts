import { redirect } from "react-router";
import { previewCookie } from "~/content/texts.server";
import type { Route } from "./+types/preview";

/**
 * Turns preview on or off for this team member, then opens the page.
 * /admin/website/preview?on=1&to=/about. Only team members get here (the
 * admin layout checks), and "to" must be a page on this site.
 */
export function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const on = url.searchParams.get("on") === "1";
  const to = url.searchParams.get("to") ?? "/";
  const safe = to.startsWith("/") && !to.startsWith("//") ? to : "/";
  return redirect(safe, { headers: { "Set-Cookie": previewCookie(on) } });
}
