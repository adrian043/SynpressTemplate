import { existsSync } from "node:fs";

// Load .env if present (built into Node 20.12+, no dotenv dependency needed).
// Variables already set in the shell / CI take precedence over the file.
if (existsSync(".env")) {
  process.loadEnvFile(".env");
}

// Public Hardhat/Anvil test mnemonic: safe to commit, never holds real funds.
const HARDHAT_TEST_SEED =
  "test test test test test test test test test test test junk";

export type WalletIsolation = "test" | "worker";

function isolation(): WalletIsolation {
  const value = process.env.WALLET_ISOLATION ?? "test";
  if (value !== "test" && value !== "worker") {
    throw new Error(
      `WALLET_ISOLATION must be "test" or "worker", got "${value}"`,
    );
  }
  return value;
}

export const env = {
  /** UI: the dapp under test (trailing slash matters for relative paths). */
  dappUrl: process.env.DAPP_URL ?? "https://metamask.github.io/test-dapp/",
  /** API: base URL of the service under test. */
  apiUrl: process.env.API_URL ?? "https://jsonplaceholder.typicode.com",
  wallet: {
    seed: process.env.WALLET_SEED ?? HARDHAT_TEST_SEED,
    password: process.env.WALLET_PASSWORD ?? "Tester@1234",
    /**
     * "test"   = fresh wallet browser per test (isolated, ~30s startup each)
     * "worker" = one wallet browser per worker (fast, but wallet state such as
     *            dapp connections carries over between tests)
     */
    isolation: isolation(),
  },
  ci: !!process.env.CI,
} as const;
