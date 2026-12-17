import { sql } from "drizzle-orm";
import {
  blob,
  index,
  integer,
  primaryKey,
  sqliteTable,
  text,
  unique,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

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
  noAnswerPolicy: text("no_answer_policy", { enum: ["hold", "release"] })
    .notNull()
    .default("hold"),
  whatsappGroupUrl: text("whatsapp_group_url").notNull().default(""),
  confirmationsStartedAt: text("confirmations_started_at"),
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
    confirmation: text("confirmation", { enum: ["requested", "confirmed"] }),
    confirmationRequestedAt: text("confirmation_requested_at"),
    confirmedAt: text("confirmed_at"),
    offerExpiresAt: text("offer_expires_at"),
    endedReason: text("ended_reason", {
      enum: ["cant_come", "no_answer", "offer_declined", "offer_expired", "team"],
    }),
    endedAt: text("ended_at"),
  },
  (t) => [
    unique().on(t.gatheringId, t.personId),
    index("applications_gathering_status_idx").on(t.gatheringId, t.status, t.createdAt),
    index("applications_ip_hash_idx").on(t.ipHash, t.createdAt),
    index("applications_offer_idx").on(t.gatheringId, t.offerExpiresAt),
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
    tokenSealed: text("token_sealed"),
  },
  (t) => [index("access_links_scope_idx").on(t.scopeType, t.scopeId)],
);

export const messageTemplates = sqliteTable("message_templates", {
  key: text("key").primaryKey(),
  label: text("label").notNull(),
  bodyEn: text("body_en").notNull(),
  bodyFr: text("body_fr").notNull(),
  version: integer("version").notNull().default(1),
  updatedBy: text("updated_by").references(() => teamMembers.id),
  updatedAt: text("updated_at").notNull().default(now),
});

export const messageBatches = sqliteTable("message_batches", {
  id: text("id").primaryKey(),
  label: text("label").notNull(),
  templateKey: text("template_key")
    .notNull()
    .references(() => messageTemplates.key),
  createdBy: text("created_by").references(() => teamMembers.id),
  createdAt: text("created_at").notNull().default(now),
});

export const outboundMessages = sqliteTable(
  "outbound_messages",
  {
    id: text("id").primaryKey(),
    personId: text("person_id")
      .notNull()
      .references(() => people.id),
    applicationId: text("application_id").references(() => applications.id, {
      onDelete: "cascade",
    }),
    templateKey: text("template_key")
      .notNull()
      .references(() => messageTemplates.key),
    templateVersion: integer("template_version").notNull(),
    language: text("language", { enum: ["en", "fr"] }).notNull(),
    body: text("body").notNull(),
    channel: text("channel", { enum: ["wa_link", "wa_cloud_api"] })
      .notNull()
      .default("wa_link"),
    status: text("status", {
      enum: ["queued", "opened", "sent", "skipped", "not_on_whatsapp"],
    })
      .notNull()
      .default("queued"),
    batchId: text("batch_id").references(() => messageBatches.id),
    createdBy: text("created_by").references(() => teamMembers.id),
    createdAt: text("created_at").notNull().default(now),
    openedAt: text("opened_at"),
    doneAt: text("done_at"),
    doneBy: text("done_by").references(() => teamMembers.id),
    guestId: text("guest_id").references(() => guests.id, { onDelete: "cascade" }),
  },
  (t) => [
    index("outbound_messages_guest_idx").on(t.guestId),
    index("outbound_messages_status_idx").on(t.status, t.createdAt),
    index("outbound_messages_batch_idx").on(t.batchId),
    index("outbound_messages_application_idx").on(t.applicationId),
  ],
);

export const applicationEvents = sqliteTable(
  "application_events",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    applicationId: text("application_id")
      .notNull()
      .references(() => applications.id, { onDelete: "cascade" }),
    at: text("at").notNull().default(now),
    event: text("event").notNull(),
    actorType: text("actor_type", { enum: ["applicant", "team", "system"] }).notNull(),
    actorId: text("actor_id"),
  },
  (t) => [index("application_events_application_idx").on(t.applicationId, t.at)],
);

