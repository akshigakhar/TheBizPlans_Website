const { test, expect } = require('@playwright/test');

const routes = [
    '/',
    '/business-plan-writing-services.html',
    '/pricing.html',
    '/services.html',
    '/bank-loan-business-plans.html',
    '/canada-small-business-financing-program.html',
    '/financial-modeling.html',
    '/immigration-business-plans.html',
    '/investor-business-plan.html',
    '/franchise-business-plans.html',
    '/feasibility-study-services.html',
    '/e2-visa-business-plan.html',
    '/toronto-business-plan-writers.html',
    '/vancouver-business-plan-writers.html',
    '/mississauga-business-plan-writers.html',
    '/brampton-business-plan-writers.html',
    '/markham-business-plan-writers.html',
    '/ottawa-business-plan-writers.html',
    '/calgary-business-plan-writers.html',
    '/business-plan-generator.html',
];
const quoteRoutes = new Set([
    '/business-plan-writing-services.html', '/pricing.html',
    '/bank-loan-business-plans.html', '/canada-small-business-financing-program.html',
    '/financial-modeling.html',
]);
const phone = 'a[href="tel:+16478968362"]';
const email = 'mailto:info@thebizplans.com';

test.beforeEach(async ({ page }) => {
    await page.route('https://**/*', route => route.abort());
});

for (const width of [375, 768, 1440]) {
    test(`both call blocks fit all 20 pages at ${width}px`, async ({ page }) => {
        test.setTimeout(90000);
        await page.setViewportSize({ width, height: 844 });
        for (const route of routes) {
            await page.goto(route);
            const hasQuote = quoteRoutes.has(route);
            const isCityWriterPage = route.endsWith('-business-plan-writers.html');
            const blocks = page.locator(isCityWriterPage
                ? 'main [aria-labelledby="city-title"], main [aria-labelledby="city-contact"]'
                : '[data-call-block]');
            await expect(blocks, route).toHaveCount(2);
            for (const block of await blocks.all()) {
                await expect(block.locator(phone)).toHaveText('Call +1-647-896-8362');
                const action = hasQuote ? 'Get a Quote' : route === '/' || isCityWriterPage ? 'Email info@thebizplans.com' : 'Email Us';
                await expect(block.getByRole('link', { name: action })).toHaveAttribute('href', hasQuote ? 'contact.html' : email);
                const intro = 'Talk to Atul Jagga, CPA, about your business plan.';
                if (!isCityWriterPage) await expect(block.getByText(intro)).toBeVisible();
                const bounds = await block.boundingBox();
                expect(bounds.x, route).toBeGreaterThanOrEqual(0);
                expect(bounds.x + bounds.width, route).toBeLessThanOrEqual(width);
            }
            await page.evaluate(() => window.scrollTo(0, 400));
            const bar = page.locator('.mobile-call-bar');
            if (width === 375) {
                await expect(bar, route).toBeVisible();
                await expect(bar.getByRole('link')).toHaveText(['Call', 'Email', 'Get a Quote']);
                await expect(bar.getByRole('link', { name: 'Email', exact: true })).toHaveAttribute('href', email);
                await expect(bar.getByRole('link', { name: 'Get a Quote' })).toHaveAttribute('href', '/contact.html');
            } else await expect(bar, route).toBeHidden();
            expect(await page.evaluate(() => document.documentElement.scrollWidth), route).toBeLessThanOrEqual(width);
        }
    });
}

test('mobile actions leave room for chat and stay dismissed across pages', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 844 });
    await page.goto('/pricing.html');
    const bar = page.getByRole('navigation', { name: 'Contact The Biz Plans' });
    await expect(bar).toBeHidden();

    await page.evaluate(() => window.scrollTo(0, 400));

    await expect(bar).toBeVisible();
    await expect(bar.locator(phone)).toBeInViewport();
    await expect(bar.getByRole('link', { name: 'Get a Quote' })).toHaveAttribute('href', '/contact.html');
    await expect(bar.getByRole('link', { name: 'Email', exact: true })).toHaveAttribute('href', email);
    const bounds = await bar.boundingBox();
    const chat = await page.locator('.whatsapp-float').boundingBox();
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(chat.x);

    await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
    const footer = await page.locator('footer').boundingBox();
    expect(footer.y + footer.height).toBeLessThanOrEqual((await bar.boundingBox()).y + 1);

    await bar.getByRole('button', { name: 'Dismiss contact bar' }).click();
    await expect(bar).toBeHidden();
    await page.goto('/daycare-business-plans.html');
    await page.evaluate(() => window.scrollTo(0, 400));
    await expect(bar).toBeHidden();
});

test('editorial pages use the shared mobile contact bar', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 844 });
    await page.goto('/swot-analysis-business-plan/');
    await page.evaluate(() => window.scrollTo(0, 400));
    const bar = page.getByRole('navigation', { name: 'Contact The Biz Plans' });

    await expect(bar).toBeVisible();
    await expect(bar.getByRole('link')).toHaveText(['Call', 'Email', 'Get a Quote']);
    await expect(bar.locator(phone)).toBeVisible();
});
