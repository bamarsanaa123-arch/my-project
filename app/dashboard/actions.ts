'use server';
import { revalidatePath } from 'next/cache';
import { requireOwner } from '@/lib/admin';
import { isUuid, sql } from '@/lib/db';

const isDay = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);
const done = () => revalidatePath('/dashboard');

export async function addItem(day: string, fd: FormData) {
  const v = await requireOwner();
  if (!isDay(day)) return;
  const kind = fd.get('kind') === 'meeting' ? 'meeting' : 'goal';
  const title = String(fd.get('title') ?? '').trim().slice(0, 200);
  const notes = String(fd.get('notes') ?? '').trim().slice(0, 4000) || null;
  if (!title) return;
  await sql`insert into calendar_items (day, kind, title, notes, created_by) values (${day}::date, ${kind}, ${title}, ${notes}, ${v.email})`;
  done();
}
export async function updateItem(id: string, fd: FormData) {
  await requireOwner();
  const title = String(fd.get('title') ?? '').trim().slice(0, 200);
  const notes = String(fd.get('notes') ?? '').trim().slice(0, 4000) || null;
  if (!isUuid(id) || !title) return;
  await sql`update calendar_items set title=${title}, notes=${notes}, updated_at=now() where id=${id}`;
  done();
}
export async function toggleDone(id: string) {
  await requireOwner();
  if (!isUuid(id)) return;
  await sql`update calendar_items set done = not done, updated_at=now() where id=${id} and kind='goal'`;
  done();
}
export async function rateItem(id: string, fd: FormData) {
  await requireOwner();
  const rating = Number(fd.get('rating'));
  const note = String(fd.get('rating_note') ?? '').trim().slice(0, 2000) || null;
  if (!isUuid(id) || !Number.isInteger(rating) || rating < 1 || rating > 5) return;
  await sql`update calendar_items set rating=${rating}, rating_note=${note}, updated_at=now()
            where id=${id} and kind='meeting' and day <= (now() at time zone 'Asia/Ulaanbaatar')::date`;
  done();
}
export async function deleteItem(id: string) {
  await requireOwner();
  if (!isUuid(id)) return;
  await sql`delete from calendar_items where id=${id}`;
  done();
}
