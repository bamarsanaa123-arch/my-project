import { NextResponse } from 'next/server';
import { getViewer } from '@/lib/admin';
import { sql } from '@/lib/db';

export async function GET(req: Request) {
  const v = await getViewer();
  if (!v) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const u = new URL(req.url);
  const w = (u.searchParams.get('with') ?? 'all').toLowerCase();
  const after = Number(u.searchParams.get('after') ?? 0) || 0;
  const rows = w === 'all'
    ? await sql`select id, sender_email, sender_name, body, to_char(created_at at time zone 'Asia/Ulaanbaatar','MM-DD HH24:MI') as at
                from chat_messages where recipient_email is null and id > ${after} order by id desc limit 100`
    : await sql`select id, sender_email, sender_name, body, to_char(created_at at time zone 'Asia/Ulaanbaatar','MM-DD HH24:MI') as at
                from chat_messages where recipient_email is not null and id > ${after}
                and ((lower(sender_email)=lower(${v.email}) and lower(recipient_email)=${w}) or (lower(sender_email)=${w} and lower(recipient_email)=lower(${v.email})))
                order by id desc limit 100`;
  return NextResponse.json(rows.reverse());
}

export async function POST(req: Request) {
  const v = await getViewer();
  if (!v) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const { to, body } = (await req.json().catch(() => ({}))) as { to?: string; body?: string };
  const text = String(body ?? '').trim().slice(0, 2000);
  if (!text) return NextResponse.json({ error: 'empty' }, { status: 400 });
  let rcpt: string | null = null;
  if (to && to !== 'all') {
    const r = await sql`select email from admins where lower(email)=lower(${to})`;
    if (!r[0]) return NextResponse.json({ error: 'no user' }, { status: 400 });
    rcpt = r[0].email;
  }
  await sql`insert into chat_messages (sender_email, sender_name, recipient_email, body) values (${v.email}, ${v.name}, ${rcpt}, ${text})`;
  return NextResponse.json({ ok: true });
}
