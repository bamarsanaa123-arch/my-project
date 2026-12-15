import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { getCouple, getPhotos, formatDate } from '@/lib/db';
import { photoUrl } from '@/lib/storage';

export default async function CouplePage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const couple = await getCouple(id);
  if (!couple || !couple.is_published) notFound();
  const photos = await getPhotos(id);
  return (
    <section className="wrap">
      <Link href="/" className="quiet">← Бүх хос</Link>
      <h1 className="title">{couple.title}</h1>
      {couple.event_date && <p className="muted">{formatDate(couple.event_date)}</p>}
      {couple.description && <p className="lead">{couple.description}</p>}
      {photos.length === 0 ? <p className="empty">Энэ хосод зураг оруулаагүй байна.</p> : (
        <div className="masonry">
          {photos.map((p) => (
            <a key={p.id} href={photoUrl(p.storage_key)} target="_blank" rel="noreferrer" className="tile">
              <img src={photoUrl(p.storage_key)} alt={couple.title} loading="lazy" />
            </a>
          ))}
        </div>
      )}
    </section>
  );
}
