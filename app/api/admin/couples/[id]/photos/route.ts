import { randomUUID } from 'crypto';
import { NextResponse } from 'next/server';
import { currentAdmin } from '@/lib/admin';
import { getCouple, sql } from '@/lib/db';
import { putPhoto } from '@/lib/storage';

const OK = new Set(['image/jpeg', 'image/png', 'image/webp']);

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await currentAdmin())) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const { id } = await params;
  if (!(await getCouple(id))) return NextResponse.json({ error: 'not found' }, { status: 404 });
  const file = (await req.formData()).get('file');
  if (!(file instanceof File) || !OK.has(file.type) || file.size > 4 * 1024 * 1024)
    return NextResponse.json({ error: 'bad file' }, { status: 400 });
  const key = `couples/${id}/${randomUUID()}.${file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg'}`;
  await putPhoto(key, Buffer.from(await file.arrayBuffer()), file.type);
  const r = await sql`
    insert into couple_photos (couple_id, storage_key, sort_order, is_cover)
    values (${id}, ${key}, coalesce((select max(sort_order)+1 from couple_photos where couple_id=${id}), 0),
            not exists (select 1 from couple_photos where couple_id=${id}))
    returning id`;
  return NextResponse.json({ id: r[0].id });
}
