import Link from 'next/link';
import { connection } from 'next/server';
import { requireOwner } from '@/lib/admin';
import { sql } from '@/lib/db';

type Day = { day: string; views: number; visitors: number };

export default async function Page({ searchParams }: { searchParams: Promise<{ d?: string }> }) {
  await connection();
  await requireOwner();
  const raw = Number((await searchParams).d);
  const d = [7, 30, 90].includes(raw) ? raw : 30;
  const [tot, days, pages, counts, posters] = await Promise.all([
    sql`select count(*)::int as views, count(distinct visitor_id)::int as visitors, count(distinct user_email)::int as members from page_views where created_at > now() - make_interval(days => ${d})`,
    sql`select to_char(created_at at time zone 'Asia/Ulaanbaatar','MM-DD') as day, count(*)::int as views, count(distinct visitor_id)::int as visitors
        from page_views where created_at > now() - make_interval(days => ${d}) group by 1 order by 1`,
    sql`select path, count(*)::int as c from page_views where created_at > now() - make_interval(days => ${d}) group by path order by c desc limit 8`,
    sql`select (select count(*)::int from posts where created_at > now() - make_interval(days => ${d})) as posts,
               (select count(*)::int from chat_messages where created_at > now() - make_interval(days => ${d})) as msgs,
               (select count(*)::int from questions where created_at > now() - make_interval(days => ${d})) as qs,
               (select count(*)::int from answers where created_at > now() - make_interval(days => ${d})) as ans`,
    sql`select author_name, count(*)::int as c from posts where created_at > now() - make_interval(days => ${d}) group by author_name order by c desc limit 5`,
  ]);
  const t = tot[0], c = counts[0];
  const max = Math.max(1, ...(days as Day[]).map((x) => x.views));
  const cards = [['Үзэлт', t.views], ['Зочид (давтагдахгүй)', t.visitors], ['Нэвтэрсэн гишүүд', t.members], ['Пост', c.posts], ['Чат мессеж', c.msgs], ['Асуулт', c.qs], ['Хариулт', c.ans]];
  return (
    <section>
      <div className="row"><h1>Хяналтын самбар</h1>
        <span className="row" style={{ gap: '.4rem' }}>{[7, 30, 90].map((n) => <Link key={n} href={`/dashboard?d=${n}`} className={`btn ${n === d ? '' : 'alt'}`}>{n} хоног</Link>)}</span>
      </div>
      <div className="stats">{cards.map(([k, v]) => <div key={String(k)} className="card stat"><span className="muted">{k}</span><strong>{v as number}</strong></div>)}</div>
      <div className="card">
        <h2>Өдөр бүрийн үзэлт</h2>
        {days.length === 0 ? <p className="empty">Өгөгдөл хараахан алга. Үзэлт өнөөдрөөс бүртгэгдэж эхэлнэ.</p> : (
          <div className="bars" role="img" aria-label="Өдөр бүрийн үзэлт">
            {(days as Day[]).map((x) => (
              <div key={x.day} className="bar-col" title={`${x.day}: ${x.views} үзэлт, ${x.visitors} зочин`}>
                <div className="bar-fill" style={{ height: `${Math.max(4, (x.views / max) * 100)}%` }} />
                <small>{x.day.slice(3)}</small>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="two">
        <div className="card"><h2>Хамгийн их үзсэн хуудас</h2>{pages.length === 0 ? <p className="muted">Алга</p> : pages.map((p) => <div key={p.path} className="row"><span>{p.path}</span><strong>{p.c}</strong></div>)}</div>
        <div className="card"><h2>Хамгийн идэвхтэй нийтлэгч</h2>{posters.length === 0 ? <p className="muted">Алга</p> : posters.map((p) => <div key={p.author_name} className="row"><span>{p.author_name}</span><strong>{p.c}</strong></div>)}</div>
      </div>
    </section>
  );
}
