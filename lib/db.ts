import { neon } from '@neondatabase/serverless';
export const sql = neon(process.env.DATABASE_URL!);

export type Couple = {
  id: string; title: string; partner_one: string | null; partner_two: string | null;
  event_date: string | null; description: string | null; is_published: boolean;
  cover_key: string | null; photo_count: number;
};
export type Photo = { id: string; storage_key: string; is_cover: boolean };

const cols = `c.id, c.title, c.partner_one, c.partner_two, to_char(c.event_date,'YYYY-MM-DD') as event_date,
  c.description, c.is_published,
  (select storage_key from couple_photos p where p.couple_id=c.id order by is_cover desc, sort_order, created_at limit 1) as cover_key,
  (select count(*)::int from couple_photos p where p.couple_id=c.id) as photo_count`;

export async function listCouples(onlyPublished: boolean) {
  const q = `select ${cols} from couples c ${onlyPublished ? 'where c.is_published' : ''} order by c.event_date desc nulls last, c.created_at desc`;
  return (await sql.query(q)) as Couple[];
}
export async function getCouple(id: string) {
  if (!/^[0-9a-f-]{36}$/.test(id)) return null;
  const rows = (await sql.query(`select ${cols} from couples c where c.id=$1`, [id])) as Couple[];
  return rows[0] ?? null;
}
export async function getPhotos(id: string) {
  return (await sql`select id, storage_key, is_cover from couple_photos where couple_id=${id} order by is_cover desc, sort_order, created_at`) as Photo[];
}
export function formatDate(d: string | null) {
  if (!d) return '';
  const [y, m, day] = d.split('-').map(Number);
  return `${y} оны ${m}-р сарын ${day}`;
}
