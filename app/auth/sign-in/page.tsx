import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth/server';
import { loginEmail } from '@/lib/admin';
import AuthForm from '../form';

async function signIn(_: { error: string } | null, fd: FormData) {
  'use server';
  const { error } = await auth.signIn.email({ email: loginEmail(String(fd.get('username'))), password: String(fd.get('password')) });
  if (error) return { error: 'Нэвтрэх нэр эсвэл нууц үг буруу байна.' };
  redirect('/admin');
}

export default function Page() { return <AuthForm action={signIn} />; }
