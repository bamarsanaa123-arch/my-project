import Link from 'next/link';
import { connection } from 'next/server';
import { cookies } from 'next/headers';
import { requireAdmin } from '@/lib/admin';
import { photoUrl } from '@/lib/storage';
import Avatar from '@/components/Avatar';
import ImageUploader from '@/components/ImageUploader';
import SubmitButton from '@/components/SubmitButton';
import { changePassword, setMode, updateName } from './actions';

const MSG: Record<string, string> = {
  name: 'Нэр хоосон байж болохгүй.', pw: 'Шинэ нууц үг (код) 2-64 тэмдэгттэй байна.', pwadmin: 'Админы нууц үг 8-аас дээш тэмдэгттэй байна.',
  cur: 'Одоогийн нууц үг буруу байна.', fail: 'Нууц үг солиж чадсангүй. Хуучин нууц үг хэвээр байна.',
};
const OK: Record<string, string> = { name: 'Нэр шинэчлэгдлээ.', mode: 'Горим хадгалагдлаа.', pw: 'Нууц үг солигдлоо.' };

export default async function Page({ searchParams }: { searchParams: Promise<{ e?: string; ok?: string }> }) {
  await connection();
  const v = await requireAdmin();
  const { e, ok } = await searchParams;
  const pwError = e && ['pw', 'pwadmin', 'cur', 'fail'].includes(e) ? MSG[e] : null;
  const m = (await cookies()).get('bu_mode')?.value;
  const mode = m === 'dark' || m === 'auto' ? m : 'light';
  return (
    <section className="wrap">
      <h1>Профайл</h1>
      {e && !pwError && <p className="error" role="alert">{MSG[e] ?? 'Алдаа гарлаа.'}</p>}
      {ok && ok !== 'pw' && <p role="status" className="muted">{OK[ok]}</p>}
      <div className="card grid">
        <div className="row" style={{ justifyContent: 'flex-start', gap: '1rem' }}>
          <Avatar url={v.avatar ? photoUrl(v.avatar) : null} name={v.name} size={72} />
          <div><strong>{v.name}</strong><div className="muted">{v.role === 'owner' ? 'Админ' : 'Энгийн хэрэглэгч'}</div><Link href={`/u/${v.pid}`} className="link">Бусдад харагдах хуудсаа үзэх</Link></div>
        </div>
        <ImageUploader endpoint="/api/avatar" label="Профайл зураг солих" max={480} />
      </div>
      <form action={updateName} className="card grid">
        <h2>Харагдах нэр</h2>
        <input name="name" defaultValue={v.name} required maxLength={60} />
        <button className="btn">Хадгалах</button>
      </form>
      <form action={setMode} className="card grid">
        <h2>Гадаад төрх</h2>
        <label>Горим<select name="mode" defaultValue={mode}><option value="light">Цайвар</option><option value="dark">Бараан</option><option value="auto">Төхөөрөмжийн тохиргоогоор</option></select></label>
        <button className="btn">Хадгалах</button>
      </form>
      <form id="pw" action={changePassword} className="card grid">
        <h2>Нууц үг солих</h2>
        <label>Одоогийн нууц үг<input name="current" type="password" required autoComplete="current-password" /></label>
        <label>Шинэ нууц үг{v.role === 'owner' ? ' (8+ тэмдэгт)' : ' / код (2+ тэмдэгт)'}<input name="next" type="password" required minLength={v.role === 'owner' ? 8 : 2} maxLength={64} autoComplete="new-password" /></label>
        {pwError && <p className="error" role="alert">{pwError}</p>}
        {ok === 'pw' && <p role="status"><strong>✓ {OK.pw}</strong></p>}
        <SubmitButton label="Солих" busy="Сольж байна…" />
      </form>
    </section>
  );
}
