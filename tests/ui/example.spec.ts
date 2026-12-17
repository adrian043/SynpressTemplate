// EXAMPLE spec for the MetaMask test dapp. Replace it with tests for your own app.
import { accounts } from "../../data/accounts";
import { test } from "../../fixtures/baseTest";

test(
  "should connect wallet to the MetaMask Test Dapp",
  { tag: ["@smoke", "@ui"] },
  async ({ wallet, testDappPage }) => {
    await testDappPage.goto();

    await testDappPage.connect(wallet);

    await testDappPage.expectConnectedAccount(accounts.account0);
  },
);
