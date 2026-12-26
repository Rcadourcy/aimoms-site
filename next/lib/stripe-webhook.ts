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
    paymentLinks: ['plink_1USVpxQla4s4LgSSI2LtUBeq', 'plink_1Uq2REQla4s4LgSS7qlftoP6'] as string[], // her own copy, and the gift version (/give-aime)
    buyUrl: 'https://buy.stripe.com/6oU9AVguI7sp5EJbBwdZ60m',
    nameMatch: /build\s*aime/i,
    amount: 9700,
  },
  promptLibrary: {
    label: 'Prompt Library',
    kitFormId: 10155811, // the hidden form behind "Email Me My Link" on /prompt-library-thank-you
    paymentLinks: ['plink_1UYzNLQla4s4LgSS7ndlJZ7h'] as string[],
    buyUrl: STRIPE_LINKS.promptLibrary,
    nameMatch: /prompt\s*library/i,
    amount: 2700,
  },
  // Dec 25: costs the same as the Prompt Library, so it has no amount match. The Payment Link id decides.
  planner2027: {
    label: '2027 Planning Dashboard',
    kitFormId: 10384162, // "2027 Planner Buyers (site only)"; its confirmation email holds the link to her planner page
    paymentLinks: ['plink_1UqkzfQla4s4LgSSuD1vitKH'] as string[],
    buyUrl: 'https://buy.stripe.com/7sY5kFguIbIF6INfRMdZ60x',
    nameMatch: /2027\s*plann(er|ing)/i,
    amount: null,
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
  custom_fields?: { key?: string; label?: { custom?: string | null } | null; text?: { value?: string | null } | null }[] | null;
};

/**
 * Hidden Kit form "GIFT Aime Delivery (site only)". A Kit rule sends everyone added to it the
 * "GIFT DELIVERY: email to her friend" email, which reads the "Gift from" field (key gift_from).
 */
export const GIFT_KIT_FORM_ID = 10377161;

/**
 * A private session bought as a gift (/give-session). Kept out of DELIVERY_PRODUCTS on purpose: a
 * normal private session costs the same, so it must only ever match by Payment Link, never by amount.
 */
export const SESSION_GIFT_PAYMENT_LINK = 'plink_1Uq2nIQla4s4LgSSewAzT4gG';
/** Hidden Kit form "GIFT Session Delivery (site only)"; a Kit rule sends "GIFT SESSION DELIVERY: email to her friend". */
export const SESSION_GIFT_KIT_FORM_ID = 10377395;

/** Tells Raquel a session gift was bought, because her friend books by email. Never throws: the gift itself matters more. */
export async function notifySessionGift(sessionId: string, lines: string[]): Promise<void> {
  const { RESEND_API_KEY: key, RESEND_FROM_EMAIL: from, RESEND_TO_EMAIL: to } = process.env;
  if (!key || !from || !to) return;
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', 'Idempotency-Key': `session-gift-${sessionId}` },
      body: JSON.stringify({ from, to, subject: 'Private session bought as a gift', text: lines.join('\n') }),
    });
    if (!res.ok) console.error(`[stripe-webhook] session gift notice: Resend ${res.status}`);
  } catch (err) {
    console.error('[stripe-webhook] session gift notice failed', String(err));
  }
}

export type GiftDetails = { email: string; firstName: string; from: string };

/** Names go into an email subject line, so keep them short and drop anything that isn't part of a name. */
function cleanName(v: string): string {
  return v.replace(/https?:\/\/\S+|www\.\S+/gi, '').replace(/[^\p{L}\p{M}\p{N} .,'’&+-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 40);
}

/**
 * The gift checkout asks for the friend's email, the friend's first name and who it's from.
 * Returns null for a normal purchase, or when the friend's email isn't usable (the buyer then gets
 * the normal delivery email and can forward it, so nobody pays and gets nothing).
 */
export function giftDetails(session: CheckoutSession): GiftDetails | null {
  const fields = (session.custom_fields ?? []).map((f) => ({
    name: `${f.key ?? ''} ${f.label?.custom ?? ''}`.toLowerCase(),
    value: (f.text?.value ?? '').trim(),
  }));
  const emailField = fields.find((f) => f.name.includes('email'));
  if (!emailField || !/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>".]{2,}$/.test(emailField.value)) return null;
  const rest = fields.filter((f) => f !== emailField);
  const fromField = rest.find((f) => f.name.includes('from'));
  const nameField = rest.find((f) => f !== fromField && f.name.includes('name'));
  return {
    email: emailField.value.toLowerCase(),
    firstName: cleanName(nameField?.value ?? ''),
    from: cleanName(fromField?.value ?? '') || cleanName(session.customer_details?.name ?? ''),
  };
}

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
    for (const [key, p] of entries) if (p.amount !== null && session.amount_total === p.amount) return { key, by: 'amount' };
  }
  return null;
}

/**
 * Adds her to the product's Kit form with Kit's v4 API (authenticated, so Kit doesn't quarantine it
 * the way it does unauthenticated form posts from a server). Kit needs the subscriber to exist first,
 * so this creates or updates her, then adds her to the form. Kit answers 200 instead of 201 when she
 * is already on the form, so a repeated Stripe event is harmless.
 */
export async function addToKitForm(
  formId: number,
  email: string,
  firstName: string,
  fields?: Record<string, string>,
): Promise<'added' | 'already'> {
  const key = process.env.KIT_API_KEY;
  if (!key) throw new Error('KIT_API_KEY missing');
  const headers = { 'X-Kit-Api-Key': key, 'Content-Type': 'application/json', Accept: 'application/json' };

  const sub = await fetch('https://api.kit.com/v4/subscribers', {
    method: 'POST',
    headers,
    body: JSON.stringify(firstName ? { email_address: email, first_name: firstName } : { email_address: email }),
  });
  if (!sub.ok) throw new Error(`Kit create subscriber ${sub.status}: ${(await sub.text()).slice(0, 200)}`);

  // Kit only promises to update the first name of someone it already knows, so set the fields directly.
  // This has to finish before the form step, because joining the form is what sends the email.
  if (fields) {
    const id = ((await sub.json()) as { subscriber?: { id?: number } }).subscriber?.id;
    if (!id) throw new Error('Kit create subscriber: no id in the reply');
    const put = await fetch(`https://api.kit.com/v4/subscribers/${id}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({ email_address: email, fields }),
    });
    if (!put.ok) throw new Error(`Kit update fields ${put.status}: ${(await put.text()).slice(0, 200)}`);
  }

  const add = await fetch(`https://api.kit.com/v4/forms/${formId}/subscribers`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ email_address: email, referrer: 'https://aimoms.ai/api/stripe-webhook' }),
  });
  if (add.status === 200) return 'already';
  if (add.status === 201) return 'added';
  throw new Error(`Kit add to form ${formId} ${add.status}: ${(await add.text()).slice(0, 200)}`);
}
