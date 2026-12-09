/**
 * Gate for /ues-hosts, the Jan 20 UES breakfast dashboard for the hosts (Vanessa Gad and
 * Noga Cohen Harris). One simple shared password Raquel chose ("AI Moms"). We compare a
 * normalized form (lowercase, letters only) so "AI Moms", "aimoms" and "ai.moms" all work.
 * Only a SHA-256 of the normalized password lives in code. Separate cookie from /admin, so
 * the hosts never see the full signups admin.
 */
import 'server-only';
import { createHash } from 'crypto';
import { cookies } from 'next/headers';

export const HOST_COOKIE = 'aimoms_ues_hosts';
const PASSWORD_SHA256 = '8fff9b05abbb605c59b4013f558c1ca7eb785a257a9abe3a7a8c11d52cc36754';

const sha = (s: string) => createHash('sha256').update(s).digest('hex');
export const normalize = (s: string) => s.toLowerCase().replace(/[^a-z]/g, '');
export const passwordMatches = (input: string) => sha(normalize(input)) === PASSWORD_SHA256;
// The cookie value also mixes in a server-only secret, so it can't be worked out from this (public) code.
export const hostToken = () => sha(`ues-hosts:${PASSWORD_SHA256}:${process.env.SUPABASE_SERVICE_ROLE_KEY ?? ''}`);

export async function isHostAuthed(): Promise<boolean> {
  const jar = await cookies();
  return jar.get(HOST_COOKIE)?.value === hostToken();
}
