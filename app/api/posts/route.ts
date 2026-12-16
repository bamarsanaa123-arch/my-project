import { NextResponse } from 'next/server';
import { getViewer } from '@/lib/admin';
import { sql } from '@/lib/db';

export async function POST(req: Request) {
  const v = await getViewer();
  if (!v) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const { caption } = (await req.json().catch(() => ({}))) as { caption?: string };
  const text = String(caption ?? '').trim().slice(0, 2000) || null;
  const r = await sql`insert into posts (author_email, author_name, caption) values (${v.email}, ${v.name}, ${text}) returning id`;
  return NextResponse.json({ id: r[0].id });
}
