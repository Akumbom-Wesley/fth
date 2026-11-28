import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import {
  confirmDeadline,
  hourlyCheck,
  promote,
  respond,
  type Sql,
  startConfirmations,
  teamAction,
} from "./lifecycle.server";

const START = "2027-01-17T13:00:00.000Z"; // Sunday 17 Jan, 14:00 in Bamenda
const at = (iso: string) => new Date(iso);

function setup({ capacity = 2, policy = "hold" } = {}) {
  const raw = new DatabaseSync(":memory:");
  raw.exec("PRAGMA foreign_keys = ON");
  const dir = join(import.meta.dirname, "../../migrations");
  for (const f of readdirSync(dir)
    .filter((x) => x.endsWith(".sql"))
    .sort()) {
    raw.exec(readFileSync(join(dir, f), "utf8"));
  }
  raw
    .prepare(
      `INSERT INTO gatherings (id, number, title_en, title_fr, starts_at, capacity, waitlist_limit,
         applications_open_at, applications_close_at, status, no_answer_policy)
       VALUES ('g', 1, 'T', 'T', ?, ?, 10, '2026-12-01T00:00:00.000Z', '2027-01-15T00:00:00.000Z',
         'published', ?)`,
    )
    .run(START, capacity, policy);

  let n = 0;
  const add = (status: "seated" | "waitlisted") => {
    n += 1;
    const id = `a${n}`;
    raw
      .prepare("INSERT INTO people (id, name, phone_e164) VALUES (?, ?, ?)")
      .run(`p${n}`, `P${n}`, `+2376700000${String(n).padStart(2, "0")}`);
    raw
      .prepare(
        `INSERT INTO applications (id, gathering_id, person_id, name, status, adult_confirmed,
           filming_consent, consent_version, ground_rules_version, language, created_at)
         VALUES (?, 'g', ?, ?, ?, 1, 0, 'v', 'v', 'en', ?)`,
      )
      .run(id, `p${n}`, `P${n}`, status, `2027-01-0${Math.min(n, 9)}T00:00:00.000Z`);
    return id;
  };

  const db: Sql = {
    async run(sql, params = []) {
      return Number(raw.prepare(sql).run(...params).changes);
    },
    async all<T>(sql: string, params: (string | number | null)[] = []) {
      return raw.prepare(sql).all(...params) as T[];
    },
  };
  const row = (id: string) =>
    raw
      .prepare(
        "SELECT status, confirmation, offer_expires_at, ended_reason FROM applications WHERE id = ?",
      )
      .get(id) as {
      status: string;
      confirmation: string | null;
      offer_expires_at: string | null;
      ended_reason: string | null;
    };
  const events = (id: string) =>
    (
      raw
        .prepare("SELECT event FROM application_events WHERE application_id = ? ORDER BY id")
        .all(id) as { event: string }[]
    ).map((e) => e.event);
  return { db, add, row, events };
}

describe("confirmations", () => {
  it("asks everyone with a place to confirm, once", async () => {
    const { db, add, row } = setup();
    const a = add("seated");
    const w = add("waitlisted");
    const now = at("2027-01-15T14:00:00.000Z");
    expect((await startConfirmations(db, "g", now)).confirmRequests).toEqual([a]);
    expect(row(a).confirmation).toBe("requested");
    expect(row(w).confirmation).toBeNull();
    expect((await startConfirmations(db, "g", now)).confirmRequests).toEqual([]);
  });

  it("confirms when they say they're coming", async () => {
    const { db, add, row, events } = setup();
    const a = add("seated");
    await startConfirmations(db, "g", at("2027-01-15T14:00:00.000Z"));
    const r = await respond(db, a, "coming", at("2027-01-15T15:00:00.000Z"));
    expect(r.ok).toBe(true);
    expect(r.effects.confirmed).toEqual([a]);
    expect(row(a).confirmation).toBe("confirmed");
    expect(events(a)).toEqual(["asked_to_confirm", "confirmed"]);
  });

  it("sets the deadline to the day before at 18:00 Bamenda time", () => {
    expect(confirmDeadline(START).toISOString()).toBe("2027-01-16T17:00:00.000Z");
  });
});

