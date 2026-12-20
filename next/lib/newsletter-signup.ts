/** Kit form "The AIM newsletter (site sign-up)". A Kit rule tags it NEWSLETTER: latest issue, then the welcome series. */
const NEWSLETTER_FORM = 10360016;

export type NewsletterResult = { status: 'ok' } | { status: 'check'; url: string } | { status: 'failed' };

/**
 * Adds her to The AIM in Kit, and keeps our own copy in Supabase.
 * Kit is called from her browser because it quarantines repeat sign-ups from one server address.
 */
export async function subscribeToNewsletter(form: HTMLFormElement): Promise<NewsletterResult> {
  const fields = new FormData(form);
  const get = (k: string) => String(fields.get(k) ?? '').trim();
  if (get('bot-field')) return { status: 'ok' };

  // Our own copy. keepalive lets it finish even when the page moves on.
  fetch('/api/forms/newsletter', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(fields as unknown as Record<string, string>).toString(),
    keepalive: true,
  }).catch(() => {});

  try {
    const res = await fetch(`https://app.kit.com/forms/${NEWSLETTER_FORM}/subscriptions`, {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: new URLSearchParams({ email_address: get('email'), 'fields[first_name]': get('first-name') || get('name') }),
    });
    const data = await res.json();
    if (data.status === 'success') return { status: 'ok' };
    if (data.status === 'quarantined' && data.url) return { status: 'check', url: data.url };
  } catch {}
  return { status: 'failed' };
}
