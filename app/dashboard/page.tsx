import Link from 'next/link';
import { connection } from 'next/server';
import { requireOwner } from '@/lib/admin';
import { sql } from '@/lib/db';
import { getTheme } from '@/lib/theme';
import { EMOJI, MONTHS, PALETTES, RATING_LABELS, WEEKDAYS, fmtDay, monthCells, nextMonthStart, parseMonth, shiftMonth, todayUB } from '@/lib/calendar';
import { addItem, deleteItem, rateItem, toggleDone, updateItem } from './actions';

type SP = { tab?: string; m?: string; day?: string; d?: string };
type Item = { id: string; day: string; kind: 'goal' | 'meeting'; title: string; notes: string | null; done: boolean; rating: number | null; rating_note: string | null };
type Day = { day: string; views: number; visitors: number };

export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  await connection();
  await requireOwner();
  const sp = await searchParams;
  const tab = sp.tab === 'stats' ? 'stats' : 'calendar';
  return (
    <section>
      <div className="row"><h1>Хяналтын самбар</h1>
        <span className="row" style={{ gap: '.4rem' }}>
          <Link href="/dashboard" className={`btn ${tab === 'calendar' ? '' : 'alt'}`}>Календарь</Link>
          <Link href="/dashboard?tab=stats" className={`btn ${tab === 'stats' ? '' : 'alt'}`}>Статистик</Link>
        </span>
      </div>
      {tab === 'calendar' ? <CalendarTab sp={sp} /> : <StatsTab d={Number(sp.d)} />}
    </section>
  );
}

