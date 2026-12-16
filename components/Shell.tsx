import Link from 'next/link';
import { getViewer } from '@/lib/admin';
import { getTheme } from '@/lib/theme';
import { signOut } from '@/app/admin/actions';
import Nav, { type NavItem } from './Nav';

export default async function Shell({ children }: { children: React.ReactNode }) {
  const [v, t] = await Promise.all([getViewer(), getTheme()]);
  const items: NavItem[] = [{ href: '/', label: 'Нүүр' }];
  if (v) items.push({ href: '/chat', label: 'Чат', soon: true }, { href: '/qa', label: 'Асуулт хариулт', soon: true });
  if (v?.role === 'owner')
    items.push({ href: '/dashboard', label: 'Хяналтын самбар', soon: true }, { href: '/admin/users', label: 'Хэрэглэгчид' }, { href: '/admin/theme', label: 'Загвар' });
  return (
    <div className="app">
      <aside className="side">
        <Link href="/" className="mark">{t.title}</Link>
        <Nav items={items} />
        <div className="who">
          {v ? (
            <>
              <strong>{v.name}</strong>
              <span className="muted">{v.role === 'owner' ? 'Админ' : 'Хэрэглэгч'}</span>
              <form action={signOut}><button className="link">Гарах</button></form>
            </>
          ) : (
            <Link href="/auth/sign-in" className="btn">Нэвтрэх</Link>
          )}
        </div>
      </aside>
      <main className="content">{children}</main>
    </div>
  );
}
