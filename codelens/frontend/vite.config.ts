import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  base: process.env.CODELENS_BASE_PATH ?? "./",
  server: {
    host: "127.0.0.1", port: 5173, strictPort: true,
    proxy: { "/api": { target: process.env.CODELENS_BACKEND_URL ?? "http://127.0.0.1:5001" } },
  },
  test: { environment: "jsdom", setupFiles: ["./tests/setup.ts"] },
});
