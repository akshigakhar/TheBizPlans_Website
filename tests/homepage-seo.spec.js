const { test, expect } = require('@playwright/test');

test('homepage preserves primary SEO signals and valid structured data', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('Business Plan Writers in Toronto | The Biz Plans');
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('h1')).toHaveText('Professional Business Plan Writers in Canada');
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://thebizplans.com/');
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', 'Toronto business plan writers serving Canada. Founder Atul Jagga, CPA (Ontario) and RCIC-IRB, leads the work. Complete plans start at $4,000 CAD + tax.');
  await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(0);

  const jsonLd = await page.locator('script[type="application/ld+json"]').allTextContents();
  expect(() => jsonLd.map(JSON.parse)).not.toThrow();
  const nodes = jsonLd.map(JSON.parse).flatMap(data => data['@graph'] || [data]);
  const professionalServices = nodes.filter(node => node['@type'] === 'ProfessionalService');
  expect(professionalServices).toHaveLength(1);
  expect(professionalServices[0].url).toBe('https://thebizplans.com/');
  expect(professionalServices[0]['@id']).toBe('https://thebizplans.com/#organization');
  expect(professionalServices[0].founder['@id']).toBe('https://thebizplans.com/#atul-jagga');
});

test('commercial journey and homepage links work at desktop, tablet and mobile widths', async ({ page }) => {
  for (const width of [1440, 768, 375]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await expect(page.locator('#hero')).toBeVisible();
    await expect(page.locator('#our-services')).toBeVisible();
    await expect(page.locator('#our-services h3')).toHaveCount(4);
    const writingServices = page.locator('#our-services').getByRole('link', {
      name: 'Explore Business Plan Writing Services in Canada'
    });
    await expect(writingServices).toBeVisible();
    await expect(writingServices).toHaveAttribute('href', '/business-plan-writing-services.html');
    await expect(page.locator('body')).not.toHaveCSS('overflow-x', 'scroll');
  }

  const expectedLinks = [
    'services.html', 'project-brief.html', 'bank-loan-business-plans.html',
    'immigration-business-plans.html', 'investor-business-plan.html',
    'strategic-business-plan.html', 'financial-modeling.html', 'pricing.html', 'case-studies.html',
    'testimonials.html', 'about-business-plan.html', 'blog-learning-hub.html',
    'business-plan-essentials.html', 'business-plan-template.html',
    'business-plan-generator.html', 'industry-business-plans.html', 'contact.html'
  ];
  for (const href of expectedLinks) {
    await expect(page.locator(`a[href="${href}"]`).first()).toBeVisible();
  }
  await expect(page.locator('a[href="https://calendly.com/atul_jagga/business-plan-free-consult?utm_source=thebizplans.com&utm_medium=website&utm_campaign=free_consult"]').first()).toBeVisible();
  await expect(page.getByRole('link', { name: 'Request a Project Assessment' })).toHaveCount(2);
  await expect(page.locator('a[href="https://getlisted.business"]')).toHaveCount(0);
});
