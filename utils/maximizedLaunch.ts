import { chromium } from "playwright-core";

/**
 * dappwright starts the browser itself and exposes no launch options, so for the
 * duration of `run` we wrap Playwright's launch to open windows maximized with
 * no fixed viewport. The original launch function is restored afterwards, so
 * nothing else in the process is affected.
 */
export async function withMaximizedLaunch<T>(run: () => Promise<T>): Promise<T> {
  const original = chromium.launchPersistentContext;
  const launch = original.bind(chromium);

  chromium.launchPersistentContext = (userDataDir, options = {}) =>
    launch(userDataDir, {
      ...options,
      viewport: null,
      // Playwright rejects a scale factor combined with a null viewport
      deviceScaleFactor: undefined,
      args: [...(options.args ?? []), "--start-maximized"],
    });

  try {
    return await run();
  } finally {
    chromium.launchPersistentContext = original;
  }
}
