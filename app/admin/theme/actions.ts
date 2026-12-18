'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireOwner } from '@/lib/admin';
import { sql } from '@/lib/db';
import { FONTS, RADII, SIZES, SHADOWS, getTheme } from '@/lib/theme';
import { deletePhoto } from '@/lib/storage';
import { DEFAULT_CAL_COLORS } from '@/lib/calendar';

const hex = (v: FormDataEntryValue | null) => (/^#[0-9a-f]{6}$/i.test(String(v)) ? String(v).toLowerCase() : null);

export async function saveTheme(fd: FormData) {
  await requireOwner();
  const keys = ['bg', 'card', 'ink', 'muted', 'line', 'accent'] as const;
  const v: Record<string, string> = { title: String(fd.get('title') ?? '').trim().slice(0, 60) || 'Between Us' };
  for (const k of keys) { const c = hex(fd.get(k)); if (!c) return; v[k] = c; }
  const d = String(fd.get('display')), b = String(fd.get('body'));
  if (!(d in FONTS) || !(b in FONTS)) return;
  v.display = d; v.body = b;
  const opt = (k: string, allowed: object) => { const x = String(fd.get(k)); return x in allowed ? x : null; };
  const radius = opt('radius', RADII), size = opt('size', SIZES), shadow = opt('shadow', SHADOWS);
  const bgStyle = ['gradient', 'solid'].includes(String(fd.get('bgStyle'))) ? String(fd.get('bgStyle')) : null;
  if (!radius || !size || !shadow || !bgStyle) return;
  Object.assign(v, { radius, size, shadow, bgStyle });
  const pickOf = (k: string, allowed: string[], def: string) => (allowed.includes(String(fd.get(k))) ? String(fd.get(k)) : def);
  Object.assign(v, {
    calStart: pickOf('calStart', ['mon', 'sun'], 'mon'), calRating: pickOf('calRating', ['fill', 'dot', 'number', 'emoji'], 'fill'),
    calPalette: pickOf('calPalette', ['traffic', 'accent', 'cool', 'custom'], 'traffic'), calSize: pickOf('calSize', ['compact', 'cozy'], 'cozy'),
  });
  v.tagline = String(fd.get('tagline') ?? '').trim().slice(0, 80);
  v.homeTitle = String(fd.get('homeTitle') ?? '').trim().slice(0, 40) || 'Нүүр';
  const calColors = [1, 2, 3, 4, 5].map((i) => hex(fd.get('calC' + i)) ?? DEFAULT_CAL_COLORS[i - 1]);
  const value = { ...v, calColors, showLogo: fd.get('showLogo') === 'on', logoKey: (await getTheme()).logoKey };
  await sql`insert into site_settings (key, value) values ('theme', ${JSON.stringify(value)}::jsonb)
            on conflict (key) do update set value=excluded.value, updated_at=now()`;
  revalidatePath('/', 'layout');
  redirect('/admin/theme?saved=1');
}

export async function resetLogo() {
  await requireOwner();
  const cur = (await getTheme()).logoKey;
  await sql`update site_settings set value = value - 'logoKey', updated_at = now() where key = 'theme'`;
  if (cur) await deletePhoto(cur).catch(() => {});
  revalidatePath('/', 'layout');
}

export async function deleteSticker(id: string) {
  await requireOwner();
  if (!/^[0-9a-f-]{36}$/i.test(id)) return;
  const r = await sql`delete from stickers where id=${id} returning storage_key`;
  if (r[0]) await deletePhoto(r[0].storage_key).catch(() => {});
  revalidatePath('/admin/theme');
}

export async function renameSticker(id: string, fd: FormData) {
  await requireOwner();
  if (!/^[0-9a-f-]{36}$/i.test(id)) return;
  const name = String(fd.get('name') ?? '').trim().slice(0, 60) || null;
  await sql`update stickers set name=${name} where id=${id}`;
  revalidatePath('/admin/theme');
}
