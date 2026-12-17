import { neon } from '@neondatabase/serverless';
export const sql = neon(process.env.DATABASE_URL!);

export type PostImage = { id: string; storage_key: string };
export type PostComment = { id: string; author_email: string; author_name: string; body: string; at: string };
export type Post = { id: string; caption: string | null; author_email: string; author_name: string; created_at: string; images: PostImage[]; comments: PostComment[]; avatar_key: string | null; likes: number; liked: boolean; author_pid: string | null };

export const isUuid = (v: string) => /^[0-9a-f-]{36}$/i.test(v);

export async function listPosts(limit = 40, me = '', author: string | null = null) {
  return (await sql`
    select p.id, p.caption, p.author_email, p.author_name,
      (select a.avatar_key from admins a where lower(a.email) = lower(p.author_email)) as avatar_key,
      (select a.public_id::text from admins a where lower(a.email) = lower(p.author_email)) as author_pid,
      (select count(*)::int from post_likes l where l.post_id = p.id) as likes,
      exists (select 1 from post_likes l where l.post_id = p.id and l.user_email = lower(${me})) as liked,
      to_char(p.created_at at time zone 'Asia/Ulaanbaatar', 'YYYY-MM-DD HH24:MI') as created_at,
      coalesce((select json_agg(json_build_object('id', i.id, 'storage_key', i.storage_key) order by i.sort_order, i.created_at)
                from post_images i where i.post_id = p.id), '[]'::json) as images,
      coalesce((select json_agg(json_build_object('id', c.id, 'author_email', c.author_email, 'author_name', c.author_name, 'body', c.body,
                'at', to_char(c.created_at at time zone 'Asia/Ulaanbaatar', 'MM-DD HH24:MI')) order by c.created_at)
                from post_comments c where c.post_id = p.id), '[]'::json) as comments
    from posts p where (${author}::text is null or lower(p.author_email) = lower(${author}::text)) order by p.created_at desc limit ${limit}`) as Post[];
}
