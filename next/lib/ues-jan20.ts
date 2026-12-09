/**
 * Jan 20, 2027 UES breakfast (hosts Vanessa Gad + Noga Cohen Harris).
 * Buyers come from the Jan 20 Stripe Payment Link (read only, never changed); each buyer is
 * matched to her registration form answers by email. Raquel's own test sign-ups are hidden.
 */
import 'server-only';
import { createServiceClient } from '@/lib/supabase/server';

export const PAYMENT_LINK = 'plink_1Uiz0RQla4s4LgSSaGOjiZnj';
export const SEATS = 45;
const HIDDEN_EMAILS = new Set(['raquel@aimoms.ai', 'raquelcadourcy@gmail.com']);
const HIDDEN_NAMES = new Set(['raquel cadourcy']);
const WHO: Record<string, string> = { home: 'Mom at home', work: 'Mom at work', biz: 'Mompreneur' };
const TOOLS: Record<string, string> = { chatgpt: 'ChatGPT', claude: 'Claude', copilot: 'Copilot', gemini: 'Gemini' };

export type Attendee = {
  id: string; created: number; name: string; email: string; phone: string;
  who: string; level: string; tools: string; hope: string; pain: string;
};

const str = (v: unknown) => (Array.isArray(v) ? v.filter(Boolean).join(', ') : v == null ? '' : String(v).trim());
const list = (v: unknown, map: Record<string, string>) =>
  (Array.isArray(v) ? v : str(v) ? [str(v)] : []).map((x) => map[String(x)] ?? String(x)).filter(Boolean).join(', ');
const hidden = (email: string, name: string) =>
  HIDDEN_EMAILS.has(email.toLowerCase()) || HIDDEN_NAMES.has(name.toLowerCase().trim());

async function loadSales() {
  const out: { id: string; created: number; email: string; name: string; phone: string }[] = [];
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
      out.push({ id: s.id, created: s.created, email: str(d.email).toLowerCase(), name: str(d.individual_name ?? d.name), phone: str(d.phone) });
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

/** Everyone who registered and paid, newest first. */
export async function loadAttendees(): Promise<Attendee[]> {
  const [sales, regs] = await Promise.all([loadSales(), loadRegistrations().catch(() => [])]);
  const byEmail = new Map<string, Record<string, unknown>>();
  const byName = new Map<string, Record<string, unknown>>();
  for (const r of regs) {
    const d = r.data ?? {};
    const email = str(d.email ?? d.em ?? r.email).toLowerCase();
    const name = `${str(d.first_name ?? d.fn)} ${str(d.last_name ?? d.ln)}`.toLowerCase().replace(/\s+/g, ' ').trim();
    if (email) byEmail.set(email, d); // latest registration wins
    if (name) byName.set(name, d);
  }
  return sales
    .filter((s) => !hidden(s.email, s.name))
    .map((s) => {
      const d = byEmail.get(s.email) ?? byName.get(s.name.toLowerCase().replace(/\s+/g, ' ').trim()) ?? {};
      const formName = `${str(d.first_name ?? d.fn)} ${str(d.last_name ?? d.ln)}`.trim();
      return {
        id: s.id, created: s.created,
        name: s.name || formName, email: s.email || str(d.email), phone: str(d.ph) || s.phone,
        who: list(d.who, WHO), level: str(d.lvl), tools: list(d.tools, TOOLS),
        hope: str(d.hope_to_learn), pain: str(d.pain_point),
      };
    })
    .sort((a, b) => b.created - a.created);
}

export const nyTime = (unix: number) =>
  new Date(unix * 1000).toLocaleString('en-US', { timeZone: 'America/New_York', weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
