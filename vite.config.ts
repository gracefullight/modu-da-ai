import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [tailwindcss()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    include: ["tests/**/*.test.mjs"],
    environment: "node",
    // The extension test drives one real browser; keep files sequential.
    fileParallelism: false,
    testTimeout: 65000,
  },
});
