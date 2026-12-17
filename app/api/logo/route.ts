import { randomUUID } from 'crypto';
import { NextResponse } from 'next/server';
import { getViewer } from '@/lib/admin';
import { sql } from '@/lib/db';
import { getTheme } from '@/lib/theme';
import { deletePhoto, putPhoto } from '@/lib/storage';

const EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

export async function POST(req: Request) {
  const v = await getViewer();
  if (!v || v.role !== 'owner') return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  const file = (await req.formData()).get('file');
  if (!(file instanceof File) || !EXT[file.type] || file.size > 2 * 1024 * 1024) return NextResponse.json({ error: 'bad file' }, { status: 400 });
  const key = `site/logo-${randomUUID()}.${EXT[file.type]}`;
  try { await putPhoto(key, Buffer.from(await file.arrayBuffer()), file.type); }
  catch (e) { console.error('logo upload failed', e); return NextResponse.json({ error: 'storage' }, { status: 500 }); }
  const old = (await getTheme()).logoKey;
  await sql`insert into site_settings (key, value) values ('theme', jsonb_build_object('logoKey', ${key}::text))
            on conflict (key) do update set value = site_settings.value || jsonb_build_object('logoKey', ${key}::text), updated_at = now()`;
  if (old) await deletePhoto(old).catch(() => {});
  return NextResponse.json({ ok: true });
}
