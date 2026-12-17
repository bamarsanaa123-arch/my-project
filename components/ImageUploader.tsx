'use client';
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

async function shrink(file: File, max: number): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('resize'))), 'image/png'));
}

export default function ImageUploader({ endpoint, label, max = 600 }: { endpoint: string; label: string; max?: number }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);

  async function pick(f?: File) {
    if (!f) return;
    setBusy(true); setStatus('Оруулж байна…');
    try {
      const fd = new FormData();
      fd.append('file', await shrink(f, max), 'image.png');
      const r = await fetch(endpoint, { method: 'POST', body: fd });
      setStatus(r.ok ? 'Хадгалагдлаа.' : `Алдаа гарлаа (код ${r.status}).`);
      if (r.ok) router.refresh();
    } catch { setStatus('Зургийг уншиж чадсангүй.'); }
    setBusy(false);
    if (input.current) input.current.value = '';
  }
  return (
    <div className="row" style={{ justifyContent: 'flex-start' }}>
      <label className="btn alt" aria-disabled={busy}>{label}
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" hidden disabled={busy} onChange={(e) => pick(e.target.files?.[0])} />
      </label>
      <span className="muted" role="status">{status}</span>
    </div>
  );
}
