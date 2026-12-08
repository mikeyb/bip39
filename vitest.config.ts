import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  test: {
    include: ["test/unit/**/*.test.ts"],
    environment: "node",
    testTimeout: 120_000,
  },
  resolve: {
    alias: {
      "@fixtures": path.resolve(__dirname, "test/fixtures"),
      "@helpers": path.resolve(__dirname, "test/helpers"),
    },
  },
});