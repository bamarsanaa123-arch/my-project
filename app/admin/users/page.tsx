import Link from 'next/link';
import { Suspense } from 'react';
import { requireOwner } from '@/lib/admin';
import { sql } from '@/lib/db';
import { createUser, removeUser } from './actions';

const ERR: Record<string, string> = { name: 'Нэр 3-30 тэмдэгт, зөвхөн латин үсэг, тоо байна.', pw: 'Нууц үг 8-аас дээш тэмдэгттэй байна.', fail: 'Бүртгэл үүсгэж чадсангүй.' };

async function Panel({ searchParams }: { searchParams: Promise<{ e?: string; ok?: string; s?: string; c?: string }> }) {
  const { e, ok, s: st, c } = await searchParams;
  const hint = c?.toUpperCase().includes('EXIST') ? 'Энэ нэр аль хэдийн бүртгэлтэй байна.' : c?.toUpperCase().includes('ORIGIN') ? 'Сайтын домэйн Neon Auth-д итгэмжлэгдээгүй байна.' : '';
  const me = await requireOwner();
  const rows = (await sql`select email, role, display_name from admins order by role, created_at`) as { email: string; role: string; display_name: string | null }[];
  return (
    <section className="wrap">
      <Link href="/" className="quiet">← Нүүр</Link>
      <h1 className="title">Хэрэглэгчид</h1>
      <form action={createUser} className="card grid">
        <h2>Шинэ хэрэглэгч үүсгэх</h2>
        <label>Харагдах нэр<input name="name" /></label>
        <label>Нэвтрэх нэр (латин үсэг, тоо)<input name="username" required autoCapitalize="none" /></label>
        <label>Нууц үг (8+ тэмдэгт)<input name="password" type="text" required minLength={8} /></label>
        {e && <p className="error" role="alert">{ERR[e] ?? 'Алдаа гарлаа.'} {hint}{st ? ` (код: ${st} ${c ?? ''})` : ''}</p>}
        {ok && <p role="status" className="muted">Хэрэглэгч үүслээ. Нэр, нууц үгийг түүнд өгнө үү.</p>}
        <label>Эрх<select name="role" defaultValue="staff"><option value="staff">Энгийн хэрэглэгч (зураг пост, чат)</option><option value="owner">Админ (бүрэн эрх)</option></select></label>
        <button className="btn">Үүсгэх</button>
      </form>
      <div className="list">
        {rows.map((u) => (
          <div key={u.email} className="item">
            <div style={{ flex: 1 }}><strong>{u.display_name || u.email.replace('@hosiin-tsom.app', '')}</strong><div className="muted">{u.email.replace('@hosiin-tsom.app', '')} · {u.role === 'owner' ? 'Админ' : 'Энгийн хэрэглэгч'}</div></div>
            {u.email.toLowerCase() !== me.email.toLowerCase() && <form action={removeUser.bind(null, u.email)}><button className="link danger-text">Хасах</button></form>}
          </div>
        ))}
      </div>
    </section>
  );
}
export default function Page({ searchParams }: { searchParams: Promise<{ e?: string; ok?: string; s?: string; c?: string }> }) {
  return <Suspense fallback={<p className="empty">Ачаалж байна…</p>}><Panel searchParams={searchParams} /></Suspense>;
}
