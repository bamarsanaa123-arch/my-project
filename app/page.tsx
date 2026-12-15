import Link from 'next/link';
import { connection } from 'next/server';
import { listCouples, formatDate } from '@/lib/db';
import { photoUrl } from '@/lib/storage';

export default async function Home() {
  await connection();
  const couples = await listCouples(true);
  const withCover = couples.filter((c) => c.cover_key);
  const hero = withCover[0];
  const rest = couples.filter((c) => c.id !== hero?.id);

  if (!couples.length) return <p className="empty">Одоогоор нийтлэгдсэн хос алга. Админ хэсгээс эхний хосоо нэмнэ үү.</p>;

  return (
    <>
      {hero && (
        <section className="hero">
          <Link href={`/couples/${hero.id}`} className="hero-img"><img src={photoUrl(hero.cover_key!)} alt={hero.title} /></Link>
          <div className="hero-text">
            <h1>{hero.title}</h1>
            {hero.event_date && <p className="muted">{formatDate(hero.event_date)}</p>}
            {hero.description && <p className="lead">{hero.description}</p>}
            <Link href={`/couples/${hero.id}`} className="btn">Цомгийг үзэх ({hero.photo_count} зураг)</Link>
          </div>
        </section>
      )}
      {rest.length > 0 && (
        <section className="wrap">
          <h2>Бүх хос</h2>
          <div className="masonry">
            {rest.map((c) => (
              <Link key={c.id} href={`/couples/${c.id}`} className="tile">
                {c.cover_key ? <img src={photoUrl(c.cover_key)} alt={c.title} loading="lazy" /> : <div className="ph">Зураггүй</div>}
                <span className="cap">{c.title}</span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
