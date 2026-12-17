import { describe, expect, it } from "vitest";
import {
  bamendaToday,
  canSee,
  downloadName,
  formatTime,
  isAssetKind,
  lines,
  mapLink,
  parsePrepForm,
  portalPhase,
  recordingWhen,
  stageAfterConfirm,
} from "./portal";

const form = (fields: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return f;
};

describe("guest page phase", () => {
  it("waits for a date, then shows the recording, then the thank you", () => {
    expect(portalPhase("accepted", null, "2027-01-05")).toBe("waiting");
    expect(portalPhase("scheduled", "2027-01-09", "2027-01-05")).toBe("upcoming");
    expect(portalPhase("scheduled", "2027-01-09", "2027-01-09")).toBe("upcoming");
    expect(portalPhase("scheduled", "2027-01-09", "2027-01-10")).toBe("after");
    expect(portalPhase("recorded", "2027-01-20", "2027-01-05")).toBe("after");
    expect(portalPhase("released", null)).toBe("after");
  });

  it("uses Bamenda's day, one hour ahead of UTC", () => {
    expect(bamendaToday(new Date("2027-01-08T23:30:00Z"))).toBe("2027-01-09");
    expect(bamendaToday(new Date("2027-01-08T22:30:00Z"))).toBe("2027-01-08");
  });
});

describe("I'll be there", () => {
  it("moves the guest to Booked from any earlier column", () => {
    for (const s of ["prospect", "request_sent", "no_reply", "accepted", "declined"] as const) {
      expect(stageAfterConfirm(s)).toBe("scheduled");
    }
  });

  it("leaves booked and finished guests where they are", () => {
    expect(stageAfterConfirm("scheduled")).toBeNull();
    expect(stageAfterConfirm("recorded")).toBeNull();
    expect(stageAfterConfirm("released")).toBeNull();
  });
});

describe("guest page content", () => {
  it("turns text into list items, dropping bullets, numbers and blank lines", () => {
    expect(lines("- ID card\n\n* Water\n2. Your story\n  Notes  ")).toEqual([
      "ID card",
      "Water",
      "Your story",
      "Notes",
    ]);
  });

  it("uses the team's Maps link, or searches for the venue", () => {
    expect(mapLink("Up Station", "https://maps.app.goo.gl/x")).toBe("https://maps.app.goo.gl/x");
    expect(mapLink("FTH studio, Up Station", "")).toBe(
      "https://www.google.com/maps/search/?api=1&query=FTH%20studio%2C%20Up%20Station",
    );
    expect(mapLink(" ", "")).toBeNull();
  });

  it("writes the date and time in the guest's language", () => {
    expect(recordingWhen("2027-01-09", "10:00", "en")).toBe("Saturday, 9 January 2027 at 10:00");
    expect(recordingWhen("2027-01-09", "10:00", "fr")).toBe("samedi 9 janvier 2027 à 10 h 00");
    expect(recordingWhen("2027-01-09", null, "en")).toBe("Saturday, 9 January 2027");
    expect(formatTime("14:30", "fr")).toBe("14 h 30");
  });
});

describe("recording details form", () => {
  it("accepts a full form", () => {
    const r = parsePrepForm(
      form({
        recordingDate: "2027-01-09",
        recordingTime: "10:00",
        venue: "FTH studio",
        venueMapUrl: "maps.app.goo.gl/abc",
        bring: "ID card",
        brief: "Your road",
        questions: "Where did it start?",
        shareQuestions: "on",
      }),
    );
    expect(r.ok && r.data).toMatchObject({
      recordingDate: "2027-01-09",
      recordingTime: "10:00",
      venueMapUrl: "https://maps.app.goo.gl/abc",
      shareQuestions: true,
    });
  });

  it("allows everything empty", () => {
    const r = parsePrepForm(form({}));
    expect(r.ok && r.data).toMatchObject({
      recordingDate: null,
      recordingTime: null,
      shareQuestions: false,
    });
  });

  it("refuses a time without a date, a bad time and a bad link", () => {
    const r = parsePrepForm(form({ recordingTime: "25:00", venueMapUrl: "not a link" }));
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(Object.keys(r.errors).sort()).toEqual(["recordingTime", "venueMapUrl"]);
    }
    const noDay = parsePrepForm(form({ recordingTime: "10:00" }));
    expect(!noDay.ok && noDay.errors.recordingTime).toBe("Pick the date too.");
  });
});

describe("promo pack and photos", () => {
  it("shows a group now, or once the episode is published", () => {
    expect(canSee("now", false)).toBe(true);
    expect(canSee("published", false)).toBe(false);
    expect(canSee("published", true)).toBe(true);
  });

  it("names downloads after the episode and the kind", () => {
    expect(downloadName("poster", 2, 5, "guests/x/assets/abc.webp")).toBe("FTH-EP05-poster-2.webp");
    expect(downloadName("photo", 12, null, "db/abc.jpg")).toBe("FTH-photo-12.jpg");
  });

  it("knows the four kinds", () => {
    expect(isAssetKind("scripture")).toBe(true);
    expect(isAssetKind("video")).toBe(false);
  });
});
