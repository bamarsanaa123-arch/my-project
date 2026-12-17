import Link from 'next/link';
import { getViewer } from '@/lib/admin';
import { sql } from '@/lib/db';
import { getTheme } from '@/lib/theme';
import { signOut } from '@/app/admin/actions';
import { photoUrl } from '@/lib/storage';
import Avatar from './Avatar';
import Nav, { type NavItem } from './Nav';
import Tracker from './Tracker';

export default async function Shell({ children }: { children: React.ReactNode }) {
  const [v, t] = await Promise.all([getViewer(), getTheme()]);
  let chat = 0, qa = 0;
  if (v) {
    try {
      const n = await sql`select
        (select count(*)::int from chat_messages m where lower(m.sender_email)<>lower(${v.email}) and (m.recipient_email is null or lower(m.recipient_email)=lower(${v.email}))
           and m.created_at > coalesce((select chat_seen_at from user_state where email=lower(${v.email})), now())) as chat,
        (select count(*)::int from answers a join questions q on q.id=a.question_id where lower(q.author_email)=lower(${v.email}) and lower(a.author_email)<>lower(${v.email})
           and a.created_at > coalesce((select qa_seen_at from user_state where email=lower(${v.email})), now())) as qa`;
      chat = n[0].chat; qa = n[0].qa;
    } catch {}
  }
  const items: NavItem[] = [{ href: '/', label: 'Нүүр' }];
  if (v) items.push({ href: '/chat', label: 'Чат', badge: chat }, { href: '/qa', label: 'Асуулт хариулт', badge: qa });
  if (v?.role === 'owner')
    items.push({ href: '/dashboard', label: 'Хяналтын самбар' }, { href: '/admin/users', label: 'Хэрэглэгчид' }, { href: '/admin/theme', label: 'Загвар' });
  return (
    <div className="app">
      <Tracker />
      <aside className="side">
        <Link href="/" className="mark">{t.showLogo && <img src={t.logoKey ? photoUrl(t.logoKey) : '/logo.png'} alt="" width={38} height={38} />}<span>{t.title}{t.tagline && <small className="tag">{t.tagline}</small>}</span></Link>
        <Nav items={items} />
        <div className="who">
          {v ? (
            <>
              <Link href="/profile" className="who-l"><Avatar url={v.avatar ? photoUrl(v.avatar) : null} name={v.name} size={34} /><span><strong>{v.name}</strong><span className="muted">{v.role === 'owner' ? 'Админ' : 'Хэрэглэгч'}</span></span></Link>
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
