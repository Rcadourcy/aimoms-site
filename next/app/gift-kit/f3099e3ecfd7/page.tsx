import type { Metadata } from 'next';
import CopyBlock from '@/components/CopyBlock';
import data from '@/lib/gift-shopper-instructions.json';
import '../../prompt-library.css';
import '../../gift-kit.css';

export const metadata: Metadata = {
  title: 'Your Holiday Gift Kit | ai.moms™',
  description: 'Your ai.moms™ Holiday Gift Kit.',
  robots: { index: false, follow: false },
};

const SAY: [string, string][] = [
  ['“Let’s start.”', 'Interviews you and sets up the list'],
  ['“Find gifts for [name].”', '3 ideas with the store, price, link and order-by date'],
  ['A photo of a wish list or a letter to Santa', 'Turns it into ideas for that kid'],
  ['“Stocking stuffers.” or “8 nights.”', 'A stocking list per kid, or a plan for each night of Hanukkah'],
  ['“I bought the [gift] for [name] at [store], $[price].” (or a receipt photo)', 'Updates the checklist and the budget'],
  ['“Check my orders.”', 'With Gmail connected: finds your order and shipping emails, updates the list and flags what’s late'],
  ['“Add the dates.”', 'Puts order-by dates and wrap night on your calendar, after it asks you'],
  ['“Is it even between the kids?”', 'Compares the number of gifts, the spend and the big gift'],
  ['“What’s left?”', 'Who still needs a gift, and the budget left'],
  ['“Wrap night.”', 'What to wrap, grouped by hiding spot, plus batteries'],
  ['“Family file.”', 'Writes your whole list in one block to add to your Project files, so new chats start ready'],
  ['“Family text.”', 'A message for the grandparents, so nothing doubles up'],
  ['“Returns.”', 'What to return, where, and by when'],
  ['“Thank-yous.”', 'A short note for every gift, in your words'],
];

export default function GiftShopperKitPage() {
  return (
    <div className="page-library">
      <section className="lib-hero">
        <div className="lib-inner">
          <div className="lib-eyebrow">Your Holiday Gift Kit</div>
          <h1>Claude finds the gifts. <span className="kit-underline">You stop carrying the list.</span></h1>
          <p className="lib-note">
            Claude finds the gifts, keeps the list and tells you what to order by when, so the gift list stops living in the back of your head. Set it up once, in about 5 minutes, and use it all season.
          </p>
        </div>
      </section>

      <section className="kit-section">
        <div className="lib-inner">
          <h2>Set it up in 5 minutes</h2>
          <ol className="kit-steps">
            <li><b>Open Claude</b>, on the app or at claude.ai.</li>
            <li><b>Make a Project:</b> tap Projects, then New project, and name it <b>Holiday gifts</b>.</li>
            <li><b>Paste the Gift Kit instructions</b> (below) into the Project&rsquo;s <b>Instructions</b> box and save.</li>
            <li><b>Start a chat in the Project</b> and type <b>&ldquo;Let&rsquo;s start.&rdquo;</b> Claude takes it from there. Make sure web search is on, so it can find real gifts.</li>
            <li><b>Save your Family file:</b> after the interview, say <b>&ldquo;Family file.&rdquo;</b> Add what Claude writes to your Project&rsquo;s files. Do it again whenever the list changes a lot. New chats start from there, and next December you already have everyone&rsquo;s sizes.</li>
            <li><b>Optional:</b> connect <b>Gmail</b> and <b>Google Calendar</b> in Claude&rsquo;s <b>Settings &rarr; Connectors</b> (sign in with Google). That&rsquo;s how Claude finds your order emails and adds your order-by dates. If you don&rsquo;t see connectors on your plan, everything else in this kit still works.</li>
          </ol>
          <p className="lib-note">Tip: talk instead of type. Tap the mic and just say it.</p>
        </div>
      </section>

      <section className="kit-section">
        <div className="lib-inner">
          <h2>The Gift Kit instructions</h2>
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
            <li>Gmail and Calendar are optional. Everything else works without them.</li>
            <li>Use first names or initials for the people on your list.</li>
            <li>Claude only remembers what&rsquo;s in your Project. Keep using the same chat all season, and say &ldquo;Family file&rdquo; whenever the list changes, so a new chat (or next year) starts ready.</li>
            <li>Claude can&rsquo;t buy anything for you. It gives you the link, and you order.</li>
          </ul>
          <p className="lib-note">Questions? Email <a href="mailto:hello@aimoms.ai">hello@aimoms.ai</a>. The ai.moms<span className="tm">&#8482;</span> team 🤍</p>
        </div>
      </section>
    </div>
  );
}
