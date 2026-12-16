import { connection } from 'next/server';
import { getViewer } from '@/lib/admin';
import { listPosts } from '@/lib/db';
import { getTheme } from '@/lib/theme';
import { photoUrl } from '@/lib/storage';
import Composer from '@/components/Composer';
import { deletePost } from './actions';

export default async function Home() {
  await connection();
  const [v, posts, t] = await Promise.all([getViewer(), listPosts(), getTheme()]);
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
            {p.images.length > 0 && (
              <div className={`pics n${Math.min(p.images.length, 4)}`}>
                {p.images.map((i) => (
                  <a key={i.id} href={photoUrl(i.storage_key)} target="_blank" rel="noreferrer"><img src={photoUrl(i.storage_key)} alt="" loading="lazy" /></a>
                ))}
              </div>
            )}
            <footer className="row">
              <span>{p.images.map((i, n) => <a key={i.id} className="link" href={`/api/images/${i.id}/download`}>Татах{p.images.length > 1 ? ` ${n + 1}` : ''} </a>)}</span>
              {canDelete && <form action={deletePost.bind(null, p.id)}><button className="link danger-text">Устгах</button></form>}
            </footer>
          </article>
        );
      })}
    </section>
  );
}
