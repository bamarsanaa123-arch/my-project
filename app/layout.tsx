import type { Metadata } from 'next';
import Link from 'next/link';
import { Cormorant_Garamond, Manrope } from 'next/font/google';
import './globals.css';

const display = Cormorant_Garamond({ subsets: ['cyrillic', 'cyrillic-ext', 'latin'], weight: ['500', '600'], variable: '--f-display' });
const body = Manrope({ subsets: ['cyrillic', 'cyrillic-ext', 'latin'], variable: '--f-body' });

export const metadata: Metadata = { title: 'Хосын цомог', description: 'Хосуудын гэрэл зургийн цомог' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="mn" className={`${display.variable} ${body.variable}`}>
      <body>
        <header className="bar">
          <Link href="/" className="mark">Хосын цомог</Link>
          <Link href="/admin" className="quiet">Админ</Link>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
