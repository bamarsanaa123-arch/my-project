'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth/server';
import { requireAdmin } from '@/lib/admin';
import { sql } from '@/lib/db';
import { deletePhoto } from '@/lib/storage';

export async function createCouple(fd: FormData) {
  await requireAdmin();
  const title = String(fd.get('title') ?? '').trim();
  if (!title) return;
  const date = String(fd.get('event_date') ?? '') || null;
  const desc = String(fd.get('description') ?? '').trim() || null;
  const r = await sql`insert into couples (title, event_date, description) values (${title}, ${date}, ${desc}) returning id`;
  redirect(`/admin/${r[0].id}`);
}
export async function togglePublish(id: string, publish: boolean) {
  await requireAdmin();
  await sql`update couples set is_published=${publish}, updated_at=now() where id=${id}`;
  revalidatePath('/', 'layout');
}
export async function setCover(id: string, photoId: string) {
  await requireAdmin();
  await sql`update couple_photos set is_cover=false where couple_id=${id} and is_cover`;
  await sql`update couple_photos set is_cover=true where id=${photoId} and couple_id=${id}`;
  revalidatePath('/', 'layout');
}
export async function removePhoto(id: string, photoId: string) {
  await requireAdmin();
  const r = await sql`delete from couple_photos where id=${photoId} and couple_id=${id} returning storage_key`;
  if (r[0]) await deletePhoto(r[0].storage_key).catch(() => {});
  revalidatePath('/', 'layout');
}
export async function removeCouple(id: string) {
  await requireAdmin();
  const keys = await sql`select storage_key from couple_photos where couple_id=${id}`;
  await Promise.all(keys.map((k) => deletePhoto(k.storage_key).catch(() => {})));
  await sql`delete from couples where id=${id}`;
  redirect('/admin');
}
export async function signOut() {
  await auth.signOut();
  redirect('/');
}
