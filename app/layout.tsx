import type { Metadata } from 'next';
import Link from 'next/link';
import { connection } from 'next/server';
import { Cormorant_Garamond, Manrope, Montserrat, Playfair_Display } from 'next/font/google';
import { getTheme, onAccent } from '@/lib/theme';
import './globals.css';

const cormorant = Cormorant_Garamond({ subsets: ['cyrillic', 'cyrillic-ext', 'latin'], weight: ['500', '600'], variable: '--f-cormorant' });
const playfair = Playfair_Display({ subsets: ['cyrillic', 'cyrillic-ext', 'latin'], variable: '--f-playfair' });
const montserrat = Montserrat({ subsets: ['cyrillic', 'cyrillic-ext', 'latin'], variable: '--f-montserrat' });
const manrope = Manrope({ subsets: ['cyrillic', 'cyrillic-ext', 'latin'], variable: '--f-manrope' });

export async function generateMetadata(): Promise<Metadata> {
  await connection();
  return { title: (await getTheme()).title, description: 'Хосуудын гэрэл зургийн цомог' };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  await connection();
  const t = await getTheme();
  const vars = {
    '--mist': t.bg, '--card': t.card, '--ink': t.ink, '--muted': t.muted, '--line': t.line,
    '--rose': t.accent, '--onacc': onAccent(t.accent),
    '--fd': `var(--f-${t.display})`, '--fb': `var(--f-${t.body})`,
  } as React.CSSProperties;
  return (
    <html lang="mn" className={`${cormorant.variable} ${playfair.variable} ${montserrat.variable} ${manrope.variable}`} style={vars}>
      <body>
        <header className="bar">
          <Link href="/" className="mark">{t.title}</Link>
          <Link href="/admin" className="quiet">Админ</Link>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
