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

test('consent dialog contains keyboard focus and restores the choice flow on WebKit', async ({
  page,
}, testInfo) => {
  test.skip(!testInfo.project.name.startsWith('webkit'), 'WebKit-only compatibility check');
  failOnPageErrors(page);
  await page.goto('/');

  const dialog = page.getByRole('dialog', { name: 'We value your privacy' });
  const accept = dialog.getByRole('button', { name: 'Accept All' });
  const cookiePolicy = dialog.getByRole('link', { name: 'Cookie Policy' });

  await expect(dialog).toBeVisible();
  await expect(accept).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(cookiePolicy).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(accept).toBeFocused();

  await dialog.getByRole('button', { name: 'Customize Preferences' }).click();
  const analytics = dialog.getByRole('checkbox', { name: 'Analytics cookies' });
  await expect(analytics).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(cookiePolicy).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(analytics).toBeFocused();
});

test('consent sheet fits dynamic WebKit viewport in portrait and short landscape', async ({
  page,
}, testInfo) => {
  test.skip(!testInfo.project.name.startsWith('webkit'), 'WebKit-only compatibility check');
  failOnPageErrors(page);

  for (const viewport of [
    { width: 375, height: 812 },
    { width: 414, height: 896 },
    { width: 568, height: 320 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto('/');
    const dialog = page.getByRole('dialog', { name: 'We value your privacy' });
    await expect(dialog).toBeVisible();
    await expect(page.locator('meta[name="viewport"]')).toHaveAttribute(
      'content',
      /viewport-fit=cover/,
    );

    const metrics = await page.locator('.vv-consent-card').evaluate((element) => {
      const rect = element.getBoundingClientRect();
      return {
        supportsDvh: CSS.supports('height: 100dvh'),
        viewportHeight: window.innerHeight,
        cardHeight: rect.height,
        maxHeight: getComputedStyle(element).maxHeight,
      };
    });
    expect(metrics.supportsDvh).toBe(true);
    expect(metrics.cardHeight).toBeLessThanOrEqual(metrics.viewportHeight + 1);
    expect(metrics.maxHeight).not.toBe('none');
  }
});
