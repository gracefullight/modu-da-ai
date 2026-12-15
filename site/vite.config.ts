import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Served from https://gracefullight.dev/modu-da-ai/
export default defineConfig({
  base: "/modu-da-ai/",
  plugins: [react(), tailwindcss()],
  build: { chunkSizeWarningLimit: 1400 },
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
});
