import { describe, expect, it } from "vitest";
import { averageRating, parseReviewForm } from "./reviews";

const form = (values: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(values)) f.set(k, v);
  return f;
};

describe("review forms", () => {
  it("accepts a listener review and cleans it", () => {
    const r = parseReviewForm(
      form({ rating: "5", displayName: "  Brenda ", body: "Loved this conversation!" }),
      "listener",
    );
    expect(r).toEqual({
      kind: "ok",
      data: {
        rating: 5,
        displayName: "Brenda",
        body: "Loved this conversation!",
        privateNote: "",
        showPhoto: false,
      },
    });
  });

  it("asks listeners for a name, stars and a few words", () => {
    const r = parseReviewForm(form({ rating: "0", displayName: "", body: "ok" }), "listener");
    expect(r.kind === "invalid" && r.errors).toEqual({
      rating: "reviews.errRating",
      displayName: "reviews.errName",
      body: "reviews.errBodyShort",
    });
  });

  it("lets guests keep a note for the team and choose to show their photo", () => {
    const r = parseReviewForm(
      form({
        rating: "4",
        displayName: "Che",
        body: "",
        privateNote: "The lights were hot",
        showPhoto: "on",
      }),
      "guest",
    );
    expect(r.kind === "ok" && r.data).toMatchObject({
      privateNote: "The lights were hot",
      showPhoto: true,
    });
  });

  it("never takes a private note or photo choice from a listener", () => {
    const r = parseReviewForm(
      form({
        rating: "4",
        displayName: "A",
        body: "Good episode here",
        privateNote: "x",
        showPhoto: "on",
      }),
      "listener",
    );
    expect(r.kind === "ok" && r.data).toMatchObject({ privateNote: "", showPhoto: false });
  });

  it("spots the hidden trap field", () => {
    expect(parseReviewForm(form({ website: "spam.example", rating: "5" }), "listener").kind).toBe(
      "trap",
    );
  });

  it("averages ratings to one decimal", () => {
    expect(averageRating([5, 4, 4])).toBe(4.3);
    expect(averageRating([])).toBeNull();
  });
});
