import { connection } from 'next/server';
import { requireAdmin } from '@/lib/admin';
import { sql } from '@/lib/db';
import { photoUrl } from '@/lib/storage';
import ChatClient from '@/components/ChatClient';
import SeenMarker from '@/components/SeenMarker';

export default async function Page({ searchParams }: { searchParams: Promise<{ with?: string }> }) {
  await connection();
  const v = await requireAdmin();
  const w = ((await searchParams).with ?? 'all').toLowerCase();
  const rows = (await sql`select email, display_name from admins order by created_at`) as { email: string; display_name: string | null }[];
  const users = rows.map((r) => ({ email: r.email, name: r.display_name || r.email.replace('@hosiin-tsom.app', '') }));
  const initialPeer = w !== 'all' && users.some((u) => u.email.toLowerCase() === w) ? w : 'all';
  const st = (await sql`select id, storage_key, name from stickers order by created_at desc`) as { id: string; storage_key: string; name: string | null }[];
  return (
    <section>
      <SeenMarker what="chat" />
      <h1>Чат</h1>
      <ChatClient me={v.email} users={users} stickers={st.map((s) => ({ id: s.id, url: photoUrl(s.storage_key), name: s.name ?? '' }))} initialPeer={initialPeer} />
    </section>
  );
}
