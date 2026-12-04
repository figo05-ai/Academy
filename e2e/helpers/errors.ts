import { Page, expect } from '@playwright/test';

export interface BrowserHealth {
  consoleErrors: string[];
  pageErrors: string[];
  failedRequests: string[];
  badResponses: string[];
}

export function observeBrowser(page: Page): BrowserHealth {
  const health: BrowserHealth = {
    consoleErrors: [],
    pageErrors: [],
    failedRequests: [],
    badResponses: [],
  };

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const text = msg.text();
      const isInitialAuthProbe = text.includes('401') && text.includes('Unauthorized');
      if (!text.includes('favicon') && !isInitialAuthProbe) health.consoleErrors.push(text);
    }
  });
  page.on('pageerror', (error) => health.pageErrors.push(error.message));
  page.on('requestfailed', (request) => {
    const failure = request.failure()?.errorText || '';
    if (!failure.includes('ERR_ABORTED')) {
      health.failedRequests.push(`${request.method()} ${request.url()} :: ${failure}`);
    }
  });
  page.on('response', (response) => {
    if (response.status() >= 500) {
      health.badResponses.push(`${response.status()} ${response.request().method()} ${response.url()}`);
    }
  });

  return health;
}

export function expectBrowserClean(health: BrowserHealth): void {
  expect(health.pageErrors, `Uncaught JS errors: ${health.pageErrors.join('\n')}`).toEqual([]);
  expect(health.failedRequests, `Failed requests: ${health.failedRequests.join('\n')}`).toEqual([]);
  expect(health.badResponses, `5xx responses: ${health.badResponses.join('\n')}`).toEqual([]);
  expect(health.consoleErrors, `Console errors: ${health.consoleErrors.join('\n')}`).toEqual([]);
}

export async function expectNoBrokenImages(page: Page): Promise<void> {
  const broken = await page.evaluate(() => {
    return Array.from(document.images)
      .filter((img) => img.complete && img.naturalWidth === 0)
      .map((img) => img.currentSrc || img.src)
      .filter((src) => src.length > 0);
  });
  expect(broken, `Broken images: ${broken.join('\n')}`).toEqual([]);
}

