import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
export default defineConfig({
  plugins: [react(), tailwind()],
  resolve: {
    dedupe: [
      "react",
      "react-dom",
      "@testing-library/react",
      "@tanstack/react-query",
      "axe-core",
      "msw",
      "vitest",
    ],
  },
  test: {
    environment: "jsdom",
    environmentOptions: { jsdom: { url: "https://127.0.0.1:8443" } },
    include: ["../../tests/frontend/*.test.tsx"],
    setupFiles: ["../../tests/frontend/setup.ts"],
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "json-summary"],
      include: ["src/features/**/*.ts", "src/features/**/*.tsx"],
    },
  },
  server: { fs: { allow: ["../.."] } },
});
