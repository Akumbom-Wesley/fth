import { describe, expect, it } from "vitest";
import { ALL_KEYS, GROUPS, groupOf, keysFor, placeholderProblem } from "./groups";

describe("website text groups", () => {
  it("put every text in exactly one group", () => {
    for (const key of ALL_KEYS) {
      const homes = GROUPS.filter((g) => keysFor(g).includes(key));
      expect(homes.length, key).toBe(1);
    }
  });

  it("find a text's group", () => {
    expect(groupOf("home.intro")?.id).toBe("home");
    expect(groupOf("footer.about")?.id).toBe("site");
  });

  it("keep placeholders intact", () => {
    expect(placeholderProblem("footer.copyright", "(c) {year} FTH")).toBeNull();
    expect(placeholderProblem("footer.copyright", "(c) FTH")).toMatch(/\{year\}/);
    expect(placeholderProblem("home.intro", "No placeholders here")).toBeNull();
    expect(placeholderProblem("home.intro", "Hi {name}")).toMatch(/none/);
  });
});
