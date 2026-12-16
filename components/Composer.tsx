'use client';
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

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
  const [caption, setCaption] = useState('');
  const [count, setCount] = useState(0);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const files = Array.from(input.current?.files ?? []);
    if (!files.length && !caption.trim()) return;
    setBusy(true); setStatus('Нийтэлж байна…');
    try {
      const r = await fetch('/api/posts', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ caption }) });
      if (!r.ok) throw new Error('post');
      const { id } = await r.json();
      let ok = 0;
      for (let i = 0; i < files.length; i++) {
        setStatus(`Зураг оруулж байна ${i + 1}/${files.length}…`);
        try {
          const fd = new FormData();
          fd.append('file', await shrink(files[i]), 'photo.jpg');
          if ((await fetch(`/api/posts/${id}/images`, { method: 'POST', body: fd })).ok) ok++;
        } catch {}
      }
      setStatus(ok === files.length ? 'Нийтлэгдлээ.' : `${ok}/${files.length} зураг орлоо. Бусад нь амжилтгүй.`);
      setCaption(''); setCount(0);
      if (input.current) input.current.value = '';
      router.refresh();
    } catch { setStatus('Нийтэлж чадсангүй. Дахин оролдоно уу.'); }
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="card composer">
      <textarea value={caption} onChange={(e) => setCaption(e.target.value)} rows={2} placeholder="Юу хуваалцах вэ?" maxLength={2000} />
      <div className="row">
        <label className="btn alt" aria-disabled={busy}>
          Зураг сонгох{count ? ` (${count})` : ''}
          <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden disabled={busy} onChange={(e) => setCount(e.target.files?.length ?? 0)} />
        </label>
        <span className="muted" role="status">{status}</span>
        <button className="btn" disabled={busy}>Нийтлэх</button>
      </div>
    </form>
  );
}
