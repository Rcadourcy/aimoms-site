'use client';

import { useRef, useState } from 'react';
import { subscribeToNewsletter } from '@/lib/newsletter-signup';

export default function NewsletterForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, setState] = useState<'idle' | 'sending' | 'check' | 'failed'>('idle');
  const [checkUrl, setCheckUrl] = useState('');

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = formRef.current;
    if (!form) return;
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }
    setState('sending');
    const result = await subscribeToNewsletter(form);
    if (result.status === 'ok') {
      window.location.href = '/newsletter-success';
    } else if (result.status === 'check') {
      setCheckUrl(result.url);
      setState('check');
    } else {
      setState('failed');
    }
  };

  if (state === 'check') {
    return (
      <p className="sub-lead">
        One quick step: <a href={checkUrl} target="_blank" rel="noopener noreferrer">tap here to confirm you&apos;re a person</a>, and The AIM will be on its way.
      </p>
    );
  }
  return (
    <form ref={formRef} name="newsletter" onSubmit={handleSubmit} noValidate className="sub-form">
      <input type="hidden" name="form-name" value="newsletter" />

      <p className="hp-field">
        <label>
          Don&apos;t fill this out if you&apos;re human:{' '}
          <input name="bot-field" tabIndex={-1} autoComplete="off" />
        </label>
      </p>

      <div className="name-row">
        <input type="text" name="first-name" required placeholder="First Name" className="sub-input" />
        <input type="text" name="last-name" required placeholder="Last Name" className="sub-input" />
      </div>
      <input type="email" name="email" required placeholder="Your email" className="sub-input email-input" />
      <button type="submit" className="sub-submit" disabled={state === 'sending'}>
        {state === 'sending' ? 'Subscribing…' : 'Subscribe'}
      </button>
      {state === 'failed' && <p className="sub-fine">That didn&apos;t go through. Email hello@aimoms.ai and we&apos;ll add you.</p>}
    </form>
  );
}
