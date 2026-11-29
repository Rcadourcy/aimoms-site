import type { Metadata } from 'next';
import StarterForm from '@/components/StarterForm';
import '../subscribe.css';

export const metadata: Metadata = {
  title: 'Free Claude for Moms Starter Kit | ai.moms™',
  description: 'Set up Claude in 10 minutes and hand it your first job tonight. The 3 settings to check, the babysitter rule, and your first 5 copy-paste jobs.',
  alternates: { canonical: '/starter' },
  openGraph: {
    title: 'Free Claude for Moms Starter Kit | ai.moms™',
    description: 'Set up Claude in 10 minutes and hand it your first job tonight.',
    type: 'website',
    url: 'https://aimoms.ai/starter',
    images: ['https://aimoms.ai/og-share.jpg'],
  },
};

export default function StarterPage() {
  return (
    <div className="page-subscribe">
      <section className="subscribe-section">
        <div className="subscribe-inner">
          <div className="sub-brandmark">
            <span className="ai">ai.</span><span className="moms">moms</span><span className="tm-mini">&#8482;</span>
          </div>
          <p className="sub-fine" style={{ letterSpacing: '.12em', fontWeight: 700, marginBottom: 12 }}>
            FREE &middot; CLAUDE FOR MOMS STARTER KIT
          </p>
          <h1>Set up Claude in 10 minutes and hand it your first job tonight.</h1>
          <p className="sub-lead">
            Every mom we teach asks us the same thing: where do I even start? This is the answer, on two pages. The 3 settings
            to check before you tell it anything about your family, the babysitter rule, and your first 5 copy-paste jobs.
          </p>
          <StarterForm />
          <p className="sub-fine">We&apos;ll also send our Friday email with the AI news for moms and new prompts. Unsubscribe any time.</p>
          <ul className="sub-fine" style={{ listStyle: 'none', padding: 0, marginTop: 24, lineHeight: 1.9, textAlign: 'left', display: 'inline-block' }}>
            <li>&#10003; Made for moms who are just getting started, or still using ChatGPT just for emails</li>
            <li>&#10003; Works on the free plan</li>
            <li>&#10003; From ai.moms&#8482;, teaching moms AI in person, in virtual workshops, in private sessions and in corporate trainings</li>
          </ul>
        </div>
      </section>
    </div>
  );
}
