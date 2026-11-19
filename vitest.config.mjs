import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const projectRoot = path.dirname(fileURLToPath(import.meta.url));

// Unit tests for the pure booking logic in lib/ (NFR-MAIN-02). They need no
// database and no Next.js: `npm test`.
export default defineConfig({
  resolve: {
    // Same "@/..." imports as the app (see jsconfig.json). Only "@/" is
    // rewritten, so packages such as "@vitest/runner" are left alone.
    alias: [{ find: /^@\//, replacement: `${projectRoot}/` }],
  },
  test: {
    include: ["tests/**/*.test.js"],
    environment: "node",
  },
});
