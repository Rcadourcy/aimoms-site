/**
 * Jan 20, 2027 UES breakfast (hosts Vanessa Gad + Noga Cohen Harris).
 * Buyers come from the Jan 20 Stripe Payment Link (read only, never changed); each buyer is
 * matched to her registration form answers by email. Raquel's own test sign-ups are hidden.
 */
import 'server-only';
import { createServiceClient } from '@/lib/supabase/server';

export const PAYMENT_LINK = 'plink_1Uiz0RQla4s4LgSSaGOjiZnj';
export const SEATS = 45;
export const ALERT_TO = 'toimoinow@gmail.com';
const ALERT_LEDGER = 'ues-jan20-sale-alert';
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

const esc = (s: string) => s.replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c]!);
export const nyTime = (unix: number) =>
  new Date(unix * 1000).toLocaleString('en-US', { timeZone: 'America/New_York', weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

async function sendAlert(a: Attendee, total: number) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  if (!apiKey || !from) throw new Error('Resend env missing');
  const row = (k: string, v: string) =>
    `<tr><td style="padding:6px 16px 6px 0;font-weight:700;vertical-align:top;white-space:nowrap">${k}</td><td style="padding:6px 0">${esc(v || '—')}</td></tr>`;
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#060D26;line-height:1.5">
<p style="font-size:18px;font-weight:700;margin:0 0 4px">New registration for the Jan 20 breakfast 🤍</p>
<p style="margin:0 0 16px">${esc(a.name || 'Someone')} just registered and paid. That makes <b>${total}</b> registered and paid, with ${Math.max(SEATS - total, 0)} of ${SEATS} seats left.</p>
<table style="border-collapse:collapse">${row('Name', a.name)}${row('Email', a.email)}${row('Mobile', a.phone)}${row('Registered', nyTime(a.created))}${row('She is a', a.who)}${row('AI level', a.level)}${row('Tools she uses', a.tools)}${row('Hoping to learn', a.hope)}${row('Wants off her plate', a.pain)}</table>
<p style="margin:20px 0 0">See everyone: <a href="https://aimoms.ai/ues-hosts" style="color:#060D26;font-weight:700">aimoms.ai/ues-hosts</a></p>
<p style="margin:16px 0 0;color:#565663;font-size:13px">ai.moms™ · Wed, Jan 20, 2027 · Upper East Side</p></div>`;
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: `ai.moms™ <${from}>`,
      to: [ALERT_TO],
      subject: `New Jan 20 registration: ${a.name || 'a new mom'} (${total} so far)`,
      html,
    }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}`);
}

/**
 * Emails ALERT_TO once per new Jan 20 sale. Sent sales are logged in Supabase (form_name
 * ues-jan20-sale-alert) so nobody is emailed twice. The very first run only logs the sales
 * that already existed (Dec 9, 2026), so alerts start with the next sale.
 */
export async function runSaleAlerts(): Promise<{ sent: number; seeded: number }> {
  const supabase = createServiceClient();
  const { data: done, error } = await supabase.from('submissions').select('data').eq('form_name', ALERT_LEDGER).limit(5000);
  if (error) throw new Error(error.message);
  const sentIds = new Set((done ?? []).map((r) => str((r.data as Record<string, unknown>)?.session_id)));
  const attendees = await loadAttendees();
  const fresh = attendees.filter((a) => !sentIds.has(a.id)).sort((a, b) => a.created - b.created);
  if (!fresh.length) return { sent: 0, seeded: 0 };
  const seeding = sentIds.size === 0;
  let sent = 0;
  for (const a of fresh) {
    // Log first, so two checks running at once can't both send.
    const { error: insErr } = await supabase.from('submissions').insert({
      form_name: ALERT_LEDGER, email: null, name: a.name,
      data: { session_id: a.id, seeded: seeding ? 'yes' : 'no' },
    });
    if (insErr) throw new Error(insErr.message);
    if (seeding) continue;
    const total = attendees.filter((x) => x.created <= a.created).length;
    await sendAlert(a, total);
    sent++;
  }
  return { sent, seeded: seeding ? fresh.length : 0 };
}
