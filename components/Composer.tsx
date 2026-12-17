'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { deletePost } from '@/app/actions';
import Avatar from './Avatar';
import { EMOJIS } from '@/lib/emojis';

async function shrink(file: File, max = 2000): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('resize'))), 'image/jpeg', 0.85));
}
const PhotoIcon = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#3fa66b" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3" /><circle cx="9" cy="10" r="1.6" fill="#3fa66b" /><path d="m4 18 5-5 4 4 3-3 4 4" /></svg>
);

export default function Composer({ name, avatarUrl }: { name: string; avatarUrl: string | null }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [caption, setCaption] = useState('');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [emoji, setEmoji] = useState(false);
  const urls = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => urls.forEach((u) => URL.revokeObjectURL(u)), [urls]);
  const expanded = open || files.length > 0 || caption.length > 0;

  const add = (list: FileList | null) => {
    const imgs = Array.from(list ?? []).filter((f) => f.type.startsWith('image/'));
    if (imgs.length) { setFiles((p) => [...p, ...imgs].slice(0, 10)); setOpen(true); }
  };
  const close = () => { setOpen(false); setEmoji(false); setStatus(''); };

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
        setFiles([]); setCaption(''); close();
        if (ok !== files.length) setStatus(`${ok}/${files.length} зураг орлоо (код ${lastStatus}).`);
        router.refresh();
      }
    } catch { setStatus('Нийтэлж чадсангүй. Дахин оролдоно уу.'); }
    setBusy(false);
  }

  const photoInput = <input type="file" accept="image/*" multiple hidden onChange={(e) => { add(e.target.files); e.target.value = ''; }} />;

  if (!expanded) {
    return (
      <div className="card fb">
        <Avatar url={avatarUrl} name={name} size={42} />
        <button type="button" className="fb-input" onClick={() => setOpen(true)}>{name}, та юу бодож байна?</button>
        <label className="fb-ic" aria-label="Зураг сонгох" title="Зураг"><PhotoIcon />{photoInput}</label>
        <button type="button" className="fb-ic" aria-label="Эможи" title="Эможи" onClick={() => { setOpen(true); setEmoji(true); }}>😊</button>
      </div>
    );
  }
  return (
    <form onSubmit={submit} className="card composer">
      <div className="row"><strong>Пост үүсгэх</strong>
        <button type="button" className="link" onClick={() => { if (!busy) { setFiles([]); setCaption(''); close(); } }} aria-label="Хаах">✕</button></div>
      <div className="fb" style={{ margin: '.6rem 0 .4rem', padding: 0, border: 0, boxShadow: 'none', background: 'none' }}>
        <Avatar url={avatarUrl} name={name} size={42} />
        <strong>{name}</strong>
      </div>
      <textarea value={caption} onChange={(e) => setCaption(e.target.value)} rows={3} autoFocus placeholder={`${name}, та юу бодож байна?`} maxLength={2000} />
      {files.length > 0 && (
        <div className="thumbs">
          {urls.map((u, i) => (
            <div key={u} className="thumb"><img src={u} alt="" />
              <button type="button" aria-label="Хасах" onClick={() => setFiles((p) => p.filter((_, k) => k !== i))} disabled={busy}>✕</button></div>
          ))}
        </div>
      )}
      {emoji && <div className="picker">{EMOJIS.map((e) => <button key={e} type="button" onClick={() => setCaption((c) => c + e)}>{e}</button>)}</div>}
      <div className="row" style={{ marginTop: '.6rem' }}>
        <span className="row" style={{ gap: '.3rem', justifyContent: 'flex-start' }}>
          <label className="fb-ic" aria-label="Зураг нэмэх" title="Зураг"><PhotoIcon />{photoInput}</label>
          <button type="button" className="fb-ic" aria-label="Эможи" onClick={() => setEmoji((x) => !x)}>😊</button>
        </span>
        <span className="muted" role="status" style={{ flex: 1, fontSize: '.85rem' }}>{status}</span>
        <button className="btn" disabled={busy || (!files.length && !caption.trim())}>Нийтлэх</button>
      </div>
    </form>
  );
}
