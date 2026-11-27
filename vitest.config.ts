import { defineConfig } from "vitest/config";

// Unit tests run in plain Node. Worker-runtime integration tests
// (D1, bindings) get their own config when the database lands.
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    include: ["app/**/*.test.ts", "workers/**/*.test.ts", "scripts/**/*.test.ts"],
    environment: "node",
  },
});
