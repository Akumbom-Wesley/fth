import { redirect } from "react-router";
import { googleConfig } from "~/auth/config.server";
import { OAUTH_COOKIE, setCookie } from "~/auth/cookies";
import { startGoogleSignIn } from "~/auth/google";
import { safeReturnTo } from "~/auth/return-to";
import type { Route } from "./+types/google";

/** Sign-in starts with a POST only, so link previews can't trigger it. */
export function loader() {
  throw redirect("/auth/sign-in");
}

export async function action({ request }: Route.ActionArgs) {
  const config = googleConfig(request);
  if (!config) throw redirect("/auth/sign-in?m=not_configured");

  const form = await request.formData();
  const returnTo = safeReturnTo(String(form.get("returnTo") ?? ""));
  const start = await startGoogleSignIn(config);

  // Remember state, PKCE verifier and destination for 10 minutes.
  const pending = JSON.stringify({ s: start.state, v: start.codeVerifier, r: returnTo });
  throw redirect(start.url, { headers: { "Set-Cookie": setCookie(OAUTH_COOKIE, pending, 600) } });
}
