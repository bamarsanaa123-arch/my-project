'use client';
import { useActionState } from 'react';

type Action = (prev: { error: string } | null, fd: FormData) => Promise<{ error: string } | null>;

export default function AuthForm({ action, signup }: { action: Action; signup?: boolean }) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form action={formAction} className="card auth">
      <h1>{signup ? 'Админ бүртгүүлэх' : 'Админ нэвтрэх'}</h1>
      {signup && <label>Нэр<input name="name" required /></label>}
      <label>Имэйл<input name="email" type="email" required autoComplete="email" /></label>
      <label>Нууц үг<input name="password" type="password" required minLength={8} autoComplete={signup ? 'new-password' : 'current-password'} /></label>
      {state?.error && <p className="error" role="alert">{state.error}</p>}
      <button className="btn" disabled={pending}>{pending ? 'Түр хүлээнэ үү…' : signup ? 'Бүртгүүлэх' : 'Нэвтрэх'}</button>
    </form>
  );
}
