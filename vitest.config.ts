import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  plugins: [tsconfigPaths()],
  resolve: { alias: { "server-only": fileURLToPath(new URL("./tests/server-only-vazio.ts", import.meta.url)) } },
  test: {
    environment: "node",
    setupFiles: ["./tests/setup-env.ts"],
  },
});
