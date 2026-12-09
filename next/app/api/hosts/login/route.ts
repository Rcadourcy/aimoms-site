import { NextRequest, NextResponse } from 'next/server';
import { HOST_COOKIE, hostToken, passwordMatches } from '@/lib/host-auth';

export async function POST(req: NextRequest) {
  let provided = '';
  try {
    provided = String((await req.formData()).get('password') ?? '');
  } catch {}
  if (!passwordMatches(provided)) {
    return NextResponse.redirect(new URL('/ues-hosts?e=1', req.url), { status: 303 });
  }
  const res = NextResponse.redirect(new URL('/ues-hosts', req.url), { status: 303 });
  res.cookies.set(HOST_COOKIE, hostToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30, // 30 days, so the hosts stay logged in on their phones
  });
  return res;
}
