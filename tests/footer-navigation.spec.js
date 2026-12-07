const { test, expect } = require('@playwright/test');

test('desktop footer exposes shared links on root and nested pages', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });

  for (const path of ['/', '/swot-analysis-business-plan/']) {
    await page.goto(path);
    const footer = page.getByRole('contentinfo');
    for (const [label, href] of [
      ['Edmonton', '/edmonton-business-plan-writers.html'],
      ['View All Industries', '/industry-business-plans.html'],
      ['TD', '/td-canada-trust.html']
    ]) {
      const link = footer.getByRole('link', { name: label, exact: true });
      await expect(link).toBeVisible();
      expect(await link.evaluate(anchor => new URL(anchor.href).pathname)).toBe(href);
    }
  }
});

test('mobile footer categories are collapsed and keyboard accessible without overflow', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('/');
  const footer = page.getByRole('contentinfo');
  const financing = footer.getByRole('navigation', { name: 'Financing', exact: true }).getByRole('button');
  const td = footer.getByRole('link', { name: 'TD', exact: true });
  await expect(financing).toHaveAttribute('aria-expanded', 'false');
  await expect(td).toBeHidden();
  await financing.press('Space');
  await expect(financing).toHaveAttribute('aria-expanded', 'true');
  await expect(td).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
});
