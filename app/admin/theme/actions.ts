'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireOwner } from '@/lib/admin';
import { sql } from '@/lib/db';
import { FONTS } from '@/lib/theme';

const hex = (v: FormDataEntryValue | null) => (/^#[0-9a-f]{6}$/i.test(String(v)) ? String(v).toLowerCase() : null);

export async function saveTheme(fd: FormData) {
  await requireOwner();
  const keys = ['bg', 'card', 'ink', 'muted', 'line', 'accent'] as const;
  const v: Record<string, string> = { title: String(fd.get('title') ?? '').trim().slice(0, 60) || 'Хосын цомог' };
  for (const k of keys) { const c = hex(fd.get(k)); if (!c) return; v[k] = c; }
  const d = String(fd.get('display')), b = String(fd.get('body'));
  if (!(d in FONTS) || !(b in FONTS)) return;
  v.display = d; v.body = b;
  await sql`insert into site_settings (key, value) values ('theme', ${JSON.stringify(v)}::jsonb)
            on conflict (key) do update set value=excluded.value, updated_at=now()`;
  revalidatePath('/', 'layout');
  redirect('/admin/theme?saved=1');
}
