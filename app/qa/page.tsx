import { connection } from 'next/server';
import { requireAdmin } from '@/lib/admin';
import { sql } from '@/lib/db';
import SeenMarker from '@/components/SeenMarker';
import { createAnswer, createQuestion, editAnswer, updateQuestion } from './actions';

type Ans = { id: string; author_email: string; author_name: string; body: string; at: string; edited: boolean };
type Q = { id: string; title: string; body: string | null; author_name: string; author_email: string; at: string; answers: Ans[] };

export default async function Page() {
  await connection();
  const v = await requireAdmin();
  const qs = (await sql`
    select q.id, q.title, q.body, q.author_name, q.author_email, to_char(q.created_at at time zone 'Asia/Ulaanbaatar','YYYY-MM-DD HH24:MI') as at,
      coalesce((select json_agg(json_build_object('id', a.id, 'author_email', a.author_email, 'author_name', a.author_name, 'body', a.body,
        'at', to_char(a.created_at at time zone 'Asia/Ulaanbaatar','YYYY-MM-DD HH24:MI'), 'edited', a.updated_at > a.created_at + interval '2 seconds') order by a.created_at)
        from answers a where a.question_id = q.id), '[]'::json) as answers
    from questions q order by q.created_at desc limit 50`) as Q[];
  return (
    <section>
      <SeenMarker what="qa" />
      <h1>Асуулт хариулт</h1>
      <p className="muted">Хариултаа өөрөө засаж болно. Хариултыг хэн ч устгаж болохгүй.</p>
      <form action={createQuestion} className="card grid">
        <h2>Асуулт тавих</h2>
        <label>Асуулт<input name="title" required maxLength={200} /></label>
        <label>Тайлбар<textarea name="body" rows={3} maxLength={4000} /></label>
        <button className="btn">Асуулт нэмэх</button>
      </form>
      {qs.length === 0 && <p className="empty">Асуулт алга.</p>}
      {qs.map((q) => (
        <article key={q.id} className="card">
          <h2>{q.title}</h2>
          <p className="muted">{q.author_name} · {q.at}</p>
          {q.body && <p className="cap-text">{q.body}</p>}
          {q.author_email.toLowerCase() === v.email.toLowerCase() && (
            <details><summary className="link">Асуултаа засах</summary>
              <form action={updateQuestion.bind(null, q.id)} className="grid" style={{ marginTop: '.5rem' }}>
                <input name="title" defaultValue={q.title} required maxLength={200} />
                <textarea name="body" rows={3} defaultValue={q.body ?? ''} maxLength={4000} />
                <button className="btn alt">Хадгалах</button>
              </form></details>
          )}
          <div className="answers">
            {q.answers.map((a) => (
              <div key={a.id} className="answer">
                <strong>{a.author_name}</strong> <span className="muted">{a.at}{a.edited ? ' · засварласан' : ''}</span>
                <p className="cap-text">{a.body}</p>
                {a.author_email.toLowerCase() === v.email.toLowerCase() && (
                  <details><summary className="link">Засах</summary>
                    <form action={editAnswer.bind(null, a.id)} className="grid"><textarea name="body" rows={3} defaultValue={a.body} required maxLength={4000} /><button className="btn alt">Хадгалах</button></form>
                  </details>
                )}
              </div>
            ))}
          </div>
          <form action={createAnswer.bind(null, q.id)} className="grid">
            <textarea name="body" rows={2} placeholder="Хариулт бичих…" required maxLength={4000} />
            <button className="btn">Хариулах</button>
          </form>
        </article>
      ))}
    </section>
  );
}
