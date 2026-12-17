import Link from 'next/link';
import { Suspense } from 'react';
import { requireOwner } from '@/lib/admin';
import { getTheme } from '@/lib/theme';
import ThemeForm from '@/components/ThemeForm';
import ImageUploader from '@/components/ImageUploader';
import { photoUrl } from '@/lib/storage';
import { resetLogo, saveTheme } from './actions';

async function Panel({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  await requireOwner();
  const theme = await getTheme();
  const { saved } = await searchParams;
  return (
    <section className="wrap">
      <Link href="/" className="quiet">← Нүүр</Link>
      <h1 className="title">Загвар</h1>
      {saved && <p role="status" className="muted">Хадгалагдлаа. Нүүр хуудсыг шинэчилж харна уу.</p>}
      <div className="card grid">
        <h2>Лого зураг</h2>
        <img src={theme.logoKey ? photoUrl(theme.logoKey) : '/logo.png'} alt="Одоогийн лого" width={72} height={72} style={{ borderRadius: 14 }} />
        <ImageUploader endpoint="/api/logo" label="Лого солих" max={400} />
        {theme.logoKey && <form action={resetLogo}><button className="link">Анхны лого (муур) руу буцаах</button></form>}
      </div>
      <ThemeForm initial={theme} action={saveTheme} />
    </section>
  );
}
export default function Page({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  return <Suspense fallback={<p className="empty">Ачаалж байна…</p>}><Panel searchParams={searchParams} /></Suspense>;
}
