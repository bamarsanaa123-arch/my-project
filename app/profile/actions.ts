'use server';
import { cookies, headers } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth/server';
import { requireAdmin } from '@/lib/admin';
import { derivePassword, signUpUser } from '@/lib/accounts';
import { sql } from '@/lib/db';

function go(q: string): never { redirect(`/profile?${q}`); }

export async function updateName(fd: FormData) {
  const v = await requireAdmin();
  const name = String(fd.get('name') ?? '').trim().slice(0, 60);
  if (!name) go('e=name');
  await sql`update admins set display_name=${name} where lower(email)=lower(${v.email})`;
  await sql`update posts set author_name=${name} where lower(author_email)=lower(${v.email})`;
  await sql`update post_comments set author_name=${name} where lower(author_email)=lower(${v.email})`;
  await sql`update questions set author_name=${name} where lower(author_email)=lower(${v.email})`;
  await sql`update answers set author_name=${name} where lower(author_email)=lower(${v.email})`;
  revalidatePath('/', 'layout');
  go('ok=name');
}

export async function setMode(fd: FormData) {
  await requireAdmin();
  const m = String(fd.get('mode'));
  (await cookies()).set('bu_mode', m === 'dark' || m === 'auto' ? m : 'light', { path: '/', maxAge: 31536000, sameSite: 'lax' });
  revalidatePath('/', 'layout');
  go('ok=mode');
}

export async function changePassword(fd: FormData) {
  const v = await requireAdmin();
  const cur = String(fd.get('current') ?? '');
  const nw = String(fd.get('next') ?? '');
  const row = await sql`select code_login, role from admins where lower(email)=lower(${v.email})`;
  const code = !!row[0]?.code_login;
  const isAdmin = row[0]?.role === 'owner';
  if (!(isAdmin ? nw.length >= 8 && nw.length <= 64 : nw.length >= 2 && nw.length <= 64)) go(isAdmin ? 'e=pwadmin#pw' : 'e=pw#pw');
  const realCur = code ? derivePassword(v.email, cur) : cur;
  const check = await auth.signIn.email({ email: v.email, password: realCur });
  if (check.error) go('e=cur#pw');
  const origin = (await headers()).get('origin') ?? process.env.SITE_URL ?? 'https://my-project-sanaa23.vercel.app';
  // Энгийн хэрэглэгч үргэлж кодоор, админ үргэлж нууц үгээр нэвтэрнэ (resetPassword-тэй адил)
  const realNew = isAdmin ? nw : derivePassword(v.email, nw);
  await sql`delete from neon_auth."user" where lower(email)=lower(${v.email})`;
  const r = await signUpUser(origin, v.email, realNew, v.name);
  if (!r.ok) {
    await signUpUser(origin, v.email, realCur, v.name);
    await auth.signIn.email({ email: v.email, password: realCur });
    go('e=fail#pw');
  }
  await sql`update admins set code_login=${!isAdmin} where lower(email)=lower(${v.email})`;
  await sql`delete from login_attempts where username=${v.email.toLowerCase()}`;
  await auth.signIn.email({ email: v.email, password: realNew });
  go('ok=pw#pw');
}