describe("can't come and waitlist offers", () => {
  it("frees the place and offers it to the first person waiting", async () => {
    const { db, add, row } = setup({ capacity: 1 });
    const a = add("seated");
    const w1 = add("waitlisted");
    const w2 = add("waitlisted");
    const now = at("2027-01-15T10:00:00.000Z");
    const r = await respond(db, a, "cant", now);
    expect(row(a)).toMatchObject({ status: "cancelled", ended_reason: "cant_come" });
    expect(r.effects.offers).toEqual([w1]);
    expect(row(w1).offer_expires_at).toBe("2027-01-15T22:00:00.000Z"); // 12 hours
    expect(row(w2).offer_expires_at).toBeNull();
  });

  it("never offers more places than are free", async () => {
    const { db, add } = setup({ capacity: 2 });
    add("seated");
    add("waitlisted");
    add("waitlisted");
    expect(await promote(db, "g", at("2027-01-15T10:00:00.000Z"))).toHaveLength(1);
    expect(await promote(db, "g", at("2027-01-15T10:00:00.000Z"))).toHaveLength(0);
  });

  it("accepting an offer gives a confirmed place", async () => {
    const { db, add, row } = setup({ capacity: 1 });
    const a = add("seated");
    const w = add("waitlisted");
    await respond(db, a, "cant", at("2027-01-15T10:00:00.000Z"));
    const r = await respond(db, w, "coming", at("2027-01-15T11:00:00.000Z"));
    expect(r.ok).toBe(true);
    expect(row(w)).toMatchObject({
      status: "seated",
      confirmation: "confirmed",
      offer_expires_at: null,
    });
  });

  it("an offer can't be accepted after it ends", async () => {
    const { db, add, row } = setup({ capacity: 1 });
    const a = add("seated");
    const w = add("waitlisted");
    await respond(db, a, "cant", at("2027-01-15T10:00:00.000Z"));
    const late = await respond(db, w, "coming", at("2027-01-15T23:00:00.000Z"));
    expect(late.ok).toBe(false);
    expect(row(w).status).toBe("waitlisted");
  });

  it("declining an offer moves it to the next person", async () => {
    const { db, add, row } = setup({ capacity: 1 });
    const a = add("seated");
    const w1 = add("waitlisted");
    const w2 = add("waitlisted");
    await respond(db, a, "cant", at("2027-01-15T10:00:00.000Z"));
    const r = await respond(db, w1, "cant", at("2027-01-15T11:00:00.000Z"));
    expect(row(w1).ended_reason).toBe("offer_declined");
    expect(r.effects.offers).toEqual([w2]);
  });

  it("leaving the waitlist doesn't offer anyone a place", async () => {
    const { db, add } = setup({ capacity: 1 });
    add("seated");
    const w1 = add("waitlisted");
    add("waitlisted");
    const r = await respond(db, w1, "cant", at("2027-01-15T11:00:00.000Z"));
    expect(r.effects.offers).toEqual([]);
  });

  it("ends offers at the start of the gathering if that is sooner", async () => {
    const { db, add, row } = setup({ capacity: 1 });
    const a = add("seated");
    const w = add("waitlisted");
    await respond(db, a, "cant", at("2027-01-17T08:00:00.000Z"));
    expect(row(w).offer_expires_at).toBe(START);
  });
});

