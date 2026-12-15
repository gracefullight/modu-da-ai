import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: [
      "apps/extension",
      { test: { name: "protocol", root: "packages/protocol", include: ["tests/**/*.test.mjs"] } },
      { test: { name: "api", root: "packages/api", include: ["tests/**/*.test.mjs"] } },
    ],
    // The extension test drives one real browser; keep files sequential.
    fileParallelism: false,
  },
});
