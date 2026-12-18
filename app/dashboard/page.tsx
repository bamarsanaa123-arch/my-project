import Link from 'next/link';
import { connection } from 'next/server';
import { requireOwner } from '@/lib/admin';
import { sql } from '@/lib/db';
import { getTheme } from '@/lib/theme';
import { EMOJI, MONTHS, RATING_LABELS, WEEKDAYS, fmtDay, monthCells, nextMonthStart, paletteFor, parseMonth, shiftMonth, todayUB } from '@/lib/calendar';
import { addItem, deleteItem, rateDay, toggleDone, updateItem } from './actions';

type SP = { tab?: string; m?: string; day?: string; d?: string; p?: string; rate?: string };
type Item = { id: string; day: string; kind: 'goal' | 'meeting'; title: string; notes: string | null; done: boolean; rating: number | null };
type DayRow = { day: string; rating: number; note: string | null };
type Pal = ReturnType<typeof paletteFor>;

const palVars = (pal: Pal) => { const v: Record<string, string> = {}; pal.colors.forEach((c, i) => { v[`--rc${i + 1}`] = c; v[`--rt${i + 1}`] = pal.text[i]; }); return v as React.CSSProperties; };
const mean = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
const f1 = (n: number) => (n ? n.toFixed(1) : '–');

export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  await connection();
  await requireOwner();
  const sp = await searchParams;
  const tab = sp.tab === 'stats' || sp.tab === 'site' ? sp.tab : 'calendar';
  return (
    <section>
      <div className="row"><h1>Календарь</h1>
        <span className="row" style={{ gap: '.4rem' }}>
          <Link href="/dashboard" className={`btn ${tab === 'calendar' ? '' : 'alt'}`}>Календарь</Link>
          <Link href="/dashboard?tab=stats" className={`btn ${tab === 'stats' ? '' : 'alt'}`}>Статистик</Link>
          <Link href="/dashboard?tab=site" className={`btn ${tab === 'site' ? '' : 'alt'}`}>Сайт</Link>
        </span>
      </div>
      {tab === 'calendar' ? <CalendarTab sp={sp} /> : tab === 'stats' ? <CalStats p={sp.p} /> : <SiteTab d={Number(sp.d)} />}
    </section>
  );
}

function RateForm({ day, cur, note, prompt, skip }: { day: string; cur: number | null; note: string | null; prompt?: boolean; skip?: string }) {
  return (
    <form action={rateDay.bind(null, day)} className={`grid${prompt ? ' rate-prompt' : ''}`}>
      {prompt && <><h2>Энэ өдрийг үнэлэх үү?</h2><p className="muted" style={{ margin: 0 }}>Өнөөдөр хэрхэн өнгөрсөн бэ? 1 (муу) – 5 (маш сайн).</p></>}
      <div className="rate-row">
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className="rate-opt" style={{ background: `var(--rc${n})`, color: `var(--rt${n})` }} title={RATING_LABELS[n - 1]}>
            <input type="radio" name="rating" value={n} defaultChecked={cur === n} required /><span>{n}</span><small>{EMOJI[n - 1]}</small>
          </label>
        ))}
      </div>
      <textarea name="rating_note" rows={2} defaultValue={note ?? ''} placeholder="Тайлбар (заавал биш)" maxLength={2000} />
      <div className="row" style={{ justifyContent: 'flex-start' }}><button className="btn">Үнэлгээ хадгалах</button>{skip && <Link href={skip} className="link">Дараа</Link>}</div>
    </form>
  );
}

