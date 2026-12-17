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