async function CalendarTab({ sp }: { sp: SP }) {
  const t = await getTheme();
  const { ym, y, mo } = parseMonth(sp.m);
  const today = todayUB();
  const sel = /^\d{4}-\d{2}-\d{2}$/.test(sp.day ?? '') && sp.day!.startsWith(ym) ? sp.day! : null;
  const items = (await sql`select id, to_char(day,'YYYY-MM-DD') as day, kind, title, notes, done, rating, rating_note
    from calendar_items where day >= ${ym + '-01'}::date and day < ${nextMonthStart(ym)}::date order by day, kind desc, created_at`) as Item[];
  const byDay = new Map<string, Item[]>();
  for (const it of items) byDay.set(it.day, [...(byDay.get(it.day) ?? []), it]);
  const dayRating = (day: string) => {
    const r = (byDay.get(day) ?? []).filter((i) => i.kind === 'meeting' && i.rating).map((i) => i.rating!);
    return r.length ? Math.round(r.reduce((a, b) => a + b, 0) / r.length) : 0;
  };
  const cells = monthCells(ym, t.calStart);
  const rated = items.filter((i) => i.kind === 'meeting' && i.rating);
  const avg = rated.length ? (rated.reduce((a, i) => a + i.rating!, 0) / rated.length).toFixed(1) : '–';
  const goals = items.filter((i) => i.kind === 'goal');
  const pal = PALETTES[t.calPalette];
  const vars: Record<string, string> = {};
  pal.colors.forEach((c, i) => { vars[`--rc${i + 1}`] = c; vars[`--rt${i + 1}`] = pal.text[i]; });
  const ratedDays = [...new Set(rated.map((i) => i.day))];
  const link = (m: string, day?: string) => `/dashboard?m=${m}${day ? `&day=${day}` : ''}`;
  const dayItems = sel ? byDay.get(sel) ?? [] : [];
  const canRate = sel ? sel <= today : false;

  return (
    <>
      <div className="card">
        <div className="row">
          <Link href={link(shiftMonth(ym, -1))} className="btn alt" aria-label="Өмнөх сар">‹</Link>
          <strong style={{ fontSize: '1.2rem' }}>{y} оны {MONTHS[mo - 1]}</strong>
          <span className="row" style={{ gap: '.4rem' }}>
            <Link href={link(today.slice(0, 7), today)} className="btn alt">Өнөөдөр</Link>
            <Link href={link(shiftMonth(ym, 1))} className="btn alt" aria-label="Дараах сар">›</Link>
          </span>
        </div>
        <div className="stats" style={{ margin: '.8rem 0' }}>
          <div className="card stat"><span className="muted">Дундаж үнэлгээ</span><strong>{avg}</strong></div>
          <div className="card stat"><span className="muted">Үнэлсэн уулзалт</span><strong>{rated.length}</strong></div>
          <div className="card stat"><span className="muted">Зорилго (биелсэн)</span><strong>{goals.filter((g) => g.done).length}/{goals.length}</strong></div>
        </div>
        <div className={`cal ${t.calSize}`} style={vars as React.CSSProperties}>
          {WEEKDAYS[t.calStart].map((w) => <div key={w} className="cal-h">{w}</div>)}
          {cells.map((c, i) => {
            if (!c) return <div key={i} />;
            const r = dayRating(c);
            const its = byDay.get(c) ?? [];
            const g = its.filter((x) => x.kind === 'goal').length, mt = its.filter((x) => x.kind === 'meeting').length;
            const fill = t.calRating === 'fill' && r;
            return (
              <Link key={c} href={link(ym, c)} className={`cal-cell${c === sel ? ' sel' : ''}${c === today ? ' today' : ''}`}
                style={fill ? { background: `var(--rc${r})`, color: `var(--rt${r})` } : undefined}>
                <span className="cal-d">{Number(c.slice(8))}</span>
                {r > 0 && t.calRating === 'dot' && <i className="cal-dot" style={{ background: `var(--rc${r})` }} />}
                {r > 0 && t.calRating === 'number' && <b className="cal-num" style={{ background: `var(--rc${r})`, color: `var(--rt${r})` }}>{r}</b>}
                {r > 0 && t.calRating === 'emoji' && <span className="cal-emo">{EMOJI[r - 1]}</span>}
                <span className="cal-marks">{g > 0 && <i className="mk goal" title={`${g} зорилго`} />}{mt > 0 && <i className="mk meet" title={`${mt} уулзалт`} />}</span>
              </Link>
            );
          })}
        </div>
        <p className="muted" style={{ fontSize: '.85rem' }}><i className="mk goal" /> Зорилго &nbsp; <i className="mk meet" /> Уулзалт &nbsp; Үнэлгээ: 1 (муу) → 5 (маш сайн)</p>
      </div>

      {ratedDays.length > 0 && (
        <div className="card" style={vars as React.CSSProperties}>
          <h2>Өдөр бүрийн үнэлгээ</h2>
          <div className="bars" role="img" aria-label="Өдөр бүрийн үнэлгээний график">
            {ratedDays.map((d) => { const r = dayRating(d); return (
              <div key={d} className="bar-col" title={`${fmtDay(d)}: ${r}/5`}>
                <div className="bar-fill" style={{ height: `${r * 20}%`, background: `var(--rc${r})` }} /><small>{Number(d.slice(8))}</small>
              </div>
            ); })}
          </div>
        </div>
      )}

      {sel ? (
        <div className="card">
          <h2>{fmtDay(sel)}</h2>
          {dayItems.length === 0 && <p className="muted">Энэ өдөр юу ч бүртгээгүй байна.</p>}
          {dayItems.map((it) => (
            <div key={it.id} className="answer">
              <div className="row"><span className={`tagk ${it.kind}`}>{it.kind === 'goal' ? 'Зорилго' : 'Уулзалт'}</span>
                {it.kind === 'goal' && <form action={toggleDone.bind(null, it.id)}><button className="link">{it.done ? '✓ Биелсэн (буцаах)' : 'Биелсэн гэж тэмдэглэх'}</button></form>}
              </div>
              <strong>{it.title}</strong>
              {it.notes && <p className="cap-text">{it.notes}</p>}
              {it.kind === 'meeting' && (
                it.rating ? <p><strong>Үнэлгээ: {it.rating}/5</strong> {EMOJI[it.rating - 1]}{it.rating_note ? ` · ${it.rating_note}` : ''}</p> : null
              )}
              {it.kind === 'meeting' && (canRate ? (
                <details><summary className="link">{it.rating ? 'Үнэлгээг засах' : 'Уулзалтыг үнэлэх'}</summary>
                  <form action={rateItem.bind(null, it.id)} className="grid" style={{ marginTop: '.5rem' }}>
                    <label>Үнэлгээ<select name="rating" defaultValue={it.rating ?? 3}>{RATING_LABELS.map((l, i) => <option key={i} value={i + 1}>{l}</option>)}</select></label>
                    <label>Тайлбар<textarea name="rating_note" rows={2} defaultValue={it.rating_note ?? ''} maxLength={2000} placeholder="Уулзалт хэрхэн өнгөрсөн бэ?" /></label>
                    <button className="btn alt">Хадгалах</button>
                  </form></details>
              ) : <p className="muted" style={{ fontSize: '.85rem' }}>Уулзалтын өдөр ирсний дараа үнэлнэ.</p>)}
              <details><summary className="link">Засах</summary>
                <form action={updateItem.bind(null, it.id)} className="grid" style={{ marginTop: '.5rem' }}>
                  <input name="title" defaultValue={it.title} required maxLength={200} />
                  <textarea name="notes" rows={3} defaultValue={it.notes ?? ''} maxLength={4000} />
                  <button className="btn alt">Хадгалах</button>
                </form></details>
              <form action={deleteItem.bind(null, it.id)}><button className="link danger-text">Устгах</button></form>
            </div>
          ))}
          <form action={addItem.bind(null, sel)} className="grid" style={{ marginTop: '1rem' }}>
            <h2>Нэмэх</h2>
            <label>Төрөл<select name="kind"><option value="goal">Зорилго</option><option value="meeting">Уулзалт</option></select></label>
            <label>Гарчиг<input name="title" required maxLength={200} placeholder="Жишээ: Борлуулалтын уулзалт" /></label>
            <label>Юу хийх, юуг анхаарах<textarea name="notes" rows={3} maxLength={4000} /></label>
            <button className="btn">Нэмэх</button>
          </form>
        </div>
      ) : <p className="muted">Өдөр дээр дарж зорилго, уулзалт нэмнэ.</p>}
    </>
  );
}

