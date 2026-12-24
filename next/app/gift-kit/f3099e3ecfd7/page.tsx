import type { Metadata } from 'next';
import CopyBlock from '@/components/CopyBlock';
import data from '@/lib/gift-shopper-instructions.json';
import '../../prompt-library.css';
import '../../gift-kit.css';

export const metadata: Metadata = {
  title: 'Your Holiday Gift Planner | ai.moms™',
  description: 'Your ai.moms™ Holiday Gift Planner.',
  robots: { index: false, follow: false },
};

const SAY: [string, string][] = [
  ['“Let’s start.”', 'Asks who you’re gifting, your budget and the wish lists, then builds your dashboard'],
  ['“Show my dashboard.”', 'Opens your dashboard with everything up to date'],
  ['“Find more for [name]’s Want.”', 'More real options with the store, price, link and order-by date'],
  ['A photo of a wish list or a letter to Santa', 'Reads it and adds every idea to that kid’s list'],
  ['“Pick the [gift] for [name].”', 'Ticks it, so it shows up in your plan, the fair check and Status'],
  ['“I ordered the [gift], $[price].” (or a receipt photo)', 'Marks it ordered and updates what’s left'],
  ['“Is it even?”', 'Compares the kids: gift types, spend and the big gift'],
  ['“What’s due this week?”', 'The gifts to order before their order-by dates'],
  ['“Check my orders.”', 'With Gmail connected: finds your order and shipping emails and flags what’s late'],
  ['“Add the dates.”', 'With Calendar connected: order-by dates and wrap night on your calendar, after it asks you'],
  ['“Family text.”', 'A message for the grandparents, so nothing doubles up'],
  ['“Wrap night.”', 'What to wrap, by hiding spot, plus batteries'],
  ['“Returns.” or “Thank-yous.”', 'After the holidays: what to return by when, and a note for every gift'],
];

const SHOTS: [string, string, string][] = [
  ['1-top.jpg', 'The top of the Holiday Gift Planner dashboard in Christmas mode, with the countdown, budget left and gifts to order', 'Christmas, Hanukkah or both. One tap switches it, and the top shows your countdown, budget left and what to order.'],
  ['2-ideas.jpg', 'Step 1 of the dashboard: every gift idea for each kid, sorted into Want, Need, Wear, Read, Toys, Experiences and Stocking', 'Step 1: every idea in one place, from their lists, your brain dump and what Claude found. You tick what you’re buying.'],
  ['3-picks-fair.jpg', 'Steps 2 and 3 of the dashboard: the gifts picked for each kid and a check that it is fair between them', 'Steps 2 and 3: your shopping plan for each kid, and a check that it’s fair.'],
  ['4-status.jpg', 'Step 4 of the dashboard: tap buttons for ordered, arrived and wrapped on each gift', 'Step 4: tap each gift as it’s ordered, arrives and gets wrapped.'],
];

export default function GiftPlannerPage() {
  return (
    <div className="page-library">
      <section className="lib-hero">
        <div className="lib-inner">
          <div className="lib-eyebrow">Your Holiday Gift Planner</div>
          <h1>One gift plan for Christmas, Hanukkah or both. <span className="kit-underline">Out of your head.</span></h1>
          <p className="lib-note">
            Claude asks who you&rsquo;re gifting, your budget and the kids&rsquo; wish lists, then builds your own gift dashboard: every idea in one place, you tick what you&rsquo;re buying, it checks it&rsquo;s fair between the kids, and you check off ordered, arrived and wrapped. Set it up once, in about 5 minutes, and use it all season.
          </p>
        </div>
      </section>

      <section className="kit-section">
        <div className="lib-inner">
          <h2>What you&rsquo;ll get</h2>
          <p>This is a sample. Yours is built from your answers, with your family, your budget and real gifts Claude finds.</p>
          <div className="kit-shots">
            {SHOTS.map(([src, alt, cap]) => (
              <figure key={src}>
                <img src={`/gift-planner/${src}`} alt={alt} loading="lazy" width={780} />
                <figcaption>{cap}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section className="kit-section">
        <div className="lib-inner">
          <h2>Set it up in 5 minutes</h2>
          <ol className="kit-steps">
            <li><b>Open Claude</b>, on the app or at claude.ai.</li>
            <li><b>Make a Project:</b> tap Projects, then New project, and name it <b>Gift Planner</b>.</li>
            <li><b>Paste the Gift Planner instructions</b> (below) into the Project&rsquo;s <b>Instructions</b> box and save.</li>
            <li><b>Start a chat in the Project</b> and say <b>&ldquo;Let&rsquo;s start.&rdquo;</b> Make sure web search is on, so Claude can find real gifts.</li>
            <li><b>Answer its questions, one at a time:</b> your holidays, who you&rsquo;re gifting, their sizes and what they&rsquo;re into, your budget, and a photo of each kid&rsquo;s wish list plus every idea in your head. Claude reads it all, finds the gifts and builds your dashboard.</li>
            <li><b>Optional:</b> connect <b>Gmail</b> and <b>Google Calendar</b> in Claude under <b>Explore &rarr; Plugins &rarr; Connectors</b> (yours may say Plugins or Customize instead of Explore). That&rsquo;s how Claude finds your order emails and adds your order-by dates. Everything else works without them.</li>
          </ol>
          <p className="lib-note">No Projects on your plan? Paste the instructions as your first message in a new chat, then say &ldquo;Let&rsquo;s start.&rdquo; and keep using that same chat all season.</p>
          <p className="lib-note">Tip: talk instead of type. Tap the mic and just say it.</p>
        </div>
      </section>

      <section className="kit-section">
        <div className="lib-inner">
          <h2>The Gift Planner instructions</h2>
          <p>Copy all of it and paste it into your Project&rsquo;s Instructions box.</p>
          <CopyBlock text={data.instructions} />
        </div>
      </section>

      <section className="kit-section">
        <div className="lib-inner">
          <h2>What to say to it</h2>
          <table className="kit-table">
            <tbody>
              {SAY.map(([say, does]) => (
                <tr key={say}><td>{say}</td><td>{does}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="kit-section">
        <div className="lib-inner">
          <h2>Good to know</h2>
          <ul className="kit-steps">
            <li>Claude finds prices and shipping dates on store websites. They change, so check the store page before you order.</li>
            <li>Ticks on the dashboard may not be saved the next time you open it. When you tick something, tell Claude what changed (&ldquo;I ordered the boots&rdquo;) and it updates the dashboard for good.</li>
            <li>Use first names or initials for the people on your list.</li>
            <li>Gmail and Calendar are optional. Everything else works without them.</li>
            <li>Claude can&rsquo;t buy anything for you. It gives you the link, and you order.</li>
            <li>Your dashboard lives in your Project. Come back any time this season, and next year it already knows everyone&rsquo;s sizes.</li>
          </ul>
          <p className="lib-note">Questions? Email <a href="mailto:hello@aimoms.ai">hello@aimoms.ai</a>. The ai.moms<span className="tm">&#8482;</span> team 🤍</p>
        </div>
      </section>
    </div>
  );
}
