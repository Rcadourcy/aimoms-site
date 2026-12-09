import { NextRequest, NextResponse } from 'next/server';
import { HOST_COOKIE } from '@/lib/host-auth';

export async function POST(req: NextRequest) {
  const res = NextResponse.redirect(new URL('/ues-hosts', req.url), { status: 303 });
  res.cookies.delete(HOST_COOKIE);
  return res;
}
