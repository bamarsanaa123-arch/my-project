'use client';
import Link from 'next/link';
import { useActionState } from 'react';
import { confirmCode, requestCode, type State } from './actions';

const start: State = { username: '', step: 'name' };

function CodeStep({ username }: { username: string }) {
  const [state, action, pending] = useActionState(confirmCode, { username, step: 'code' } as State);
  if (state.step === 'done') return (
    <div className="card auth">
      <p role="status"><strong>✓ Нууц үг амжилттай солигдлоо.</strong></p>
      <Link href="/auth/sign-in" className="btn">Нэвтрэх</Link>
    </div>
  );
  return (
    <form action={action} className="card auth">
      <h1>Код оруулах</h1>
      <p className="muted">Админаас 8 оронтой кодоо аваад 15 минутын дотор оруулна уу.</p>
      <input type="hidden" name="username" value={username} />
      <label>8 оронтой код<input name="code" required inputMode="numeric" autoComplete="one-time-code" maxLength={8} /></label>
      <label>Шинэ нууц үг<input name="password" type="password" required maxLength={64} autoComplete="new-password" /></label>
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <button className="btn" disabled={pending}>{pending ? 'Түр хүлээнэ үү…' : 'Хадгалах'}</button>
    </form>
  );
}

export default function Page() {
  const [state, action, pending] = useActionState(requestCode, start);
  if (state.step === 'code') return <CodeStep username={state.username} />;
  return (
    <form action={action} className="card auth">
      <h1>Нууц үг сэргээх</h1>
      <label>Нэвтрэх нэр<input name="username" required autoCapitalize="none" autoComplete="username" /></label>
      <button className="btn" disabled={pending}>{pending ? 'Түр хүлээнэ үү…' : 'Код авах'}</button>
      <Link href="/auth/sign-in" className="link">Буцах</Link>
    </form>
  );
}
