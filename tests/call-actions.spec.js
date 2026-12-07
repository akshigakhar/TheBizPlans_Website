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
const phone = 'a[href="tel:+16478968362"]';
const booking = 'https://calendly.com/atul_jagga/business-plan-free-consult?utm_source=thebizplans.com&utm_medium=website&utm_campaign=free_consult';

test.beforeEach(async ({ page }) => {
    await page.route('https://**/*', route => route.abort());
});

for (const width of [375, 768, 1440]) {
    test(`both call blocks fit all 20 pages at ${width}px`, async ({ page }) => {
        test.setTimeout(90000);
        await page.setViewportSize({ width, height: 844 });
        for (const route of routes) {
            await page.goto(route);
            const blocks = page.locator('[data-call-block]');
            await expect(blocks, route).toHaveCount(2);
            for (const block of await blocks.all()) {
                await expect(block.locator(phone)).toHaveText('Call +1-647-896-8362');
                await expect(block.getByRole('link', { name: 'Book Your Free 45-Minute Business Plan Consult' })).toHaveAttribute('href', booking);
                await expect(block.getByText('Free 45-minute business plan consultation with Atul Jagga, CPA.')).toBeVisible();
                const bounds = await block.boundingBox();
                expect(bounds.x, route).toBeGreaterThanOrEqual(0);
                expect(bounds.x + bounds.width, route).toBeLessThanOrEqual(width);
            }
            await page.evaluate(() => window.scrollTo(0, 400));
            const bar = page.locator('.mobile-call-bar');
            if (width === 375) await expect(bar, route).toBeVisible();
            else await expect(bar, route).toBeHidden();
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
    const consult = bar.getByRole('link', { name: 'Free 45-Min Consult' });
    await expect(consult).toHaveAttribute('href', booking);
    await expect(consult).toHaveAttribute('target', '_blank');
    await expect(bar.getByRole('link', { name: 'WhatsApp' })).toHaveAttribute('href', 'https://wa.me/16478968362');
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

test('editorial pages have no mobile contact bar', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 844 });
    await page.goto('/blog-learning-hub.html');
    await page.evaluate(() => window.scrollTo(0, 400));
    await expect(page.locator('.mobile-call-bar')).toHaveCount(0);
});