export const guests = sqliteTable(
  "guests",
  {
    id: text("id").primaryKey(),
    personId: text("person_id").references(() => people.id),
    name: text("name").notNull(),
    role: text("role").notNull().default(""),
    bioEn: text("bio_en").notNull().default(""),
    bioFr: text("bio_fr").notNull().default(""),
    createdAt: text("created_at").notNull().default(now),
    updatedAt: text("updated_at").notNull().default(now),
    slug: text("slug"),
    organisation: text("organisation").notNull().default(""),
    photoKey: text("photo_key"),
    photoUpdatedAt: text("photo_updated_at"),
    status: text("status", {
      enum: [
        "prospect",
        "request_sent",
        "accepted",
        "declined",
        "no_reply",
        "scheduled",
        "recorded",
        "released",
      ],
    })
      .notNull()
      .default("prospect"),
    email: text("email").notNull().default(""),
    language: text("language", { enum: ["en", "fr"] })
      .notNull()
      .default("en"),
    notes: text("notes").notNull().default(""),
    proposedDate: text("proposed_date"),
    recordingDate: text("recording_date"),
    recordingTime: text("recording_time"),
    venue: text("venue").notNull().default(""),
    venueMapUrl: text("venue_map_url").notNull().default(""),
    bring: text("bring").notNull().default(""),
    brief: text("brief").notNull().default(""),
    questions: text("questions").notNull().default(""),
    shareQuestions: integer("share_questions", { mode: "boolean" }).notNull().default(false),
    confirmedAt: text("confirmed_at"),
    promoVisible: text("promo_visible", { enum: ["now", "published"] })
      .notNull()
      .default("published"),
    photosVisible: text("photos_visible", { enum: ["now", "published"] })
      .notNull()
      .default("now"),
    driveUrl: text("drive_url").notNull().default(""),
  },
  (t) => [
    uniqueIndex("guests_slug_idx").on(t.slug),
    index("guests_status_idx").on(t.status, t.updatedAt),
  ],
);

export const guestEvents = sqliteTable(
  "guest_events",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    guestId: text("guest_id")
      .notNull()
      .references(() => guests.id, { onDelete: "cascade" }),
    at: text("at").notNull().default(now),
    event: text("event").notNull(),
    actorId: text("actor_id").references(() => teamMembers.id),
  },
  (t) => [index("guest_events_guest_idx").on(t.guestId, t.at)],
);

