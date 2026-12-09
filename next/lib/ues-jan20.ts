/**
 * Jan 20, 2027 UES breakfast (hosts Vanessa Gad + Noga Cohen Harris).
 * Registrations come from the site database; paid status from Stripe or the paid marks. Each buyer is
 * matched to her registration form answers by email. Raquel's own test sign-ups are hidden.
 */
import 'server-only';
import { createServiceClient } from '@/lib/supabase/server';

export const PAYMENT_LINK = 'plink_1Uiz0RQla4s4LgSSaGOjiZnj';
const HIDDEN_EMAILS = new Set(['raquel@aimoms.ai', 'raquelcadourcy@gmail.com']);
const HIDDEN_NAMES = new Set(['raquel cadourcy']);
const WHO: Record<string, string> = { home: 'Mom at home', work: 'Mom at work', biz: 'Mompreneur' };
const TOOLS: Record<string, string> = { chatgpt: 'ChatGPT', claude: 'Claude', copilot: 'Copilot', gemini: 'Gemini' };

export type Attendee = {
  id: string; created: number; name: string; email: string; phone: string;
  who: string; level: string; tools: string; hope: string; pain: string;
  amount: number; // dollars paid: from Stripe when the key is set, else the $265 ticket price
  bonus: boolean; // registered by Dec 31, 2026 (NY time): gets a free 30-minute private session
};
export const TICKET_PRICE = 265;
export const HOST_SHARE = 0.45; // of profit, not gross sales
const BONUS_END = Date.parse('2027-01-01T00:00:00-05:00') / 1000;

const str = (v: unknown) => (Array.isArray(v) ? v.filter(Boolean).join(', ') : v == null ? '' : String(v).trim());
const list = (v: unknown, map: Record<string, string>) =>
  (Array.isArray(v) ? v : str(v) ? [str(v)] : []).map((x) => map[String(x)] ?? String(x)).filter(Boolean).join(', ');
const hidden = (email: string, name: string) =>
  HIDDEN_EMAILS.has(email.toLowerCase()) || HIDDEN_NAMES.has(name.toLowerCase().trim());

async function loadSales() {
  const out: { id: string; created: number; email: string; name: string; phone: string; amount: number }[] = [];
  let after = '';
  for (let page = 0; page < 10; page++) {
    const res = await fetch(
      `https://api.stripe.com/v1/checkout/sessions?payment_link=${PAYMENT_LINK}&status=complete&limit=100${after}`,
      { headers: { Authorization: `Bearer ${process.env.STRIPE_READ_KEY}` }, cache: 'no-store' },
    );
    if (!res.ok) throw new Error(`Stripe ${res.status}`);
    const page_ = await res.json();
    for (const s of page_.data) {
      if (s.payment_status !== 'paid' && s.payment_status !== 'no_payment_required') continue;
      const d = s.customer_details ?? {};
      out.push({ id: s.id, created: s.created, email: str(d.email).toLowerCase(), name: str(d.individual_name ?? d.name), phone: str(d.phone), amount: (s.amount_total ?? 0) / 100 });
    }
    if (!page_.has_more) break;
    after = `&starting_after=${page_.data[page_.data.length - 1].id}`;
  }
  return out;
}

async function loadRegistrations() {
  const { data, error } = await createServiceClient()
    .from('submissions')
    .select('created_at, email, data')
    .eq('form_name', 'experience-signup')
    .ilike('data->>event', '%Jan 20, 2027%')
    .order('created_at', { ascending: true })
    .limit(2000);
  if (error) throw new Error(error.message);
  return (data ?? []) as { created_at: string; email: string | null; data: Record<string, unknown> }[];
}

const key = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();

function fromForm(d: Record<string, unknown>, created: number, id: string, fallback?: { name: string; email: string; phone: string }): Attendee {
  const formName = `${str(d.first_name ?? d.fn)} ${str(d.last_name ?? d.ln)}`.trim();
  return {
    id, created,
    name: formName || fallback?.name || '', email: str(d.email ?? d.em).toLowerCase() || fallback?.email || '',
    phone: str(d.ph) || fallback?.phone || '',
    who: list(d.who, WHO), level: str(d.lvl), tools: list(d.tools, TOOLS),
    hope: str(d.hope_to_learn), pain: str(d.pain_point),
    amount: TICKET_PRICE,
    bonus: str(d.bonus_1on1).toLowerCase().startsWith('yes') || created < BONUS_END,
  };
}

async function loadPaidEmails(): Promise<Set<string>> {
  const { data, error } = await createServiceClient()
    .from('submissions').select('email, data').eq('form_name', 'ues-jan20-paid').limit(5000);
  if (error) throw new Error(error.message);
  return new Set((data ?? []).map((r) => str(r.email ?? (r.data as Record<string, unknown>)?.email).toLowerCase()).filter(Boolean));
}

/**
 * started: everyone who filled out the registration form (one card per person).
 * paid: everyone who finished paying on Stripe. With the Stripe read key this comes straight
 * from Stripe; without it, from the paid marks the thank-you page and Raquel's Stripe check
 * save (form ues-jan20-paid).
 */
export async function loadAttendees(): Promise<{ started: Attendee[]; paid: Attendee[] }> {
  const regs = await loadRegistrations();
  const people = new Map<string, Attendee>();
  for (const r of regs) {
    const d = r.data ?? {};
    const a = fromForm(d, Math.floor(new Date(r.created_at).getTime() / 1000), r.created_at, { name: '', email: str(r.email).toLowerCase(), phone: '' });
    if (hidden(a.email, a.name)) continue;
    people.set(a.email || key(a.name) || r.created_at, a);
  }
  const started = [...people.values()].sort((a, b) => b.created - a.created);
  const byName = new Map(started.map((a) => [key(a.name), a]));

  let sales: Awaited<ReturnType<typeof loadSales>> | null = null;
  if (process.env.STRIPE_READ_KEY) sales = await loadSales().catch(() => null);
  if (sales) {
    const paid = sales
      .filter((s) => !hidden(s.email, s.name))
      .map((s) => {
        const a = people.get(s.email) ?? byName.get(key(s.name));
        return a
          ? { ...a, id: s.id, name: s.name || a.name, phone: a.phone || s.phone, amount: s.amount }
          : { id: s.id, created: s.created, name: s.name, email: s.email, phone: s.phone, who: '', level: '', tools: '', hope: '', pain: '', amount: s.amount, bonus: s.created < BONUS_END };
      })
      .sort((a, b) => b.created - a.created);
    return { started, paid };
  }
  const marks = await loadPaidEmails().catch(() => new Set<string>());
  return { started, paid: started.filter((a) => a.email && marks.has(a.email)) };
}

export const nyTime = (unix: number) =>
  new Date(unix * 1000).toLocaleString('en-US', { timeZone: 'America/New_York', weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
