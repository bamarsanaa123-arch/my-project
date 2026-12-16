import { connection } from 'next/server';
import { requireAdmin } from '@/lib/admin';
import { sql } from '@/lib/db';
import ChatClient from '@/components/ChatClient';
import SeenMarker from '@/components/SeenMarker';

export default async function Page() {
  await connection();
  const v = await requireAdmin();
  const rows = (await sql`select email, display_name from admins order by created_at`) as { email: string; display_name: string | null }[];
  const users = rows.map((r) => ({ email: r.email, name: r.display_name || r.email.replace('@hosiin-tsom.app', '') }));
  return (<section><SeenMarker what="chat" /><h1>Чат</h1><ChatClient me={v.email} users={users} /></section>);
}
