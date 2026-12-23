'use client';

import { useEffect } from 'react';
import { trackFbq } from './TrackedLink';

/**
 * Fires a Meta Pixel conversion event on mount. Used on the post-Stripe *-thank-you
 * pages (Stripe's success_url lands here), exactly as the static site did.
 * Defaults to "Purchase" (Foundations/Workshop); the Membership thank-you fires
 * "Subscribe" — matching the live site's events verbatim for ad-attribution parity.
 *
 * With `transactionId` (the Stripe checkout session id) the sale counts once per session id in
 * this browser, Meta gets it as the eventID, and GA4 gets it as transaction_id, so a refresh or a
 * revisit never counts as a second sale.
 */
export default function PurchasePixel({
  event = 'Purchase',
  contentName,
  itemName,
  value,
  currency = 'USD',
  transactionId,
}: {
  event?: string;
  contentName: string;
  itemName?: string;
  value: number;
  currency?: string;
  transactionId?: string;
}) {
  useEffect(() => {
    const seen = (key: string) => {
      try {
        if (localStorage.getItem(key)) return true;
        localStorage.setItem(key, String(Date.now()));
      } catch {}
      return false;
    };

    if (transactionId) {
      if (!seen(`aim_px_purchase:${transactionId}`) && typeof window.fbq === 'function') {
        window.fbq('track', event, { content_name: contentName, value, currency }, { eventID: transactionId });
      }
    } else {
      trackFbq(event, { content_name: contentName, value, currency });
    }

    // ga.js sends this once it loads (it also skips a session id it already counted). If it already has loaded, send it now.
    if (window.gtag) {
      if (transactionId && seen(`aim_ga_purchase:${transactionId}`)) return;
      window.gtag('event', 'purchase', {
        content_name: contentName,
        value,
        currency,
        items: [{ item_name: itemName || contentName, price: value, quantity: 1 }],
        ...(transactionId ? { transaction_id: transactionId } : {}),
      });
    } else {
      window._gaPurchase = { name: contentName, value, item: itemName, transaction_id: transactionId };
    }
  }, [event, contentName, itemName, value, currency, transactionId]);

  return null;
}
