'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

export default function Tracker() {
  const path = usePathname();
  useEffect(() => { if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {}); }, []);
  useEffect(() => {
    let vid = '';
    try { vid = localStorage.getItem('bu_vid') ?? ''; if (!vid) { vid = crypto.randomUUID(); localStorage.setItem('bu_vid', vid); } } catch {}
    try { navigator.sendBeacon('/api/track', new Blob([JSON.stringify({ path, vid })], { type: 'application/json' })); } catch {}
  }, [path]);
  return null;
}
