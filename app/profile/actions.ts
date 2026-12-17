'use server';
import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/admin';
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
