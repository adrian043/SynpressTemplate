// EXAMPLE spec for the MetaMask test dapp. Replace it with tests for your own app.
import { accounts } from "../../data/accounts";
import { test } from "../../fixtures/baseTest";

// Browser console errors of the current test, reported if it fails
let consoleErrors: string[] = [];

// Hooks live in the spec, not in baseTest, so API specs never start a browser.
test.beforeEach(async ({ page, testDappPage }) => {
  consoleErrors = [];
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("pageerror", (error) => consoleErrors.push(error.message));

  await testDappPage.goto();
});

// Runs after every test, while the page is still open (before fixture teardown).
// Put per-test cleanup here too, e.g. deleting data the test created.
test.afterEach(async ({ page }, testInfo) => {
  if (testInfo.status === testInfo.expectedStatus) return;

  await testInfo.attach("page-url", {
    body: page.url(),
    contentType: "text/plain",
  });
  if (consoleErrors.length > 0) {
    await testInfo.attach("console-errors", {
      body: consoleErrors.join("\n"),
      contentType: "text/plain",
    });
  }
});

test(
  "should connect wallet to the MetaMask Test Dapp",
  { tag: ["@smoke", "@ui"] },
  async ({ wallet, testDappPage }) => {
    await testDappPage.connect(wallet);

    await testDappPage.expectConnectedAccount(accounts.account0);
  },
);
