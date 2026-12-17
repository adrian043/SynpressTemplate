import { test as base } from "@playwright/test";
import { withApiLogging } from "../utils/apiLogger";

/** API fixtures: every `request` call is logged (request + response) into the report. */
export const apiTest = base.extend<object>({
  request: async ({ request }, use, testInfo) => {
    await use(withApiLogging(request, testInfo));
  },
});
