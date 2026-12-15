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

export default function Uploader({ coupleId }: { coupleId: string }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);

  async function onPick(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    let ok = 0;
    for (let i = 0; i < files.length; i++) {
      setStatus(`Оруулж байна ${i + 1}/${files.length}…`);
      try {
        const fd = new FormData();
        fd.append('file', await shrink(files[i]), 'photo.jpg');
        const r = await fetch(`/api/admin/couples/${coupleId}/photos`, { method: 'POST', body: fd });
        if (r.ok) ok++;
      } catch {}
    }
    setStatus(ok === files.length ? `${ok} зураг хадгалагдлаа.` : `${ok}/${files.length} зураг хадгалагдлаа. Бусад нь амжилтгүй болсон.`);
    setBusy(false);
    if (input.current) input.current.value = '';
    router.refresh();
  }

  return (
    <div className="card">
      <label className="btn" aria-disabled={busy}>
        Зураг сонгох
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden disabled={busy} onChange={(e) => onPick(e.target.files)} />
      </label>
      <p className="muted" role="status">{status || 'Нэг дор олон зураг сонгож болно.'}</p>
    </div>
  );
}