async function CalendarTab({ sp }: { sp: SP }) {
  const t = await getTheme();
  const { ym, y, mo } = parseMonth(sp.m);
  const today = todayUB();
  const sel = /^\d{4}-\d{2}-\d{2}$/.test(sp.day ?? '') && sp.day!.startsWith(ym) ? sp.day! : null;
  const [items, dayRows] = await Promise.all([
    sql`select id, to_char(day,'YYYY-MM-DD') as day, kind, title, notes, done, rating from calendar_items
        where day >= ${ym + '-01'}::date and day < ${nextMonthStart(ym)}::date order by day, kind desc, created_at` as unknown as Promise<Item[]>,
    sql`select to_char(day,'YYYY-MM-DD') as day, rating, rating_note as note from calendar_days
        where day >= ${ym + '-01'}::date and day < ${nextMonthStart(ym)}::date` as unknown as Promise<DayRow[]>,
  ]);
  const byDay = new Map<string, Item[]>();
  for (const it of items) byDay.set(it.day, [...(byDay.get(it.day) ?? []), it]);
  const dayMap = new Map(dayRows.map((r) => [r.day, r]));
  const dayRating = (day: string) => {
    const d = dayMap.get(day)?.rating;
    if (d) return d;
    const legacy = (byDay.get(day) ?? []).filter((i) => i.kind === 'meeting' && i.rating).map((i) => i.rating!);
    return legacy.length ? Math.round(mean(legacy)) : 0;
  };
  const cells = monthCells(ym, t.calStart);
  const ratedDays = [...new Set([...dayMap.keys(), ...items.filter((i) => i.kind === 'meeting' && i.rating).map((i) => i.day)])].sort();
  const avg = mean(ratedDays.map(dayRating));
  const meetings = items.filter((i) => i.kind === 'meeting' && i.day <= today).length;
  const goals = items.filter((i) => i.kind === 'goal');
  const pal = paletteFor(t.calPalette, t.calColors);
  const link = (m: string, day?: string, extra = '') => `/dashboard?m=${m}${day ? `&day=${day}` : ''}${extra}`;
  const dayItems = sel ? byDay.get(sel) ?? [] : [];
  const canRate = sel ? sel <= today : false;
  const cur = sel ? dayMap.get(sel) : undefined;
  const prompt = !!sel && sp.rate === '1' && canRate && !cur;

  return (
    <div style={palVars(pal)}>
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
          <div className="card stat"><span className="muted">Дундаж үнэлгээ</span><strong>{f1(avg)}</strong></div>
          <div className="card stat"><span className="muted">Үнэлсэн өдөр</span><strong>{ratedDays.length}</strong></div>
          <div className="card stat"><span className="muted">Болсон уулзалт</span><strong>{meetings}</strong></div>
          <div className="card stat"><span className="muted">Зорилго (биелсэн)</span><strong>{goals.filter((g) => g.done).length}/{goals.length}</strong></div>
        </div>
        <div className={`cal ${t.calSize}`}>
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
        <p className="muted" style={{ fontSize: '.85rem' }}><i className="mk goal" /> Зорилго &nbsp; <i className="mk meet" /> Уулзалт</p>
        <div className="legend">{[1, 2, 3, 4, 5].map((n) => <span key={n} style={{ background: `var(--rc${n})`, color: `var(--rt${n})` }}>{n}</span>)}<small className="muted">өдрийн үнэлгээ (1 муу → 5 маш сайн)</small></div>
      </div>

      {sel ? (
        <div className="card">
          <h2>{fmtDay(sel)}</h2>
          {prompt && <RateForm day={sel} cur={null} note={null} prompt skip={link(ym, sel)} />}
          {dayItems.length === 0 && !prompt && <p className="muted">Энэ өдөр юу ч бүртгээгүй байна.</p>}
          {dayItems.map((it) => (
            <div key={it.id} className="answer">
              <div className="row"><span className={`tagk ${it.kind}`}>{it.kind === 'goal' ? 'Зорилго' : 'Уулзалт'}</span>
                {it.kind === 'goal' && <form action={toggleDone.bind(null, it.id)}><button className="link">{it.done ? '✓ Биелсэн (буцаах)' : 'Биелсэн гэж тэмдэглэх'}</button></form>}
              </div>
              <strong>{it.title}</strong>
              {it.notes && <p className="cap-text">{it.notes}</p>}
              <details><summary className="link">Засах</summary>
                <form action={updateItem.bind(null, it.id)} className="grid" style={{ marginTop: '.5rem' }}>
                  <input name="title" defaultValue={it.title} required maxLength={200} />
                  <textarea name="notes" rows={3} defaultValue={it.notes ?? ''} maxLength={4000} />
                  <button className="btn alt">Хадгалах</button>
                </form></details>
              <form action={deleteItem.bind(null, it.id)}><button className="link danger-text">Устгах</button></form>
            </div>
          ))}
          {!prompt && (canRate ? (
            <div style={{ marginTop: '1rem' }}><h2>Өдрийн үнэлгээ{cur ? `: ${cur.rating}/5 ${EMOJI[cur.rating - 1]}` : ''}</h2><RateForm day={sel} cur={cur?.rating ?? null} note={cur?.note ?? null} /></div>
          ) : <p className="muted" style={{ fontSize: '.85rem' }}>Өдөр ирсний дараа үнэлгээ өгнө.</p>)}
          <form action={addItem.bind(null, sel)} className="grid" style={{ marginTop: '1rem' }}>
            <h2>Тэмдэглэл нэмэх</h2>
            <label>Төрөл<select name="kind"><option value="goal">Зорилго</option><option value="meeting">Уулзалт</option></select></label>
            <label>Гарчиг<input name="title" required maxLength={200} placeholder="Жишээ: Борлуулалтын уулзалт" /></label>
            <label>Юу хийх, юуг анхаарах<textarea name="notes" rows={3} maxLength={4000} /></label>
            <button className="btn">Нэмэх</button>
          </form>
        </div>
      ) : <p className="muted">Өдөр дээр дарж зорилго, уулзалт нэмнэ.</p>}
    </div>
  );
}

