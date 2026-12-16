import { neon } from '@neondatabase/serverless';
export const sql = neon(process.env.DATABASE_URL!);

export type PostImage = { id: string; storage_key: string };
export type Post = { id: string; caption: string | null; author_email: string; author_name: string; created_at: string; images: PostImage[] };

export const isUuid = (v: string) => /^[0-9a-f-]{36}$/i.test(v);

export async function listPosts(limit = 40) {
  return (await sql`
    select p.id, p.caption, p.author_email, p.author_name,
      to_char(p.created_at at time zone 'Asia/Ulaanbaatar', 'YYYY-MM-DD HH24:MI') as created_at,
      coalesce((select json_agg(json_build_object('id', i.id, 'storage_key', i.storage_key) order by i.sort_order, i.created_at)
                from post_images i where i.post_id = p.id), '[]'::json) as images
    from posts p order by p.created_at desc limit ${limit}`) as Post[];
}
