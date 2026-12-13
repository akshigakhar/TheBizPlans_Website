const { test, expect } = require('@playwright/test');

const pages = [
  '/', '/services.html', '/bank-loan-business-plans.html', '/royal-bank-of-canada.html',
  '/business-development-bank-of-canada.html', '/industry-business-plans.html',
  '/trucking-business-plans.html', '/toronto-business-plan-writers.html',
  '/vancouver-business-plan-writers.html', '/immigration-business-plans.html',
  '/blog-learning-hub.html', '/about.html', '/pricing.html', '/contact.html',
  '/business-plan-template.html', '/business-plan-generator.html', '/404.html', '/swot-analysis-business-plan/'
];

const labels = ['Services', 'Samples', 'Free Tools', 'Financing', 'Industries', 'Learn', 'About', 'Pricing', 'Contact', 'Email Us'];

test('representative public pages use the canonical accessible header', async ({ page }) => {
  await page.route('https://**/*', route => route.abort());
  for (const path of pages) {
    await page.goto(path);
    const nav = page.getByRole('navigation', { name: 'Primary navigation' });
    await expect(nav).toHaveCount(1);
    await expect(nav.locator('.navbar-brand')).toHaveAttribute('href', '/');
    await expect(nav.locator('#navbarCollapse')).toHaveCount(1);
    await expect(nav.locator('#navbarCollapse > .navbar-nav')).toHaveCount(1);
    await expect(nav.getByRole('link', { name: 'Home', exact: true })).toHaveCount(0);
    await expect(nav.locator('.navbar-phone')).toHaveAttribute('href', 'tel:+16478968362');
    await expect(nav.locator('.nav-cta')).toHaveAttribute('href', 'mailto:info@thebizplans.com');
    await expect(nav.locator('.dropdown-item').filter({ hasText: 'About & Credentials' }))
      .toHaveAttribute('href', /^\/?about\.html$/);
    await expect(nav.locator('#navbarCollapse > .navbar-nav > li > a')).toHaveText(labels);
    await expect(page.locator('footer')).toHaveCount(1);
    await expect(page.locator('footer')).toContainText('5.0 from 11 Google reviews');
    await expect(page.locator('footer')).toContainText('9:00 AM – 7:00 PM');
  }
});

test('desktop dropdowns work without a visible caret and use 15px labels', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/services.html');
  const services = page.getByRole('link', { name: 'Services', exact: true });
  await expect(services).toHaveCSS('font-size', '15px');
  expect(await services.evaluate(el => getComputedStyle(el, '::after').display)).toBe('none');
  await services.click();
  const nav = page.getByRole('navigation', { name: 'Primary navigation' });
  await expect(nav.getByRole('link', { name: 'Business Plan Writers', exact: true })).toBeVisible();
  await expect(services).toHaveAttribute('aria-expanded', 'true');
});

test('mobile collapse and dropdown update accessible state without overflow', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('/contact.html');
  const toggle = page.getByRole('button', { name: 'Toggle navigation' });
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  const services = page.getByRole('link', { name: 'Services', exact: true });
  await expect(services).toHaveCSS('font-size', '16px');
  await services.click();
  await expect(services).toHaveAttribute('aria-expanded', 'true');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
});
