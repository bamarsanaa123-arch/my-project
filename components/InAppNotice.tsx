'use client';
import { useEffect, useState } from 'react';

export default function InAppNotice() {
  const [inApp, setInApp] = useState(false);
  const [copied, setCopied] = useState(false);
  useEffect(() => { setInApp(/Instagram|FBAN|FBAV|FB_IAB|FBIOS|Messenger/i.test(navigator.userAgent)); }, []);
  if (!inApp) return null;
  return (
    <div className="card notice" role="note">
      <strong>Instagram / Messenger доторх хөтөч</strong>
      <p style={{ margin: '.3rem 0' }}>Эдгээр апп доторх хөтөч нэвтрэлтийг (cookie) хааж болзошгүй. Баруун дээд буланд <b>···</b> дараад <b>«Хөтчөөр нээх» (Open in Browser / Safari)</b> сонгож нэвтэрнэ үү.</p>
      <button type="button" className="btn alt" onClick={async () => { try { await navigator.clipboard.writeText(location.href); setCopied(true); } catch {} }}>{copied ? 'Хуулагдлаа' : 'Холбоос хуулах'}</button>
    </div>
  );
}
