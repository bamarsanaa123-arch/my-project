'use server';
import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { loginEmail, requireOwner } from '@/lib/admin';
import { sql } from '@/lib/db';

export async function createUser(fd: FormData) {
  await requireOwner();
  const username = String(fd.get('username') ?? '').trim().toLowerCase();
  const password = String(fd.get('password') ?? '');
  const name = String(fd.get('name') ?? '').trim().slice(0, 60) || username;
  const role = fd.get('role') === 'owner' ? 'owner' : 'staff';
  if (!/^[a-z0-9._-]{3,30}$/.test(username)) redirect('/admin/users?e=name');
  if (password.length < 8) redirect('/admin/users?e=pw');
  const h = await headers();
  const origin = h.get('origin') ?? process.env.SITE_URL ?? 'https://my-project-sanaa23.vercel.app';
  const r = await fetch(`${process.env.NEON_AUTH_BASE_URL}/sign-up/email`, {
    method: 'POST', headers: { 'content-type': 'application/json', origin },
    body: JSON.stringify({ email: loginEmail(username), password, name }),
  });
  if (!r.ok) {
    let code = 'UNKNOWN';
    try { const j = await r.json(); code = String(j?.code ?? j?.error?.code ?? j?.message ?? 'UNKNOWN').replace(/[^A-Za-z0-9_ ]/g, '').slice(0, 50); } catch {}
    console.error('sign-up failed', r.status, code, 'origin', origin);
    redirect(`/admin/users?e=fail&s=${r.status}&c=${encodeURIComponent(code)}`);
  }
  await sql`insert into admins (email, role, display_name) values (${loginEmail(username)}, ${role}, ${name})
            on conflict (email) do update set role=excluded.role, display_name=excluded.display_name`;
  revalidatePath('/admin/users');
  redirect('/admin/users?ok=1');
}
export async function removeUser(email: string) {
  const me = await requireOwner();
  await sql`delete from admins where lower(email)=lower(${email}) and lower(email)<>lower(${me.email})`;
  revalidatePath('/admin/users');
}
