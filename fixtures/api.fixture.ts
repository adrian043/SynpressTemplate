import { readFileSync } from "node:fs";
import { test as base, type APIRequestContext } from "@playwright/test";
import { env } from "../config/env";
import { withApiLogging } from "../utils/apiLogger";

type Cleanup = {
  /** Register a cleanup task. Tasks run after the test (even if it failed), last registered first. */
  add(task: () => Promise<unknown>): void;
};

function readToken(): string | undefined {
  if (env.api.token) return env.api.token;
  try {
    const saved = JSON.parse(readFileSync(env.api.tokenFile, "utf8"));
    return saved.token ?? undefined;
  } catch {
    return undefined; // api-setup has not run: send requests without a token
  }
}

/**
 * API fixtures.
 * - request: plain client, every call logged into the report
 * - authenticatedRequest: same, with `Authorization: Bearer <token>` already set
 * - cleanup: register "delete what I created" tasks that always run after the test
 */
export const apiTest = base.extend<{
  authenticatedRequest: APIRequestContext;
  cleanup: Cleanup;
}>({
  request: async ({ request }, use, testInfo) => {
    await use(withApiLogging(request, testInfo));
  },

  authenticatedRequest: async ({ playwright, baseURL }, use, testInfo) => {
    const token = readToken();
    const context = await playwright.request.newContext({
      baseURL,
      extraHTTPHeaders: {
        ...testInfo.project.use.extraHTTPHeaders,
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });

    await use(withApiLogging(context, testInfo));
    await context.dispose();
  },

  cleanup: async ({}, use) => {
    const tasks: Array<() => Promise<unknown>> = [];
    await use({ add: (task) => void tasks.push(task) });

    const errors: unknown[] = [];
    for (const task of tasks.reverse()) {
      try {
        await task();
      } catch (error) {
        errors.push(error);
      }
    }
    if (errors.length > 0) {
      throw new AggregateError(errors, `${errors.length} cleanup task(s) failed`);
    }
  },
});
