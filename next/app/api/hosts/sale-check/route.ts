import { NextResponse } from 'next/server';
import { runSaleAlerts } from '@/lib/ues-jan20';

export const dynamic = 'force-dynamic';

/** Called by the Jan 20 thank-you page (right after a payment) and the host dashboard. Safe to call any time. */
async function handle() {
  try {
    return NextResponse.json({ ok: true, ...(await runSaleAlerts()) });
  } catch (err) {
    console.error('[ues-jan20] sale alert failed', err);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
export const GET = handle;
export const POST = handle;
