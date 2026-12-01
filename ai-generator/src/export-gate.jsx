import React, { useState } from 'react';

const contactEndpoint = 'https://api.web3forms.com/submit';
// Public form access key, shared with the site's contact form.
const contactAccessKey = 'df77cdd7-6ba9-470c-bc93-726ca8d2bca2';
const leadSubject = 'New Lead — Generator Plan Download';

const actions = {
  pdf: 'Download PDF',
  xlsx: 'Download Excel workbook',
  email: 'Request email follow-up',
};

export default function ExportGate({ dialogRef, action, planType, onSuccess }) {
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    if (sending) return;

    const form = event.currentTarget;
    const name = form.elements.namedItem('name').value.trim();
    form.elements.namedItem('subject').value = name ? `${leadSubject} — ${name}` : leadSubject;
    if (!name) {
      setError('Enter your name to continue.');
      return;
    }

    const data = new FormData(form);
    data.set('name', name);
    data.set('access_key', contactAccessKey);
    data.set('purpose', planType);
    data.set('source', 'Free business plan generator');
    data.set('message', actions[action]);
    setError('');
    setSending(true);

    try {
      const response = await fetch(contactEndpoint, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: data,
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error('Submission failed');
    } catch {
      setError('We could not submit your details. Please try again or return to your plan.');
      setSending(false);
      return;
    }

    setSending(false);
    onSuccess();
  }

  return (
    <dialog
      ref={dialogRef}
      className="card export-gate"
      aria-labelledby="export-gate-title"
      onCancel={event => { if (sending) event.preventDefault(); }}
      onClose={() => setError('')}
    >
      <h2 id="export-gate-title">{actions[action]}</h2>
      {action === 'email' && <p>This sends an email request to our team. Your draft stays in your browser and won’t be sent automatically.</p>}
      <form onSubmit={submit}>
        <input type="hidden" name="subject" defaultValue={leadSubject} />
        <input type="hidden" name="from_name" value="The Biz Plans Website — Generator Plan Download" />
        <label className="field">Name<input name="name" autoComplete="name" maxLength={100} required autoFocus /></label>
        <label className="field">Email<input type="email" name="email" autoComplete="email" maxLength={254} required /></label>
        <label className="field">Phone (optional)<input type="tel" name="phone" autoComplete="tel" maxLength={30} /></label>
        <input type="checkbox" name="botcheck" hidden tabIndex={-1} autoComplete="off" />
        <p id="export-privacy">We’ll use your email to follow up about your plan export or email request. No spam. <a href="/privacy-policy.html" target="_blank" rel="noopener">Privacy policy</a>.</p>
        {error && <p role="alert">{error}</p>}
        <div className="export-gate-actions">
          <button type="button" className="secondary" disabled={sending} onClick={() => dialogRef.current.close()}>Cancel</button>
          <button type="submit" className="primary" disabled={sending} aria-describedby="export-privacy">{sending ? 'Submitting…' : actions[action]}</button>
        </div>
      </form>
    </dialog>
  );
}
