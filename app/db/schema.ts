import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text, unique } from "drizzle-orm/sqlite-core";

/**
 * Typed mirror of the SQL in /migrations. The SQL files are the source of
 * truth; schema.test.ts fails if this file and the migrations drift apart.
 */
const now = sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`;

export const appMeta = sqliteTable("app_meta", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: text("updated_at").notNull().default(now),
});

export const teamMembers = sqliteTable("team_members", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  roleLabel: text("role_label"),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  createdAt: text("created_at").notNull().default(now),
  lastSignInAt: text("last_sign_in_at"),
});

export const sessions = sqliteTable(
  "sessions",
  {
    id: text("id").primaryKey(),
    teamMemberId: text("team_member_id")
      .notNull()
      .references(() => teamMembers.id, { onDelete: "cascade" }),
    createdAt: text("created_at").notNull().default(now),
    expiresAt: text("expires_at").notNull(),
  },
  (t) => [
    index("sessions_team_member_idx").on(t.teamMemberId),
    index("sessions_expires_idx").on(t.expiresAt),
  ],
);

export const people = sqliteTable("people", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  phoneE164: text("phone_e164").unique(),
  email: text("email"),
  preferredLanguage: text("preferred_language", { enum: ["en", "fr"] })
    .notNull()
    .default("en"),
  createdAt: text("created_at").notNull().default(now),
  updatedAt: text("updated_at").notNull().default(now),
});

export const auditLog = sqliteTable(
  "audit_log",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    at: text("at").notNull().default(now),
    actorType: text("actor_type", { enum: ["team", "system", "anonymous"] }).notNull(),
    actorId: text("actor_id"),
    action: text("action").notNull(),
    targetType: text("target_type"),
    targetId: text("target_id"),
    details: text("details"),
    ip: text("ip"),
  },
  (t) => [index("audit_log_at_idx").on(t.at), index("audit_log_actor_idx").on(t.actorId)],
);

export const gatherings = sqliteTable("gatherings", {
  id: text("id").primaryKey(),
  number: integer("number").notNull().unique(),
  titleEn: text("title_en").notNull(),
  titleFr: text("title_fr").notNull(),
  topicEn: text("topic_en").notNull().default(""),
  topicFr: text("topic_fr").notNull().default(""),
  promptsEn: text("prompts_en").notNull().default(""),
  promptsFr: text("prompts_fr").notNull().default(""),
  venue: text("venue").notNull().default(""),
  startsAt: text("starts_at").notNull(),
  durationMinutes: integer("duration_minutes").notNull().default(150),
  capacity: integer("capacity").notNull(),
  waitlistLimit: integer("waitlist_limit").notNull().default(20),
  applicationsOpenAt: text("applications_open_at").notNull(),
  applicationsCloseAt: text("applications_close_at").notNull(),
  status: text("status", { enum: ["draft", "published", "cancelled"] })
    .notNull()
    .default("draft"),
  createdBy: text("created_by").references(() => teamMembers.id),
  createdAt: text("created_at").notNull().default(now),
  updatedAt: text("updated_at").notNull().default(now),
});

export const applications = sqliteTable(
  "applications",
  {
    id: text("id").primaryKey(),
    gatheringId: text("gathering_id")
      .notNull()
      .references(() => gatherings.id, { onDelete: "cascade" }),
    personId: text("person_id")
      .notNull()
      .references(() => people.id),
    name: text("name").notNull(),
    status: text("status", { enum: ["seated", "waitlisted", "cancelled"] }).notNull(),
    occupation: text("occupation", { enum: ["student", "working", "looking", "other"] }),
    adultConfirmed: integer("adult_confirmed", { mode: "boolean" }).notNull(),
    filmingConsent: integer("filming_consent", { mode: "boolean" }).notNull(),
    consentVersion: text("consent_version").notNull(),
    groundRulesVersion: text("ground_rules_version").notNull(),
    language: text("language", { enum: ["en", "fr"] }).notNull(),
    ipHash: text("ip_hash"),
    createdAt: text("created_at").notNull().default(now),
    updatedAt: text("updated_at").notNull().default(now),
  },
  (t) => [
    unique().on(t.gatheringId, t.personId),
    index("applications_gathering_status_idx").on(t.gatheringId, t.status, t.createdAt),
    index("applications_ip_hash_idx").on(t.ipHash, t.createdAt),
  ],
);

export const accessLinks = sqliteTable(
  "access_links",
  {
    id: text("id").primaryKey(),
    tokenHash: text("token_hash").notNull().unique(),
    scopeType: text("scope_type", { enum: ["application", "guest"] }).notNull(),
    scopeId: text("scope_id").notNull(),
    createdAt: text("created_at").notNull().default(now),
    expiresAt: text("expires_at"),
    revokedAt: text("revoked_at"),
    lastUsedAt: text("last_used_at"),
  },
  (t) => [index("access_links_scope_idx").on(t.scopeType, t.scopeId)],
);

export type TeamMember = typeof teamMembers.$inferSelect;
export type AuditEntry = typeof auditLog.$inferSelect;
export type Gathering = typeof gatherings.$inferSelect;
export type Application = typeof applications.$inferSelect;
