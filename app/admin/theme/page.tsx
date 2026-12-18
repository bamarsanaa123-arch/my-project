import Link from 'next/link';
import { Suspense } from 'react';
import { requireOwner } from '@/lib/admin';
import { getTheme } from '@/lib/theme';
import ThemeForm from '@/components/ThemeForm';
import ImageUploader from '@/components/ImageUploader';
import StickerUploader from '@/components/StickerUploader';
import { photoUrl } from '@/lib/storage';
import { sql } from '@/lib/db';
import { deleteSticker, renameSticker, resetLogo, saveTheme } from './actions';

async function Panel({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  await requireOwner();
  const theme = await getTheme();
  const stickers = (await sql`select id, storage_key, name from stickers order by created_at desc`) as { id: string; storage_key: string; name: string | null }[];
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
      <div className="card grid">
        <h2>Стикер ({stickers.length})</h2>
        <p className="muted" style={{ margin: 0 }}>Нэмсэн стикер чатын стикер самбарт гарч, хэрэглэгчид бие бие рүүгээ илгээнэ. PNG, WebP, GIF (хөдөлгөөнт ч болно), 2MB хүртэл. Нэр нь стикер хайхад ашиглагдана.</p>
        <StickerUploader />
        {stickers.length > 0 && (
          <div className="sticker-grid admin">
            {stickers.map((s) => (
              <div key={s.id} className="sticker-item"><img src={photoUrl(s.storage_key)} alt={s.name ?? 'Стикер'} />
                <form action={renameSticker.bind(null, s.id)} className="row" style={{ flexWrap: 'nowrap', gap: '.3rem' }}>
                  <input name="name" defaultValue={s.name ?? ''} placeholder="Нэр" maxLength={60} style={{ width: 96, padding: '.25rem .4rem', fontSize: '.8rem' }} />
                  <button className="link" style={{ fontSize: '.8rem' }}>OK</button>
                </form>
                <form action={deleteSticker.bind(null, s.id)}><button className="link danger-text">Устгах</button></form></div>
            ))}
          </div>
        )}
      </div>
      <ThemeForm initial={theme} action={saveTheme} />
    </section>
  );
}
export default function Page({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  return <Suspense fallback={<p className="empty">Ачаалж байна…</p>}><Panel searchParams={searchParams} /></Suspense>;
}
