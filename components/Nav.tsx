'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export type NavItem = { href: string; label: string; soon?: boolean };

export default function Nav({ items }: { items: NavItem[] }) {
  const path = usePathname();
  return (
    <nav className="nav" aria-label="Үндсэн цэс">
      {items.map((i) =>
        i.soon ? (
          <span key={i.href} className="nav-i off" aria-disabled="true">{i.label}<small>Удахгүй</small></span>
        ) : (
          <Link key={i.href} href={i.href} className={`nav-i${(i.href === '/' ? path === '/' : path.startsWith(i.href)) ? ' on' : ''}`}>{i.label}</Link>
        ),
      )}
    </nav>
  );
}
