import type { Metadata, Viewport } from 'next';
import { connection } from 'next/server';
import { cookies } from 'next/headers';
import { Cormorant_Garamond, Manrope, Montserrat, Playfair_Display } from 'next/font/google';
import { getTheme, onAccent, RADII, SIZES, SHADOWS } from '@/lib/theme';
import Shell from '@/components/Shell';
import './globals.css';

const cormorant = Cormorant_Garamond({ subsets: ['cyrillic', 'cyrillic-ext', 'latin'], weight: ['500', '600'], variable: '--f-cormorant' });
const playfair = Playfair_Display({ subsets: ['cyrillic', 'latin'], variable: '--f-playfair' });
const montserrat = Montserrat({ subsets: ['cyrillic', 'cyrillic-ext', 'latin'], variable: '--f-montserrat' });
const manrope = Manrope({ subsets: ['cyrillic', 'cyrillic-ext', 'latin'], variable: '--f-manrope' });

export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export async function generateMetadata(): Promise<Metadata> {
  await connection();
  return { title: (await getTheme()).title, description: 'Хосуудын гэрэл зургийн цомог' };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  await connection();
  const t = await getTheme();
  const m = (await cookies()).get('bu_mode')?.value;
  const mode = m === 'dark' || m === 'auto' ? m : 'light';
  const vars = {
    '--mist': t.bg, '--card': t.card, '--ink': t.ink, '--muted': t.muted, '--line': t.line,
    '--rose': t.accent, '--onacc': onAccent(t.accent),
    '--r': RADII[t.radius], '--fs': SIZES[t.size], '--sh': SHADOWS[t.shadow],
    '--bgimg': t.bgStyle === 'gradient' ? 'linear-gradient(135deg,var(--mist),color-mix(in srgb,var(--rose) 14%,var(--mist)))' : 'var(--mist)',
    '--fd': `var(--f-${t.display})`, '--fb': `var(--f-${t.body})`,
  } as React.CSSProperties;
  return (
    <html lang="mn" data-mode={mode} className={`${cormorant.variable} ${playfair.variable} ${montserrat.variable} ${manrope.variable}`} style={vars}>
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
