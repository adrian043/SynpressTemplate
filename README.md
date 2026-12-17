# web3-e2e-template

Playwright end-to-end template with two suites:

- **UI** – tests a dapp through a real Chromium with the MetaMask extension (via [dappwright](https://github.com/TenKeyLabs/dappwright)).
- **API** – tests HTTP APIs with Playwright's `request` client.

Both are reported with **Allure**: UI failures attach screenshots, API calls attach the request and response.

## Layout

```
config/env.ts            all settings, read from environment / .env
fixtures/
  baseTest.ts            import { test, expect } from here (merges the fixtures below)
  wallet.fixture.ts      MetaMask browser + `wallet`
  ui.fixture.ts          maximized `page`, screenshot on failure, page objects
  api.fixture.ts         `request` with request/response logging
pages/                   page objects (BasePage + one class per page)
wallet/WalletActions.ts  the only code that touches the wallet library
utils/                   apiLogger, maximizedLaunch
data/                    test data and constants
tests/ui, tests/api      specs
```

## Requirements

- Node 22.18 or newer (`.nvmrc` pins the version this was tested on). Node runs the TypeScript directly, so only erasable syntax is allowed: no `enum`, `namespace` or constructor parameter properties. `npm run typecheck` flags them.
- **Linux, macOS or WSL2.** Run the UI suite on Linux or in WSL, not in native Windows PowerShell.
- A display. The browser must be headed because extensions do not load headless. WSL2 on Windows 11 has one (WSLg); on a server use `xvfb-run`.

## Quick start on Windows (WSL2)

**Where to put the project:** inside WSL's own filesystem, in your Linux home folder, for example
`~/projects/my-project` (from Windows: `\\wsl$\Ubuntu-24.04\home\<you>\projects\my-project`).
**Not** under `/mnt/c/...`: that is your Windows drive, file access is slow and the wallet startup becomes flaky.

### One-time machine setup (in a WSL terminal)

1. Install Node with [nvm](https://github.com/nvm-sh/nvm). Node 22.18 or newer is required.
2. Install the system libraries Chromium needs:
   ```bash
   sudo apt-get install -y libnss3 libnspr4 libasound2t64
   ```
3. On Windows, install the VS Code **WSL** extension so you can edit files that live in WSL.

### For each project made from this template (in a WSL terminal)

```bash
mkdir -p ~/projects && cd ~/projects
git clone <this-template-repo-url> my-project
cd my-project

nvm use                          # Node version from .nvmrc
npm install
npx playwright install chromium
cp .env.example .env             # optional, the defaults work for the demo dapp
code .                           # opens VS Code connected to WSL
```

Then run the tests (see [Running](#running)). Run `npm`, `npx` and the tests in the **WSL** terminal. Browser windows still appear on your Windows desktop. Windows itself needs nothing besides VS Code.

### Notes

- If `npx playwright install chromium` hangs while extracting, install it by hand:
  download the zip printed by `DEBUG=pw:install npx playwright install chromium`, unzip it into
  `~/.cache/ms-playwright/chromium-<revision>/` and create an empty `INSTALLATION_COMPLETE` file there.
- Commit and push from the WSL terminal. If Git asks for a GitHub login there, reuse your Windows login:
  `git config --global credential.helper "/mnt/c/Program\ Files/Git/mingw64/bin/git-credential-manager.exe"`
- Keep one working copy. If you also have the project on `C:\`, do not run tests from both.

## Setup on Linux or macOS

```bash
nvm use
npm install
npx playwright install --with-deps chromium
cp .env.example .env     # optional
```

On a machine without a display (server, CI) run the UI suite as `xvfb-run --auto-servernum npm run test:ui`.

## Running

```bash
npm test                 # everything
npm run test:ui          # UI only
npm run test:api         # API only
npm run test:smoke       # tests tagged @smoke
npm run typecheck
```

Report:

```bash
npm run test:report      # generate and open the Allure report
npm run allure:serve     # or serve straight from allure-results
```

Debugging: open the project folder in VS Code (in WSL when you use WSL) and use the
**Playwright: debug current test file** launch configuration, or run `npm run test:debug`.

## Configuration

Copy `.env.example` to `.env`. Values already set in the shell or CI win over `.env`.

| Variable | Default | Meaning |
|---|---|---|
| `DAPP_URL` | MetaMask test dapp | dapp under test (keep the trailing `/`) |
| `API_URL` | jsonplaceholder | API under test |
| `WALLET_SEED` | public Hardhat mnemonic | wallet to import. Never use a seed that holds real funds |
| `WALLET_PASSWORD` | `Tester@1234` | wallet password |
| `WALLET_ISOLATION` | `test` | `test` = new wallet browser per test, `worker` = shared per worker |
| `API_TOKEN` | none | bearer token sent by `authenticatedRequest` (see [API authentication](#api-authentication)) |
| `API_LOGIN_PATH`, `API_USERNAME`, `API_PASSWORD`, `API_TOKEN_FIELD` | none, `token` | log in once per run instead of using a fixed token |
| `TEST_ENV` | none | also load `.env.<TEST_ENV>` (see [Environments](#environments)) |
| `WALLET_CHAIN_ID`, `WALLET_RPC_URL` | none | custom network to add and select (see [Custom network](#custom-network)) |
| `WALLET_NETWORK_NAME`, `WALLET_NETWORK_SYMBOL` | `chain-<id>`, `ETH` | name and currency symbol of that network |

### Environments

Keep one file per environment next to `.env`: `.env.staging`, `.env.prod`, and so on. They are gitignored like `.env`.

```bash
TEST_ENV=staging npm test     # loads .env.staging, then .env
```

Precedence, highest first: variables set in the shell or CI, `.env.<TEST_ENV>`, `.env`. Putting only the differences (URLs, accounts) in `.env.staging` and shared values in `.env` is enough. If `TEST_ENV` names a file that does not exist the run stops with an error. In CI set the `TEST_ENV` repository variable. The active environment shows up in the Allure report's environment info.

### Custom network

By default MetaMask starts on Ethereum mainnet. To test against a local chain (Anvil, Hardhat) or a testnet, set:

```bash
WALLET_CHAIN_ID=31337
WALLET_RPC_URL=http://127.0.0.1:8545
WALLET_NETWORK_NAME=Local         # optional
WALLET_NETWORK_SYMBOL=ETH         # optional
```

After the wallet is imported, the fixture adds this network (or selects it if it already exists) before the test starts. The chain itself must already be running: start it yourself, or as a service container in CI. The template does not start one for you.

### API authentication

API specs import `test` and `expect` from `fixtures/apiTest`. That base has no wallet or browser fixtures, so an API test can never start a browser.

| Fixture | What it is |
|---|---|
| `request` | plain client, every call is logged into the report |
| `authenticatedRequest` | same, with `Authorization: Bearer <token>` already set |
| `cleanup` | `cleanup.add(() => ...)` registers a task that always runs after the test, newest first, even when the test failed |

Where the token comes from, in this order:

1. `API_TOKEN` in `.env` (or a CI secret): used as is.
2. `API_LOGIN_PATH`, `API_USERNAME`, `API_PASSWORD`: the **`api-setup` project** (`tests/api/auth.setup.ts`) logs in **once per run**, before any API test, and saves the token to `playwright/.auth/api-token.json` (gitignored). It reads the token from the `token` field of the login response; change that with `API_TOKEN_FIELD`. The login request is not attached to the report, so the password never shows up there.
3. Neither: requests go out without an `Authorization` header.

`npm run test:api` runs `api-setup` automatically. A UI spec can use `authenticatedRequest` and `cleanup` too (for example to create data through the API first), but the token file only exists after `api-setup` has run, so use `API_TOKEN` or run `npx playwright test --project=api-setup` first.

If your login is not a simple `POST {username, password}` returning a token, change `tests/api/auth.setup.ts`; nothing else depends on how the token is obtained.

### Wallet isolation

dappwright cannot disconnect a dapp or reset the wallet, so state such as an approved connection survives inside one browser.

- `test` (default): every UI test starts a fresh browser and imports the wallet again (about 30 s each). Tests cannot affect each other.
- `worker`: much faster, but a test that connects a dapp leaves it connected for the next test in the same worker. Only use it when tests are written to tolerate that.

## Writing tests

UI:

1. Add a page object in `pages/` that extends `BasePage` (set `path`, define locators, expose actions).
2. Register it as a fixture in `fixtures/ui.fixture.ts`.
3. Use it from a spec in `tests/ui/`. Import `test` and `expect` from `fixtures/baseTest`.
4. Wallet interactions go through `wallet` (`WalletActions`), never through dappwright directly.
5. Page paths are resolved against `DAPP_URL`. If that URL contains a folder (like `.../test-dapp/`), write paths **without** a leading slash (`"login"`, not `"/login"`): a leading slash replaces the folder and you land on the wrong page.

API: put specs in `tests/api/`, import from `fixtures/apiTest` and use `request` or `authenticatedRequest`. Requests and responses show up in the report automatically; `Authorization`, `Cookie` and `X-Api-Key` headers are masked.

Tag tests with `{ tag: "@smoke" }` and select them with `--grep`.

## Adapting the template to your project

`TestDappPage`, `tests/ui/example.spec.ts` and `data/accounts.ts` are **examples** for MetaMask's public test dapp. Replace them:

1. Add page objects for your app in `pages/` (extend `BasePage`; copy `TestDappPage` as a starting point).
2. In `fixtures/ui.fixture.ts`, replace the `testDappPage` fixture with fixtures for your pages.
3. Delete or rewrite `tests/ui/example.spec.ts` (it uses `testDappPage`, so it will not compile once that is gone) and `tests/api/example.api.spec.ts`.
4. Set `DAPP_URL` and `API_URL` in `.env` (and as CI variables) to your own app and API. Update `data/accounts.ts` if you use other accounts.
5. Rename the package in `package.json`.

Keep as they are: `BasePage`, `WalletActions`, the wallet, API and screenshot fixtures, `config/env.ts` and the Allure setup. If your project has no wallet, nothing else needs to change: the wallet browser only starts when a test uses `wallet`, `page`, `context` or a page object.

## CI

`.github/workflows/test.yml` runs the API and UI suites (UI under `xvfb-run`), uploads the Allure results and builds the report as a downloadable artifact. Configure `DAPP_URL`, `API_URL` as repository variables and `WALLET_SEED`, `WALLET_PASSWORD` as secrets if you do not want the defaults.

## Pinned versions

- `allure-playwright` is pinned to `3.2.0`: later releases need Playwright 1.53 or newer, and this project is on 1.48. Upgrade Playwright and the reporter together.
