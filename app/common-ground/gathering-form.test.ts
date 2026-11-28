import { describe, expect, it } from "vitest";
import { parseGatheringForm } from "./gathering-form.server";

function form(overrides: Record<string, string> = {}) {
  const f = new FormData();
  const values = {
    number: "1",
    titleEn: "What does success mean?",
    titleFr: "Que signifie réussir ?",
    topicEn: "",
    topicFr: "",
    promptsEn: "",
    promptsFr: "",
    venue: "Bamenda Tech Research Center",
    startsAt: "2027-01-17T14:00",
    durationMinutes: "150",
    capacity: "35",
    waitlistLimit: "20",
    applicationsOpenAt: "2027-01-01T08:00",
    applicationsCloseAt: "2027-01-15T20:00",
    status: "draft",
    ...overrides,
  };
  for (const [k, v] of Object.entries(values)) f.set(k, v);
  return f;
}

describe("gathering form", () => {
  it("accepts a valid gathering and stores times in UTC", () => {
    const r = parseGatheringForm(form());
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.data.startsAt).toBe("2027-01-17T13:00:00.000Z");
      expect(r.data.capacity).toBe(35);
    }
  });

  it("requires both titles", () => {
    const r = parseGatheringForm(form({ titleFr: "  " }));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.titleFr).toMatch(/required/);
  });

  it("checks the dates make sense", () => {
    const late = parseGatheringForm(form({ applicationsCloseAt: "2027-01-18T10:00" }));
    expect(!late.ok && late.errors.applicationsCloseAt).toMatch(/before the gathering starts/);
    const backwards = parseGatheringForm(form({ applicationsCloseAt: "2026-12-01T10:00" }));
    expect(!backwards.ok && backwards.errors.applicationsCloseAt).toMatch(/after they open/);
  });

  it("treats missing fields as empty instead of crashing", () => {
    const f = new FormData();
    f.set("titleEn", "Only one field");
    const r = parseGatheringForm(f);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.errors.titleFr).toMatch(/required/);
      expect(r.values.titleEn).toBe("Only one field");
    }
  });

  it("rejects silly numbers and keeps what was typed", () => {
    const r = parseGatheringForm(form({ capacity: "0", waitlistLimit: "abc" }));
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.errors.capacity).toBeTruthy();
      expect(r.errors.waitlistLimit).toBeTruthy();
      expect(r.values.titleEn).toBe("What does success mean?");
    }
  });
});

describe("confirmation settings", () => {
  it("holds places by default and accepts an empty group link", () => {
    const r = parseGatheringForm(form());
    expect(r.ok && r.data.noAnswerPolicy).toBe("hold");
    expect(r.ok && r.data.whatsappGroupUrl).toBe("");
  });

  it("accepts release and a proper link, rejects a broken link", () => {
    const ok = parseGatheringForm(
      form({ noAnswerPolicy: "release", whatsappGroupUrl: "https://chat.whatsapp.com/AbC123" }),
    );
    expect(ok.ok && ok.data.noAnswerPolicy).toBe("release");
    const bad = parseGatheringForm(form({ whatsappGroupUrl: "chat.whatsapp.com/x" }));
    expect(!bad.ok && bad.errors.whatsappGroupUrl).toMatch(/https/);
  });
});
