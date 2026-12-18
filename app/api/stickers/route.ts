import { randomUUID } from 'crypto';
import { NextResponse } from 'next/server';
import { getViewer } from '@/lib/admin';
import { sql } from '@/lib/db';
import { putPhoto } from '@/lib/storage';

const EXT: Record<string, string> = { 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/jpeg': 'jpg' };

export async function POST(req: Request) {
  const v = await getViewer();
  if (!v || v.role !== 'owner') return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  const form = await req.formData();
  const file = form.get('file');
  if (!(file instanceof File) || !EXT[file.type] || file.size > 2 * 1024 * 1024) return NextResponse.json({ error: 'bad file' }, { status: 400 });
  const name = String(form.get('name') ?? '').replace(/\.[a-z0-9]+$/i, '').trim().slice(0, 60) || null;
  const key = `stickers/${randomUUID()}.${EXT[file.type]}`;
  try { await putPhoto(key, Buffer.from(await file.arrayBuffer()), file.type); }
  catch (e) { console.error('sticker upload failed', e); return NextResponse.json({ error: 'storage' }, { status: 500 }); }
  await sql`insert into stickers (storage_key, name) values (${key}, ${name})`;
  return NextResponse.json({ ok: true });
}
