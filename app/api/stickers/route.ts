import { randomUUID } from 'crypto';
import { NextResponse } from 'next/server';
import { getViewer } from '@/lib/admin';
import { sql } from '@/lib/db';
import { putPhoto } from '@/lib/storage';

const EXT: Record<string, string> = { 'image/png': 'png', 'image/webp': 'webp', 'image/jpeg': 'jpg' };

export async function POST(req: Request) {
  const v = await getViewer();
  if (!v || v.role !== 'owner') return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  const file = (await req.formData()).get('file');
  if (!(file instanceof File) || !EXT[file.type] || file.size > 1024 * 1024) return NextResponse.json({ error: 'bad file' }, { status: 400 });
  const key = `stickers/${randomUUID()}.${EXT[file.type]}`;
  try { await putPhoto(key, Buffer.from(await file.arrayBuffer()), file.type); }
  catch (e) { console.error('sticker upload failed', e); return NextResponse.json({ error: 'storage' }, { status: 500 }); }
  await sql`insert into stickers (storage_key) values (${key})`;
  return NextResponse.json({ ok: true });
}
