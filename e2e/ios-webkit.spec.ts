import { expect, test } from '@playwright/test';
import { failOnPageErrors } from './helpers';

/**
 * WebKit layout checks provide Safari-engine regression coverage. The
 * iPhone-sized Playwright project is emulation, not a physical iOS device.
 */
test('marketing consent remains visible and usable at narrow phone widths', async ({
  page,
}, testInfo) => {
  test.skip(!testInfo.project.name.startsWith('webkit'), 'WebKit-only compatibility check');
  failOnPageErrors(page);

  for (const width of [320, 360, 375, 390, 414]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/');
    const consent = page.getByRole('dialog', { name: 'We value your privacy' });
    await expect(consent).toBeVisible();

    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth,
      panelRight: document.querySelector<HTMLElement>('.vv-consent-card')?.getBoundingClientRect().right,
    }));
    expect(dimensions.document, `horizontal overflow at ${width}px`).toBeLessThanOrEqual(
      dimensions.viewport + 1,
    );
    expect(dimensions.panelRight ?? Number.POSITIVE_INFINITY).toBeLessThanOrEqual(width + 1);
    expect(await consent.getByRole('button', { name: 'Accept All' }).isVisible()).toBe(true);
    expect(await consent.getByRole('button', { name: 'Essential Only' }).isVisible()).toBe(true);
  }
});

test('login form remains reachable without horizontal overflow on WebKit', async ({
  page,
}, testInfo) => {
  test.skip(!testInfo.project.name.startsWith('webkit'), 'WebKit-only compatibility check');
  failOnPageErrors(page);

  for (const width of [320, 360, 375, 390, 414]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/login');
    await expect(page.getByLabel('Email address')).toBeVisible();
    await expect(page.getByLabel('Password')).toBeVisible();

    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth,
    }));
    expect(dimensions.document, `horizontal overflow at ${width}px`).toBeLessThanOrEqual(
      dimensions.viewport + 1,
    );
  }
});
