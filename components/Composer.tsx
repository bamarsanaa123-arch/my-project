'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { deletePost } from '@/app/actions';

async function shrink(file: File, max = 2000): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('resize'))), 'image/jpeg', 0.85));
}

export default function Composer() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [caption, setCaption] = useState('');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const urls = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => urls.forEach((u) => URL.revokeObjectURL(u)), [urls]);

  const add = (list: FileList | File[] | null) => {
    const imgs = Array.from(list ?? []).filter((f) => f.type.startsWith('image/'));
    if (imgs.length) setFiles((p) => [...p, ...imgs].slice(0, 10));
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!files.length && !caption.trim()) return;
    setBusy(true); setStatus('Нийтэлж байна…');
    try {
      const r = await fetch('/api/posts', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ caption }) });
      if (!r.ok) throw new Error(`post ${r.status}`);
      const { id } = await r.json();
      let ok = 0; let lastStatus = 0;
      for (let i = 0; i < files.length; i++) {
        setStatus(`Зураг оруулж байна ${i + 1}/${files.length}…`);
        try {
          const fd = new FormData();
          fd.append('file', await shrink(files[i]), 'photo.jpg');
          const up = await fetch(`/api/posts/${id}/images`, { method: 'POST', body: fd });
          if (up.ok) ok++; else lastStatus = up.status;
        } catch { lastStatus = -1; }
      }
      if (files.length && ok === 0) {
        await deletePost(id).catch(() => {});
        setStatus(`Зураг хадгалагдсангүй (код ${lastStatus}). Пост нийтлэгдээгүй.`);
      } else {
        setStatus(ok === files.length ? '' : `${ok}/${files.length} зураг орлоо (код ${lastStatus}).`);
        setFiles([]); setCaption('');
        router.refresh();
      }
    } catch { setStatus('Нийтэлж чадсангүй. Дахин оролдоно уу.'); }
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="card composer">
      <strong>Шинэ пост</strong>
      {files.length === 0 ? (
        <label className={`drop${drag ? ' over' : ''}`} onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); add(e.dataTransfer.files); }}>
          <span className="drop-i">＋</span>
          <span>Зураг сонгох эсвэл энд чирж оруулах</span>
          <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => { add(e.target.files); if (input.current) input.current.value = ''; }} />
        </label>
      ) : (
        <div className="thumbs">
          {urls.map((u, i) => (
            <div key={u} className="thumb"><img src={u} alt="" />
              <button type="button" aria-label="Хасах" onClick={() => setFiles((p) => p.filter((_, k) => k !== i))} disabled={busy}>✕</button></div>
          ))}
          {files.length < 10 && (
            <label className="thumb add">＋<input type="file" accept="image/*" multiple hidden onChange={(e) => add(e.target.files)} /></label>
          )}
        </div>
      )}
      <textarea value={caption} onChange={(e) => setCaption(e.target.value)} rows={2} placeholder="Тайлбар бичих…" maxLength={2000} />
      <div className="row">
        <span className="muted" role="status">{status}</span>
        <button className="btn" disabled={busy || (!files.length && !caption.trim())}>Хуваалцах</button>
      </div>
    </form>
  );
}
