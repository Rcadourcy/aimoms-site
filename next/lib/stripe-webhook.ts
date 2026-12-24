import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { STRIPE_LINKS } from '@/lib/commerce';

/**
 * Which Kit form delivers each product after a Stripe payment.
 * The webhook adds the email she paid with to that form, and Kit's email for the form sends her the link.
 *
 * How a payment is matched to a product, first match wins:
 *  1. `paymentLinks`: the Stripe Payment Link id (plink_...) on the checkout session. Most reliable.
 *     TODO(Raquel): fill these in. Stripe Dashboard → Payment links → click the link → the id
 *     starts with plink_. The webhook also logs the plink id of any payment it could not match.
 *  2. `nameMatch`: the product name on the line items. Only when STRIPE_READ_KEY is set in Vercel.
 *  3. `amount`: the total paid in cents. Last resort, used only while the two above find nothing.
 */
export const DELIVERY_PRODUCTS = {
  buildAime: {
    label: 'Build Aime',
    kitFormId: 10361525, // "Build Aime Delivery (site only)"
    paymentLinks: [] as string[], // TODO: plink id of https://buy.stripe.com/6oU9AVguI7sp5EJbBwdZ60m
    buyUrl: 'https://buy.stripe.com/6oU9AVguI7sp5EJbBwdZ60m',
    nameMatch: /build\s*aime/i,
    amount: 9700,
  },
  promptLibrary: {
    label: 'Prompt Library',
    kitFormId: 10155811, // the hidden form behind "Email Me My Link" on /prompt-library-thank-you
    paymentLinks: [] as string[], // TODO: plink id of STRIPE_LINKS.promptLibrary
    buyUrl: STRIPE_LINKS.promptLibrary,
    nameMatch: /prompt\s*library/i,
    amount: 2700,
  },
} as const;

export type ProductKey = keyof typeof DELIVERY_PRODUCTS;

/** "raquel@aimoms.ai" → "ra***@aimoms.ai", so logs never hold a full email. */
export function maskEmail(email: string): string {
  const [user, domain] = email.split('@');
  if (!domain) return '***';
  return `${user.slice(0, 2)}***@${domain}`;
}

/**
 * Checks the Stripe-Signature header the way Stripe's own library does:
 * HMAC-SHA256 of "<timestamp>.<raw body>" with the endpoint's signing secret, compared to every v1
 * signature, and the timestamp must be within 5 minutes.
 */
export function verifyStripeSignature(rawBody: string, header: string | null, secret: string, toleranceSec = 300): boolean {
  if (!header) return false;
  let timestamp = '';
  const signatures: string[] = [];
  for (const part of header.split(',')) {
    const [k, v] = part.split('=', 2);
    if (k === 't') timestamp = v;
    else if (k === 'v1' && v) signatures.push(v);
  }
  const t = Number(timestamp);
  if (!timestamp || !Number.isFinite(t) || signatures.length === 0) return false;
  if (Math.abs(Date.now() / 1000 - t) > toleranceSec) return false;
  const expected = Buffer.from(createHmac('sha256', secret).update(`${timestamp}.${rawBody}`, 'utf8').digest('hex'), 'utf8');
  return signatures.some((sig) => {
    const given = Buffer.from(sig, 'utf8');
    return given.length === expected.length && timingSafeEqual(given, expected);
  });
}

export type CheckoutSession = {
  id: string;
  payment_status?: string;
  payment_link?: string | null;
  amount_total?: number | null;
  currency?: string | null;
  customer_details?: { email?: string | null; name?: string | null } | null;
  customer_email?: string | null;
};

/** Product names on the session, read from Stripe. Empty when STRIPE_READ_KEY isn't set or Stripe fails. */
async function lineItemNames(sessionId: string): Promise<string[]> {
  const key = process.env.STRIPE_READ_KEY;
  if (!key) return [];
  try {
    const res = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}/line_items?limit=20`, {
      headers: { Authorization: `Bearer ${key}` },
      cache: 'no-store',
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { data?: { description?: string | null }[] };
    return (data.data ?? []).map((li) => li.description ?? '').filter(Boolean);
  } catch {
    return [];
  }
}

export async function matchProduct(session: CheckoutSession): Promise<{ key: ProductKey; by: string } | null> {
  const entries = Object.entries(DELIVERY_PRODUCTS) as [ProductKey, (typeof DELIVERY_PRODUCTS)[ProductKey]][];
  if (session.payment_link) {
    for (const [key, p] of entries) if (p.paymentLinks.includes(session.payment_link)) return { key, by: 'payment_link' };
  }
  const names = await lineItemNames(session.id);
  if (names.length) {
    for (const [key, p] of entries) if (names.some((n) => p.nameMatch.test(n))) return { key, by: 'line_item_name' };
    return null; // Stripe told us what was bought and it isn't one of ours. Don't guess from the amount.
  }
  if ((session.currency ?? 'usd').toLowerCase() === 'usd') {
    for (const [key, p] of entries) if (session.amount_total === p.amount) return { key, by: 'amount' };
  }
  return null;
}

/**
 * Adds her to the product's Kit form with Kit's v4 API (authenticated, so Kit doesn't quarantine it
 * the way it does unauthenticated form posts from a server). Kit needs the subscriber to exist first,
 * so this creates or updates her, then adds her to the form. Kit answers 200 instead of 201 when she
 * is already on the form, so a repeated Stripe event is harmless.
 */
export async function addToKitForm(formId: number, email: string, firstName: string): Promise<'added' | 'already'> {
  const key = process.env.KIT_API_KEY;
  if (!key) throw new Error('KIT_API_KEY missing');
  const headers = { 'X-Kit-Api-Key': key, 'Content-Type': 'application/json', Accept: 'application/json' };

  const sub = await fetch('https://api.kit.com/v4/subscribers', {
    method: 'POST',
    headers,
    body: JSON.stringify(firstName ? { email_address: email, first_name: firstName } : { email_address: email }),
  });
  if (!sub.ok) throw new Error(`Kit create subscriber ${sub.status}: ${(await sub.text()).slice(0, 200)}`);

  const add = await fetch(`https://api.kit.com/v4/forms/${formId}/subscribers`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ email_address: email, referrer: 'https://aimoms.ai/api/stripe-webhook' }),
  });
  if (add.status === 200) return 'already';
  if (add.status === 201) return 'added';
  throw new Error(`Kit add to form ${formId} ${add.status}: ${(await add.text()).slice(0, 200)}`);
}
