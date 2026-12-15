import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth/server';
import { sql } from '@/lib/db';

export const loginEmail = (name: string) => {
  const n = name.trim().toLowerCase();
  return n.includes('@') ? n : `${n}@hosiin-tsom.app`;
};
export async function roleOf(email?: string | null): Promise<'owner' | 'staff' | null> {
  if (!email) return null;
  const r = await sql`select role from admins where lower(email)=lower(${email})`;
  return r[0] ? (r[0].role === 'staff' ? 'staff' : 'owner') : null;
}
export async function currentAdmin() {
  const { data } = await auth.getSession();
  const email = data?.user?.email;
  return (await roleOf(email)) ? email! : null;
}
export async function requireAdmin() {
  const { data } = await auth.getSession();
  const email = data?.user?.email;
  const role = await roleOf(email);
  if (!role) redirect('/auth/sign-in');
  return { email: email!, role };
}
export async function requireOwner() {
  const a = await requireAdmin();
  if (a.role !== 'owner') redirect('/admin');
  return a;
}
