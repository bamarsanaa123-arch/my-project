'use client';
import { useCallback, useEffect, useRef, useState } from 'react';

type Img = { id: string; url: string };
const Heart = ({ on }: { on: boolean }) => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill={on ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 20.5s-8-4.9-8-11A4.6 4.6 0 0 1 8.5 5c1.5 0 2.8.8 3.5 2 .7-1.2 2-2 3.5-2A4.6 4.6 0 0 1 20 9.5c0 6.1-8 11-8 11z" />
  </svg>
);

export default function PostMedia({ postId, images, likes, liked, canLike }: { postId: string; images: Img[]; likes: number; liked: boolean; canLike: boolean }) {
  const [idx, setIdx] = useState(0);
  const [lb, setLb] = useState(false);
  const [st, setSt] = useState({ liked, likes });
  const [pulse, setPulse] = useState(false);
  const track = useRef<HTMLDivElement>(null);
  const tap = useRef<number | undefined>(undefined);
  const touch = useRef(0);

  async function toggle(onlyLike = false) {
    if (!canLike || (onlyLike && st.liked)) return;
    const next = !st.liked;
    setSt((s) => ({ liked: next, likes: s.likes + (next ? 1 : -1) }));
    try {
      const r = await fetch(`/api/posts/${postId}/like`, { method: 'POST' });
      if (!r.ok) throw new Error();
      const j = await r.json(); setSt({ liked: j.liked, likes: j.count });
    } catch { setSt((s) => ({ liked: !next, likes: s.likes + (next ? -1 : 1) })); }
  }
  function slideClick() {
    if (tap.current) { clearTimeout(tap.current); tap.current = undefined; toggle(true); setPulse(true); setTimeout(() => setPulse(false), 700); }
    else tap.current = window.setTimeout(() => { tap.current = undefined; setLb(true); }, 260);
  }
  const go = useCallback((d: number) => setIdx((i) => (i + d + images.length) % images.length), [images.length]);
  useEffect(() => {
    if (!lb) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setLb(false); if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); };
    document.addEventListener('keydown', k); document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', k); document.body.style.overflow = ''; };
  }, [lb, go]);

  return (
    <>
      {images.length > 0 && (
        <div className="carousel-wrap">
          <div className="carousel" ref={track} onScroll={(e) => { const el = e.currentTarget; setIdx(Math.round(el.scrollLeft / el.clientWidth)); }}>
            {images.map((im) => (
              <div key={im.id} className="slide" onClick={slideClick}><img src={im.url} alt="" loading="lazy" draggable={false} /></div>
            ))}
          </div>
          {pulse && <span className="big-heart" aria-hidden="true"><Heart on /></span>}
          {images.length > 1 && <div className="dots" aria-hidden="true">{images.map((im, i) => <i key={im.id} className={i === idx ? 'on' : ''} />)}</div>}
          {images.length > 1 && <span className="count">{idx + 1}/{images.length}</span>}
        </div>
      )}
      <div className="ig-actions">
        <button type="button" className={`ig-btn${st.liked ? ' liked' : ''}`} onClick={() => toggle()} disabled={!canLike} aria-label="Таалагдсан" aria-pressed={st.liked}><Heart on={st.liked} /></button>
        <a className="ig-btn" href={`#c-${postId}`} aria-label="Коммент бичих">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true"><path d="M20.5 11.5a8 8 0 0 1-11.7 7L3.5 20l1.4-4.7A8 8 0 1 1 20.5 11.5z" /></svg>
        </a>
        {images.length > 0 && (
          <a className="ig-btn" href={`/api/images/${images[idx]?.id}/download`} aria-label="Татах" style={{ marginLeft: 'auto' }}>
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14" /></svg>
          </a>
        )}
      </div>
      <p className="likes">{st.likes > 0 ? `${st.likes} таалагдсан` : 'Анхны таалагдсан болоорой'}</p>
      {lb && (
        <div className="lb" role="dialog" aria-modal="true" onClick={() => setLb(false)}
          onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
          onTouchEnd={(e) => { const dx = e.changedTouches[0].clientX - touch.current; if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1); }}>
          <img src={images[idx].url} alt="" onClick={(e) => e.stopPropagation()} />
          <button className="lb-x" onClick={() => setLb(false)} aria-label="Хаах">✕</button>
          {images.length > 1 && (<>
            <button className="lb-n prev" onClick={(e) => { e.stopPropagation(); go(-1); }} aria-label="Өмнөх">‹</button>
            <button className="lb-n next" onClick={(e) => { e.stopPropagation(); go(1); }} aria-label="Дараах">›</button>
          </>)}
          <a className="lb-dl btn" href={`/api/images/${images[idx].id}/download`} onClick={(e) => e.stopPropagation()}>Татах</a>
          <span className="lb-c">{idx + 1} / {images.length}</span>
        </div>
      )}
    </>
  );
}
