import { describe, expect, it } from "vitest";
import { contactOf, DEFAULT_SETTINGS, moveItem, normalizeSettings } from "./settings";

describe("site settings", () => {
  it("fall back to today's site when nothing is saved", () => {
    expect(normalizeSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(normalizeSettings("garbage")).toEqual(DEFAULT_SETTINGS);
  });

  it("keep the saved order and visibility, drop unknown items, add new ones at the end", () => {
    const s = normalizeSettings({
      headerMenu: [
        { id: "about", visible: true },
        { id: "nonsense", visible: true },
        { id: "episodes", visible: false },
        { id: "about", visible: false },
      ],
    });
    expect(s.headerMenu.map((m) => m.id)).toEqual(["about", "episodes", "guests", "common-ground"]);
    expect(s.headerMenu.find((m) => m.id === "episodes")?.visible).toBe(false);
  });

  it("only accepts image keys from the library", () => {
    expect(normalizeSettings({ logoHeader: "db/abc-123.webp" }).logoHeader).toBe("db/abc-123.webp");
    expect(normalizeSettings({ logoHeader: "https://evil.example/x.png" }).logoHeader).toBeNull();
  });

  it("moves items up and down, and ignores moves past the ends", () => {
    const items = DEFAULT_SETTINGS.headerMenu;
    expect(moveItem(items, "guests", "up").map((m) => m.id)[0]).toBe("guests");
    expect(moveItem(items, "episodes", "up")).toBe(items);
  });

  it("formats contact details", () => {
    const c = contactOf(DEFAULT_SETTINGS);
    expect(c.whatsappUrl).toBe("https://wa.me/237653358563");
    expect(c.phoneDisplay).toBe("+237 653 358 563");
    expect(c.socials).toEqual([]);
  });
});
