import { expect, mergeTests } from "@playwright/test";
import { apiTest } from "./api.fixture";
import { uiTest } from "./ui.fixture";
import { walletTest } from "./wallet.fixture";

/**
 * Shared base test for UI and API specs: import `test` and `expect` from here.
 * Add new fixture files and merge them in below.
 */
export const baseTest = mergeTests(walletTest, uiTest, apiTest);
export const test = baseTest;
export { expect };
