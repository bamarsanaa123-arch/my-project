import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth/server';
import { isAdminEmail } from '@/lib/admin';
import AuthForm from '../form';

async function signUp(_: { error: string } | null, fd: FormData) {
  'use server';
  const email = String(fd.get('email'));
  if (!(await isAdminEmail(email))) return { error: 'Энэ имэйл админаар бүртгэгдээгүй байна.' };
  const { error } = await auth.signUp.email({ email, name: String(fd.get('name')), password: String(fd.get('password')) });
  if (error) return { error: error.message || 'Бүртгэл үүсгэж чадсангүй.' };
  redirect('/admin');
}

export default function Page() { return <AuthForm action={signUp} signup />; }
