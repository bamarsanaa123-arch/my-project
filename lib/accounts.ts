import { createHmac } from 'crypto';

/** Богино кодыг (жишээ 42) Neon Auth-ийн шаардлагад нийцсэн урт нууц үг болгон хувиргана. */
export const derivePassword = (email: string, code: string) =>
  createHmac('sha256', process.env.NEON_AUTH_COOKIE_SECRET!).update(`bu-code:${email.toLowerCase()}:${code}`).digest('hex');

export async function signUpUser(origin: string, email: string, password: string, name: string) {
  const r = await fetch(`${process.env.NEON_AUTH_BASE_URL}/sign-up/email`, {
    method: 'POST', headers: { 'content-type': 'application/json', origin },
    body: JSON.stringify({ email, password, name }),
  });
  if (r.ok) return { ok: true as const };
  let code = 'UNKNOWN';
  try { const j = await r.json(); code = String(j?.code ?? j?.error?.code ?? j?.message ?? 'UNKNOWN').replace(/[^A-Za-z0-9_ ]/g, '').slice(0, 50); } catch {}
  console.error('sign-up failed', r.status, code);
  return { ok: false as const, status: r.status, code };
}
