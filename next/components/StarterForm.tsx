'use client';

import { useState, type FormEvent } from 'react';

/** Kit form "STARTER Kit Delivery (site only)". Kit's confirmation email carries the Starter Kit button. */
const STARTER_FORM = 10258758;

export default function StarterForm() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'check' | 'failed'>('idle');
  const [checkUrl, setCheckUrl] = useState('');

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setState('sending');
    try {
      // Straight from her browser: Kit quarantines repeat sign-ups coming from one server address.
      const res = await fetch(`https://app.kit.com/forms/${STARTER_FORM}/subscriptions`, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: new URLSearchParams({ email_address: email.trim(), 'fields[first_name]': name.trim() }),
      });
      const data = await res.json();
      if (data.status === 'quarantined' && data.url) {
        setCheckUrl(data.url);
        setState('check');
      } else if (data.status === 'success') {
        window.location.href = '/starter-thank-you';
      } else {
        setState('failed');
      }
    } catch {
      setState('failed');
    }
  }

  if (state === 'check') {
    return (
      <p className="sub-lead">
        One quick step: <a href={checkUrl} target="_blank" rel="noopener noreferrer">tap here to confirm you&apos;re a person</a>, and your Starter Kit will be on its way.
      </p>
    );
  }
  return (
    <form onSubmit={onSubmit} className="sub-form">
      <input type="text" required value={name} onChange={(e) => setName(e.target.value)} placeholder="First Name" className="sub-input" aria-label="First name" style={{ marginBottom: 12, width: "100%" }} />
      <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Your email" className="sub-input email-input" aria-label="Your email" />
      <button type="submit" className="sub-submit" disabled={state === 'sending'}>
        {state === 'sending' ? 'Sending…' : 'Send Me the Starter Kit'}
      </button>
      {state === 'failed' && <p className="sub-fine">That didn&apos;t go through. Email hello@aimoms.ai and we&apos;ll send it to you.</p>}
    </form>
  );
}
