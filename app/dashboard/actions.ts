'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireOwner } from '@/lib/admin';
import { isUuid, sql } from '@/lib/db';
import { todayUB } from '@/lib/calendar';

const isDay = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);
const back = (day: string, extra = '') => redirect(`/dashboard?m=${day.slice(0, 7)}&day=${day}${extra}`);

export async function addItem(day: string, fd: FormData) {
  const v = await requireOwner();
  if (!isDay(day)) return;
  const kind = fd.get('kind') === 'meeting' ? 'meeting' : 'goal';
  const title = String(fd.get('title') ?? '').trim().slice(0, 200);
  const notes = String(fd.get('notes') ?? '').trim().slice(0, 4000) || null;
  if (!title) return;
  await sql`insert into calendar_items (day, kind, title, notes, created_by) values (${day}::date, ${kind}, ${title}, ${notes}, ${v.email})`;
  revalidatePath('/dashboard');
  // Тэмдэглэл нэмсний дараа өдрийг үнэлэх санал гаргана (өдөр ирсэн, үнэлээгүй бол).
  const has = await sql`select 1 from calendar_days where day=${day}::date`;
  back(day, day <= todayUB() && !has[0] ? '&rate=1' : '');
}
export async function updateItem(id: string, fd: FormData) {
  await requireOwner();
  const title = String(fd.get('title') ?? '').trim().slice(0, 200);
  const notes = String(fd.get('notes') ?? '').trim().slice(0, 4000) || null;
  if (!isUuid(id) || !title) return;
  await sql`update calendar_items set title=${title}, notes=${notes}, updated_at=now() where id=${id}`;
  revalidatePath('/dashboard');
}
export async function toggleDone(id: string) {
  await requireOwner();
  if (!isUuid(id)) return;
  await sql`update calendar_items set done = not done, updated_at=now() where id=${id} and kind='goal'`;
  revalidatePath('/dashboard');
}
export async function deleteItem(id: string) {
  await requireOwner();
  if (!isUuid(id)) return;
  await sql`delete from calendar_items where id=${id}`;
  revalidatePath('/dashboard');
}
export async function rateDay(day: string, fd: FormData) {
  await requireOwner();
  const rating = Number(fd.get('rating'));
  const note = String(fd.get('rating_note') ?? '').trim().slice(0, 2000) || null;
  if (!isDay(day) || day > todayUB() || !Number.isInteger(rating) || rating < 1 || rating > 5) return;
  await sql`insert into calendar_days (day, rating, rating_note) values (${day}::date, ${rating}, ${note})
            on conflict (day) do update set rating=excluded.rating, rating_note=excluded.rating_note, updated_at=now()`;
  revalidatePath('/dashboard');
  back(day);
}