async function CalStats({ p: rawP }: { p?: string }) {
  const t = await getTheme();
  const today = todayUB();
  const p = rawP === '0' ? 0 : [30, 90, 365].includes(Number(rawP)) ? Number(rawP) : 90;
  const from = p ? new Date(Date.now() - p * 864e5).toLocaleDateString('sv-SE', { timeZone: 'Asia/Ulaanbaatar' }) : '1900-01-01';
  const [days, meets, goalsRow] = await Promise.all([
    sql`with r as (
          select to_char(day,'YYYY-MM-DD') as day, rating, rating_note as note from calendar_days
          union all
          select to_char(i.day,'YYYY-MM-DD'), round(avg(i.rating))::int, null from calendar_items i
            where i.kind='meeting' and i.rating is not null and not exists (select 1 from calendar_days d where d.day=i.day) group by i.day)
        select * from r where day >= ${from} order by day` as unknown as Promise<DayRow[]>,
    sql`select to_char(day,'YYYY-MM-DD') as day, count(*)::int as n from calendar_items
        where kind='meeting' and day >= ${from}::date and day <= ${today}::date group by day` as unknown as Promise<{ day: string; n: number }[]>,
    sql`select count(*)::int as total, count(*) filter (where done)::int as done from calendar_items where kind='goal' and day >= ${from}::date`,
  ]);
  const pal = paletteFor(t.calPalette, t.calColors);
  const rated = days;
  const dist = [0, 0, 0, 0, 0]; rated.forEach((r) => { dist[r.rating - 1]++; });
  const maxDist = Math.max(1, ...dist);
  const meetMap = new Map(meets.map((m) => [m.day, m.n]));
  const heldTotal = meets.reduce((a, m) => a + m.n, 0);
  const withM = rated.filter((r) => meetMap.has(r.day)).map((r) => r.rating);
  const withoutM = rated.filter((r) => !meetMap.has(r.day)).map((r) => r.rating);
  const wd = Array.from({ length: 7 }, () => [] as number[]);
  const months = new Map<string, number[]>();
  for (const r of rated) {
    wd[(new Date(`${r.day}T00:00:00Z`).getUTCDay() + 6) % 7].push(r.rating);
    months.set(r.day.slice(0, 7), [...(months.get(r.day.slice(0, 7)) ?? []), r.rating]);
  }
  const monthList = [...months.entries()].sort().slice(-12);
  const best = [...rated].sort((a, b) => b.rating - a.rating || b.day.localeCompare(a.day)).slice(0, 3);
  const worst = [...rated].sort((a, b) => a.rating - b.rating || b.day.localeCompare(a.day)).slice(0, 3);
  const g = goalsRow[0];
  const cards: [string, string | number][] = [['Уулзсан удаа', heldTotal], ['Уулзалттай өдөр', meets.length], ['Үнэлсэн өдөр', rated.length], ['Дундаж үнэлгээ', f1(mean(rated.map((r) => r.rating)))], ['Зорилго (биелсэн)', `${g.done}/${g.total}`]];
  return (
    <div style={palVars(pal)}>
      <p className="row" style={{ justifyContent: 'flex-start', gap: '.4rem' }}>
        {[[30, '30 хоног'], [90, '90 хоног'], [365, '1 жил'], [0, 'Бүгд']].map(([n, l]) => <Link key={n} href={`/dashboard?tab=stats&p=${n}`} className={`btn ${n === p ? '' : 'alt'}`}>{l}</Link>)}
      </p>
      <div className="stats">{cards.map(([k, v]) => <div key={k} className="card stat"><span className="muted">{k}</span><strong>{v}</strong></div>)}</div>
      {rated.length === 0 ? <p className="empty">Үнэлгээ хараахан алга. Календарь дээр өдрөө үнэлбэл энд дүн шинжилгээ гарна.</p> : (
        <>
          <div className="card"><h2>Үнэлгээний тархалт</h2>
            {dist.map((c, i) => (
              <div key={i} className="hbar"><span>{i + 1} {EMOJI[i]}</span>
                <div><i style={{ width: `${(c / maxDist) * 100}%`, background: `var(--rc${i + 1})` }} /></div><b>{c}</b></div>
            ))}
          </div>
          {withM.length > 0 && withoutM.length > 0 && (
            <div className="card"><h2>Уулзалт ба үнэлгээ</h2>
              <p style={{ margin: 0 }}>Уулзалттай өдрийн дундаж: <strong>{f1(mean(withM))}</strong> ({withM.length} өдөр). Уулзалтгүй өдрийн дундаж: <strong>{f1(mean(withoutM))}</strong> ({withoutM.length} өдөр).
                {mean(withM) > mean(withoutM) ? ' Уулзалттай өдрүүд илүү сайн үнэлэгдсэн байна.' : mean(withM) < mean(withoutM) ? ' Уулзалтгүй өдрүүд илүү сайн үнэлэгдсэн байна.' : ''}</p></div>
          )}
          <div className="two">
            <div className="card"><h2>Гарагаар (дундаж)</h2>
              <div className="bars" style={{ height: 140 }}>{wd.map((a, i) => { const m = mean(a); return (
                <div key={i} className="bar-col" title={`${WEEKDAYS.mon[i]}: ${f1(m)}`}><div className="bar-fill" style={{ height: `${Math.max(m ? 6 : 0, m * 20)}%`, background: m ? `var(--rc${Math.round(m)})` : 'transparent' }} /><small>{WEEKDAYS.mon[i]}</small></div>); })}</div></div>
            <div className="card"><h2>Сараар (дундаж)</h2>
              <div className="bars" style={{ height: 140 }}>{monthList.map(([m, a]) => { const v = mean(a); return (
                <div key={m} className="bar-col" title={`${m}: ${f1(v)} (${a.length} өдөр)`}><div className="bar-fill" style={{ height: `${v * 20}%`, background: `var(--rc${Math.round(v)})` }} /><small>{m.slice(5)}</small></div>); })}</div></div>
          </div>
          <div className="two">
            <div className="card"><h2>Хамгийн сайн өдрүүд</h2>{best.map((r) => <div key={r.day} className="row"><span>{fmtDay(r.day)}{r.note ? ` · ${r.note}` : ''}</span><strong>{r.rating}/5</strong></div>)}</div>
            <div className="card"><h2>Хамгийн хүнд өдрүүд</h2>{worst.map((r) => <div key={r.day} className="row"><span>{fmtDay(r.day)}{r.note ? ` · ${r.note}` : ''}</span><strong>{r.rating}/5</strong></div>)}</div>
          </div>
        </>
      )}
    </div>
  );
}

async function SiteTab({ d: raw }: { d: number }) {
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
  const max = Math.max(1, ...(days as { views: number }[]).map((x) => x.views));
  const cards = [['Үзэлт', t.views], ['Зочид (давтагдахгүй)', t.visitors], ['Нэвтэрсэн гишүүд', t.members], ['Пост', c.posts], ['Чат мессеж', c.msgs], ['Асуулт', c.qs], ['Хариулт', c.ans]];
  return (
    <>
      <p className="row" style={{ justifyContent: 'flex-start', gap: '.4rem' }}>{[7, 30, 90].map((n) => <Link key={n} href={`/dashboard?tab=site&d=${n}`} className={`btn ${n === d ? '' : 'alt'}`}>{n} хоног</Link>)}</p>
      <div className="stats">{cards.map(([k, v]) => <div key={String(k)} className="card stat"><span className="muted">{k}</span><strong>{v as number}</strong></div>)}</div>
      <div className="card">
        <h2>Өдөр бүрийн үзэлт</h2>
        {days.length === 0 ? <p className="empty">Өгөгдөл хараахан алга.</p> : (
          <div className="bars" role="img" aria-label="Өдөр бүрийн үзэлт">
            {(days as { day: string; views: number; visitors: number }[]).map((x) => (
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
