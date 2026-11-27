import type { Db } from "~/db";
import { schema } from "~/db";

type AuditInput = {
  actorType: "team" | "system" | "anonymous";
  actorId?: string | null;
  action: string;
  targetType?: string;
  targetId?: string;
  /** Small, non-secret facts. Never tokens, codes or secrets. */
  details?: Record<string, string | number | boolean | null>;
  ip?: string | null;
};

/** Records who did what (ADR 0004). Failures are logged, never thrown. */
export async function logAudit(db: Db, entry: AuditInput): Promise<void> {
  try {
    await db.insert(schema.auditLog).values({
      actorType: entry.actorType,
      actorId: entry.actorId ?? null,
      action: entry.action,
      targetType: entry.targetType ?? null,
      targetId: entry.targetId ?? null,
      details: entry.details ? JSON.stringify(entry.details) : null,
      ip: entry.ip ?? null,
    });
  } catch (error) {
    console.error("audit log write failed", entry.action, error);
  }
}

export function requestIp(request: Request): string | null {
  return request.headers.get("CF-Connecting-IP");
}