async function StatsTab({ d: raw }: { d: number }) {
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
    <>
      <p className="row" style={{ justifyContent: 'flex-start', gap: '.4rem' }}>{[7, 30, 90].map((n) => <Link key={n} href={`/dashboard?tab=stats&d=${n}`} className={`btn ${n === d ? '' : 'alt'}`}>{n} хоног</Link>)}</p>
      <div className="stats">{cards.map(([k, v]) => <div key={String(k)} className="card stat"><span className="muted">{k}</span><strong>{v as number}</strong></div>)}</div>
      <div className="card">
        <h2>Өдөр бүрийн үзэлт</h2>
        {days.length === 0 ? <p className="empty">Өгөгдөл хараахан алга.</p> : (
          <div className="bars" role="img" aria-label="Өдөр бүрийн үзэлт">
            {(days as Day[]).map((x) => (
              <div key={x.day} className="bar-col" title={`${x.day}: ${x.views} үзэлт, ${x.visitors} зочин`}>
                <div className="bar-fill" style={{ height: `${Math.max(4, (x.views / max) * 100)}%` }} /><small>{x.day.slice(3)}</small>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="two">
        <div className="card"><h2>Хамгийн их үзсэн хуудас</h2>{pages.length === 0 ? <p className="muted">Алга</p> : pages.map((p) => <div key={p.path} className="row"><span>{p.path}</span><strong>{p.c}</strong></div>)}</div>
        <div className="card"><h2>Хамгийн идэвхтэй нийтлэгч</h2>{posters.length === 0 ? <p className="muted">Алга</p> : posters.map((p) => <div key={p.author_name} className="row"><span>{p.author_name}</span><strong>{p.c}</strong></div>)}</div>
      </div>
    </>
  );
}
