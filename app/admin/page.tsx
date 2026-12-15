import Link from 'next/link';
import { Suspense } from 'react';
import { requireAdmin } from '@/lib/admin';
import { listCouples, formatDate } from '@/lib/db';
import { photoUrl } from '@/lib/storage';
import { createCouple, signOut } from './actions';

async function Panel() {
  const { email, role } = await requireAdmin();
  const couples = await listCouples(false);
  return (
    <section className="wrap">
      <div className="row"><h1>Админ</h1>{role === 'owner' && <span className="row" style={{ justifyContent: 'flex-start' }}><Link href="/admin/theme" className="btn alt">Загвар</Link><Link href="/admin/users" className="btn alt">Хэрэглэгчид</Link></span>}<form action={signOut}><span className="muted">{email} </span><button className="link">Гарах</button></form></div>
      <form action={createCouple} className="card grid">
        <h2>Шинэ хос нэмэх</h2>
        <label>Гарчиг (жишээ: Сараа & Бат)<input name="title" required /></label>
        <label>Огноо<input name="event_date" type="date" /></label>
        <label>Тайлбар<textarea name="description" rows={3} /></label>
        <button className="btn">Хос үүсгэх</button>
      </form>
      <h2>Бүх хос</h2>
      {couples.length === 0 && <p className="empty">Хос хараахан нэмээгүй байна.</p>}
      <div className="list">
        {couples.map((c) => (
          <Link key={c.id} href={`/admin/${c.id}`} className="item">
            {c.cover_key ? <img src={photoUrl(c.cover_key)} alt="" /> : <div className="ph sm" />}
            <div><strong>{c.title}</strong><div className="muted">{formatDate(c.event_date)} {c.photo_count} зураг {c.is_published ? '' : '(нуусан)'}</div></div>
          </Link>
        ))}
      </div>
    </section>
  );
}
export default function Page() { return <Suspense fallback={<p className="empty">Ачаалж байна…</p>}><Panel /></Suspense>; }
