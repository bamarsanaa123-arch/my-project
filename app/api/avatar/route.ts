import { randomUUID } from 'crypto';
import { NextResponse } from 'next/server';
import { getViewer } from '@/lib/admin';
import { sql } from '@/lib/db';
import { deletePhoto, putPhoto } from '@/lib/storage';

const EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

export async function POST(req: Request) {
  const v = await getViewer();
  if (!v) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const file = (await req.formData()).get('file');
  if (!(file instanceof File) || !EXT[file.type] || file.size > 2 * 1024 * 1024) return NextResponse.json({ error: 'bad file' }, { status: 400 });
  const key = `avatars/${randomUUID()}.${EXT[file.type]}`;
  try { await putPhoto(key, Buffer.from(await file.arrayBuffer()), file.type); }
  catch (e) { console.error('avatar upload failed', e); return NextResponse.json({ error: 'storage' }, { status: 500 }); }
  if (v.avatar) await deletePhoto(v.avatar).catch(() => {});
  await sql`update admins set avatar_key=${key} where lower(email)=lower(${v.email})`;
  return NextResponse.json({ ok: true });
}
