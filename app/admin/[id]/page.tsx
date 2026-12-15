import Link from 'next/link';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/admin';
import { getCouple, getPhotos, formatDate } from '@/lib/db';
import { photoUrl } from '@/lib/storage';
import Uploader from '@/components/Uploader';
import { removeCouple, removePhoto, setCover, togglePublish } from '../actions';

async function Manage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const couple = await getCouple(id);
  if (!couple) notFound();
  const photos = await getPhotos(id);
  return (
    <section className="wrap">
      <Link href="/admin" className="quiet">← Админ</Link>
      <h1 className="title">{couple.title}</h1>
      <p className="muted">{formatDate(couple.event_date)} {couple.is_published ? 'Нийтлэгдсэн' : 'Нуусан'}</p>
      <div className="row">
        <form action={togglePublish.bind(null, id, !couple.is_published)}><button className="btn alt">{couple.is_published ? 'Нуух' : 'Нийтлэх'}</button></form>
        <Link href={`/couples/${id}`} className="btn alt">Вэбээр харах</Link>
        <form action={removeCouple.bind(null, id)}><button className="btn danger">Хосыг устгах</button></form>
      </div>
      <Uploader coupleId={id} />
      <div className="masonry">
        {photos.map((p) => (
          <figure key={p.id} className="tile">
            <img src={photoUrl(p.storage_key)} alt="" loading="lazy" />
            <figcaption className="row">
              {p.is_cover ? <span className="muted">Нүүр зураг</span> : <form action={setCover.bind(null, id, p.id)}><button className="link">Нүүр болгох</button></form>}
              <form action={removePhoto.bind(null, id, p.id)}><button className="link danger-text">Устгах</button></form>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return <Suspense fallback={<p className="empty">Ачаалж байна…</p>}><Manage params={params} /></Suspense>;
}
