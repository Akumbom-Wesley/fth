import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { getTableConfig, type SQLiteTable } from "drizzle-orm/sqlite-core";
import { describe, expect, it } from "vitest";
import * as schema from "./schema";

/**
 * Applies every migration to an in-memory SQLite database and checks that the
 * Drizzle schema describes exactly the same tables and columns.
 */
function migratedDb() {
  const db = new DatabaseSync(":memory:");
  const dir = join(import.meta.dirname, "../../migrations");
  for (const file of readdirSync(dir)
    .filter((f) => f.endsWith(".sql"))
    .sort()) {
    db.exec(readFileSync(join(dir, file), "utf8"));
  }
  return db;
}

const tables = (Object.values(schema) as unknown[]).filter(
  (v): v is SQLiteTable => typeof v === "object" && v !== null && "getSQL" in v,
);

describe("database schema", () => {
  const db = migratedDb();

  it("migrations apply cleanly in order", () => {
    expect(tables.length).toBeGreaterThan(0);
  });

  for (const table of tables) {
    const config = getTableConfig(table);

    it(`${config.name}: columns match the migrations`, () => {
      const rows = db.prepare(`PRAGMA table_info(${config.name})`).all() as {
        name: string;
        notnull: number;
        pk: number;
      }[];
      expect(rows.length, `table ${config.name} missing from migrations`).toBeGreaterThan(0);

      const sqlColumns = Object.fromEntries(rows.map((r) => [r.name, r]));
      expect(Object.keys(sqlColumns).sort()).toEqual(config.columns.map((c) => c.name).sort());

      // Columns in a two-column primary key (e.g. week + milestone).
      const composite = new Set(config.primaryKeys.flatMap((k) => k.columns.map((c) => c.name)));
      for (const column of config.columns) {
        const sqlColumn = sqlColumns[column.name];
        const isKey = column.primary || composite.has(column.name);
        expect(sqlColumn.pk > 0, `${config.name}.${column.name} primary key`).toBe(isKey);
        if (!isKey) {
          expect(sqlColumn.notnull === 1, `${config.name}.${column.name} not null`).toBe(
            column.notNull,
          );
        }
      }
    });
  }

  it("deleting a team member removes their sessions", () => {
    db.exec("PRAGMA foreign_keys = ON");
    db.exec("INSERT INTO team_members (id, email, name) VALUES ('t1', 'a@example.com', 'A')");
    db.exec("INSERT INTO sessions (id, team_member_id, expires_at) VALUES ('s1', 't1', 'x')");
    db.exec("DELETE FROM team_members WHERE id = 't1'");
    expect(db.prepare("SELECT COUNT(*) AS n FROM sessions").get()).toEqual({ n: 0 });
  });

  it("rejects an unknown audit actor type", () => {
    expect(() =>
      db.exec("INSERT INTO audit_log (actor_type, action) VALUES ('hacker', 'x')"),
    ).toThrow();
  });
});
