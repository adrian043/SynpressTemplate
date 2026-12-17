import { existsSync } from "node:fs";

// Note: variables use `||` (not `??`) so an empty value, which CI sets for an unset
// variable or secret, falls back to the default instead of being used as is.
// Load environment files (built into Node 20.12+, no dotenv dependency needed).
// Precedence, highest first: shell / CI variables, .env.<TEST_ENV>, .env.
// Example: TEST_ENV=staging npm test  ->  .env.staging overrides .env
const testEnv = process.env.TEST_ENV;
for (const file of [testEnv ? `.env.${testEnv}` : undefined, ".env"]) {
  if (file && existsSync(file)) {
    process.loadEnvFile(file);
  }
}
if (testEnv && !existsSync(`.env.${testEnv}`)) {
  throw new Error(`TEST_ENV="${testEnv}" but .env.${testEnv} does not exist`);
}

// Public Hardhat/Anvil test mnemonic: safe to commit, never holds real funds.
const HARDHAT_TEST_SEED =
  "test test test test test test test test test test test junk";

export type WalletIsolation = "test" | "worker";

function isolation(): WalletIsolation {
  const value = process.env.WALLET_ISOLATION || "test";
  if (value !== "test" && value !== "worker") {
    throw new Error(
      `WALLET_ISOLATION must be "test" or "worker", got "${value}"`,
    );
  }
  return value;
}

export type WalletNetwork = {
  name: string;
  chainId: number;
  rpcUrl: string;
  symbol: string;
};

/** Optional custom network. Enabled by setting WALLET_CHAIN_ID (then WALLET_RPC_URL is required). */
function network(): WalletNetwork | undefined {
  const chainId = process.env.WALLET_CHAIN_ID;
  if (!chainId) return undefined;

  const rpcUrl = process.env.WALLET_RPC_URL;
  if (!Number.isInteger(Number(chainId)) || !rpcUrl) {
    throw new Error(
      "WALLET_CHAIN_ID must be an integer and WALLET_RPC_URL must be set to use a custom network",
    );
  }
  return {
    name: process.env.WALLET_NETWORK_NAME || `chain-${chainId}`,
    chainId: Number(chainId),
    rpcUrl,
    symbol: process.env.WALLET_NETWORK_SYMBOL || "ETH",
  };
}

/**
 * API authentication, in order of preference:
 *  1. API_TOKEN: use this token as is
 *  2. API_LOGIN_PATH (+ API_USERNAME, API_PASSWORD): the api-setup project logs in once per run
 *  3. neither: requests are sent without an Authorization header
 */
function apiLogin() {
  const path = process.env.API_LOGIN_PATH;
  if (!path) return undefined;

  const { API_USERNAME: username, API_PASSWORD: password } = process.env;
  if (!username || !password) {
    throw new Error(
      "API_LOGIN_PATH is set, so API_USERNAME and API_PASSWORD are required",
    );
  }
  return {
    path,
    username,
    password,
    /** Field of the login response that holds the token. */
    tokenField: process.env.API_TOKEN_FIELD || "token",
  };
}

export const env = {
  /** Name of the active environment file (.env.<name>), if any. */
  testEnv: testEnv || "default",
  /** UI: the dapp under test (trailing slash matters for relative paths). */
  dappUrl: process.env.DAPP_URL || "https://metamask.github.io/test-dapp/",
  /** API: base URL of the service under test. */
  apiUrl: process.env.API_URL || "https://jsonplaceholder.typicode.com",
  api: {
    token: process.env.API_TOKEN,
    login: apiLogin(),
    /** Written by the api-setup project, read by the authenticatedRequest fixture. */
    tokenFile: "playwright/.auth/api-token.json",
  },
  wallet: {
    seed: process.env.WALLET_SEED || HARDHAT_TEST_SEED,
    password: process.env.WALLET_PASSWORD || "Tester@1234",
    /**
     * "test"   = fresh wallet browser per test (isolated, ~30s startup each)
     * "worker" = one wallet browser per worker (fast, but wallet state such as
     *            dapp connections carries over between tests)
     */
    isolation: isolation(),
    /** Custom network to add and select after the wallet is imported (undefined = MetaMask default). */
    network: network(),
  },
  ci: !!process.env.CI,
} as const;
