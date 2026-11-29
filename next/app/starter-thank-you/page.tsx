import type { Metadata } from 'next';
import { STRIPE_LINKS, PRICES } from '@/lib/commerce';
import '../workshop-thank-you.css';

export const metadata: Metadata = {
  title: "It's on its way: Starter Kit | ai.moms™",
  description: 'Your Claude for Moms Starter Kit is on its way to your inbox.',
  alternates: { canonical: '/starter-thank-you' },
  robots: { index: false, follow: false },
};

export default function StarterThankYouPage() {
  return (
    <div className="page-workshop-thank-you">
      <section className="confirm-section">
        <div className="confirm-inner">
          <div className="confirm-kicker">You&apos;re in</div>
          <h1 className="confirm-title">It&apos;s on its way to your inbox &#129293;</h1>
          <p className="confirm-sub">
            Check your email and tap the button to get your Starter Kit. If it isn&apos;t there in 5 minutes, look in Promotions
            or spam and drag it into your inbox, so you get the rest.
          </p>

          <div className="next-block">
            <div className="next-label">While you&apos;re here</div>
            <div className="next-headline">Want the next 100 jobs, too?</div>
            <p className="date-sub">
              The Starter Kit gives you 5 prompts. The ai.moms&#8482; Prompt Library has 100, written with the RCTF Method&#8482;:
              50 for home, 25 for work and 25 for your business. Copy, paste, fill in the white parts.
            </p>
            <p className="date-sub">
              <a href={STRIPE_LINKS.promptLibrary} style={{ color: 'var(--pink)', fontWeight: 700 }}>
                Get the Prompt Library &middot; ${PRICES.promptLibrary} &rarr;
              </a>
            </p>
          </div>

          <p className="date-sub">Questions? Email <a href="mailto:hello@aimoms.ai">hello@aimoms.ai</a>.</p>
        </div>
      </section>
    </div>
  );
}
