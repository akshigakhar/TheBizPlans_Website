(function (window, document) {
    "use strict";

    // Defer to contact-tracking even if its deferred script loads after main.js.
    const contactTracking = Symbol.for('thebizplans.contactTracking');
    document.addEventListener('click', function (event) {
        if (window[contactTracking] || typeof window.gtag !== 'function') return;
        if (!(event.target instanceof Element)) return;
        const link = event.target.closest('a[href]');
        if (!link) return;

        const destination = link.getAttribute('href').toLowerCase();
        if (destination.includes('wa.me') || destination.includes('whatsapp.com') ||
            (link.origin === location.origin && link.pathname === '/whatsapp.html')) {
            window.gtag('event', 'whatsapp_click', { method: 'whatsapp', page_path: location.pathname });
        }
    }, true);

    const spinner = document.getElementById('spinner');
    if (spinner) {
        spinner.remove();
    }

    if (typeof window.WOW === 'function') {
        new window.WOW().init();
    }

    const stickyNavbar = document.querySelector('.sticky-top');
    const backToTop = document.querySelector('.back-to-top');

    function updateScrollControls() {
        if (stickyNavbar) {
            const isSticky = window.scrollY > 300;
            stickyNavbar.classList.toggle('bg-primary', isSticky);
            stickyNavbar.classList.toggle('shadow-sm', isSticky);
        }

        if (backToTop) {
            backToTop.hidden = window.scrollY <= 100;
        }
    }

    window.addEventListener('scroll', updateScrollControls, { passive: true });
    updateScrollControls();

    if (backToTop) {
        backToTop.addEventListener('click', function (event) {
            event.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }

    // Run before the contact form's submit handler reads its FormData.
    document.addEventListener('submit', function (event) {
        const form = event.target;
        if (!form.matches('form[data-lead-service]')) return;

        const sender = form.elements.namedItem('name')?.value.trim();
        const subject = `New Lead — ${form.dataset.leadService}`;
        form.elements.namedItem('subject').value = sender ? `${subject} — ${sender}` : subject;
    }, true);

    const contactForm = document.getElementById('contact-form');
    if (contactForm) {
        const submitButton = contactForm.querySelector('[type="submit"]');
        const statusMessage = document.createElement('p');
        statusMessage.className = 'mt-3 mb-0';
        statusMessage.setAttribute('role', 'status');
        statusMessage.setAttribute('aria-live', 'polite');
        contactForm.appendChild(statusMessage);

        contactForm.addEventListener('submit', async function (event) {
            event.preventDefault();

            statusMessage.className = 'mt-3 mb-0 text-muted';
            statusMessage.textContent = 'Sending your message…';

            if (submitButton) {
                submitButton.disabled = true;
            }

            try {
                const formData = new window.FormData(contactForm);
                const response = await window.fetch(contactForm.action, {
                    method: contactForm.method,
                    body: formData,
                    headers: {
                        Accept: 'application/json'
                    }
                });
                const result = await response.json();

                if (!response.ok || !result.success) {
                    throw new Error(result.message || 'Unable to send your message.');
                }

                contactForm.reset();
                contactForm.dispatchEvent(new CustomEvent('contact-form-success', {
                    bubbles: true,
                    detail: {
                        purpose: formData.get('purpose'),
                        source: formData.get('source')
                    }
                }));
                statusMessage.className = 'mt-3 mb-0 text-success';
                statusMessage.textContent = 'Thank you! Your message has been sent.';
            } catch (error) {
                statusMessage.className = 'mt-3 mb-0 text-danger';
                statusMessage.textContent = error.message || 'Unable to send your message. Please try again.';
            } finally {
                if (submitButton) {
                    submitButton.disabled = false;
                }
            }
        });
    }

    // The remaining enhancements are optional. Pages may include only the
    // libraries needed by their markup without breaking shared behavior.
    const $ = window.jQuery;
    if (!$ || !$.fn) {
        return;
    }

    const counters = $('[data-toggle="counter-up"]');
    if (counters.length && typeof $.fn.counterUp === 'function') {
        counters.counterUp({ delay: 10, time: 2000 });
    }

    const testimonials = $('.testimonial-carousel');
    if (testimonials.length && typeof $.fn.owlCarousel === 'function') {
        testimonials.owlCarousel({
            items: 1,
            autoplay: true,
            smartSpeed: 1000,
            dots: true,
            loop: true,
            nav: true,
            navText: [
                '<i class="bi bi-chevron-left"></i>',
                '<i class="bi bi-chevron-right"></i>'
            ]
        });
    }
})(window, document);

(function () {
  if (/^\/(contact|services)(\.html)?\/?$/.test(location.pathname) && !document.querySelector('.whatsapp-float')) {
    document.body.insertAdjacentHTML('beforeend', '<a href="whatsapp.html" target="_blank" class="whatsapp-float" aria-label="Chat on WhatsApp"><i class="fab fa-whatsapp whatsapp-icon"></i></a>');
  }
  document.getElementById('contact-form')?.addEventListener('contact-form-success', function () {
    if (!this.querySelector('.review-request')) {
      this.insertAdjacentHTML('beforeend', '<p class="review-request mt-3"><a href="https://g.page/r/CeNRUswraY2hEAI/review" target="_blank" rel="noopener">Happy with the help? A Google review takes a minute and helps other owners find us.</a></p>');
    }
  });
})();
