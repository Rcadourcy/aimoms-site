import { NextRequest, NextResponse } from 'next/server';
import {
  addToKitForm,
  DELIVERY_PRODUCTS,
  GIFT_KIT_FORM_ID,
  giftDetails,
  maskEmail,
  matchProduct,
  notifySessionGift,
  SESSION_GIFT_KIT_FORM_ID,
  SESSION_GIFT_PAYMENT_LINK,
  verifyStripeSignature,
  type CheckoutSession,
} from '@/lib/stripe-webhook';

export const dynamic = 'force-dynamic';

/**
 * Stripe calls this after every finished checkout (endpoint: https://aimoms.ai/api/stripe-webhook,
 * event: checkout.session.completed). For Build Aime, the Prompt Library and the 2027 Planner it adds the email she
 * paid with to that product's Kit form, so Kit emails her the link even if she closed the
 * thank-you page.
 *
 * Replies: 200 for anything handled or ignored; 400 for a bad signature; 500 when Kit fails, so
 * Stripe retries later (a retry is harmless: Kit just says she's already on the form).
 * This only reads what Stripe sends. It never changes a payment or a Payment Link.
 */
export async function POST(req: NextRequest) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) {
    console.error('[stripe-webhook] STRIPE_WEBHOOK_SECRET missing');
    return NextResponse.json({ error: 'not configured' }, { status: 500 });
  }

  const raw = await req.text();
  if (!verifyStripeSignature(raw, req.headers.get('stripe-signature'), secret)) {
    return NextResponse.json({ error: 'bad signature' }, { status: 400 });
  }

  let event: { id?: string; type?: string; data?: { object?: CheckoutSession } };
  try {
    event = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: 'bad json' }, { status: 400 });
  }

  if (event.type !== 'checkout.session.completed' || !event.data?.object) {
    return NextResponse.json({ received: true, ignored: event.type });
  }

  const session = event.data.object;
  const tag = `[stripe-webhook] ${event.id} ${session.id}`;
  if (session.payment_status !== 'paid') {
    console.log(`${tag} not paid yet (${session.payment_status}), skipped`);
    return NextResponse.json({ received: true, ignored: 'unpaid' });
  }

  const email = (session.customer_details?.email || session.customer_email || '').trim();
  if (!email) {
    console.error(`${tag} paid but no email on the session`);
    return NextResponse.json({ received: true, ignored: 'no email' });
  }

  // A private session bought as a gift: her friend gets the gift email and replies to pick a time.
  if (session.payment_link === SESSION_GIFT_PAYMENT_LINK) {
    const g = giftDetails(session);
    if (!g) {
      console.error(`${tag} session gift: the friend's email isn't usable`);
      await notifySessionGift(session.id, [`${email} bought a private session as a gift, but her friend's email doesn't work.`, 'Please write to her and ask for it.']);
      return NextResponse.json({ received: true, ignored: 'bad friend email' });
    }
    try {
      const result = await addToKitForm(SESSION_GIFT_KIT_FORM_ID, g.email, g.firstName, { gift_from: g.from || 'A friend' });
      console.log(`${tag} session gift from ${maskEmail(email)}: ${maskEmail(g.email)} ${result} on Kit form ${SESSION_GIFT_KIT_FORM_ID}`);
      await notifySessionGift(session.id, [
        `${g.from || email} (${email}) gave a private session to ${g.firstName || 'a friend'} (${g.email}).`,
        result === 'already' ? 'She has had a session gift before, so Kit did not email her again. Please write to her.' : 'She got the gift email and will reply to hello@aimoms.ai with times.',
      ]);
      return NextResponse.json({ received: true, product: 'sessionGift', kit: result });
    } catch (err) {
      console.error(`${tag} session gift: Kit failed for ${maskEmail(g.email)}`, String(err));
      return NextResponse.json({ error: 'kit failed' }, { status: 500 });
    }
  }

  const product = await matchProduct(session);
  if (!product) {
    console.log(`${tag} not a delivery product (payment_link=${session.payment_link ?? 'none'}, amount=${session.amount_total})`);
    return NextResponse.json({ received: true, ignored: 'other product' });
  }

  const p = DELIVERY_PRODUCTS[product.key];

  // Bought as a gift: the friend gets the gift email instead of the buyer getting the plugin.
  const gift = product.key === 'buildAime' ? giftDetails(session) : null;
  if (gift) {
    try {
      const result = await addToKitForm(GIFT_KIT_FORM_ID, gift.email, gift.firstName, { gift_from: gift.from || 'A friend' });
      console.log(`${tag} Aime gift from ${maskEmail(email)}: ${maskEmail(gift.email)} ${result} on Kit form ${GIFT_KIT_FORM_ID}`);
      return NextResponse.json({ received: true, product: 'aimeGift', kit: result });
    } catch (err) {
      console.error(`${tag} Aime gift: Kit failed for ${maskEmail(gift.email)}`, String(err));
      return NextResponse.json({ error: 'kit failed' }, { status: 500 });
    }
  }

  const firstName = (session.customer_details?.name || '').trim().split(/\s+/)[0] || '';
  try {
    const result = await addToKitForm(p.kitFormId, email, firstName);
    console.log(
      `${tag} ${p.label} (matched by ${product.by}, payment_link=${session.payment_link ?? 'none'}): ${maskEmail(email)} ${result} on Kit form ${p.kitFormId}`,
    );
    return NextResponse.json({ received: true, product: product.key, kit: result });
  } catch (err) {
    console.error(`${tag} ${p.label}: Kit failed for ${maskEmail(email)}`, String(err));
    return NextResponse.json({ error: 'kit failed' }, { status: 500 });
  }
}
