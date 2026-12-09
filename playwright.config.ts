import { defineConfig, devices } from "@playwright/test";
import { config } from "dotenv";

config({ path: ".env.local", quiet: true });

export default defineConfig({
  testDir: "./tests/e2e",
  globalSetup: "./tests/e2e/preparar.ts",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  // Teste que só passa na segunda tentativa reprova o CI: instabilidade aparece em vez de sumir.
  failOnFlakyTests: !!process.env.CI,
  forbidOnly: !!process.env.CI,
  use: {
    baseURL: "http://localhost:3000",
    locale: "pt-BR",
    // No CI os artefatos ficam públicos: trace grava a senha digitada e os cookies de sessão.
    // Lá fica só a captura de tela da falha; o trace continua disponível rodando local.
    trace: process.env.CI ? "off" : "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "celular", use: { ...devices["Pixel 7"], browserName: "chromium" } },
  ],
  // E2E_BUILD=1 testa o mesmo build que vai para produção (next build + next start), como no CI.
  // Sem ele, roda no next dev, que recarrega sozinho enquanto você mexe no código.
  webServer: {
    command: process.env.E2E_BUILD ? "npm run build && npm run start" : "npm run dev",
    url: "http://localhost:3000",
    reuseExistingServer: !process.env.CI,
    timeout: process.env.E2E_BUILD ? 600_000 : 180_000,
  },
});
