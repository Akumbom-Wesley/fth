import { describe, expect, it } from "vitest";
import { randomToken } from "../auth/crypto";
import { seal, unseal } from "../auth/seal";
import { renderMessage, unknownPlaceholders, waLink } from "./render";

const KEY = randomToken(32); // 32 random bytes, base64url, like LINK_KEY

describe("locked links", () => {
  it("unlocks what it locked", async () => {
    const sealed = await seal("my-private-code", KEY);
    expect(sealed).toMatch(/^v1\./);
    expect(sealed).not.toContain("my-private-code");
    expect(await unseal(sealed, KEY)).toBe("my-private-code");
  });

  it("locks the same code differently each time", async () => {
    expect(await seal("abc", KEY)).not.toBe(await seal("abc", KEY));
  });

  it("refuses the wrong key or a changed value", async () => {
    const sealed = (await seal("abc", KEY)) as string;
    expect(await unseal(sealed, randomToken(32))).toBeNull();
    const tampered = `${sealed.slice(0, -2)}${sealed.endsWith("A") ? "B" : "A"}A`;
    expect(await unseal(tampered, KEY)).toBeNull();
  });

  it("does nothing without a usable key, so links still work", async () => {
    expect(await seal("abc", undefined)).toBeNull();
    expect(await seal("abc", "too-short")).toBeNull();
    expect(await unseal(null, KEY)).toBeNull();
  });
});

describe("messages", () => {
  it("fills in placeholders and keeps {link} for later", () => {
    expect(
      renderMessage("Hi {name}, #{number} on {date}: {link}", {
        name: "Brenda",
        number: 1,
        date: "Sunday 17 January",
      }),
    ).toBe("Hi Brenda, #1 on Sunday 17 January: {link}");
  });

  it("flags placeholders we don't know", () => {
    expect(unknownPlaceholders("Hi {name} {nmae} {link}")).toEqual(["nmae"]);
  });

  it("builds a WhatsApp link with the text typed in", () => {
    expect(waLink("+237 677 12 34 56", "Hi & bye")).toBe(
      "https://wa.me/237677123456?text=Hi%20%26%20bye",
    );
  });
});
