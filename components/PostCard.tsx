import Link from 'next/link';
import type { Viewer } from '@/lib/admin';
import type { Post } from '@/lib/db';
import { photoUrl } from '@/lib/storage';
import Avatar from './Avatar';
import PostMedia from './PostMedia';
import { addComment, deleteComment, deletePost } from '@/app/actions';

export default function PostCard({ p, v }: { p: Post; v: Viewer | null }) {
  const canDelete = v && (v.role === 'owner' || v.email.toLowerCase() === p.author_email.toLowerCase());
  const who = (
    <>
      <Avatar url={p.avatar_key ? photoUrl(p.avatar_key) : null} name={p.author_name} size={38} />
      <div><strong>{p.author_name}</strong><small className="muted">{p.created_at}</small></div>
    </>
  );
  return (
    <article className="card post ig">
      <header className="ig-h">
        {p.author_pid ? <Link href={`/u/${p.author_pid}`} className="who-l">{who}</Link> : who}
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
}
