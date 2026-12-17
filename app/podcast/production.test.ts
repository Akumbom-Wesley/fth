import { describe, expect, it } from "vitest";
import { addDays, dueState, isWeekStart, MILESTONE, weekStartFor, weekState } from "./production";

describe("production week", () => {
  it("runs Saturday to Friday", () => {
    // 19 Dec 2026 is a Saturday.
    expect(weekStartFor("2026-12-19")).toBe("2026-12-19");
    expect(weekStartFor("2026-12-20")).toBe("2026-12-19"); // Sunday
    expect(weekStartFor("2026-12-25")).toBe("2026-12-19"); // Friday
    expect(weekStartFor("2026-12-26")).toBe("2026-12-26"); // next Saturday
    expect(weekStartFor("2027-01-01")).toBe("2026-12-26"); // across the new year
  });

  it("knows a Saturday", () => {
    expect(isWeekStart("2026-12-19")).toBe(true);
    expect(isWeekStart("2026-12-20")).toBe(false);
    expect(isWeekStart("nonsense")).toBe(false);
  });

  it("puts each step on its day", () => {
    const sat = "2026-12-19";
    expect(addDays(sat, MILESTONE.record.offset)).toBe("2026-12-20"); // Sunday
    expect(addDays(sat, MILESTONE.edit.offset)).toBe("2026-12-23"); // Wednesday
    expect(addDays(sat, MILESTONE.clips.offset)).toBe("2026-12-24"); // Thursday
    expect(addDays(sat, MILESTONE.release.offset)).toBe("2026-12-25"); // Friday
  });

  it("says if a step is done, due today, late or coming", () => {
    expect(dueState("2026-12-20", true, "2026-12-30")).toBe("done");
    expect(dueState("2026-12-20", false, "2026-12-21")).toBe("overdue");
    expect(dueState("2026-12-20", false, "2026-12-20")).toBe("today");
    expect(dueState("2026-12-20", false, "2026-12-19")).toBe("upcoming");
  });

  it("is behind only when a step is late", () => {
    const sat = "2026-12-19";
    const onTime = weekState(sat, { record: true }, true, "2026-12-21");
    expect(onTime).toMatchObject({ doneCount: 2, total: 5, behind: false, complete: false });
    const late = weekState(sat, {}, true, "2026-12-21");
    expect(late.behind).toBe(true);
    const all = weekState(
      sat,
      { record: true, edit: true, clips: true, release: true },
      true,
      "2027-01-05",
    );
    expect(all).toMatchObject({ complete: true, behind: false });
  });
});
