import type { Metadata } from 'next';
import TrackedLink from '@/components/TrackedLink';
import GivingTuesdayBanner from '@/components/GivingTuesdayBanner';
import { STRIPE_LINKS, PRICES } from '@/lib/commerce';
import prompts from '@/lib/prompt-library.json';
import '../prompt-library-public.css';

type P = { number: number; persona: string; category: string; title: string; use: string; role: string; context: string; task: string; format: string };
const ALL = prompts as P[];

export const metadata: Metadata = {
  title: 'The ai.moms™ Prompt Library: 100 Prompts for Moms | ai.moms™',
  description:
    '100 ready-to-use AI prompts for the mom at home, the mom at work and the mompreneur. Dinners, school, the inbox, reviews, your business and more, off your mind. $27.',
  alternates: { canonical: '/prompt-library' },
  openGraph: {
    title: 'The ai.moms™ Prompt Library',
    description: '100 ready-to-use AI prompts so you carry less and get your time back.',
    type: 'website',
    url: 'https://aimoms.ai/prompt-library',
    images: ['https://aimoms.ai/og-share.jpg'],
  },
};

const PERSONAS = [
  { key: 'The mom at home', label: 'For the mom at home', blurb: 'Dinners, school, birthdays, sick days, summer and the load you carry in your head.' },
  { key: 'The mom at work', label: 'For the mom at work', blurb: 'The inbox, meetings, the no you keep rewriting, and your review and next move.' },
  { key: 'The mompreneur', label: 'For the mompreneur', blurb: 'Your offer, your customers, getting seen, and the one hour you have tonight.' },
];

const SAMPLES = [5, 60, 81];

function fill(text: string) {
  return text.split(/(\[[^\]]+\])/g).map((s, i) => (s.startsWith('[') ? <span key={i} className="ph">{s}</span> : s));
}

function Buy({ label, where }: { label: string; where: string }) {
  return (
    <TrackedLink
      href={STRIPE_LINKS.promptLibrary}
      className="pl-btn"
      event="InitiateCheckout"
      params={{ content_name: `prompt-library-page-${where}`, value: PRICES.promptLibrary, currency: 'USD' }}
    >
      {label}
    </TrackedLink>
  );
}

export default function PromptLibraryPublicPage() {
  return (
    <div className="page-pl">
      <GivingTuesdayBanner />

      <section className="pl-hero">
        <div className="pl-inner">
          <div className="pl-eyebrow">The <span className="nl">ai.moms&#8482;</span> Prompt Library</div>
          <h1>Carry less. Get your <span className="u">time back.</span></h1>
          <p className="pl-lead">
            100 ready-to-use prompts that take dinners, school emails, the work inbox, your review and your business off your mind.
            Pick the one that fits your day, add it to Claude, fill in your details and send.
          </p>
          <div className="pl-buy">
            <Buy label={`Get the Prompt Library · $${PRICES.promptLibrary}`} where="hero" />
            <span className="pl-fine">Instant access by email. Works on the free plan of Claude or a similar AI assistant.</span>
          </div>
        </div>
      </section>

      <section className="pl-get">
        <div className="pl-inner">
          <h2>What you get</h2>
          <ul className="pl-list">
            <li><b>100 prompts</b> sorted for the mom at home (50), the mom at work (25) and the mompreneur (25).</li>
            <li><b>Your own library page</b> with search, tabs and a Copy button on every prompt.</li>
            <li><b>The PDF version</b> to keep on your phone or print.</li>
            <li><b>Every prompt built the way we teach it</b> in our workshops: Role, Context, Task and Format, so the answer comes back ready to use.</li>
          </ul>
        </div>
      </section>

      <section className="pl-who">
        <div className="pl-inner pl-wide">
          <h2>What&rsquo;s inside</h2>
          <div className="pl-cols">
            {PERSONAS.map((p) => {
              const items = ALL.filter((x) => x.persona === p.key);
              const cats = Array.from(new Set(items.map((x) => x.category)));
              return (
                <div key={p.key} className="pl-col">
                  <div className="pl-col-head">
                    <h3>{p.label}</h3>
                    <span>{items.length} prompts</span>
                  </div>
                  <p className="pl-col-blurb">{p.blurb}</p>
                  {cats.map((c) => (
                    <div key={c} className="pl-cat">
                      <div className="pl-cat-name">{c}</div>
                      <div className="pl-cat-titles">{items.filter((x) => x.category === c).map((x) => x.title).join(' · ')}</div>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="pl-samples">
        <div className="pl-inner">
          <h2>Try three tonight, free</h2>
          <p className="pl-sub">Copy one into Claude, replace the <span className="ph">[pink parts]</span> with your details and send.</p>
          {SAMPLES.map((n) => {
            const p = ALL.find((x) => x.number === n)!;
            return (
              <div key={n} className="pl-card">
                <div className="pl-card-cat">{p.persona} &middot; {p.category}</div>
                <h3>{p.title}</h3>
                <p className="pl-use">{p.use}</p>
                <div className="pl-prompt">
                  <p>{fill(p.role)}</p>
                  <p>{fill(p.context)}</p>
                  <p>{fill(p.task)}</p>
                  <p>{fill(p.format)}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="pl-close">
        <div className="pl-inner">
          <h2>97 more, ready when you are.</h2>
          <p>We&rsquo;re <span className="nl">ai.moms&#8482;</span>, and we teach moms how to use AI so they can carry less, in person, in virtual workshops, in private sessions and in corporate trainings. These are the prompts we hand moms in the room.</p>
          <Buy label={`Get the Prompt Library · $${PRICES.promptLibrary}`} where="close" />
          <p className="pl-fine pl-fine-light">Use first initials and ages in your prompts, and check every answer. It recommends, you decide.</p>
        </div>
      </section>
    </div>
  );
}
