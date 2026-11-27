import { env } from "cloudflare:workers";

/**
 * LINK_KEY is a Cloudflare secret (ADR 0016). Set it with
 * `pnpm wrangler secret put LINK_KEY`, never in the repo. Without it, links
 * still work; they just can't be resent, only replaced.
 */
export function linkKey(): string | undefined {
  return (env as unknown as { LINK_KEY?: string }).LINK_KEY?.trim() || undefined;
}
