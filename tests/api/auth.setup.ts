import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { expect, test as setup } from "@playwright/test";
import { env } from "../../config/env";

// Runs once per test run (see the "api-setup" project in playwright.config.ts).
// Uses Playwright's plain client on purpose: the login body holds a password and must
// not end up in the report attachments.
setup("obtain API token", async ({ request }) => {
  let token = env.api.token;

  if (!token && env.api.login) {
    const { path, username, password, tokenField } = env.api.login;
    const response = await request.post(path, { data: { username, password } });
    expect(response.ok(), `login failed with status ${response.status()}`).toBeTruthy();

    token = (await response.json())[tokenField];
    expect(token, `login response has no "${tokenField}" field`).toBeTruthy();
  }

  mkdirSync(dirname(env.api.tokenFile), { recursive: true });
  writeFileSync(env.api.tokenFile, JSON.stringify({ token: token ?? null }));
});
