import { randomUUID } from 'crypto';
import { NextResponse } from 'next/server';
import { getViewer } from '@/lib/admin';
import { isUuid, sql } from '@/lib/db';
import { putPhoto } from '@/lib/storage';

const EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const v = await getViewer();
  if (!v) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const { id } = await params;
  if (!isUuid(id)) return NextResponse.json({ error: 'bad id' }, { status: 400 });
  const post = await sql`select author_email from posts where id=${id}`;
  if (!post[0] || (v.role !== 'owner' && String(post[0].author_email).toLowerCase() !== v.email.toLowerCase()))
    return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  const file = (await req.formData()).get('file');
  if (!(file instanceof File) || !EXT[file.type] || file.size > 4 * 1024 * 1024)
    return NextResponse.json({ error: 'bad file' }, { status: 400 });
  const key = `posts/${id}/${randomUUID()}.${EXT[file.type]}`;
  try { await putPhoto(key, Buffer.from(await file.arrayBuffer()), file.type); }
  catch (e) { console.error('post image upload failed', e); return NextResponse.json({ error: 'storage' }, { status: 500 }); }
  await sql`insert into post_images (post_id, storage_key, sort_order)
            values (${id}, ${key}, coalesce((select max(sort_order)+1 from post_images where post_id=${id}), 0))`;
  return NextResponse.json({ ok: true });
}
