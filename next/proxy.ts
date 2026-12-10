/**
 * Password gate for the private partner deck at /themomproject-deck (ai.moms™ × The Mom Project,
 * Lived Intelligence). Same pattern as The Grove deck: one shared password, "themomproject".
 * Only a SHA-256 of the normalized password (lowercase, letters only) lives in this public code,
 * and the cookie mixes in a server-only secret so it can't be forged.
 */
import { NextRequest, NextResponse } from 'next/server';

const COOKIE = 'aimoms_tmp_deck';
const PASSWORD_SHA256 = '152c8adddee4d2c4ec33671f831bf37d4171f7ab46883276e45eb207445d8dcc';
const DECK_PATH = '/themomproject-deck';

async function sha(s: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
}
const normalize = (s: string) => s.toLowerCase().replace(/[^a-z]/g, '');
const token = () => sha(`tmp-deck:${PASSWORD_SHA256}:${process.env.SUPABASE_SERVICE_ROLE_KEY ?? ''}`);

function loginPage(error: boolean) {
  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow">
<title>ai.moms™ × The Mom Project</title>
<style>
body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#060D26;color:#fff;font-family:Outfit,'Be Vietnam Pro',system-ui,sans-serif}
.box{width:min(380px,88vw);text-align:center}
.k{font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:#FF63D8;margin-bottom:10px}
.k span{text-transform:none}
h1{font-size:28px;margin:0 0 6px}
p{opacity:.85;margin:0 0 22px;font-size:15px}
input{width:100%;box-sizing:border-box;padding:14px 16px;border-radius:10px;border:1px solid #fff;background:#fff;color:#060D26;font-size:16px;margin-bottom:12px}
button{width:100%;padding:14px;border:0;border-radius:10px;background:#FF63D8;color:#060D26;font-weight:700;font-size:16px;cursor:pointer}
.e{color:#FF63D8;font-size:14px;margin-bottom:12px}
</style></head><body><form class="box" method="POST" action="${DECK_PATH}">
<div class="k"><span>ai.moms™</span> × The Mom Project</div>
<h1>Lived Intelligence</h1><p>Enter the password to view the workshop deck.</p>
${error ? '<div class="e">That password didn’t work. Try again.</div>' : ''}
<input type="password" name="password" placeholder="Password" autofocus required>
<button type="submit">View the deck</button></form></body></html>`;
  return new NextResponse(html, {
    status: error ? 401 : 200,
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' },
  });
}

export async function proxy(req: NextRequest) {
  const authed = req.cookies.get(COOKIE)?.value === (await token());

  if (req.method === 'POST') {
    let provided = '';
    try {
      provided = String((await req.formData()).get('password') ?? '');
    } catch {}
    if ((await sha(normalize(provided))) !== PASSWORD_SHA256) return loginPage(true);
    const res = NextResponse.redirect(new URL(DECK_PATH, req.url), { status: 303 });
    res.cookies.set(COOKIE, await token(), {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 30,
    });
    return res;
  }

  if (!authed) return loginPage(false);
  const res = NextResponse.next();
  res.headers.set('cache-control', 'private, no-store');
  return res;
}

export const config = {
  matcher: ['/themomproject-deck', '/themomproject-deck.html'],
};
