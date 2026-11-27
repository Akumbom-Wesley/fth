import { env } from "cloudflare:workers";
import type { GoogleConfig } from "./google";

/**
 * Google sign-in settings. The client ID is public (wrangler.jsonc vars); the
 * secret is a Cloudflare secret, never in the repo. The callback address is
 * built from the request, so production, previews and local each use their own
 * (each must be listed in the Google client).
 */
export function googleConfig(request: Request): GoogleConfig | null {
  const clientId = env.GOOGLE_CLIENT_ID;
  const clientSecret = (env as unknown as { GOOGLE_CLIENT_SECRET?: string }).GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) return null;
  const origin = new URL(request.url).origin;
  return { clientId, clientSecret, redirectUri: `${origin}/auth/google/callback` };
}
