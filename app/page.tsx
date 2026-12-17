import Link from 'next/link';
import { connection } from 'next/server';
import { getViewer } from '@/lib/admin';
import { listPosts } from '@/lib/db';
import { getTheme } from '@/lib/theme';
import { photoUrl } from '@/lib/storage';
import Composer from '@/components/Composer';
import PostCard from '@/components/PostCard';

export default async function Home({ searchParams }: { searchParams: Promise<{ n?: string }> }) {
  await connection();
  const n = Math.min(Math.max(Number((await searchParams).n) || 10, 10), 200);
  const v = await getViewer();
  const [all, t] = await Promise.all([listPosts(n + 1, v?.email ?? ''), getTheme()]);
  const hasMore = all.length > n;
  const posts = all.slice(0, n);
  return (
    <section className="feed">
      <h1>{t.homeTitle}</h1>
      {v ? <Composer name={v.name} avatarUrl={v.avatar ? photoUrl(v.avatar) : null} /> : <p className="muted">Пост хийхийн тулд нэвтэрнэ үү.</p>}
      {posts.length === 0 && <p className="empty">Одоогоор пост алга.</p>}
      {posts.map((p) => <PostCard key={p.id} p={p} v={v} />)}
      {hasMore && <p className="center"><Link href={`/?n=${n + 10}`} className="btn alt" scroll={false}>Цааш үзэх</Link></p>}
    </section>
  );
}
