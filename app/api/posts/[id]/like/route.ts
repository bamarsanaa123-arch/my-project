import { NextResponse } from 'next/server';
import { getViewer } from '@/lib/admin';
import { isUuid, sql } from '@/lib/db';

export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const v = await getViewer();
  if (!v) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const { id } = await params;
  if (!isUuid(id)) return NextResponse.json({ error: 'bad id' }, { status: 400 });
  const me = v.email.toLowerCase();
  const del = await sql`delete from post_likes where post_id=${id} and user_email=${me} returning 1`;
  if (!del[0]) await sql`insert into post_likes (post_id, user_email) values (${id}, ${me}) on conflict do nothing`;
  const c = await sql`select count(*)::int as n from post_likes where post_id=${id}`;
  return NextResponse.json({ liked: !del[0], count: c[0].n });
}
