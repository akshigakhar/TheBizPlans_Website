(function () {
    'use strict';

    const initialized = Symbol.for('thebizplans.contactTracking');
    if (window[initialized]) return;
    window[initialized] = true;

    const measurementId = 'G-SM08Q6RPKW';
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () {
        window.dataLayer.push(arguments);
    };
    window.gtag('js', new Date());
    // GTM owns pageviews. This Google tag is initialized for contact events.
    window.gtag('config', measurementId, { send_page_view: false });

    const loadAfterPaint = document.currentScript?.hasAttribute('data-load-after-paint');
    let googleTagRequested = false;

    function loadGoogleTag() {
        if (googleTagRequested) return;
        googleTagRequested = true;
        document.removeEventListener('pointerdown', loadGoogleTag, true);
        document.removeEventListener('keydown', loadGoogleTag, true);

        const googleTag = document.createElement('script');
        googleTag.async = true;
        googleTag.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurementId;
        document.head.appendChild(googleTag);
    }

    if (loadAfterPaint) {
        // Give rendering a turn, but start the request on early input and in background tabs.
        document.addEventListener('pointerdown', loadGoogleTag, true);
        document.addEventListener('keydown', loadGoogleTag, true);
        window.requestAnimationFrame(() => window.requestAnimationFrame(loadGoogleTag));
        window.setTimeout(loadGoogleTag, 1500);
    } else {
        loadGoogleTag();
    }

    function track(eventName, eventParameters) {
        if (typeof window.gtag !== 'function') return;

        const parameters = {
            page_path: window.location.pathname,
            send_to: measurementId,
            ...eventParameters
        };
        window.gtag('event', eventName, parameters);
        loadGoogleTag();
    }

    // Keep the original page open so the tag can deliver the click during navigation.
    document.querySelectorAll('#footer a[href="/whatsapp.html"]').forEach(function (link) {
        link.href = 'https://wa.me/16478968362';
        link.target = '_blank';
        link.rel = 'noopener';
    });

    document.addEventListener('click', function (event) {
        if (!(event.target instanceof Element)) return;

        const link = event.target.closest('a[href]');
        if (!link) return;

        const href = link.getAttribute('href');
        const destination = href.trim().toLowerCase();
        if (destination.startsWith('tel:')) {
            track('click_to_call', {
                link_url: href,
                link_text: link.innerText.trim().slice(0, 40).trimEnd()
            });
        }
        if (destination.includes('wa.me') || destination.includes('whatsapp.com') ||
            (link.origin === window.location.origin && link.pathname === '/whatsapp.html')) {
            track('whatsapp_click', { link_url: href });
        }
        if (destination.includes('contact') ||
            /(^|\.)setmore\.com$/.test(link.hostname) ||
            (link.hostname === 'calendly.com' &&
                /^\/atul_jagga\/(15min|business-plan-free-consult)\/?$/.test(link.pathname))) {
            track('book_consult_click', { link_url: href });
        }
    }, true);

    // Credential strips already identify the core commercial landing pages.
    // Include service clusters and contact entry points that use other templates.
    const path = window.location.pathname;
    const commercial = document.querySelector('.credential-strip, [data-call-block]') ||
        /^\/(industries|locations|fr|es)(\/|$)/.test(path) ||
        /^\/(contact|project-brief|locations|business-plan-writers-near-me|industry-business-plans|funding-solutions)\.html$/.test(path) ||
        /^\/(?!blog-)[^/]+-(business-plans?|business-plan-writers|financial-projections|loans|franchises|investors|pitch-decks)\.html$/.test(path);
    if (commercial) {
        document.body.dataset.commercialCallActions = '';
        import('/js/mobile-call-bar.js');
    }

    const startedForms = new WeakSet();
    document.addEventListener('focusin', function (event) {
        const field = event.target;
        if (!field.matches('input:not([type="hidden"]), select, textarea')) return;

        const form = field.form;
        if (!form?.matches('form.contact-form') || startedForms.has(form)) return;

        startedForms.add(form);
        track('form_start');
    });

    function trackFormSubmit(fields) {
        const parameters = {};
        if (fields?.purpose) parameters.purpose = fields.purpose;
        if (fields?.source) parameters.source = fields.source;
        track('contact_form_submit', parameters);
    }

    document.addEventListener('submit', function (event) {
        if (!event.defaultPrevented && event.target.matches('form.contact-form:valid')) {
            trackFormSubmit({
                purpose: event.target.elements.namedItem('purpose')?.value,
                source: event.target.elements.namedItem('source')?.value
            });
        }
    });

    document.addEventListener('contact-form-success', function (event) {
        trackFormSubmit(event.detail);
    });
}());
