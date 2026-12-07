const mobile = window.matchMedia('(max-width: 767px)');
const storageKey = 'thebizplans.mobileCallBarDismissed';
let dismissed = false;

try {
    dismissed = sessionStorage.getItem(storageKey) === '1';
} catch {
    // The dismissal still applies to this page when storage is unavailable.
}

if (!dismissed) {
    if (!document.querySelector('link[href="/css/call-actions.css"]')) {
        const stylesheet = document.createElement('link');
        stylesheet.rel = 'stylesheet';
        stylesheet.href = '/css/call-actions.css';
        document.head.append(stylesheet);
    }

    const bar = document.createElement('nav');
    bar.className = 'mobile-call-bar';
    bar.setAttribute('aria-label', 'Contact The Biz Plans');
    bar.hidden = true;
    const quoteLink = document.querySelector('.nav-cta[href="contact.html"]');
    const contactAction = quoteLink
        ? '<a href="/contact.html">Get a Quote</a>'
        : '<a href="https://calendly.com/atul_jagga/business-plan-free-consult?utm_source=thebizplans.com&amp;utm_medium=website&amp;utm_campaign=free_consult" target="_blank" rel="noopener" aria-label="Free 45-Min Consult">Free 45-Min Consult</a>';
    bar.innerHTML = `
        <a href="tel:+16478968362" aria-label="Call +1-647-896-8362">Call</a>
        ${contactAction}
        <a href="https://wa.me/16478968362" target="_blank" rel="noopener">WhatsApp</a>
        <button type="button" aria-label="Dismiss contact bar">×</button>
    `;
    document.body.append(bar);

    function revealAfterScroll() {
        if (!mobile.matches || window.scrollY < 160) return;
        bar.hidden = false;
        window.removeEventListener('scroll', revealAfterScroll);
        mobile.removeEventListener('change', revealAfterScroll);
    }

    bar.querySelector('button').addEventListener('click', () => {
        bar.remove();
        try {
            sessionStorage.setItem(storageKey, '1');
        } catch {
            // The bar has already been dismissed on this page.
        }
    });

    window.addEventListener('scroll', revealAfterScroll, { passive: true });
    mobile.addEventListener('change', revealAfterScroll);
    revealAfterScroll();
}
