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

export default async function HostsPage({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const { e } = await searchParams;
  if (!(await isHostAuthed())) return <Login error={e === '1'} />;

  let people: Attendee[] = [];
  let failed = false;
  try {
    people = await loadAttendees();
  } catch {
    failed = true;
  }

  const total = people.reduce((sum, p) => sum + p.amount, 0);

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

      <section className="hosts-money">
        <div><b>{usd(total)}</b><span>total sales</span></div>
        <div><b>{usd(total * HOST_SHARE)}</b><span>estimated 45% host share</span></div>
        <p>Your share is 45% of profit, not of total sales. This estimate is 45% of total sales before costs, so the final number will be lower once event costs come out.</p>
      </section>

      <section className="hosts-stats">
        <div><b>{people.length}</b><span>registered and paid</span></div>
        <div><b>{people.filter((p) => p.bonus).length}</b><span>get a free 30-min private session</span></div>
      </section>

      {people.length === 0 && !failed && (
        <p className="hosts-empty">No one yet. Every mom who registers and pays shows up here.</p>
      )}
      <section className="hosts-cards">
        {people.map((p) => (
          <article className="hosts-card" key={p.id}>
            <div className="hosts-card-top">
              <h2>{p.name || 'Name not given'}</h2>
              <span className="hosts-when">{nyTime(p.created)}</span>
            </div>
            {p.bonus && <p className="hosts-bonus">Free 30-min private session · registered by Dec 31</p>}
            <p className="hosts-contact">{p.email}{p.phone ? ` · ${p.phone}` : ''}</p>
            <dl>
              <dt>She is a</dt><dd>{p.who || '—'}</dd>
              <dt>AI level</dt><dd>{p.level || '—'}</dd>
              <dt>Tools she uses</dt><dd>{p.tools || '—'}</dd>
              <dt>Hoping to learn</dt><dd>{p.hope || '—'}</dd>
              <dt>Wants off her plate</dt><dd>{p.pain || '—'}</dd>
            </dl>
          </article>
        ))}
      </section>
      <p className="hosts-foot">Everyone here has registered and paid. Anyone who registered by Dec 31 gets a free 30-minute private session. Times are New York time.</p>
    </main>
  );
}
