(() => {
    'use strict';

    const endpoint = 'https://script.google.com/macros/s/AKfycbzQ-K1sg_7NS6LSfYu_ksKPWoHLYBQZIoBF4zEKlSWxACRNK8j-evIeBRfs7OCvNWgB2A/exec';
    const contactEndpoint = 'https://api.web3forms.com/submit';
    // Public form access key, shared with the site's contact form.
    const contactAccessKey = 'df77cdd7-6ba9-470c-bc93-726ca8d2bca2';
    const styles = document.createElement('style');
    styles.textContent = `
        .download-gate {
            width: min(30rem, calc(100% - 2rem));
            max-height: calc(100% - 2rem);
            margin: auto;
            padding: 0;
            overflow: auto;
            border: 0;
            border-top: 4px solid #BF8F00;
            border-radius: 0.75rem;
            background: white;
            color: #212529;
            box-shadow: 0 1rem 3rem rgb(0 0 0 / 25%);
        }
        .download-gate::backdrop { background: rgb(0 0 0 / 60%); }
        .download-gate form {
            display: grid;
            gap: 0.85rem;
            margin: 0;
            padding: clamp(1rem, 5vw, 2rem);
        }
        .download-gate h2 {
            margin: 0;
            padding-right: 2.5rem;
            color: #1F3864;
            font-size: 1.5rem;
        }
        .download-gate p { margin: 0; }
        .download-gate label { display: block; }
        .download-gate input:not([type="checkbox"]) {
            display: block;
            box-sizing: border-box;
            width: 100%;
            margin-top: 0.25rem;
            padding: 0.5rem 0.65rem;
            border: 1px solid #68717c;
            border-radius: 0.3rem;
            font-size: 1rem;
        }
        .download-gate label.download-gate-consent {
            display: flex;
            align-items: baseline;
            gap: 0.5rem;
        }
        .download-gate-close {
            position: absolute;
            top: 0.5rem;
            right: 0.5rem;
            width: 2.75rem;
            height: 2.75rem;
            border: 0;
            background: transparent;
            color: #1F3864;
            font-size: 1.75rem;
            cursor: pointer;
        }
        .download-gate-submit {
            padding: 0.65rem 1rem;
            border: 0;
            border-radius: 0.3rem;
            background: #1F3864;
            color: white;
            font-weight: 600;
            cursor: pointer;
        }
        .download-gate-submit:disabled { opacity: 0.65; cursor: wait; }
        .download-gate :focus-visible { outline: 2px solid #1F3864; outline-offset: 2px; }
    `;
    document.head.append(styles);

    const template = document.createElement('template');
    template.innerHTML = `
        <dialog class="download-gate" aria-labelledby="download-gate-title"
                aria-describedby="download-gate-description">
            <form>
                <button class="download-gate-close" type="button" aria-label="Close">&times;</button>
                <h2 id="download-gate-title">Download the free sample</h2>
                <p id="download-gate-description">Enter your details and your download starts right away.</p>
                <label>Full name
                    <input name="name" type="text" autocomplete="name" required autofocus>
                </label>
                <label>Email address
                    <input name="email" type="email" autocomplete="email" required>
                </label>
                <label>Phone number
                    <input name="phone" type="tel" autocomplete="tel" required>
                </label>
                <label class="download-gate-consent">
                    <input name="subscribed" type="checkbox">
                    <span>Yes — email me business plan tips, offers and promotions from The Biz Plans. I can unsubscribe anytime.</span>
                </label>
                <button class="download-gate-submit" type="submit">Download now</button>
                <p><small>We use your details only to follow up about business planning. We never sell or share your information.</small></p>
            </form>
        </dialog>
    `;

    async function notifySampleLead(lead, submittedAt, signal) {
        const body = new FormData();
        lead.forEach((value, field) => body.set(field, value));
        body.set('access_key', contactAccessKey);
        body.set('subject', `New sample lead — ${lead.get('name')} — ${lead.get('sample')}`);
        body.set('from_name', 'The Biz Plans Website — Sample Download');
        body.set('submitted_at_utc', submittedAt);

        return fetch(contactEndpoint, {
            method: 'POST',
            headers: { Accept: 'application/json' },
            body,
            signal,
            keepalive: true
        });
    }

    function openGate(url, filename, link) {
        const dialog = template.content.firstElementChild.cloneNode(true);
        if (url.origin !== location.origin) {
            dialog.querySelector('h2').textContent = 'Access the PDF';
            dialog.querySelector('#download-gate-description').textContent = 'Enter your details to open the PDF.';
            dialog.querySelector('[type="submit"]').textContent = 'Open PDF';
        }
        const isTemplate = link.hasAttribute('data-template-gate');
        if (isTemplate) {
            dialog.querySelector('h2').textContent = 'Download your free template';
            dialog.querySelector('#download-gate-description').setAttribute('role', 'status');
        }
        const report = link.hasAttribute('data-report-gate');
        if (report) {
            dialog.querySelector('h2').textContent = 'Download the 2026 benchmarks report';
            dialog.querySelector('#download-gate-description').textContent = 'Enter your details to get the PDF download link.';
        }
        const form = dialog.querySelector('form');
        const submit = form.querySelector('[type="submit"]');
        dialog.querySelector('.download-gate-close').addEventListener('click', () => dialog.close());
        dialog.addEventListener('close', () => dialog.remove());
        dialog.addEventListener('click', (event) => {
            if (event.target !== dialog) return;
            const bounds = dialog.getBoundingClientRect();
            if (event.clientX < bounds.left || event.clientX >= bounds.right ||
                event.clientY < bounds.top || event.clientY >= bounds.bottom) {
                dialog.close();
            }
        });
        form.addEventListener('submit', async (event) => {
            event.preventDefault();
            if (submit.disabled) return;
            submit.disabled = true;

            const values = new FormData(form);
            const body = new URLSearchParams({
                name: values.get('name'),
                email: values.get('email'),
                phone: values.get('phone'),
                sample: filename,
                subscribed: values.has('subscribed') ? 'yes' : 'no'
            });
            const submittedAt = new Date().toISOString();
            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), isTemplate ? 15000 : 5000);
            let completed = false;
            try {
                await fetch(endpoint, { method: 'POST', mode: 'no-cors', body, signal: controller.signal });
                if (isTemplate) {
                    const response = await notifySampleLead(body, submittedAt, controller.signal);
                    if (!response.ok || (await response.json()).success !== true) {
                        throw new Error('Template submission failed');
                    }
                    if (!dialog.open) return;
                    form.querySelectorAll('label, button[type="submit"], p:last-child').forEach(node => node.remove());
                    dialog.querySelector('h2').textContent = 'Your template is ready';
                    const result = dialog.querySelector('#download-gate-description');
                    result.innerHTML = 'Want this written for your business instead? Complete plan $4,000 + tax — <a href="/business-plan-writing-services.html">Business Plan Writing Services</a>';
                    const file = document.createElement('a');
                    file.href = url.href;
                    file.download = filename;
                    file.textContent = 'Download again';
                    form.append(file);
                    result.querySelector('a').focus();
                    file.click();
                    return;
                }
                completed = true;
                // The opaque response confirms request completion only.
                void notifySampleLead(body, submittedAt).catch(() => {});
            } catch {
                // Keep the existing sample fallback. Reports require a completed request.
                if (report || isTemplate) {
                    dialog.querySelector('#download-gate-description').textContent = 'Could not submit your details. Please try again.';
                    submit.disabled = false;
                }
            } finally {
                clearTimeout(timeout);
            }
            if ((report || isTemplate) && !completed) return;
            dialog.close();
            const download = document.createElement('a');
            download.href = url.href;
            download.download = filename;
            if (report) {
                const result = document.getElementById('report-result');
                download.textContent = 'Download Canadian Business Plan Benchmarks 2026 (PDF)';
                result.replaceChildren('Your report is ready. ', download);
                result.hidden = false;
                link.hidden = true;
                download.focus();
                return;
            }
            download.click();
            if (location.pathname.includes('sample-') && !link.nextElementSibling?.matches('.review-request')) {
                link.insertAdjacentHTML('afterend', '<span role="status" class="review-request d-block mt-3"><a href="https://g.page/r/CeNRUswraY2hEAI/review" target="_blank" rel="noopener">Happy with the help? A Google review takes a minute and helps other owners find us.</a></span>');
            }
        });

        document.body.append(dialog);
        dialog.showModal();
    }

    function gateDownload(event) {
        const button = event.target.closest('button[data-template-gate]');
        if (button && event.type === 'click') {
            const url = new URL(button.dataset.templateGate, document.baseURI);
            openGate(url, url.pathname.split('/').pop(), button);
            return;
        }
        const trigger = event.target.closest('button[data-report-gate]');
        if (trigger && event.type === 'click') {
            const reportURL = new URL(trigger.dataset.reportGate, document.baseURI);
            openGate(reportURL, reportURL.pathname.split('/').pop(), trigger);
            return;
        }
        const link = event.target.closest('a[href]');
        if (!link || link.closest('#report-result, .download-gate')) return;

        const url = new URL(link.href, document.baseURI);
        if (!/^https?:$/.test(url.protocol)) return;
        // External reference PDFs require explicit opt-in on the link.
        const match = link.hasAttribute('data-gate-pdf')
            ? url.pathname.match(/\/([^/]+\.pdf)$/i)
            : url.pathname.match(/\/downloads\/(?:[^/]+\/)*([^/]+\.pdf)$/i);
        if (!match) return;

        event.preventDefault();
        openGate(url, decodeURIComponent(match[1]), link);
    }

    document.addEventListener('click', gateDownload, true);
    document.addEventListener('auxclick', (event) => {
        if (event.button === 1) gateDownload(event);
    }, true);
})();
