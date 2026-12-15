import Link from 'next/link';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth/server';
import AuthForm from '../form';

async function signIn(_: { error: string } | null, fd: FormData) {
  'use server';
  const { error } = await auth.signIn.email({ email: String(fd.get('email')), password: String(fd.get('password')) });
  if (error) return { error: 'Имэйл эсвэл нууц үг буруу байна.' };
  redirect('/admin');
}

export default function Page() {
  return (<><AuthForm action={signIn} /><p className="center"><Link href="/auth/sign-up" className="quiet">Анх удаа орж байна уу? Бүртгүүлэх</Link></p></>);
}
