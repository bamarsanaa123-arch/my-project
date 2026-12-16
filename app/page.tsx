import Link from 'next/link';
import { connection } from 'next/server';
import { getViewer } from '@/lib/admin';
import { listPosts } from '@/lib/db';
import { getTheme } from '@/lib/theme';
import { photoUrl } from '@/lib/storage';
import Composer from '@/components/Composer';
import PostImages from '@/components/PostImages';
import { addComment, deleteComment, deletePost } from './actions';

export default async function Home({ searchParams }: { searchParams: Promise<{ n?: string }> }) {
  await connection();
  const n = Math.min(Math.max(Number((await searchParams).n) || 10, 10), 200);
  const [v, all, t] = await Promise.all([getViewer(), listPosts(n + 1), getTheme()]);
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
          <article key={p.id} className="card post">
            <header><strong>{p.author_name}</strong><span className="muted">{p.created_at}</span></header>
            {p.caption && <p className="cap-text">{p.caption}</p>}
            {p.images.length > 0 && <PostImages images={p.images.map((i) => ({ id: i.id, url: photoUrl(i.storage_key) }))} />}
            <footer className="row">
              <span>{p.images.map((i, k) => <a key={i.id} className="link" href={`/api/images/${i.id}/download`}>Татах{p.images.length > 1 ? ` ${k + 1}` : ''} </a>)}</span>
              {canDelete && <form action={deletePost.bind(null, p.id)}><button className="link danger-text">Устгах</button></form>}
            </footer>
            <div className="comments">
              {p.comments.map((c) => (
                <div key={c.id} className="comment">
                  <div><strong>{c.author_name}</strong> <span className="muted">{c.at}</span></div>
                  <p>{c.body}</p>
                  {v && (v.role === 'owner' || v.email.toLowerCase() === c.author_email.toLowerCase()) && (
                    <form action={deleteComment.bind(null, c.id)}><button className="link danger-text">Устгах</button></form>
                  )}
                </div>
              ))}
              {v && (
                <form action={addComment.bind(null, p.id)} className="row comment-form">
                  <input name="body" placeholder="Коммент бичих…" required maxLength={1000} style={{ flex: 1 }} />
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