export const guestLinks = sqliteTable(
  "guest_links",
  {
    id: text("id").primaryKey(),
    guestId: text("guest_id")
      .notNull()
      .references(() => guests.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    url: text("url").notNull(),
    description: text("description").notNull().default(""),
    sort: integer("sort").notNull().default(0),
    createdAt: text("created_at").notNull().default(now),
  },
  (t) => [index("guest_links_guest_idx").on(t.guestId, t.sort)],
);

export const guestAssets = sqliteTable(
  "guest_assets",
  {
    id: text("id").primaryKey(),
    guestId: text("guest_id")
      .notNull()
      .references(() => guests.id, { onDelete: "cascade" }),
    kind: text("kind", { enum: ["poster", "quote", "scripture", "photo"] }).notNull(),
    mediaKey: text("media_key").notNull(),
    sort: integer("sort").notNull().default(0),
    createdBy: text("created_by").references(() => teamMembers.id),
    createdAt: text("created_at").notNull().default(now),
  },
  (t) => [index("guest_assets_guest_idx").on(t.guestId, t.kind, t.sort)],
);

export const episodes = sqliteTable(
  "episodes",
  {
    id: text("id").primaryKey(),
    number: integer("number").notNull().unique(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    guestId: text("guest_id").references(() => guests.id),
    summaryEn: text("summary_en").notNull().default(""),
    summaryFr: text("summary_fr").notNull().default(""),
    youtubeVideoId: text("youtube_video_id").unique(),
    topic: text("topic", { enum: ["", "business", "tech", "education", "growth", "faith", "arts"] })
      .notNull()
      .default(""),
    releasedOn: text("released_on"),
    status: text("status", { enum: ["draft", "published"] })
      .notNull()
      .default("draft"),
    createdBy: text("created_by").references(() => teamMembers.id),
    createdAt: text("created_at").notNull().default(now),
    updatedAt: text("updated_at").notNull().default(now),
  },
  (t) => [index("episodes_status_idx").on(t.status, t.releasedOn)],
);

export const youtubeVideos = sqliteTable("youtube_videos", {
  videoId: text("video_id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  publishedAt: text("published_at").notNull(),
  views: integer("views"),
  dismissed: integer("dismissed", { mode: "boolean" }).notNull().default(false),
  firstSeenAt: text("first_seen_at").notNull().default(now),
  updatedAt: text("updated_at").notNull().default(now),
});

export type Episode = typeof episodes.$inferSelect;
export type Guest = typeof guests.$inferSelect;
export const reviews = sqliteTable(
  "reviews",
  {
    id: text("id").primaryKey(),
    source: text("source", { enum: ["guest", "listener"] }).notNull(),
    episodeId: text("episode_id").references(() => episodes.id, { onDelete: "set null" }),
    guestId: text("guest_id").references(() => guests.id, { onDelete: "cascade" }),
    displayName: text("display_name").notNull(),
    rating: integer("rating").notNull(),
    body: text("body").notNull().default(""),
    privateNote: text("private_note").notNull().default(""),
    showPhoto: integer("show_photo", { mode: "boolean" }).notNull().default(false),
    language: text("language", { enum: ["en", "fr"] })
      .notNull()
      .default("en"),
    status: text("status", { enum: ["pending", "approved", "hidden"] })
      .notNull()
      .default("pending"),
    featured: integer("featured", { mode: "boolean" }).notNull().default(false),
    ipHash: text("ip_hash"),
    decidedBy: text("decided_by").references(() => teamMembers.id),
    decidedAt: text("decided_at"),
    createdAt: text("created_at").notNull().default(now),
    updatedAt: text("updated_at").notNull().default(now),
  },
  (t) => [
    index("reviews_status_idx").on(t.status, t.createdAt),
    index("reviews_episode_idx").on(t.episodeId, t.status),
    index("reviews_ip_idx").on(t.ipHash, t.createdAt),
    uniqueIndex("reviews_guest_episode_idx").on(t.guestId, t.episodeId),
  ],
);

export const siteTexts = sqliteTable("site_texts", {
  key: text("key").primaryKey(),
  hasDraft: integer("has_draft", { mode: "boolean" }).notNull().default(false),
  draftEn: text("draft_en"),
  draftFr: text("draft_fr"),
  draftBy: text("draft_by").references(() => teamMembers.id),
  draftAt: text("draft_at"),
  publishedEn: text("published_en"),
  publishedFr: text("published_fr"),
  publishedBy: text("published_by").references(() => teamMembers.id),
  publishedAt: text("published_at"),
});

export const siteTextHistory = sqliteTable(
  "site_text_history",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    key: text("key").notNull(),
    en: text("en"),
    fr: text("fr"),
    publishedBy: text("published_by").references(() => teamMembers.id),
    publishedAt: text("published_at").notNull().default(now),
  },
  (t) => [index("site_text_history_key_idx").on(t.key, t.id)],
);

export const siteSettings = sqliteTable("site_settings", {
  key: text("key").primaryKey(),
  hasDraft: integer("has_draft", { mode: "boolean" }).notNull().default(false),
  draftJson: text("draft_json"),
  draftBy: text("draft_by").references(() => teamMembers.id),
  draftAt: text("draft_at"),
  publishedJson: text("published_json"),
  publishedBy: text("published_by").references(() => teamMembers.id),
  publishedAt: text("published_at"),
});

export const siteSettingsHistory = sqliteTable("site_settings_history", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  json: text("json").notNull(),
  publishedBy: text("published_by").references(() => teamMembers.id),
  publishedAt: text("published_at").notNull().default(now),
});

export const mediaFiles = sqliteTable("media_files", {
  id: text("id").primaryKey(),
  label: text("label").notNull().default(""),
  contentType: text("content_type", { enum: ["image/jpeg", "image/png", "image/webp"] }).notNull(),
  size: integer("size").notNull(),
  bytes: blob("bytes", { mode: "buffer" }).notNull(),
  createdBy: text("created_by").references(() => teamMembers.id),
  createdAt: text("created_at").notNull().default(now),
});

export type MessageTemplate = typeof messageTemplates.$inferSelect;
export type OutboundMessage = typeof outboundMessages.$inferSelect;
export type TeamMember = typeof teamMembers.$inferSelect;
export type AuditEntry = typeof auditLog.$inferSelect;
export type Gathering = typeof gatherings.$inferSelect;
export type Application = typeof applications.$inferSelect;

// ---- Production week (Sprint 8) ---------------------------------------------

export const productionWeeks = sqliteTable("production_weeks", {
  id: text("id").primaryKey(),
  weekStart: text("week_start").notNull().unique(),
  guestId: text("guest_id").references(() => guests.id, { onDelete: "set null" }),
  notes: text("notes").notNull().default(""),
  createdAt: text("created_at").notNull().default(now),
});

export const productionTicks = sqliteTable(
  "production_ticks",
  {
    weekId: text("week_id")
      .notNull()
      .references(() => productionWeeks.id, { onDelete: "cascade" }),
    milestone: text("milestone", { enum: ["record", "edit", "clips", "release"] }).notNull(),
    doneAt: text("done_at").notNull().default(now),
    doneBy: text("done_by").references(() => teamMembers.id),
  },
  (t) => [primaryKey({ columns: [t.weekId, t.milestone] })],
);

export const checklistItems = sqliteTable("checklist_items", {
  id: text("id").primaryKey(),
  label: text("label").notNull(),
  sort: integer("sort").notNull().default(0),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
});

export const checklistTicks = sqliteTable(
  "checklist_ticks",
  {
    weekId: text("week_id")
      .notNull()
      .references(() => productionWeeks.id, { onDelete: "cascade" }),
    itemId: text("item_id")
      .notNull()
      .references(() => checklistItems.id, { onDelete: "cascade" }),
    doneAt: text("done_at").notNull().default(now),
    doneBy: text("done_by").references(() => teamMembers.id),
  },
  (t) => [primaryKey({ columns: [t.weekId, t.itemId] })],
);
