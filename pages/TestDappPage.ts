import { expect, type Locator, type Page } from "@playwright/test";
import type { WalletActions } from "../wallet/WalletActions";
import { BasePage } from "./BasePage";

/**
 * EXAMPLE page object for MetaMask's public test dapp (https://metamask.github.io/test-dapp/).
 * Replace it with page objects for your own app; see "Adapting the template" in the README.
 */
export class TestDappPage extends BasePage {
  // Empty path = the baseURL itself (it already points at /test-dapp/).
  // Use paths WITHOUT a leading slash (e.g. "login"): "/login" would replace /test-dapp/.
  protected readonly path = "";

  readonly connectButton: Locator;
  readonly accounts: Locator;

  constructor(page: Page) {
    super(page);
    this.connectButton = page.locator("#connectButton");
    this.accounts = page.locator("#accounts");
  }

  /** Click Connect and approve the request in the MetaMask popup. */
  async connect(wallet: WalletActions): Promise<void> {
    await this.connectButton.click();
    await wallet.approveConnection();
  }

  async expectConnectedAccount(address: string): Promise<void> {
    await expect(this.accounts).toHaveText(address);
  }
}
