import { test as base } from "@playwright/test";
import { TestDappPage } from "../pages/TestDappPage";

/** UI fixtures: the dapp page (maximized, screenshots on failure) and page objects. */
export const uiTest = base.extend<{ testDappPage: TestDappPage }>({
  page: async ({ context }, use, testInfo) => {
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    const { windowId } = await cdp.send("Browser.getWindowForTarget");
    await cdp.send("Browser.setWindowBounds", {
      windowId,
      bounds: { windowState: "maximized" },
    });
    // Zero width/height turns the viewport override off, so the page follows the window size
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 0,
      height: 0,
      deviceScaleFactor: 0,
      mobile: false,
    });

    await use(page);

    // On failure, attach screenshots (dapp page + any open MetaMask windows) to the report
    if (testInfo.status !== testInfo.expectedStatus) {
      const pages = context.pages().filter((p) => !p.isClosed());
      for (const [index, p] of pages.entries()) {
        try {
          await testInfo.attach(
            p === page ? "screenshot-on-failure" : `screenshot-on-failure-${index}`,
            {
              body: await p.screenshot({ timeout: 5000 }),
              contentType: "image/png",
            },
          );
        } catch {
          // A page that is closing or unresponsive must not hide the real failure
        }
      }
    }

    await page.close();
  },

  testDappPage: async ({ page }, use) => {
    await use(new TestDappPage(page));
  },
});
