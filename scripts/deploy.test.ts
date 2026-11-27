import { describe, expect, it } from "vitest";
// @ts-expect-error plain JS module without types
import { planFor } from "./deploy.mjs";

type Plan = { target: string; steps: string[][] } | null;
const plan = planFor as (branch: string) => Plan;

describe("deploy plan", () => {
  it("deploys to production only from main", () => {
    const p = plan("main");
    expect(p?.target).toBe("production");
    expect(p?.steps).toContainEqual(["deploy"]);
    expect(p?.steps[0]).toContain("fth-db");
  });

  it("sends every other branch to a preview with the preview database", () => {
    const p = plan("s1/admin");
    expect(p?.target).toBe("preview");
    expect(p?.steps[0]).toContain("fth-db-preview");
    expect(p?.steps[1]).toEqual(["preview", "--name", "s1/admin"]);
  });

  it("never runs a production deploy or migration for a branch", () => {
    for (const branch of ["s1/admin", "feature", "mainline", "Main"]) {
      const flat = plan(branch)?.steps.flat() ?? [];
      expect(flat).not.toContain("deploy");
      expect(flat).not.toContain("fth-db");
    }
  });

  it("refuses when the branch is unknown", () => {
    expect(plan("")).toBeNull();
    expect(plan("HEAD")).toBeNull();
  });
});
