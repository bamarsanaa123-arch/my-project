'use client';
import { useActionState } from 'react';

type Action = (prev: { error: string } | null, fd: FormData) => Promise<{ error: string } | null>;

export default function AuthForm({ action }: { action: Action }) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form action={formAction} className="card auth">
      <h1>Нэвтрэх</h1>
      <label>Нэвтрэх нэр<input name="username" required autoComplete="username" autoCapitalize="none" /></label>
      <label>Нууц үг<input name="password" type="password" required autoComplete="current-password" /></label>
      {state?.error && <p className="error" role="alert">{state.error}</p>}
      <button className="btn" disabled={pending}>{pending ? 'Түр хүлээнэ үү…' : 'Нэвтрэх'}</button>
    </form>
  );
}
