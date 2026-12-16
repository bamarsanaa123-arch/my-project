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

export async function addComment(postId: string, fd: FormData) {
  const v = await requireAdmin();
  const body = String(fd.get('body') ?? '').trim().slice(0, 1000);
  if (!body || !isUuid(postId)) return;
  const p = await sql`select 1 from posts where id=${postId}`;
  if (!p[0]) return;
  await sql`insert into post_comments (post_id, author_email, author_name, body) values (${postId}, ${v.email}, ${v.name}, ${body})`;
  revalidatePath('/');
}

export async function deleteComment(id: string) {
  const v = await requireAdmin();
  if (!isUuid(id)) return;
  const r = await sql`select author_email from post_comments where id=${id}`;
  if (!r[0] || (v.role !== 'owner' && String(r[0].author_email).toLowerCase() !== v.email.toLowerCase())) return;
  await sql`delete from post_comments where id=${id}`;
  revalidatePath('/');
}
