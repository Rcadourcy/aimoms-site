import type { Metadata } from 'next';
import { isHostAuthed } from '@/lib/host-auth';
import { createServiceClient } from '@/lib/supabase/server';
import './hosts.css';

export const metadata: Metadata = {
  title: 'Jan 20 UES Breakfast · Host dashboard · ai.moms™',
  robots: { index: false, follow: false },
};
export const dynamic = 'force-dynamic';

/** The Jan 20 Stripe Payment Link (metadata event=ues-jan20). Read only, never changed. */
const PAYMENT_LINK = 'plink_1Uiz0RQla4s4LgSSaGOjiZnj';
const SEATS = 45;
const TZ = 'America/New_York';

type Reg = { id: string; created_at: string; email: string | null; name: string | null; data: Record<string, unknown> };
type Sale = { id: string; created: number; email: string; name: string };
type Row = { key: string; name: string; email: string; registered?: string; paid?: string; who: string; level: string };

const when = (d: string | number) =>
  new Date(typeof d === 'number' ? d * 1000 : d).toLocaleString('en-US', {
    timeZone: TZ, month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
  });
const str = (v: unknown) => (Array.isArray(v) ? v.join(', ') : v == null ? '' : String(v));
const WHO: Record<string, string> = { home: 'Mom at home', work: 'Mom at work', biz: 'Mompreneur' };

async function loadRegistrations(): Promise<Reg[]> {
  const { data, error } = await createServiceClient()
    .from('submissions')
    .select('id, created_at, email, name, data')
    .eq('form_name', 'experience-signup')
    .ilike('data->>event', '%Jan 20, 2027%')
    .order('created_at', { ascending: false })
    .limit(2000);
  if (error) throw new Error(error.message);
  return (data ?? []) as Reg[];
}

async function loadSales(): Promise<Sale[]> {
  const out: Sale[] = [];
  let after = '';
  for (let page = 0; page < 10; page++) {
    const res = await fetch(
      `https://api.stripe.com/v1/checkout/sessions?payment_link=${PAYMENT_LINK}&status=complete&limit=100${after}`,
      { headers: { Authorization: `Bearer ${process.env.STRIPE_READ_KEY}` }, cache: 'no-store' },
    );
    if (!res.ok) throw new Error(`Stripe ${res.status}`);
    const list = await res.json();
    for (const s of list.data) {
      if (s.payment_status !== 'paid' && s.payment_status !== 'no_payment_required') continue;
      out.push({
        id: s.id,
        created: s.created,
        email: (s.customer_details?.email ?? '').toLowerCase(),
        name: s.customer_details?.individual_name ?? s.customer_details?.name ?? '',
      });
    }
    if (!list.has_more) break;
    after = `&starting_after=${list.data[list.data.length - 1].id}`;
  }
  return out;
}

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

  const [regsR, salesR] = await Promise.allSettled([loadRegistrations(), loadSales()]);
  const regs = regsR.status === 'fulfilled' ? regsR.value : [];
  const sales = salesR.status === 'fulfilled' ? salesR.value : [];
  const problems = [
    regsR.status === 'rejected' && 'registrations',
    salesR.status === 'rejected' && 'sales',
  ].filter(Boolean);

  // One row per person: keyed by email, so a registration and its payment show together.
  const rows = new Map<string, Row>();
  for (const r of [...regs].reverse()) {
    const d = r.data ?? {};
    const email = str(d.email ?? r.email).toLowerCase();
    const name = [str(d.first_name ?? d.fn), str(d.last_name ?? d.ln)].join(' ').trim() || str(r.name);
    const key = email || r.id;
    rows.set(key, {
      key, name, email, registered: r.created_at,
      who: str(d.who).split(', ').map((w) => WHO[w] ?? w).filter(Boolean).join(', '),
      level: str(d.lvl),
    });
  }
  for (const s of [...sales].sort((a, b) => a.created - b.created)) {
    const key = s.email || s.id;
    const row = rows.get(key) ?? { key, name: s.name, email: s.email, who: '', level: '' };
    row.paid = new Date(s.created * 1000).toISOString();
    if (!row.name) row.name = s.name;
    rows.set(key, row);
  }
  const list = [...rows.values()].sort((a, b) =>
    (b.paid ?? b.registered ?? '').localeCompare(a.paid ?? a.registered ?? ''),
  );
  const paidCount = sales.length;
  const unpaid = list.filter((r) => !r.paid).length;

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

      {problems.length > 0 && (
        <p className="hosts-err">We couldn’t load the {problems.join(' and ')} just now. Refresh in a minute.</p>
      )}

      <section className="hosts-stats">
        <div><b>{paidCount}</b><span>seats sold</span></div>
        <div><b>{Math.max(SEATS - paidCount, 0)}</b><span>of {SEATS} seats left</span></div>
        <div><b>{regs.length}</b><span>registrations</span></div>
        <div><b>{unpaid}</b><span>registered, not paid yet</span></div>
      </section>

      <section className="hosts-table">
        <div className="hosts-row hosts-th">
          <span>Name</span><span>Email</span><span>Registered</span><span>Paid</span><span>She is a…</span>
        </div>
        {list.length === 0 && <p className="hosts-empty">No registrations yet. They’ll show up here the minute someone signs up.</p>}
        {list.map((r) => (
          <div className="hosts-row" key={r.key}>
            <span className="hosts-name">{r.name || '—'}</span>
            <span className="hosts-email">{r.email || '—'}</span>
            <span>{r.registered ? when(r.registered) : '—'}</span>
            <span>{r.paid ? <em className="hosts-paid">Paid · {when(r.paid)}</em> : <em className="hosts-pending">Not yet</em>}</span>
            <span className="hosts-who">{r.who || '—'}</span>
          </div>
        ))}
      </section>
      <p className="hosts-foot">Sales come straight from Stripe. Registrations come from aimoms.ai/aimomsues. Times are New York time.</p>
    </main>
  );
}
