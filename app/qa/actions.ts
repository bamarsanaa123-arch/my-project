'use server';
import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/admin';
import { isUuid, sql } from '@/lib/db';

export async function createQuestion(fd: FormData) {
  const v = await requireAdmin();
  const title = String(fd.get('title') ?? '').trim().slice(0, 200);
  const body = String(fd.get('body') ?? '').trim().slice(0, 4000) || null;
  if (!title) return;
  await sql`insert into questions (author_email, author_name, title, body) values (${v.email}, ${v.name}, ${title}, ${body})`;
  revalidatePath('/qa');
}
export async function createAnswer(qid: string, fd: FormData) {
  const v = await requireAdmin();
  const body = String(fd.get('body') ?? '').trim().slice(0, 4000);
  if (!body || !isUuid(qid)) return;
  await sql`insert into answers (question_id, author_email, author_name, body) values (${qid}, ${v.email}, ${v.name}, ${body})`;
  revalidatePath('/qa');
}
export async function editAnswer(aid: string, fd: FormData) {
  const v = await requireAdmin();
  const body = String(fd.get('body') ?? '').trim().slice(0, 4000);
  if (!body || !isUuid(aid)) return;
  await sql`update answers set body=${body}, updated_at=now() where id=${aid} and lower(author_email)=lower(${v.email})`;
  revalidatePath('/qa');
}

export async function updateQuestion(qid: string, fd: FormData) {
  const v = await requireAdmin();
  const title = String(fd.get('title') ?? '').trim().slice(0, 200);
  const body = String(fd.get('body') ?? '').trim().slice(0, 4000) || null;
  if (!title || !isUuid(qid)) return;
  await sql`update questions set title=${title}, body=${body} where id=${qid} and lower(author_email)=lower(${v.email})`;
  revalidatePath('/qa');
}
