'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function SeenMarker({ what }: { what: 'chat' | 'qa' }) {
  const router = useRouter();
  useEffect(() => {
    fetch('/api/seen', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ what }) })
      .then(() => router.refresh()).catch(() => {});
  }, [what, router]);
  return null;
}
