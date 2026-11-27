import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import {
  type ApplyInput,
  applyStatements,
  outcomeStatement,
  readOutcome,
  type Statement,
  waitlistPositionStatement,
} from "./apply.server";
import { countryOptions, normalizePhone } from "./phone.server";
import { gatheringState, type StateInput } from "./state";
import { formatBamendaDateTime, fromBamendaInput, toBamendaInput } from "./time";

function freshDb(capacity = 3, waitlistLimit = 2, status = "published") {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON");
  const dir = join(import.meta.dirname, "../../migrations");
  for (const f of readdirSync(dir)
    .filter((x) => x.endsWith(".sql"))
    .sort()) {
    db.exec(readFileSync(join(dir, f), "utf8"));
  }
  db.prepare(
    `INSERT INTO gatherings (id, number, title_en, title_fr, starts_at, capacity, waitlist_limit,
       applications_open_at, applications_close_at, status)
     VALUES ('g1', 1, 'T', 'T', '2099-01-01T13:00:00Z', ?, ?, '2000-01-01T00:00:00Z', '2099-01-01T00:00:00Z', ?)`,
  ).run(capacity, waitlistLimit, status);
  return db;
}

/** Runs a batch as one transaction, like D1 does. */
function runBatch(db: DatabaseSync, statements: Statement[]) {
  db.exec("BEGIN");
  try {
    for (const s of statements) db.prepare(s.sql).run(...s.params);
    db.exec("COMMIT");
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}

let n = 0;
function apply(db: DatabaseSync, phone: string) {
  n += 1;
  const input: ApplyInput = {
    applicationId: `a${n}`,
    personId: `p${n}`,
    linkId: `l${n}`,
    tokenHash: `h${n}`,
    tokenSealed: null,
    gatheringId: "g1",
    name: `Person ${n}`,
    phoneE164: phone,
    occupation: "student",
    filmingConsent: n % 2 === 0,
    consentVersion: "v1",
    groundRulesVersion: "v1",
    language: "en",
    ipHash: null,
    linkExpiresAt: null,
  };
  runBatch(db, applyStatements(input));
  const o = outcomeStatement(input.applicationId, "g1", phone);
  return {
    id: input.applicationId,
    outcome: readOutcome(db.prepare(o.sql).get(...o.params) as never),
  };
}

const count = (db: DatabaseSync, sql: string) => (db.prepare(sql).get() as { n: number }).n;

describe("applying for a place", () => {
  it("seats people up to the cap, then waitlists, then refuses", () => {
    const db = freshDb(3, 2);
    const kinds = [
      "+237670000001",
      "+237670000002",
      "+237670000003",
      "+237670000004",
      "+237670000005",
      "+237670000006",
    ].map((p) => apply(db, p).outcome.kind);
    expect(kinds).toEqual(["seated", "seated", "seated", "waitlisted", "waitlisted", "full"]);
    expect(count(db, "SELECT COUNT(*) AS n FROM applications WHERE status = 'seated'")).toBe(3);
  });

  it("never creates a duplicate for the same number", () => {
    const db = freshDb(3, 2);
    expect(apply(db, "+237670000001").outcome.kind).toBe("seated");
    expect(apply(db, "+237670000001").outcome.kind).toBe("already_applied");
    expect(count(db, "SELECT COUNT(*) AS n FROM applications")).toBe(1);
    expect(count(db, "SELECT COUNT(*) AS n FROM people")).toBe(1);
  });

  it("creates a private link only for a real application", () => {
    const db = freshDb(1, 0);
    apply(db, "+237670000001");
    apply(db, "+237670000002"); // full: no application, no link
    apply(db, "+237670000001"); // duplicate: no new link
    expect(count(db, "SELECT COUNT(*) AS n FROM access_links")).toBe(1);
  });

  it("refuses applications to a draft gathering", () => {
    const db = freshDb(3, 2, "draft");
    expect(apply(db, "+237670000001").outcome.kind).toBe("full");
    expect(count(db, "SELECT COUNT(*) AS n FROM applications")).toBe(0);
  });

  it("numbers the waitlist in order", () => {
    const db = freshDb(1, 5);
    apply(db, "+237670000001");
    const second = apply(db, "+237670000002");
    const third = apply(db, "+237670000003");
    const pos = (id: string) => {
      const s = waitlistPositionStatement(id);
      return (db.prepare(s.sql).get(...s.params) as { position: number }).position;
    };
    expect(pos(second.id)).toBe(1);
    expect(pos(third.id)).toBe(2);
  });

  it("never seats more than the cap across many attempts", () => {
    const db = freshDb(10, 20);
    for (let i = 0; i < 50; i++) apply(db, `+2376700${String(i).padStart(5, "0")}`);
    expect(count(db, "SELECT COUNT(*) AS n FROM applications WHERE status = 'seated'")).toBe(10);
    expect(count(db, "SELECT COUNT(*) AS n FROM applications WHERE status = 'waitlisted'")).toBe(
      20,
    );
  });
});

describe("phone numbers", () => {
  it("accepts Cameroon numbers typed locally and stores them internationally", () => {
    expect(normalizePhone("CM", "677 12 34 56")).toEqual({ ok: true, e164: "+237677123456" });
    expect(normalizePhone("CM", "+237 677123456")).toEqual({ ok: true, e164: "+237677123456" });
  });

  it("accepts other countries when chosen", () => {
    expect(normalizePhone("NG", "0803 123 4567")).toEqual({ ok: true, e164: "+2348031234567" });
    expect(normalizePhone("FR", "06 12 34 56 78")).toEqual({ ok: true, e164: "+33612345678" });
  });

  it("rejects wrong numbers", () => {
    expect(normalizePhone("CM", "12345").ok).toBe(false);
    expect(normalizePhone("CM", "").ok).toBe(false);
    expect(normalizePhone("CM", "not a number").ok).toBe(false);
  });

  it("falls back to Cameroon for an unknown country code", () => {
    expect(normalizePhone("XX", "677123456")).toEqual({ ok: true, e164: "+237677123456" });
  });

  it("lists Cameroon first, named in the page's language", () => {
    expect(countryOptions("en")[0]).toEqual({ code: "CM", dial: "+237", label: "Cameroon" });
    expect(countryOptions("fr")[0].label).toBe("Cameroun");
    expect(countryOptions("en").length).toBeGreaterThan(200);
  });
});

describe("Bamenda time", () => {
  it("converts typed Bamenda time to UTC and back", () => {
    expect(fromBamendaInput("2027-01-17T14:00")).toBe("2027-01-17T13:00:00.000Z");
    expect(toBamendaInput("2027-01-17T13:00:00.000Z")).toBe("2027-01-17T14:00");
  });

  it("rejects impossible dates", () => {
    expect(fromBamendaInput("2027-02-31T10:00")).toBeNull();
    expect(fromBamendaInput("tomorrow")).toBeNull();
  });

  it("formats dates in both languages", () => {
    expect(formatBamendaDateTime("2027-01-17T13:00:00.000Z", "en")).toContain("17 January 2027");
    expect(formatBamendaDateTime("2027-01-17T13:00:00.000Z", "fr")).toContain("17 janvier 2027");
    expect(formatBamendaDateTime("2027-01-17T13:00:00.000Z", "en")).toContain("14:00");
  });
});

describe("gathering state", () => {
  const base: StateInput = {
    status: "published",
    capacity: 3,
    waitlistLimit: 2,
    applicationsOpenAt: "2027-01-01T00:00:00Z",
    applicationsCloseAt: "2027-01-15T00:00:00Z",
    startsAt: "2027-01-17T13:00:00Z",
  };
  const at = (iso: string) => new Date(iso);

  it("covers every stage", () => {
    const mid = at("2027-01-05T00:00:00Z");
    expect(gatheringState({ ...base, status: "draft" }, { seated: 0, waitlisted: 0 }, mid)).toBe(
      "draft",
    );
    expect(
      gatheringState({ ...base, status: "cancelled" }, { seated: 0, waitlisted: 0 }, mid),
    ).toBe("cancelled");
    expect(gatheringState(base, { seated: 0, waitlisted: 0 }, at("2026-12-01T00:00:00Z"))).toBe(
      "upcoming",
    );
    expect(gatheringState(base, { seated: 2, waitlisted: 0 }, mid)).toBe("open");
    expect(gatheringState(base, { seated: 3, waitlisted: 1 }, mid)).toBe("waitlist");
    expect(gatheringState(base, { seated: 3, waitlisted: 2 }, mid)).toBe("full");
    expect(gatheringState(base, { seated: 0, waitlisted: 0 }, at("2027-01-15T00:00:00Z"))).toBe(
      "closed",
    );
  });
});
