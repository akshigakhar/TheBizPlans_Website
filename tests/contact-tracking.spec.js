const { test, expect } = require('@playwright/test');

const phone = 'a[href="tel:+16478968362"]';

test.beforeEach(async ({ page }) => {
    // Inspect debug events at the gtag boundary without sending test traffic to GA4.
    await page.route('https://www.googletagmanager.com/**', (route) => route.abort());
    await page.addInitScript(() => {
        window.dataLayer = [];
        window.gtag = function (command, name, parameters) {
            window.dataLayer.push([command, name, { ...parameters, debug_mode: true }]);
        };
        document.addEventListener('click', (event) => {
            if (event.target.closest('a[href^="tel:"]')) event.preventDefault();
        });
    });
});

async function expectCall(page, target, pagePath, linkText) {
    await target.click();
    const events = await page.evaluate(() => window.dataLayer
        .filter((entry) => entry[0] === 'event' && entry[1] === 'click_to_call')
        .map(([, , parameters]) => parameters));
    expect(events).toEqual([{
        page_path: pagePath,
        send_to: 'G-SM08Q6RPKW',
        link_url: 'tel:+16478968362',
        link_text: linkText,
        debug_mode: true
    }]);
}

for (const { path, selector, text, mobile } of [
    { path: '/', selector: '#footer .site-footer__contact ' + phone, text: '+1-647-896-8362' },
    { path: '/business-plan-writing-services.html', selector: '.navbar-phone', text: '+1-647-896-8362' },
    { path: '/contact.html', selector: '.contact-option[href^="tel:"] small', text: 'Call Us\n+1 (647) 896-8362' },
    { path: '/blog-sample-us-sba-loan-business-plan.html', selector: '.mobile-call-bar ' + phone, text: 'Call', mobile: true },
    { path: '/pricing.html', selector: '[data-call-block] ' + phone + ' >> nth=0', text: 'Call +1-647-896-8362' },
    { path: '/daycare-business-plans.html', selector: '.mobile-call-bar ' + phone, text: 'Call', mobile: true }
]) {
    test(`tracks one debug phone click on ${path}`, async ({ page }) => {
        if (mobile) await page.setViewportSize({ width: 390, height: 844 });
        await page.goto(path);
        if (mobile) await page.evaluate(() => window.scrollTo(0, 400));
        await expectCall(page, page.locator(selector), path, text);
    });
}

test('tracks a nested target in a late phone link once after repeat initialization', async ({ page }) => {
    await page.goto('/');
    await page.addScriptTag({ url: '/js/contact-tracking.min.js' });
    await page.evaluate(() => {
        const link = document.createElement('a');
        link.href = 'tel:+16478968362';
        link.innerHTML = '<span hidden>Hidden </span><span>  0123456789012345678901234567890123456789 extra  </span>';
        link.querySelector('span:last-child').addEventListener('click', (event) => {
            event.preventDefault();
            event.stopPropagation();
        });
        document.body.prepend(link);
    });
    await expectCall(page, page.getByText('0123456789012345678901234567890123456789 extra'), '/',
        '0123456789012345678901234567890123456789');
});
