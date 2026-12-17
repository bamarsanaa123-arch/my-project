import { NextResponse } from 'next/server';
import { getViewer } from '@/lib/admin';
import { isUuid, sql } from '@/lib/db';
import { photoUrl } from '@/lib/storage';

export async function GET(req: Request) {
  const v = await getViewer();
  if (!v) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const u = new URL(req.url);
  const w = (u.searchParams.get('with') ?? 'all').toLowerCase();
  const after = Number(u.searchParams.get('after') ?? 0) || 0;
  const rows = w === 'all'
    ? await sql`select m.id, m.sender_email, m.sender_name, m.body, s.storage_key as sticker_key, to_char(m.created_at at time zone 'Asia/Ulaanbaatar','MM-DD HH24:MI') as at
                from chat_messages m left join stickers s on s.id = m.sticker_id
                where m.recipient_email is null and m.id > ${after} order by m.id desc limit 100`
    : await sql`select m.id, m.sender_email, m.sender_name, m.body, s.storage_key as sticker_key, to_char(m.created_at at time zone 'Asia/Ulaanbaatar','MM-DD HH24:MI') as at
                from chat_messages m left join stickers s on s.id = m.sticker_id
                where m.recipient_email is not null and m.id > ${after}
                and ((lower(m.sender_email)=lower(${v.email}) and lower(m.recipient_email)=${w}) or (lower(m.sender_email)=${w} and lower(m.recipient_email)=lower(${v.email})))
                order by m.id desc limit 100`;
  return NextResponse.json(rows.reverse().map((r) => ({ id: r.id, sender_email: r.sender_email, sender_name: r.sender_name, body: r.body, at: r.at, sticker_url: r.sticker_key ? photoUrl(r.sticker_key) : null })));
}

export async function POST(req: Request) {
  const v = await getViewer();
  if (!v) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const { to, body, sticker } = (await req.json().catch(() => ({}))) as { to?: string; body?: string; sticker?: string };
  const text = String(body ?? '').trim().slice(0, 2000);
  let stickerId: string | null = null;
  if (sticker) {
    if (!isUuid(sticker) || !(await sql`select 1 from stickers where id=${sticker}`)[0]) return NextResponse.json({ error: 'no sticker' }, { status: 400 });
    stickerId = sticker;
  }
  if (!text && !stickerId) return NextResponse.json({ error: 'empty' }, { status: 400 });
  let rcpt: string | null = null;
  if (to && to !== 'all') {
    const r = await sql`select email from admins where lower(email)=lower(${to})`;
    if (!r[0]) return NextResponse.json({ error: 'no user' }, { status: 400 });
    rcpt = r[0].email;
  }
  await sql`insert into chat_messages (sender_email, sender_name, recipient_email, body, sticker_id) values (${v.email}, ${v.name}, ${rcpt}, ${text}, ${stickerId})`;
  return NextResponse.json({ ok: true });
}
