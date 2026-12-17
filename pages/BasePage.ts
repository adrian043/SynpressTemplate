import type { Page } from "@playwright/test";

/**
 * Base class for every page object.
 * Subclasses set `path` (relative to the project's baseURL) and add their own
 * locators and actions.
 */
export abstract class BasePage {
  /** Path of the page, resolved against baseURL from playwright.config.ts */
  protected abstract readonly path: string;

  protected readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  async goto(): Promise<void> {
    await this.page.goto(this.path);
  }

  async title(): Promise<string> {
    return this.page.title();
  }

  async reload(): Promise<void> {
    await this.page.reload();
  }
}
