(() => {
    const results = document.querySelector('[data-results]') ||
        document.getElementById('markup-result').closest('dl');
    const anchor = results.closest('form') || results.parentElement;
    const form = document.createElement('form');
    form.className = 'border rounded-3 p-4 mt-4';
    form.innerHTML = `
        <label for="result-email" class="form-label">Get your results by email — we'll send a copy with a short review of your numbers.</label>
        <div class="d-flex flex-wrap gap-2">
            <input id="result-email" type="email" name="email" autocomplete="email" class="form-control" required>
            <button type="submit" class="btn btn-primary rounded-pill">Request email</button>
        </div>
        <p role="status" class="mb-0 mt-2"></p>`;
    const button = form.querySelector('button');
    const status = form.querySelector('[role="status"]');
    form.addEventListener('submit', async event => {
        event.preventDefault();
        if (button.disabled) return;
        const values = Array.from(results.querySelectorAll('dd'));
        if (!values.length || values.every(item => item.textContent.trim() === '—')) {
            status.textContent = 'Please correct the calculator inputs first.';
            return;
        }
        const body = new FormData(form);
        body.set('access_key', 'df77cdd7-6ba9-470c-bc93-726ca8d2bca2');
        body.set('subject', 'Results review requested — ' + document.querySelector('h1').textContent.trim());
        body.set('message', results.innerText.trim());
        button.disabled = true;
        status.textContent = 'Sending request…';
        try {
            const response = await fetch('https://api.web3forms.com/submit', {
                method: 'POST', headers: { Accept: 'application/json' }, body
            });
            if (!response.ok || !(await response.json()).success) throw new Error();
            form.reset();
            status.textContent = 'Request received. We’ll review your numbers and email you a copy.';
        } catch {
            status.textContent = 'Unable to send the request. Please try again.';
        } finally {
            button.disabled = false;
        }
    });
    anchor.after(form);
})();
