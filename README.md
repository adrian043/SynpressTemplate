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

## Setup

```bash
cp .env.example .env     # optional, defaults work for the demo dapp
npm install
npx playwright install chromium
```

### WSL notes

- Keep the project in the Linux filesystem (`~/project`), not under `/mnt/c`. It is much faster and the wallet startup is less flaky.
- Chromium needs system libraries on a fresh distro:
  `sudo apt-get install -y libnss3 libnspr4 libasound2t64`
- If `npx playwright install chromium` hangs while extracting, install it by hand:
  download the zip printed by `DEBUG=pw:install npx playwright install chromium` and unzip it into
  `~/.cache/ms-playwright/chromium-<revision>/`, then create an empty `INSTALLATION_COMPLETE` file there.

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

API: put specs in `tests/api/` and use the `request` fixture. Requests and responses show up in the report automatically; `Authorization`, `Cookie` and `X-Api-Key` headers are masked.

Tag tests with `{ tag: "@smoke" }` and select them with `--grep`.

## CI

`.github/workflows/test.yml` runs the API and UI suites (UI under `xvfb-run`), uploads the Allure results and builds the report as a downloadable artifact. Configure `DAPP_URL`, `API_URL` as repository variables and `WALLET_SEED`, `WALLET_PASSWORD` as secrets if you do not want the defaults.

## Pinned versions

- `allure-playwright` is pinned to `3.2.0`: later releases need Playwright 1.53 or newer, and this project is on 1.48. Upgrade Playwright and the reporter together.
