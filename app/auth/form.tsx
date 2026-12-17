'use client';
import { useActionState } from 'react';

type State = { error: string; username: string } | null;
type Action = (prev: State, fd: FormData) => Promise<State>;

export default function AuthForm({ action }: { action: Action }) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form action={formAction} className="card auth">
      <h1>Нэвтрэх</h1>
      <label>Нэвтрэх нэр<input name="username" defaultValue={state?.username} required autoComplete="username" autoCapitalize="none" /></label>
      <label>Нууц үг<input name="password" type="password" required autoComplete="current-password" /></label>
      {state?.error && <p className="error" role="alert">{state.error}</p>}
      <button className="btn" disabled={pending}>{pending ? 'Түр хүлээнэ үү…' : 'Нэвтрэх'}</button>
    </form>
  );
}
