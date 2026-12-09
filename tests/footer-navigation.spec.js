const { test, expect } = require('@playwright/test');

test('desktop footer shows six city columns and preserves links on root and nested pages', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });

  for (const path of ['/', '/swot-analysis-business-plan/']) {
    await page.goto(path);
    const footer = page.getByRole('contentinfo');
    const cities = footer.locator('.site-footer__city-links');
    await expect(footer.getByRole('link', { name: 'Call +1-647-896-8362' }))
      .toHaveAttribute('href', 'tel:+16478968362');
    await expect(footer.locator('a')).toHaveCount(80);
    await expect(cities.locator('a')).toHaveCount(36);
    expect(await cities.evaluate(element => getComputedStyle(element).gridTemplateColumns.split(' ').length)).toBe(6);
    await footer.locator('summary').click();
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

test('mobile footer stacks, keeps hours on one line, and supports keyboard access', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/');
  const footer = page.getByRole('contentinfo');
  const resources = footer.locator('summary');
  const td = footer.getByRole('link', { name: 'TD', exact: true });
  await expect(td).toBeHidden();
  await resources.press('Space');
  await expect(td).toBeVisible();

  const layout = await footer.evaluate(element => {
    const columns = selector => getComputedStyle(element.querySelector(selector)).gridTemplateColumns.split(' ').length;
    const hours = element.querySelector('.site-footer__hours');
    const text = document.createRange();
    text.selectNodeContents(hours);
    return {
      mainColumns: columns('.site-footer__grid'),
      cityColumns: columns('.site-footer__city-links'),
      hourLines: text.getClientRects().length,
      fits: element.scrollWidth <= element.clientWidth
    };
  });
  expect(layout).toEqual({ mainColumns: 1, cityColumns: 2, hourLines: 1, fits: true });
});
