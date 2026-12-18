import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth/server';
import { loginEmail } from '@/lib/admin';
import { derivePassword } from '@/lib/accounts';
import { sql } from '@/lib/db';
import AuthForm from '../form';
import InAppNotice from '@/components/InAppNotice';

async function signIn(_: { error: string; username: string } | null, fd: FormData) {
  'use server';
  const username = String(fd.get('username') ?? '').normalize('NFKC');
  const email = loginEmail(username);
  const password = String(fd.get('password') ?? '');
  const w = await sql`select
    (select count(*)::int from login_attempts where username=${email} and at > now() - interval '15 minutes') as recent,
    (select count(*)::int from login_attempts where username=${email} and at > now() - interval '24 hours') as day`;
  if (w[0].recent >= 5 || w[0].day >= 15) return { username, error: 'Хэт олон буруу оролдлого хийлээ. Хэсэг хугацааны дараа дахин оролдоно уу.' };
  const u = await sql`select code_login from admins where lower(email)=${email}`;
  const attempt = (pw: string) => auth.signIn.email({ email, password: u[0]?.code_login ? derivePassword(email, pw) : pw });
  let { error } = await attempt(password);
  // Утасны гар төгсгөлд нь зай нэмсэн байж болзошгүй тул цэвэрлэсэн хувилбараар нэг дахин оролдоно.
  if (error && password !== password.trim()) ({ error } = await attempt(password.trim()));
  if (error) {
    // Нууц үгийг логт бичихгүй: зөвхөн алдааны төрөл, нэр, хаяг
    console.error('sign-in failed', { status: error.status, code: error.code, message: error.message, email, host: (await headers()).get('host'), ua: ((await headers()).get('user-agent') ?? '').slice(0, 90), length: password.length });
    if (/Invalid origin/i.test(error.message ?? '')) return { username, error: 'Энэ вэб хаяг нэвтрэлтэд зөвшөөрөгдөөгүй байна. Админд хэлнэ үү.' };
    await sql`insert into login_attempts (username) values (${email})`;
    return { username, error: 'Нэвтрэх нэр эсвэл нууц үг буруу байна.' };
  }
  await sql`delete from login_attempts where username=${email}`;
  redirect('/admin');
}

export default function Page() { return <><InAppNotice /><AuthForm action={signIn} /></>; }
