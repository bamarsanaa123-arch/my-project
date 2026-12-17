import Link from 'next/link';
import { Suspense } from 'react';
import { requireOwner } from '@/lib/admin';
import { sql } from '@/lib/db';
import SubmitButton from '@/components/SubmitButton';
import { createUser, removeUser, renameUser, resetPassword, unlockUser } from './actions';

type SP = { e?: string; ok?: string; reset?: string; s?: string; c?: string; rn?: string; rm?: string };
const ERR: Record<string, string> = {
  name: 'Нэр 3-30 тэмдэгт, зөвхөн латин үсэг, тоо байна.',
  pw: 'Нууц үг (код) 2-64 тэмдэгттэй байна.',
  pwadmin: 'Админ эрхтэй хэрэглэгчийн нууц үг 8-аас дээш тэмдэгттэй байна.',
  fail: 'Үйлдэл амжилтгүй боллоо.',
};

const isFor = (v: string | undefined, email: string) => v?.toLowerCase() === email.toLowerCase();

const RENAME: Record<string, string> = {
  ok: '✓ Нэвтрэх нэр амжилттай солигдлоо.', name: 'Нэр 3-30 латин үсэг, тоо байна.', taken: 'Энэ нэр бүртгэлтэй байна.',
  code: 'Энгийн хэрэглэгчийн кодыг (2+ тэмдэгт) хамт оруулна уу.', reset: 'Нэр солигдсон ч код хадгалагдсангүй. Нууц үгийг нь шинэчилнэ үү.', fail: 'Нэр солиж чадсангүй.',
};

async function Panel({ searchParams }: { searchParams: Promise<SP> }) {
  const me = await requireOwner();
  const { e, ok, reset, s: st, c, rn, rm } = await searchParams;
  const hint = c?.toUpperCase().includes('EXIST') ? 'Энэ нэр аль хэдийн бүртгэлтэй байна.' : c?.toUpperCase().includes('ORIGIN') ? 'Сайтын домэйн Neon Auth-д итгэмжлэгдээгүй байна.' : '';
  const rows = (await sql`select email, role, display_name from admins order by role, created_at`) as { email: string; role: string; display_name: string | null }[];
  // Нэвтрэх хуудасны хязгаартай ижил: 15 минутад 5, 24 цагт 15
  const locked = new Set(((await sql`select username from login_attempts where at > now() - interval '24 hours'
    group by username having count(*) >= 15 or count(*) filter (where at > now() - interval '15 minutes') >= 5`) as { username: string }[]).map((r) => r.username));
  const resets = new Map(((await sql`select username, code, to_char(expires_at at time zone 'Asia/Ulaanbaatar', 'HH24:MI') as until
    from password_resets where expires_at > now() and tries < 5`) as { username: string; code: string; until: string }[]).map((r) => [r.username, r]));
  return (
    <section className="wrap">
      <Link href="/" className="quiet">← Нүүр</Link>
      <h1 className="title">Хэрэглэгчид</h1>
      <form action={createUser} className="card grid">
        <h2>Шинэ хэрэглэгч үүсгэх</h2>
        <label>Харагдах нэр<input name="name" /></label>
        <label>Нэвтрэх нэр (латин үсэг, тоо)<input name="username" required autoCapitalize="none" /></label>
        <label>Нууц үг / код (энгийн хэрэглэгч 2+, админ 8+ тэмдэгт)<input name="password" type="text" autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete="off" required minLength={2} maxLength={64} /></label>
        <label>Эрх<select name="role" defaultValue="staff"><option value="staff">Энгийн хэрэглэгч (зураг пост, чат)</option><option value="owner">Админ (бүрэн эрх)</option></select></label>
        {e && <p className="error" role="alert">{ERR[e] ?? 'Алдаа гарлаа.'} {hint}{st ? ` (код: ${st} ${c ?? ''})` : ''}</p>}
        {ok && <p role="status" className="muted">Хэрэглэгч үүслээ. Нэр, нууц үгийг түүнд өгнө үү.</p>}
        <button className="btn">Үүсгэх</button>
      </form>
      <div className="list">
        {rows.map((u) => {
          const isMe = u.email.toLowerCase() === me.email.toLowerCase();
          return (
            <div key={u.email} className="item" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
              <div className="row">
                <div><strong>{u.display_name || u.email.replace('@hosiin-tsom.app', '')}</strong><div className="muted">{u.email.replace('@hosiin-tsom.app', '')} · {u.role === 'owner' ? 'Админ' : 'Энгийн хэрэглэгч'}</div></div>
                {!isMe && <form action={removeUser.bind(null, u.email)}><button className="link danger-text">Хасах</button></form>}
              </div>
              {resets.has(u.email.toLowerCase()) && (
                <p role="status">🔑 Сэргээх код: <strong style={{ fontSize: '1.25rem', letterSpacing: '.15em' }}>{resets.get(u.email.toLowerCase())!.code}</strong> <span className="muted">({resets.get(u.email.toLowerCase())!.until} хүртэл)</span></p>
              )}
              {locked.has(u.email.toLowerCase()) && (
                <form action={unlockUser.bind(null, u.email)} className="row" style={{ justifyContent: 'flex-start' }}>
                  <span className="error">🔒 Түгжигдсэн</span>
                  <SubmitButton label="Түгжээ гаргах" busy="Гаргаж байна…" className="btn alt" />
                </form>
              )}
              {!isMe && (
                <details open={isFor(rn, u.email)}>
                  <summary className="link">Нэвтрэх нэр солих</summary>
                  <form action={renameUser.bind(null, u.email)} className="row" style={{ marginTop: '.5rem', justifyContent: 'flex-start' }}>
                    <input name="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete="off" required minLength={3} maxLength={30} placeholder="Шинэ нэвтрэх нэр" />
                    {u.role !== 'owner' && <input name="code" autoCapitalize="none" autoCorrect="off" autoComplete="off" maxLength={64} placeholder="Код" />}
                    <SubmitButton label="Нэр солих" busy="Сольж байна…" className="btn alt" />
                  </form>
                  {isFor(rn, u.email) && rm && <p role="status"><strong>{RENAME[rm]}</strong></p>}
                </details>
              )}
              {!isMe && (
                <details open={isFor(reset, u.email)}>
                  <summary className="link">Нууц үг солих</summary>
                  <form action={resetPassword.bind(null, u.email)} className="row" style={{ marginTop: '.5rem', justifyContent: 'flex-start' }}>
                    <input name="password" autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete="off" required minLength={u.role === 'owner' ? 8 : 2} maxLength={64} placeholder={u.role === 'owner' ? '8+ тэмдэгт' : 'Шинэ код (жишээ: 42)'} />
                    <SubmitButton label="Солих" busy="Сольж байна…" className="btn alt" />
                  </form>
                  {isFor(reset, u.email) && <p role="status"><strong>✓ Нууц үг амжилттай солигдлоо.</strong></p>}
                </details>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
export default function Page({ searchParams }: { searchParams: Promise<SP> }) {
  return <Suspense fallback={<p className="empty">Ачаалж байна…</p>}><Panel searchParams={searchParams} /></Suspense>;
}
