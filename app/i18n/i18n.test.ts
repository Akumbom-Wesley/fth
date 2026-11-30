import { describe, expect, it } from "vitest";
import { en, fr, getTranslator, localeFromPath, localizePath, stripLocale } from "./index";

describe("messages", () => {
  it("French has exactly the same keys as English", () => {
    expect(Object.keys(fr).sort()).toEqual(Object.keys(en).sort());
  });

  it("French keeps every {placeholder} the English text uses", () => {
    const placeholders = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();
    for (const key of Object.keys(en) as (keyof typeof en)[]) {
      expect(placeholders(fr[key]), key).toEqual(placeholders(en[key]));
    }
  });

  it("no text is empty", () => {
    for (const [key, value] of [...Object.entries(en), ...Object.entries(fr)]) {
      expect(value.trim(), key).not.toBe("");
    }
  });

  it("no text uses an em dash", () => {
    for (const [key, value] of [...Object.entries(en), ...Object.entries(fr)]) {
      expect(value, key).not.toContain(String.fromCharCode(0x2014));
    }
  });
});

describe("paths", () => {
  it("reads the language from the path", () => {
    expect(localeFromPath("/")).toBe("en");
    expect(localeFromPath("/fr")).toBe("fr");
    expect(localeFromPath("/fr/about")).toBe("fr");
    expect(localeFromPath("/fresh")).toBe("en");
  });

  it("strips and adds the language prefix", () => {
    expect(stripLocale("/fr")).toBe("/");
    expect(stripLocale("/fr/about")).toBe("/about");
    expect(stripLocale("/about")).toBe("/about");
    expect(localizePath("/", "fr")).toBe("/fr");
    expect(localizePath("/about", "fr")).toBe("/fr/about");
    expect(localizePath("/fr/about", "en")).toBe("/about");
    expect(localizePath("/fr", "en")).toBe("/");
  });
});

describe("translator", () => {
  it("fills in values", () => {
    expect(getTranslator("en")("footer.copyright", { year: 2027 })).toBe(
      "© 2027 Further Than Here",
    );
  });
});

describe("edited texts", () => {
  it("use the team's wording when there is one, and the shipped wording otherwise", () => {
    const t = getTranslator("fr", { "home.intro": { en: "Edited EN", fr: "Modifié FR" } });
    expect(t("home.intro")).toBe("Modifié FR");
    expect(t("nav.about")).toBe("À propos");
    const onlyEn = getTranslator("fr", { "home.intro": { en: "Edited EN", fr: null } });
    expect(onlyEn("home.intro")).not.toBe("Edited EN");
  });

  it("still fills in values", () => {
    const t = getTranslator("en", { "footer.copyright": { en: "(c) {year} FTH" } });
    expect(t("footer.copyright", { year: 2027 })).toBe("(c) 2027 FTH");
  });
});
