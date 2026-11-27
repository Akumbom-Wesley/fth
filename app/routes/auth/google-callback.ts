import { eq } from "drizzle-orm";
import { redirect } from "react-router";
import { googleConfig } from "~/auth/config.server";
import { clearCookie, OAUTH_COOKIE, readCookie } from "~/auth/cookies";
import { finishGoogleSignIn } from "~/auth/google";
import { safeReturnTo } from "~/auth/return-to";
import { createSession } from "~/auth/session.server";
import { getDb, schema } from "~/db";
import { logAudit, requestIp } from "~/lib/audit.server";
import type { Route } from "./+types/google-callback";

function back(message: string): never {
  throw redirect(`/auth/sign-in?m=${message}`, {
    headers: { "Set-Cookie": clearCookie(OAUTH_COOKIE) },
  });
}

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const config = googleConfig(request);
  if (!config) back("not_configured");
  if (url.searchParams.get("error")) back("cancelled");

  // The state must match the one we stored, or this isn't our sign-in.
  let pending: { s: string; v: string; r: string } | null = null;
  try {
    pending = JSON.parse(readCookie(request, OAUTH_COOKIE) ?? "null");
  } catch {
    pending = null;
  }
  const code = url.searchParams.get("code");
  if (!pending) back("expired");
  if (!code || url.searchParams.get("state") !== pending.s) back("failed");

  const db = getDb();
  const ip = requestIp(request);

  let identity: Awaited<ReturnType<typeof finishGoogleSignIn>>;
  try {
    identity = await finishGoogleSignIn(config, code, pending.v);
  } catch (error) {
    console.error("google sign-in failed", error);
    await logAudit(db, { actorType: "anonymous", action: "auth.sign_in_failed", ip });
    back("failed");
  }

  const [member] = await db
    .select()
    .from(schema.teamMembers)
    .where(eq(schema.teamMembers.email, identity.email))
    .limit(1);

  if (!member?.active) {
    await logAudit(db, {
      actorType: "anonymous",
      action: "auth.sign_in_refused",
      details: { email: identity.email, reason: member ? "inactive" : "not_on_team" },
      ip,
    });
    back("not_on_team");
  }

  const sessionCookie = await createSession(db, member.id);
  await db
    .update(schema.teamMembers)
    .set({ lastSignInAt: new Date().toISOString() })
    .where(eq(schema.teamMembers.id, member.id));
  await logAudit(db, { actorType: "team", actorId: member.id, action: "auth.sign_in", ip });

  const headers = new Headers();
  headers.append("Set-Cookie", sessionCookie);
  headers.append("Set-Cookie", clearCookie(OAUTH_COOKIE));
  throw redirect(safeReturnTo(pending.r), { headers });
}
