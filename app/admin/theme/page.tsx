import Link from 'next/link';
import { Suspense } from 'react';
import { requireOwner } from '@/lib/admin';
import { getTheme } from '@/lib/theme';
import ThemeForm from '@/components/ThemeForm';
import { saveTheme } from './actions';

async function Panel({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  await requireOwner();
  const theme = await getTheme();
  const { saved } = await searchParams;
  return (
    <section className="wrap">
      <Link href="/admin" className="quiet">← Админ</Link>
      <h1 className="title">Загвар</h1>
      {saved && <p role="status" className="muted">Хадгалагдлаа. Нүүр хуудсыг шинэчилж харна уу.</p>}
      <ThemeForm initial={theme} action={saveTheme} />
    </section>
  );
}
export default function Page({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  return <Suspense fallback={<p className="empty">Ачаалж байна…</p>}><Panel searchParams={searchParams} /></Suspense>;
}
