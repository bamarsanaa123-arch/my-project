'use server';
import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/admin';
import { isUuid, sql } from '@/lib/db';
import { deletePhoto } from '@/lib/storage';

export async function deletePost(id: string) {
  const v = await requireAdmin();
  if (!isUuid(id)) return;
  const r = await sql`select author_email from posts where id=${id}`;
  if (!r[0] || (v.role !== 'owner' && String(r[0].author_email).toLowerCase() !== v.email.toLowerCase())) return;
  const keys = await sql`select storage_key from post_images where post_id=${id}`;
  await Promise.all(keys.map((k) => deletePhoto(k.storage_key).catch(() => {})));
  await sql`delete from posts where id=${id}`;
  revalidatePath('/');
}
