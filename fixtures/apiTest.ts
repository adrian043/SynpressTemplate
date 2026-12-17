import { expect } from "@playwright/test";
import { apiTest } from "./api.fixture";

/**
 * Base test for API specs. It has no wallet or browser fixtures, so an API test
 * can never start a browser. UI specs that also need the API use `baseTest`.
 */
export const test = apiTest;
export { expect };
