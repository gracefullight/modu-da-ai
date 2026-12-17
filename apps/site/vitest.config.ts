import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// Unit tests for the site: the first-visit language script and the language menu.
export default defineConfig({
  plugins: [react()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    name: "site",
    environment: "happy-dom",
    environmentOptions: { happyDOM: { url: "https://moduda-ai.gracefullight.dev/" } },
    include: ["src/**/*.test.{ts,tsx}"],
  },
});
