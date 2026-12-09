import type { Metadata } from 'next';
import { isHostAuthed } from '@/lib/host-auth';
import { loadAttendees, nyTime, HOST_SHARE, type Attendee } from '@/lib/ues-jan20';
import './hosts.css';

export const metadata: Metadata = {
  title: 'Jan 20 UES Breakfast · Host dashboard · ai.moms™',
  robots: { index: false, follow: false },
};
export const dynamic = 'force-dynamic';

const usd = (n: number) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

function Login({ error }: { error: boolean }) {
  return (
    <main className="hosts-wrap">
      <div className="hosts-login">
        <p className="hosts-brand"><span className="lc">ai.moms™</span></p>
        <h1>Jan 20 Breakfast</h1>
        <p className="hosts-sub">Host dashboard for Vanessa and Noga</p>
        {error && <p className="hosts-err">That password didn’t match. Try again.</p>}
        <form method="post" action="/api/hosts/login">
          <input type="password" name="password" placeholder="Password" autoComplete="current-password" required autoFocus />
          <button type="submit">Log in</button>
        </form>
      </div>
    </main>
  );
}

function Card({ p, paid }: { p: Attendee; paid: boolean }) {
  return (
    <article className={paid ? 'hosts-card' : 'hosts-card hosts-card-open'}>
      <div className="hosts-card-top">
        <h2>{p.name || 'Name not given'}</h2>
        <span className="hosts-when">{nyTime(p.created)}</span>
      </div>
      {paid && p.bonus && <p className="hosts-bonus">Free 30-min private session · registered by Dec 31</p>}
      {!paid && <p className="hosts-open">Started registration · didn’t complete checkout</p>}
      <p className="hosts-contact">{p.email}{p.phone ? ` · ${p.phone}` : ''}</p>
      <dl>
        <dt>She is a</dt><dd>{p.who || '—'}</dd>
        <dt>AI level</dt><dd>{p.level || '—'}</dd>
        <dt>Tools she uses</dt><dd>{p.tools || '—'}</dd>
        <dt>Hoping to learn</dt><dd>{p.hope || '—'}</dd>
        <dt>Wants off her plate</dt><dd>{p.pain || '—'}</dd>
      </dl>
    </article>
  );
}

export default async function HostsPage({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const { e } = await searchParams;
  if (!(await isHostAuthed())) return <Login error={e === '1'} />;

  let started: Attendee[] = [];
  let paid: Attendee[] = [];
  let failed = false;
  try {
    ({ started, paid } = await loadAttendees());
  } catch {
    failed = true;
  }
  const paidIds = new Set(paid.map((p) => p.email || p.id));
  const notPaid = started.filter((p) => !paidIds.has(p.email || p.id));
  const total = paid.reduce((sum, p) => sum + p.amount, 0);

  return (
    <main className="hosts-wrap">
      <meta httpEquiv="refresh" content="60" />
      <header className="hosts-head">
        <div>
          <p className="hosts-brand"><span className="lc">ai.moms™</span> · Upper East Side breakfast</p>
          <h1>Wed, Jan 20, 2027</h1>
          <p className="hosts-sub">Hosted by Vanessa Gad and Noga Cohen Harris · updates every minute</p>
        </div>
        <form method="post" action="/api/hosts/logout"><button className="hosts-ghost">Log out</button></form>
      </header>

      {failed && <p className="hosts-err">We couldn’t load the list just now. Refresh in a minute.</p>}

      <section className="hosts-explain">
        <h2>How registration works</h2>
        <p>Signing up takes two steps. First, a mom fills out the registration form on our event page. Then she goes to Stripe to pay for her seat.</p>
        <p><b>Started registration</b> counts everyone who filled out the form. <b>Paid</b> counts everyone who finished checkout, and only paid moms are counted in sales.</p>
        <p>Some moms start registration but don’t complete the checkout process. This happens often, and most come back to finish on their own. If someone still hasn’t completed checkout after a few days, she’s a good person to follow up with. 🤍</p>
      </section>

      <section className="hosts-stats hosts-stats-4">
        <div><b>{started.length}</b><span>started registration</span></div>
        <div><b>{paid.length}</b><span>paid</span></div>
        <div className="hosts-stat-light"><b>{usd(total)}</b><span>total sales</span></div>
        <div className="hosts-stat-light"><b>{usd(total * HOST_SHARE)}</b><span>estimated 45% host share</span></div>
      </section>
      <p className="hosts-note">Your share is 45% of profit, not of total sales. This estimate is 45% of total sales before costs, so the final number will be lower once event costs come out. Moms who paid and registered by Dec 31 get a free 30-minute private session.</p>

      <h2 className="hosts-h2">Paid ({paid.length})</h2>
      {paid.length === 0 && !failed && <p className="hosts-empty">No payments yet.</p>}
      <section className="hosts-cards">{paid.map((p) => <Card key={p.id} p={p} paid />)}</section>

      <h2 className="hosts-h2">Started registration, didn’t complete checkout ({notPaid.length})</h2>
      {notPaid.length === 0 && !failed && <p className="hosts-empty">Everyone who started registration has completed checkout.</p>}
      <section className="hosts-cards">{notPaid.map((p) => <Card key={p.id} p={p} paid={false} />)}</section>

      <p className="hosts-foot">Times are New York time.</p>
    </main>
  );
}
