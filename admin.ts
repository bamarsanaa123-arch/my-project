import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth/server';
import { sql } from '@/lib/db';

export async function isAdminEmail(email?: string | null) {
  if (!email) return false;
  const r = await sql`select 1 from admins where lower(email)=lower(${email})`;
  return r.length > 0;
}
export async function currentAdmin() {
  const { data } = await auth.getSession();
  const email = data?.user?.email;
  return (await isAdminEmail(email)) ? email! : null;
}
export async function requireAdmin() {
  const email = await currentAdmin();
  if (!email) redirect('/auth/sign-in');
  return email;
}
