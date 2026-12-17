import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth/server';
import { sql } from '@/lib/db';

export const loginEmail = (name: string) => {
  const n = name.trim().toLowerCase();
  return n.includes('@') ? n : `${n}@hosiin-tsom.app`;
};
export type Viewer = { email: string; role: 'owner' | 'staff'; name: string; avatar: string | null; pid: string };

export async function getViewer(): Promise<Viewer | null> {
  const { data } = await auth.getSession();
  const email = data?.user?.email;
  if (!email) return null;
  const r = await sql`select role, display_name, avatar_key, public_id from admins where lower(email)=lower(${email})`;
  if (!r[0]) return null;
  return {
    email,
    role: r[0].role === 'staff' ? 'staff' : 'owner',
    avatar: r[0].avatar_key ?? null,
    pid: String(r[0].public_id),
    name: r[0].display_name || data?.user?.name || email.replace('@hosiin-tsom.app', ''),
  };
}
export async function currentAdmin() { return (await getViewer())?.email ?? null; }
export async function requireAdmin() {
  const v = await getViewer();
  if (!v) redirect('/auth/sign-in');
  return v;
}
export async function requireOwner() {
  const v = await requireAdmin();
  if (v.role !== 'owner') redirect('/');
  return v;
}
