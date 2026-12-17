import { defineConfig } from "@playwright/test";
import { env } from "./config/env";

export default defineConfig({
  fullyParallel: true,
  forbidOnly: env.ci,
  retries: env.ci ? 2 : 0,
  // Each UI worker opens its own headed browser with MetaMask, so keep it modest
  workers: env.ci ? 1 : "50%",
  expect: { timeout: 10_000 },

  reporter: [
    ["list"],
    ["html", { open: "never" }],
    [
      "allure-playwright",
      {
        resultsDir: "allure-results",
        // false = hide Playwright's internal steps (fixtures, locator calls);
        // our own steps and attachments (API request/response, screenshots) stay
        detail: false,
        suiteTitle: true,
        environmentInfo: {
          node: process.version,
          os: process.platform,
          testEnv: env.testEnv,
          dappUrl: env.dappUrl,
          apiUrl: env.apiUrl,
          walletIsolation: env.wallet.isolation,
          walletNetwork: env.wallet.network?.name ?? "default",
        },
      },
    ],
  ],

  use: {
    trace: "on-first-retry",
  },

  projects: [
    {
      name: "ui",
      testDir: "./tests/ui",
      // MetaMask startup is slow; the wallet fixture counts towards the test timeout
      timeout: 120_000,
      // The browser is launched by the wallet fixture, so browser options such as
      // `devices` do not apply here, only baseURL (used by page.goto in page objects)
      use: { baseURL: env.dappUrl },
    },
    {
      // Runs once before the api project: obtains the API token (see tests/api/auth.setup.ts)
      name: "api-setup",
      testDir: "./tests/api",
      testMatch: /.*\.setup\.ts/,
      timeout: 30_000,
      use: { baseURL: env.apiUrl },
    },
    {
      name: "api",
      testDir: "./tests/api",
      testIgnore: /.*\.setup\.ts/,
      dependencies: ["api-setup"],
      timeout: 30_000,
      use: {
        baseURL: env.apiUrl,
        extraHTTPHeaders: { Accept: "application/json" },
      },
    },
  ],
});