describe("hourly check", () => {
  it("starts confirmations 48 hours before, and not earlier", async () => {
    const { db, add, row } = setup();
    const a = add("seated");
    await hourlyCheck(db, at("2027-01-15T12:00:00.000Z"));
    expect(row(a).confirmation).toBeNull();
    const out = await hourlyCheck(db, at("2027-01-15T13:00:00.000Z"));
    expect(row(a).confirmation).toBe("requested");
    expect(out.get("g")?.confirmRequests).toEqual([a]);
  });

  it("ends offers nobody accepted and moves on", async () => {
    const { db, add, row } = setup({ capacity: 1 });
    const a = add("seated");
    const w1 = add("waitlisted");
    const w2 = add("waitlisted");
    await respond(db, a, "cant", at("2027-01-14T10:00:00.000Z"));
    const out = await hourlyCheck(db, at("2027-01-14T22:00:00.000Z"));
    expect(row(w1)).toMatchObject({ status: "cancelled", ended_reason: "offer_expired" });
    expect(out.get("g")?.offers).toEqual([w2]);
  });

  it("with 'release', frees places of people who never answered after the deadline", async () => {
    const { db, add, row } = setup({ capacity: 1, policy: "release" });
    const a = add("seated");
    const w = add("waitlisted");
    await hourlyCheck(db, at("2027-01-15T14:00:00.000Z")); // asked to confirm
    await hourlyCheck(db, at("2027-01-16T16:00:00.000Z")); // before 18:00 the day before
    expect(row(a).status).toBe("seated");
    const out = await hourlyCheck(db, at("2027-01-16T17:00:00.000Z"));
    expect(row(a)).toMatchObject({ status: "cancelled", ended_reason: "no_answer" });
    expect(out.get("g")?.offers).toEqual([w]);
  });

  it("with 'hold', keeps their places for the team to decide", async () => {
    const { db, add, row } = setup({ capacity: 1, policy: "hold" });
    const a = add("seated");
    await hourlyCheck(db, at("2027-01-15T14:00:00.000Z"));
    await hourlyCheck(db, at("2027-01-16T20:00:00.000Z"));
    expect(row(a)).toMatchObject({ status: "seated", confirmation: "requested" });
  });
});

describe("team actions", () => {
  it("cancelling someone with a place offers it to the waitlist", async () => {
    const { db, add, row, events } = setup({ capacity: 1 });
    const a = add("seated");
    const w = add("waitlisted");
    const r = await teamAction(db, a, "cancel", "m1", at("2027-01-10T10:00:00.000Z"));
    expect(row(a).ended_reason).toBe("team");
    expect(r.effects.offers).toEqual([w]);
    expect(events(a)).toEqual(["cancelled_by_team"]);
  });

  it("can offer a free place to someone out of turn, but not when it's full", async () => {
    const { db, add, row } = setup({ capacity: 2 });
    add("seated");
    add("waitlisted");
    const w2 = add("waitlisted");
    const ok = await teamAction(db, w2, "offer", "m1", at("2027-01-10T10:00:00.000Z"));
    expect(ok.ok).toBe(true);
    expect(row(w2).offer_expires_at).not.toBeNull();
    const w3 = add("waitlisted");
    const full = await teamAction(db, w3, "offer", "m1", at("2027-01-10T10:00:00.000Z"));
    expect(full.ok).toBe(false);
  });
});

describe("new applications while a place is on offer", () => {
  it("go to the waitlist, not into the offered place", async () => {
    const { applyStatements } = await import("./apply.server");
    const { db, add, row } = setup({ capacity: 1 });
    const a = add("seated");
    add("waitlisted");
    await respond(db, a, "cant", at("2027-01-10T10:00:00.000Z"));
    await db.run("INSERT INTO people (id, name, phone_e164) VALUES ('px', 'X', '+237699999999')");
    for (const s of applyStatements({
      applicationId: "new",
      personId: "px",
      linkId: "lx",
      tokenHash: "hx",
      tokenSealed: null,
      gatheringId: "g",
      name: "X",
      phoneE164: "+237699999999",
      occupation: null,
      filmingConsent: false,
      consentVersion: "v",
      groundRulesVersion: "v",
      language: "en",
      ipHash: null,
      linkExpiresAt: null,
    })) {
      await db.run(s.sql, s.params);
    }
    expect(row("new").status).toBe("waitlisted");
  });
});
