import { describe, expect, it } from "vitest";
import { firstName, parseRecipients } from "./pipeline";

describe("pasted guest lists", () => {
  it("reads comma rows, skips blanks and a header", () => {
    const rows = parseRecipients(
      "Name, Phone\nChe Dilan Achidi, 677 12 34 56, Founder AFRIQ\n\n  Jane   Doe ,+237 699 00 00 00,,fr\n",
    );
    expect(rows).toEqual([
      {
        line: 2,
        name: "Che Dilan Achidi",
        phone: "677 12 34 56",
        role: "Founder AFRIQ",
        language: "en",
      },
      { line: 4, name: "Jane Doe", phone: "+237 699 00 00 00", role: "", language: "fr" },
    ]);
  });

  it("reads tab-separated rows copied from a spreadsheet", () => {
    const rows = parseRecipients("Ada Lovelace\t677123456\tEngineer\tFR");
    expect(rows[0]).toMatchObject({
      name: "Ada Lovelace",
      phone: "677123456",
      role: "Engineer",
      language: "fr",
    });
  });

  it("keeps rows with missing parts so they can be flagged", () => {
    expect(parseRecipients("Only a name")[0]).toMatchObject({ name: "Only a name", phone: "" });
  });

  it("greets people by first name", () => {
    expect(firstName("Che Dilan Achidi")).toBe("Che");
  });
});
