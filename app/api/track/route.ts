import { getViewer } from '@/lib/admin';
import { sql } from '@/lib/db';

export async function POST(req: Request) {
  const { path, vid } = (await req.json().catch(() => ({}))) as { path?: string; vid?: string };
  if (!path || !path.startsWith('/') || path.length > 200 || path.startsWith('/api')) return new Response(null, { status: 204 });
  const v = await getViewer().catch(() => null);
  await sql`insert into page_views (path, visitor_id, user_email) values (${path}, ${String(vid ?? '').slice(0, 64) || null}, ${v?.email ?? null})`;
  return new Response(null, { status: 204 });
}
