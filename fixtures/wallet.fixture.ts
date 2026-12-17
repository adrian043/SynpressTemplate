import { test as base } from "@playwright/test";
import type { BrowserContext } from "playwright-core";
import {
  bootstrap,
  getWallet,
  MetaMaskWallet,
} from "@tenkeylabs/dappwright";
import { env } from "../config/env";
import { withMaximizedLaunch } from "../utils/maximizedLaunch";
import { WalletActions } from "../wallet/WalletActions";

async function launchWalletContext(): Promise<BrowserContext> {
  const [, , context] = await withMaximizedLaunch(() =>
    bootstrap("", {
      wallet: "metamask",
      version: MetaMaskWallet.recommendedVersion,
      seed: env.wallet.seed,
      password: env.wallet.password,
      headless: false,
    }),
  );

  if (env.wallet.network) {
    const wallet = new WalletActions(await getWallet("metamask", context));
    await wallet.useNetwork(env.wallet.network);
  }

  return context;
}

// Used only when WALLET_ISOLATION=worker: one wallet browser reused by every test of a worker.
const shared: { context?: Promise<BrowserContext> } = {};

/**
 * Wallet fixtures. Everything is lazy: the browser only starts when a test uses
 * `wallet`, `page`, `context` or a page object, so API specs never launch it.
 */
export const walletTest = base.extend<
  { wallet: WalletActions; walletContext: BrowserContext },
  { _closeSharedWallet: void }
>({
  walletContext: async ({}, use) => {
    if (env.wallet.isolation === "test") {
      const context = await launchWalletContext();
      await use(context);
      await context.close();
      return;
    }

    shared.context ??= launchWalletContext();
    await use(await shared.context);
  },

  // Playwright's built-in `context` now points at the wallet browser
  context: async ({ walletContext }, use) => {
    await use(walletContext);
  },

  wallet: async ({ walletContext }, use) => {
    await use(new WalletActions(await getWallet("metamask", walletContext)));
  },

  _closeSharedWallet: [
    async ({}, use) => {
      await use();
      const context = await shared.context?.catch(() => undefined);
      shared.context = undefined;
      await context?.close();
    },
    { scope: "worker", auto: true },
  ],
});
