import { and, eq, gt, lt } from "drizzle-orm";
import { createContext, redirect } from "react-router";
import { type Db, getDb, schema } from "~/db";
import type { TeamMember } from "~/db/schema";
import { logAudit, requestIp } from "~/lib/audit.server";
import { clearCookie, readCookie, SESSION_COOKIE, setCookie } from "./cookies";
import { randomToken, sha256 } from "./crypto";

const SESSION_DAYS = 7;
const SESSION_SECONDS = SESSION_DAYS * 24 * 60 * 60;

export type SignedInMember = Pick<TeamMember, "id" | "email" | "name">;

/** Set by the admin middleware; every /admin route can read it. */
export const teamMemberContext = createContext<SignedInMember | null>(null);

/** Creates a session and returns the Set-Cookie header for it. */
export async function createSession(db: Db, memberId: string): Promise<string> {
  const token = randomToken(32);
  const expiresAt = new Date(Date.now() + SESSION_SECONDS * 1000).toISOString();
  const nowIso = new Date().toISOString();

  // Clean up this member's expired sessions while we're here.
  await db
    .delete(schema.sessions)
    .where(and(eq(schema.sessions.teamMemberId, memberId), lt(schema.sessions.expiresAt, nowIso)));
  await db
    .insert(schema.sessions)
    .values({ id: await sha256(token), teamMemberId: memberId, expiresAt });

  return setCookie(SESSION_COOKIE, token, SESSION_SECONDS);
}

/** The signed-in, still-active team member for this request, or null. */
export async function getSignedInMember(request: Request): Promise<SignedInMember | null> {
  const token = readCookie(request, SESSION_COOKIE);
  if (!token) return null;

  const db = getDb();
  const [row] = await db
    .select({
      id: schema.teamMembers.id,
      email: schema.teamMembers.email,
      name: schema.teamMembers.name,
    })
    .from(schema.sessions)
    .innerJoin(schema.teamMembers, eq(schema.sessions.teamMemberId, schema.teamMembers.id))
    .where(
      and(
        eq(schema.sessions.id, await sha256(token)),
        gt(schema.sessions.expiresAt, new Date().toISOString()),
        eq(schema.teamMembers.active, true),
      ),
    )
    .limit(1);

  return row ?? null;
}

/** Ends the current session. Returns the Set-Cookie header that clears it. */
export async function destroySession(request: Request): Promise<string> {
  const token = readCookie(request, SESSION_COOKIE);
  const db = getDb();
  if (token) {
    const id = await sha256(token);
    const [session] = await db
      .select({ memberId: schema.sessions.teamMemberId })
      .from(schema.sessions)
      .where(eq(schema.sessions.id, id))
      .limit(1);
    await db.delete(schema.sessions).where(eq(schema.sessions.id, id));
    if (session) {
      await logAudit(db, {
        actorType: "team",
        actorId: session.memberId,
        action: "auth.sign_out",
        ip: requestIp(request),
      });
    }
  }
  return clearCookie(SESSION_COOKIE);
}

/** Sends anyone who is not a signed-in team member to the sign-in page. */
export async function requireTeamMember(request: Request): Promise<SignedInMember> {
  const member = await getSignedInMember(request);
  if (member) return member;
  const url = new URL(request.url);
  const returnTo = `${url.pathname}${url.search}`;
  throw redirect(`/auth/sign-in?returnTo=${encodeURIComponent(returnTo)}`, {
    headers: { "Set-Cookie": clearCookie(SESSION_COOKIE) },
  });
}
