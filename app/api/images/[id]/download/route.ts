import { isUuid, sql } from '@/lib/db';
import { photoUrl } from '@/lib/storage';

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) return new Response('Not found', { status: 404 });
  const r = await sql`select storage_key from post_images where id=${id}`;
  if (!r[0]) return new Response('Not found', { status: 404 });
  const up = await fetch(photoUrl(r[0].storage_key));
  if (!up.ok || !up.body) return new Response('Unavailable', { status: 502 });
  const ext = String(r[0].storage_key).split('.').pop();
  return new Response(up.body, {
    headers: {
      'content-type': up.headers.get('content-type') ?? 'image/jpeg',
      'content-disposition': `attachment; filename="photo-${id.slice(0, 8)}.${ext}"`,
    },
  });
}
