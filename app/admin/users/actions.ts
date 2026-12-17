'use server';
import { headers } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { loginEmail, requireOwner } from '@/lib/admin';
import { derivePassword, signUpUser } from '@/lib/accounts';
import { sql } from '@/lib/db';

function go(q: string): never { redirect(`/admin/users?${q}`); }
async function origin() { return (await headers()).get('origin') ?? process.env.SITE_URL ?? 'https://my-project-sanaa23.vercel.app'; }
const pwOk = (pw: string, isAdmin: boolean) => (isAdmin ? pw.length >= 8 && pw.length <= 64 : pw.length >= 2 && pw.length <= 64);

export async function createUser(fd: FormData) {
  await requireOwner();
  const username = String(fd.get('username') ?? '').trim().toLowerCase();
  const password = String(fd.get('password') ?? '');
  const name = String(fd.get('name') ?? '').trim().slice(0, 60) || username;
  const role = fd.get('role') === 'owner' ? 'owner' : 'staff';
  const isAdmin = role === 'owner';
  if (!/^[a-z0-9._-]{3,30}$/.test(username)) go('e=name');
  if (!pwOk(password, isAdmin)) go(isAdmin ? 'e=pwadmin' : 'e=pw');
  const email = loginEmail(username);
  const r = await signUpUser(await origin(), email, isAdmin ? password : derivePassword(email, password), name);
  if (!r.ok) go(`e=fail&s=${r.status}&c=${encodeURIComponent(r.code)}`);
  await sql`insert into admins (email, role, display_name, code_login) values (${email}, ${role}, ${name}, ${!isAdmin})
            on conflict (email) do update set role=excluded.role, display_name=excluded.display_name, code_login=excluded.code_login`;
  revalidatePath('/admin/users');
  go('ok=1');
}

export async function resetPassword(email: string, fd: FormData) {
  const me = await requireOwner();
  const pw = String(fd.get('password') ?? '');
  const t = await sql`select role, display_name from admins where lower(email)=lower(${email})`;
  if (!t[0] || email.toLowerCase() === me.email.toLowerCase()) go('e=fail');
  const isAdmin = t[0].role === 'owner';
  if (!pwOk(pw, isAdmin)) go(isAdmin ? 'e=pwadmin' : 'e=pw');
  await sql`delete from neon_auth."user" where lower(email)=lower(${email})`;
  const r = await signUpUser(await origin(), email, isAdmin ? pw : derivePassword(email, pw), t[0].display_name || email.split('@')[0]);
  if (!r.ok) go(`e=fail&s=${r.status}&c=${encodeURIComponent(r.code)}`);
  await sql`update admins set code_login=${!isAdmin} where lower(email)=lower(${email})`;
  await sql`delete from login_attempts where username=${email.toLowerCase()}`;
  revalidatePath('/admin/users');
  go(`reset=${encodeURIComponent(email)}`);
}

export async function unlockUser(email: string) {
  await requireOwner();
  await sql`delete from login_attempts where username=${email.toLowerCase()}`;
  revalidatePath('/admin/users');
}

export async function removeUser(email: string) {
  const me = await requireOwner();
  if (email.toLowerCase() === me.email.toLowerCase()) return;
  await sql`delete from admins where lower(email)=lower(${email})`;
  await sql`delete from neon_auth."user" where lower(email)=lower(${email})`;
  revalidatePath('/admin/users');
}
