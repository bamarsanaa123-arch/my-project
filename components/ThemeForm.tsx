'use client';
import { useState } from 'react';
import { FONTS, PRESETS, RADII, type Theme } from '@/lib/theme';
import { EMOJI, PALETTES } from '@/lib/calendar';

const LABELS: Record<string, string> = { bg: 'Дэвсгэр', card: 'Карт', ink: 'Бичвэр', muted: 'Бүдэг бичвэр', line: 'Зураас', accent: 'Үндсэн өнгө' };

export default function ThemeForm({ initial, action }: { initial: Theme; action: (fd: FormData) => void }) {
  const [t, setT] = useState(initial);
  const set = (k: string, v: string | boolean) => setT((p) => ({ ...p, [k]: v }));
  return (
    <form action={action} className="card grid">
      <h2>Бэлэн загварууд</h2>
      <div className="row" style={{ justifyContent: 'flex-start' }}>
        {Object.entries(PRESETS).map(([k, p]) => (
          <button type="button" key={k} className="btn alt" onClick={() => setT((x) => ({ ...x, ...p }))}>
            <span style={{ background: p.accent, border: `3px solid ${p.bg}`, borderRadius: 99, display: 'inline-block', width: 16, height: 16, verticalAlign: -3, marginRight: 8 }} />{p.label}
          </button>
        ))}
      </div>
      <label>Сайтын нэр<input name="title" value={t.title} maxLength={60} onChange={(e) => set('title', e.target.value)} /></label>
      <label>Нэрийн доорх богино бичвэр<input name="tagline" value={t.tagline} maxLength={80} onChange={(e) => set('tagline', e.target.value)} placeholder="Жишээ: Бидний дунд" /></label>
      <label>Нүүр хуудасны гарчиг<input name="homeTitle" value={t.homeTitle} maxLength={40} onChange={(e) => set('homeTitle', e.target.value)} /></label>
      <label className="check"><input type="checkbox" name="showLogo" checked={t.showLogo} onChange={(e) => set('showLogo', e.target.checked)} />Лого (муур) харуулах</label>
      <div className="swatches">
        {(['bg', 'card', 'ink', 'muted', 'line', 'accent'] as const).map((k) => (
          <label key={k}>{LABELS[k]}<input type="color" name={k} value={t[k]} onChange={(e) => set(k, e.target.value)} /></label>
        ))}
      </div>
      <label>Гарчгийн фонт<select name="display" value={t.display} onChange={(e) => set('display', e.target.value)}>{Object.entries(FONTS).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
      <label>Үндсэн фонт<select name="body" value={t.body} onChange={(e) => set('body', e.target.value)}>{Object.entries(FONTS).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
      <div className="swatches">
        <label>Булангийн хэлбэр<select name="radius" value={t.radius} onChange={(e) => set('radius', e.target.value)}><option value="sharp">Хурц</option><option value="soft">Зөөлөн</option><option value="round">Бөөрөнхий</option></select></label>
        <label>Дэвсгэр<select name="bgStyle" value={t.bgStyle} onChange={(e) => set('bgStyle', e.target.value)}><option value="gradient">Градиент</option><option value="solid">Нэг өнгө</option></select></label>
        <label>Үсгийн хэмжээ<select name="size" value={t.size} onChange={(e) => set('size', e.target.value)}><option value="sm">Жижиг</option><option value="md">Дунд</option><option value="lg">Том</option></select></label>
        <label>Картын сүүдэр<select name="shadow" value={t.shadow} onChange={(e) => set('shadow', e.target.value)}><option value="soft">Зөөлөн</option><option value="none">Байхгүй</option></select></label>
      </div>
      <h2>Календарь</h2>
      <div className="swatches">
        <label>Долоо хоног эхлэх<select name="calStart" value={t.calStart} onChange={(e) => set('calStart', e.target.value)}><option value="mon">Даваа</option><option value="sun">Ням</option></select></label>
        <label>Үнэлгээг харуулах хэлбэр<select name="calRating" value={t.calRating} onChange={(e) => set('calRating', e.target.value)}><option value="fill">Өдрийг будах</option><option value="dot">Цэг</option><option value="number">Тоо</option><option value="emoji">Эможи</option></select></label>
        <label>Үнэлгээний өнгө<select name="calPalette" value={t.calPalette} onChange={(e) => set('calPalette', e.target.value)}>{Object.entries(PALETTES).map(([k, p]) => <option key={k} value={k}>{p.label}</option>)}</select></label>
        <label>Өдрийн нүдний хэмжээ<select name="calSize" value={t.calSize} onChange={(e) => set('calSize', e.target.value)}><option value="cozy">Том</option><option value="compact">Жижиг</option></select></label>
      </div>
      <div className="row" style={{ justifyContent: 'flex-start', gap: '.4rem', ['--rose' as string]: t.accent, ['--card' as string]: t.card, ['--ink' as string]: t.ink } as React.CSSProperties}>
        {[1, 2, 3, 4, 5].map((n) => {
          const p = PALETTES[t.calPalette];
          const fill = t.calRating === 'fill';
          return (
            <div key={n} style={{ width: 48, height: 48, borderRadius: 10, border: `1px solid ${t.line}`, display: 'grid', placeItems: 'center', fontWeight: 700, background: fill ? p.colors[n - 1] : t.card, color: fill ? p.text[n - 1] : t.ink }}>
              {t.calRating === 'emoji' ? EMOJI[n - 1] : t.calRating === 'dot' ? <span style={{ width: 12, height: 12, borderRadius: 99, background: p.colors[n - 1] }} /> : n}
            </div>
          );
        })}
      </div>
      <div className="preview" style={{ background: t.bg, color: t.ink, border: `1px solid ${t.line}`, borderRadius: RADII[t.radius] }}>
        <strong style={{ fontSize: '1.8rem', fontFamily: `var(--f-${t.display})` }}>{t.title}</strong>
        <p style={{ color: t.muted, fontFamily: `var(--f-${t.body})` }}>Сараа & Бат — 2026 оны 6-р сарын 12</p>
        <span style={{ background: t.accent, color: '#fff', padding: '.5rem 1rem', borderRadius: 99, display: 'inline-block' }}>Цомгийг үзэх</span>
      </div>
      <button className="btn">Хадгалах</button>
    </form>
  );
}
