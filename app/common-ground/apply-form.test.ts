import { describe, expect, it } from "vitest";
import { parseApplyForm } from "./apply-form.server";

function form(overrides: Record<string, string | null> = {}) {
  const f = new FormData();
  const values: Record<string, string | null> = {
    gatheringId: "g1",
    name: "  Ngwa   Brenda ",
    country: "CM",
    phone: "677 12 34 56",
    occupation: "student",
    filming: "yes",
    adult: "on",
    rules: "on",
    website: "",
    ...overrides,
  };
  for (const [k, v] of Object.entries(values)) if (v !== null) f.set(k, v);
  return f;
}

describe("application form", () => {
  it("accepts a good application and cleans it up", () => {
    const r = parseApplyForm(form());
    expect(r).toEqual({
      kind: "ok",
      data: {
        gatheringId: "g1",
        name: "Ngwa Brenda",
        phoneE164: "+237677123456",
        occupation: "student",
        filmingConsent: true,
      },
    });
  });

  it("lets occupation be skipped, and ignores made-up values", () => {
    const skipped = parseApplyForm(form({ occupation: null }));
    expect(skipped.kind === "ok" && skipped.data.occupation).toBeNull();
    const odd = parseApplyForm(form({ occupation: "astronaut" }));
    expect(odd.kind === "ok" && odd.data.occupation).toBeNull();
  });

  it("records 'no' to filming as no", () => {
    const r = parseApplyForm(form({ filming: "no" }));
    expect(r.kind === "ok" && r.data.filmingConsent).toBe(false);
  });

  it("explains every missing answer and keeps what was typed", () => {
    const r = parseApplyForm(
      form({ name: " ", phone: "123", filming: null, adult: null, rules: null }),
    );
    expect(r.kind).toBe("invalid");
    if (r.kind === "invalid") {
      expect(r.errors).toEqual({
        name: "apply.errName",
        phone: "apply.errPhone",
        filming: "apply.errFilming",
        adult: "apply.errAdult",
        rules: "apply.errRules",
      });
      expect(r.values.phone).toBe("123");
    }
  });

  it("rejects very long names", () => {
    const r = parseApplyForm(form({ name: "a".repeat(81) }));
    expect(r.kind === "invalid" && r.errors.name).toBe("apply.errNameLong");
  });

  it("uses the chosen country, and falls back to Cameroon for a fake one", () => {
    const ng = parseApplyForm(form({ country: "NG", phone: "0803 123 4567" }));
    expect(ng.kind === "ok" && ng.data.phoneE164).toBe("+2348031234567");
    const fake = parseApplyForm(form({ country: "ZZ" }));
    expect(fake.kind === "ok" && fake.data.phoneE164).toBe("+237677123456");
  });

  it("spots the hidden trap field", () => {
    expect(parseApplyForm(form({ website: "http://spam.example" })).kind).toBe("trap");
  });
});

describe("send this link to myself", () => {
  it("opens WhatsApp on their own number with the link typed in", async () => {
    const { selfSendUrl } = await import("./self-send");
    expect(selfSendUrl("+237677123456", "My link: https://x/a/abc?y=1&z")).toBe(
      "https://wa.me/237677123456?text=My%20link%3A%20https%3A%2F%2Fx%2Fa%2Fabc%3Fy%3D1%26z",
    );
  });
});
