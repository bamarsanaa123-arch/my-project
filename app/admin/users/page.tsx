import Link from 'next/link';
import { Suspense } from 'react';
import { requireOwner } from '@/lib/admin';
import { sql } from '@/lib/db';
import { createUser, removeUser } from './actions';

async function Panel({ searchParams }: { searchParams: Promise<{ e?: string; ok?: string }> }) {
  await requireOwner();
  const { e, ok } = await searchParams;
  const rows = (await sql`select email, role from admins order by role, created_at`) as { email: string; role: string }[];
  return (
    <section className="wrap">
      <Link href="/admin" className="quiet">← Админ</Link>
      <h1 className="title">Хэрэглэгчид</h1>
      <form action={createUser} className="card grid">
        <h2>Шинэ хэрэглэгч үүсгэх</h2>
        <label>Нэвтрэх нэр (латин үсэг, тоо)<input name="username" required autoCapitalize="none" /></label>
        <label>Нууц үг (8+ тэмдэгт)<input name="password" type="text" required minLength={8} /></label>
        {e && <p className="error" role="alert">{e}</p>}
        {ok && <p role="status" className="muted">Хэрэглэгч үүслээ. Нэр, нууц үгийг түүнд өгнө үү.</p>}
        <button className="btn">Үүсгэх</button>
      </form>
      <div className="list">
        {rows.map((u) => (
          <div key={u.email} className="item">
            <div style={{ flex: 1 }}><strong>{u.email.replace('@hosiin-tsom.app', '')}</strong><div className="muted">{u.role === 'owner' ? 'Админ' : 'Ажилтан (хос, зураг удирдана)'}</div></div>
            {u.role === 'staff' && <form action={removeUser.bind(null, u.email)}><button className="link danger-text">Эрхийг хасах</button></form>}
          </div>
        ))}
      </div>
    </section>
  );
}
export default function Page({ searchParams }: { searchParams: Promise<{ e?: string; ok?: string }> }) {
  return <Suspense fallback={<p className="empty">Ачаалж байна…</p>}><Panel searchParams={searchParams} /></Suspense>;
}
