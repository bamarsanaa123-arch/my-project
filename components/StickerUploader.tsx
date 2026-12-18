'use client';
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

async function shrink(file: File, max = 512): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('resize'))), 'image/png'));
}

export default function StickerUploader() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);

  async function pick(list: FileList | null) {
    const files = Array.from(list ?? []).filter((f) => f.type.startsWith('image/'));
    if (!files.length) return;
    setBusy(true);
    let ok = 0; let last = 0;
    for (let i = 0; i < files.length; i++) {
      setStatus(`Оруулж байна ${i + 1}/${files.length}…`);
      try {
        const f = files[i];
        // Хөдөлгөөнт (GIF/WebP) стикерийг хөдөлгөөнийг нь алдахгүйн тулд хэвээр нь оруулна. Том бол жижгэрүүлнэ.
        const blob: Blob = f.size <= 1.5 * 1024 * 1024 && /^image\/(png|webp|gif|jpeg)$/.test(f.type) ? f : await shrink(f);
        const fd = new FormData();
        fd.append('file', blob, blob === f ? f.name : 'sticker.png');
        fd.append('name', f.name);
        const r = await fetch('/api/stickers', { method: 'POST', body: fd });
        if (r.ok) ok++; else last = r.status;
      } catch { last = -1; }
    }
    setStatus(ok === files.length ? `${ok} стикер нэмэгдлээ.` : `${ok}/${files.length} нэмэгдлээ (алдааны код ${last}).`);
    setBusy(false);
    if (input.current) input.current.value = '';
    router.refresh();
  }
  return (
    <div className="row" style={{ justifyContent: 'flex-start' }}>
      <label className="btn alt" aria-disabled={busy}>Стикер нэмэх (олон сонгож болно)
        <input ref={input} type="file" accept="image/png,image/webp,image/gif,image/jpeg" multiple hidden disabled={busy} onChange={(e) => pick(e.target.files)} />
      </label>
      <span className="muted" role="status">{status}</span>
    </div>
  );
}
