import { defineConfig } from "vitest/config";

export default defineConfig({
  // Nest needs the type information that decorators emit to wire its services together.
  oxc: { decorator: { legacy: true, emitDecoratorMetadata: true } },
  test: {
    globals: true,
    environment: "node",
    include: ["test/**/*.e2e-spec.ts"],
    globalSetup: ["test/utils/global-setup.ts"],
    setupFiles: ["test/utils/setup-env.ts"],
    // The test files share one database, so they run one after another.
    fileParallelism: false,
    hookTimeout: 120_000,
    testTimeout: 30_000,
  },
});