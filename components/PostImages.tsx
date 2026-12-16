'use client';
import { useCallback, useEffect, useRef, useState } from 'react';

type Img = { id: string; url: string };

export default function PostImages({ images }: { images: Img[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const touch = useRef(0);
  const go = useCallback((d: number) => setOpen((i) => (i === null ? i : (i + d + images.length) % images.length)), [images.length]);

  useEffect(() => {
    if (open === null) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(null); if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); };
    document.addEventListener('keydown', k);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', k); document.body.style.overflow = ''; };
  }, [open, go]);

  return (
    <>
      <div className={`pics n${Math.min(images.length, 4)}`}>
        {images.map((im, i) => (
          <button key={im.id} type="button" className="pic" onClick={() => setOpen(i)} aria-label="Зургийг томруулах"><img src={im.url} alt="" loading="lazy" /></button>
        ))}
      </div>
      {open !== null && (
        <div className="lb" role="dialog" aria-modal="true" onClick={() => setOpen(null)}
          onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
          onTouchEnd={(e) => { const dx = e.changedTouches[0].clientX - touch.current; if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1); }}>
          <img src={images[open].url} alt="" onClick={(e) => e.stopPropagation()} />
          <button className="lb-x" onClick={() => setOpen(null)} aria-label="Хаах">✕</button>
          {images.length > 1 && (
            <>
              <button className="lb-n prev" onClick={(e) => { e.stopPropagation(); go(-1); }} aria-label="Өмнөх">‹</button>
              <button className="lb-n next" onClick={(e) => { e.stopPropagation(); go(1); }} aria-label="Дараах">›</button>
            </>
          )}
          <a className="lb-dl btn" href={`/api/images/${images[open].id}/download`} onClick={(e) => e.stopPropagation()}>Татах</a>
          <span className="lb-c">{open + 1} / {images.length}</span>
        </div>
      )}
    </>
  );
}
