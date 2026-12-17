import type { Dappwright } from "@tenkeylabs/dappwright";

type TransactionOptions = Parameters<Dappwright["confirmTransaction"]>[0];
type NetworkOptions = Parameters<Dappwright["addNetwork"]>[0];

/**
 * The only place tests and page objects touch the wallet library.
 * If dappwright is ever replaced, only this class needs to change.
 */
export class WalletActions {
  /** Escape hatch for anything not wrapped here. */
  readonly raw: Dappwright;

  constructor(raw: Dappwright) {
    this.raw = raw;
  }

  /** Approve the pending "connect" request in the MetaMask popup. */
  async approveConnection(): Promise<void> {
    await this.raw.approve();
  }

  /** Reject the pending request (connection, signature or transaction). */
  async reject(): Promise<void> {
    await this.raw.reject();
  }

  async signMessage(): Promise<void> {
    await this.raw.sign();
  }

  async confirmTransaction(options?: TransactionOptions): Promise<void> {
    await this.raw.confirmTransaction(options);
  }

  async confirmNetworkSwitch(): Promise<void> {
    await this.raw.confirmNetworkSwitch();
  }

  async switchNetwork(name: string): Promise<void> {
    await this.raw.switchNetwork(name);
  }

  /** Make sure a network exists in the wallet and is the selected one (adding it if needed). */
  async useNetwork(network: {
    name: string;
    chainId: number;
    rpcUrl: string;
    symbol: string;
  }): Promise<void> {
    if (await this.raw.hasNetwork(network.name)) {
      await this.raw.switchNetwork(network.name);
      return;
    }
    // For MetaMask, adding a network also switches to it
    await this.raw.addNetwork({
      networkName: network.name,
      rpc: network.rpcUrl,
      chainId: network.chainId,
      symbol: network.symbol,
    });
  }

  async addNetwork(network: NetworkOptions): Promise<void> {
    await this.raw.addNetwork(network);
  }

  async switchAccount(name: string): Promise<void> {
    await this.raw.switchAccount(name);
  }

  async importPrivateKey(privateKey: string): Promise<void> {
    await this.raw.importPK(privateKey);
  }

  async lock(): Promise<void> {
    await this.raw.lock();
  }

  async unlock(password: string): Promise<void> {
    await this.raw.unlock(password);
  }
}
