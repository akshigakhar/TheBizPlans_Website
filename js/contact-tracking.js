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
            if (typeof window.gtag === 'function') {
                window.gtag('event', 'whatsapp_click', { method: 'whatsapp', page_path: location.pathname });
                loadGoogleTag();
            }
        }
        if (link.origin === window.location.origin && link.pathname === '/contact.html') {
            track('contact_click', { link_url: href });
        }
    }, true);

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

(function () {
    'use strict';

    // Reuse the page's own redirect path, including on nested case-law pages.
    const float = document.querySelector('a.whatsapp-float[href]');
    if (!float || document.querySelector('.mobile-contact-bar')) return;

    const bar = document.createElement('nav');
    bar.className = 'mobile-contact-bar';
    bar.setAttribute('aria-label', 'Quick contact');
    const call = document.createElement('a');
    call.className = 'btn btn-primary rounded-pill';
    call.href = 'tel:+16478968362';
    call.textContent = 'Call';
    const chat = document.createElement('a');
    chat.className = 'btn btn-success rounded-pill';
    chat.setAttribute('href', float.getAttribute('href'));
    chat.target = '_blank';
    chat.rel = 'noopener';
    chat.textContent = 'WhatsApp';
    bar.append(call, chat);
    document.body.appendChild(bar);
    document.body.classList.add('has-mobile-contact');
}());
