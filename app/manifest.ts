import type { MetadataRoute } from 'next';
import { getTheme } from '@/lib/theme';

export const dynamic = 'force-dynamic';

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const t = await getTheme();
  return {
    name: t.title, short_name: t.title.slice(0, 12), start_url: '/', display: 'standalone',
    background_color: t.bg, theme_color: t.accent,
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
