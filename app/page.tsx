import Link from 'next/link';
import { connection } from 'next/server';
import { getViewer } from '@/lib/admin';
import { listPosts } from '@/lib/db';
import { getTheme } from '@/lib/theme';
import { photoUrl } from '@/lib/storage';
import Avatar from '@/components/Avatar';
import Composer from '@/components/Composer';
import PostMedia from '@/components/PostMedia';
import { addComment, deleteComment, deletePost } from './actions';

export default async function Home({ searchParams }: { searchParams: Promise<{ n?: string }> }) {
  await connection();
  const n = Math.min(Math.max(Number((await searchParams).n) || 10, 10), 200);
  const v = await getViewer();
  const [all, t] = await Promise.all([listPosts(n + 1, v?.email ?? ''), getTheme()]);
  const hasMore = all.length > n;
  const posts = all.slice(0, n);
  return (
    <section className="feed">
      <h1>{t.homeTitle}</h1>
      {v ? <Composer /> : <p className="muted">Пост хийхийн тулд нэвтэрнэ үү.</p>}
      {posts.length === 0 && <p className="empty">Одоогоор пост алга.</p>}
      {posts.map((p) => {
        const canDelete = v && (v.role === 'owner' || v.email.toLowerCase() === p.author_email.toLowerCase());
        return (
          <article key={p.id} className="card post ig">
            <header className="ig-h">
              <Avatar url={p.avatar_key ? photoUrl(p.avatar_key) : null} name={p.author_name} size={38} />
              <div><strong>{p.author_name}</strong><small className="muted">{p.created_at}</small></div>
              {canDelete && <form action={deletePost.bind(null, p.id)} style={{ marginLeft: 'auto' }}><button className="link danger-text">Устгах</button></form>}
            </header>
            <PostMedia postId={p.id} images={p.images.map((i) => ({ id: i.id, url: photoUrl(i.storage_key) }))} likes={p.likes} liked={p.liked} canLike={!!v} />
            <div className="ig-body">
              {p.caption && <p className="cap-text"><strong>{p.author_name}</strong> {p.caption}</p>}
              {p.comments.map((c) => (
                <div key={c.id} className="ig-c">
                  <p><strong>{c.author_name}</strong> {c.body} <span className="muted">{c.at}</span></p>
                  {v && (v.role === 'owner' || v.email.toLowerCase() === c.author_email.toLowerCase()) && (
                    <form action={deleteComment.bind(null, c.id)}><button className="link danger-text">Устгах</button></form>
                  )}
                </div>
              ))}
              {v && (
                <form action={addComment.bind(null, p.id)} className="row comment-form" id={`c-${p.id}`}>
                  <input name="body" placeholder="Коммент нэмэх…" required maxLength={1000} style={{ flex: 1 }} />
                  <button className="btn alt">Илгээх</button>
                </form>
              )}
            </div>
          </article>
        );
      })}
      {hasMore && <p className="center"><Link href={`/?n=${n + 10}`} className="btn alt" scroll={false}>Цааш үзэх</Link></p>}
    </section>
  );
}
