import { NextResponse } from 'next/server';
import { getViewer } from '@/lib/admin';
import { sql } from '@/lib/db';

export async function POST(req: Request) {
  const v = await getViewer();
  if (!v) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const { what } = (await req.json().catch(() => ({}))) as { what?: string };
  if (what !== 'chat' && what !== 'qa') return NextResponse.json({ error: 'bad' }, { status: 400 });
  const key = v.email.toLowerCase();
  await sql`insert into user_state (email) values (${key}) on conflict (email) do nothing`;
  if (what === 'chat') await sql`update user_state set chat_seen_at=now() where email=${key}`;
  else await sql`update user_state set qa_seen_at=now() where email=${key}`;
  return NextResponse.json({ ok: true });
}
