import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { getViewer } from '@/lib/admin';
import { isUuid, listPosts, sql } from '@/lib/db';
import { photoUrl } from '@/lib/storage';
import Avatar from '@/components/Avatar';
import PostCard from '@/components/PostCard';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const r = await sql`select email, role, display_name, avatar_key from admins where public_id=${id}`;
  if (!r[0]) notFound();
  const v = await getViewer();
  const name = r[0].display_name || String(r[0].email).replace('@hosiin-tsom.app', '');
  const posts = await listPosts(40, v?.email ?? '', r[0].email);
  const self = v && v.email.toLowerCase() === String(r[0].email).toLowerCase();
  return (
    <section className="feed">
      <div className="card prof-head">
        <Avatar url={r[0].avatar_key ? photoUrl(r[0].avatar_key) : null} name={name} size={96} />
        <div>
          <h1 style={{ margin: 0 }}>{name}</h1>
          <p className="muted" style={{ margin: '.2rem 0' }}>{r[0].role === 'owner' ? 'Админ' : 'Хэрэглэгч'} · {posts.length} пост</p>
          {self ? <Link href="/profile" className="btn alt">Профайл засах</Link>
            : v ? <Link href={`/chat?with=${encodeURIComponent(r[0].email)}`} className="btn">Мессеж бичих</Link> : null}
        </div>
      </div>
      {posts.length === 0 && <p className="empty">Одоогоор пост алга.</p>}
      {posts.map((p) => <PostCard key={p.id} p={p} v={v} />)}
    </section>
  );
}
