'use server';
import { randomInt } from 'crypto';
import { headers } from 'next/headers';
import { loginEmail } from '@/lib/admin';
import { derivePassword, signUpUser } from '@/lib/accounts';
import { sql } from '@/lib/db';

export type State = { username: string; step: 'name' | 'code' | 'done'; error?: string };

export async function requestCode(_: State, fd: FormData): Promise<State> {
  const username = String(fd.get('username') ?? '').trim();
  const email = loginEmail(username);
  // Хугацаа дуусаагүй код байвал дахин үүсгэхгүй (оролдлогын тоог тэглэхээс сэргийлнэ)
  await sql`insert into password_resets (username, code, expires_at)
    select lower(email), ${String(randomInt(0, 100_000_000)).padStart(8, '0')}, now() + interval '15 minutes' from admins where lower(email)=${email}
    on conflict (username) do update set code=excluded.code, expires_at=excluded.expires_at, tries=0
    where password_resets.expires_at < now()`;
  // Нэр бүртгэлтэй эсэхийг задруулахгүй
  return { username, step: 'code' };
}

export async function confirmCode(_: State, fd: FormData): Promise<State> {
  const username = String(fd.get('username') ?? '');
  const email = loginEmail(username);
  const code = String(fd.get('code') ?? '').replace(/\D/g, '');
  const pw = String(fd.get('password') ?? '');
  const fail = (error: string): State => ({ username, step: 'code', error });
  const t = await sql`select role, display_name from admins where lower(email)=${email}`;
  const isAdmin = t[0]?.role === 'owner';
  if (t[0] && (pw.length < (isAdmin ? 8 : 2) || pw.length > 64)) return fail(isAdmin ? 'Нууц үг 8-аас дээш тэмдэгттэй байна.' : 'Код 2-64 тэмдэгттэй байна.');
  const r = await sql`update password_resets set tries=tries+1 where username=${email} and expires_at > now() and tries < 5 returning code`;
  if (!t[0] || !r[0] || r[0].code !== code) return fail('Код буруу эсвэл хугацаа нь дууссан байна.');
  const origin = (await headers()).get('origin') ?? process.env.SITE_URL ?? 'https://my-project-sanaa23.vercel.app';
  await sql`delete from neon_auth."user" where lower(email)=${email}`;
  const res = await signUpUser(origin, email, isAdmin ? pw : derivePassword(email, pw), t[0].display_name || username);
  if (!res.ok) return fail('Нууц үг хадгалж чадсангүй. Админд хэлнэ үү.');
  await sql`update admins set code_login=${!isAdmin} where lower(email)=${email}`;
  await sql`delete from password_resets where username=${email}`;
  await sql`delete from login_attempts where username=${email}`;
  return { username, step: 'done' };
}
