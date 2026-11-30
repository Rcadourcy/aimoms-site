import type { Metadata } from 'next';
import Link from 'next/link';
import PurchasePixel from '@/components/PurchasePixel';
import LibraryLinkForm from '@/components/LibraryLinkForm';
import { PRICES } from '@/lib/commerce';
import '../workshop-thank-you.css';

/** Kit form whose confirmation email carries the button to the kit page. */
const GIFT_KIT_FORM = 10253572;

export const metadata: Metadata = {
  title: "You're in: Holiday Gift Planner | ai.moms™",
  description: 'Your ai.moms™ Holiday Gift Planner is ready.',
  alternates: { canonical: '/gift-shopper-thank-you' },
  robots: { index: false, follow: false },
};

export default async function GiftShopperThankYouPage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string }>;
}) {
  const { session_id: id } = await searchParams;
  const paid = typeof id === 'string' && /^cs_live_[A-Za-z0-9_]+$/.test(id);

  if (!paid) {
    return (
      <div className="page-workshop-thank-you">
        <section className="confirm-section">
          <div className="confirm-inner">
            <h1 className="confirm-title">Looking for your Gift Planner?</h1>
            <p className="confirm-sub">
              Your link is in the email we sent you. Can&apos;t find it? Write to{' '}
              <a href="mailto:hello@aimoms.ai">hello@aimoms.ai</a> and we&apos;ll send it again.
            </p>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="page-workshop-thank-you">
      <PurchasePixel event="Purchase" contentName="Holiday Gift Planner" value={PRICES.giftShopperKit} />

      <section className="confirm-section">
        <div className="confirm-inner">
          <div className="confirm-kicker">You&apos;re in</div>
          <h1 className="confirm-title">Your Holiday Gift Planner is ready.</h1>
          <p className="confirm-sub">
            Set it up once in Claude, in about 5 minutes. It asks about your family, finds the gifts and builds your own gift dashboard for Christmas, Hanukkah or both.
          </p>

          <div className="next-block">
            <div className="next-label">Step 1</div>
            <div className="next-headline"><Link href="/gift-kit/f3099e3ecfd7" style={{ color: 'var(--pink)' }}>Open My Gift Planner &rarr;</Link></div>
          </div>

          <div className="next-block">
            <div className="next-label">Step 2</div>
            <div className="next-headline">Send the link to your inbox.</div>
            <p className="date-sub">Use the email you want to keep it in. We&apos;ll send one button that opens your Gift Planner any time this season.</p>
            <LibraryLinkForm formId={GIFT_KIT_FORM} what="Gift Planner" />
          </div>

          <div className="next-block">
            <div className="next-label">Questions?</div>
            <p className="date-sub">Email <a href="mailto:hello@aimoms.ai">hello@aimoms.ai</a>. The ai.moms<span className="tm">&#8482;</span> team 🤍</p>
          </div>
        </div>
      </section>
    </div>
  );
}
