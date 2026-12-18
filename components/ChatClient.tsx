'use client';
import { useEffect, useRef, useState } from 'react';
import { EMOJIS } from '@/lib/emojis';

type Msg = { id: number; sender_email: string; sender_name: string; body: string; at: string; sticker_url: string | null };
type U = { email: string; name: string };
type Sticker = { id: string; url: string; name: string };
const onlyEmoji = (s: string) => /^(?:\p{Extended_Pictographic}|\u200d|\ufe0f|\s){1,6}$/u.test(s) && s.trim().length > 0;

export default function ChatClient({ me, users, stickers, initialPeer }: { me: string; users: U[]; stickers: Sticker[]; initialPeer: string }) {
  const [peer, setPeer] = useState(initialPeer);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState('');
  const [picker, setPicker] = useState<null | 'sticker' | 'emoji'>(null);
  const [q, setQ] = useState('');
  const [recent, setRecent] = useState<string[]>([]);
  useEffect(() => { try { setRecent(JSON.parse(localStorage.getItem('bu_recent_stickers') ?? '[]')); } catch {} }, []);
  const byId = new Map(stickers.map((s) => [s.id, s]));
  const recents = recent.map((id) => byId.get(id)).filter(Boolean) as Sticker[];
  const found = q.trim() ? stickers.filter((s) => s.name.toLowerCase().includes(q.trim().toLowerCase())) : stickers;
  function sendSticker(s: Sticker) {
    setPicker(null);
    const next = [s.id, ...recent.filter((x) => x !== s.id)].slice(0, 12);
    setRecent(next);
    try { localStorage.setItem('bu_recent_stickers', JSON.stringify(next)); } catch {}
    post({ sticker: s.id });
  }
  const last = useRef(0);
  const box = useRef<HTMLDivElement>(null);

  async function load(reset: boolean) {
    const r = await fetch(`/api/chat?with=${encodeURIComponent(peer)}&after=${reset ? 0 : last.current}`, { cache: 'no-store' });
    if (!r.ok) return;
    const rows: Msg[] = await r.json();
    if (reset) setMsgs(rows); else if (rows.length) setMsgs((m) => [...m, ...rows]);
    if (rows.length) last.current = rows[rows.length - 1].id;
  }
  useEffect(() => {
    last.current = 0; setMsgs([]); load(true);
    const t = setInterval(() => { if (!document.hidden) load(false); }, 4000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [peer]);
  useEffect(() => { box.current?.scrollTo({ top: box.current.scrollHeight }); }, [msgs.length]);

  async function post(payload: { body?: string; sticker?: string }) {
    await fetch('/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ to: peer, ...payload }) });
    load(false);
  }
  async function send(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;
    setText(''); setPicker(null);
    await post({ body });
  }

  return (
    <div className="chat card">
      <div className="chat-list">
        <button className={peer === 'all' ? 'on' : ''} onClick={() => setPeer('all')}>Бүгд (нийтийн чат)</button>
        {users.filter((u) => u.email.toLowerCase() !== me.toLowerCase()).map((u) => (
          <button key={u.email} className={peer === u.email.toLowerCase() ? 'on' : ''} onClick={() => setPeer(u.email.toLowerCase())}>{u.name}</button>
        ))}
      </div>
      <div className="chat-main">
        <div className="chat-msgs" ref={box} aria-live="polite">
          {msgs.length === 0 && <p className="empty">Мессеж алга. Эхний мессежээ бичээрэй.</p>}
          {msgs.map((m) => {
            const mine = m.sender_email.toLowerCase() === me.toLowerCase();
            const bare = !!m.sticker_url || onlyEmoji(m.body);
            return (
              <div key={m.id} className={`bubble${mine ? ' mine' : ''}${bare ? ' bare' : ''}`}>
                <small>{m.sender_name} · {m.at}</small>
                {m.sticker_url ? <img className="sticker" src={m.sticker_url} alt="Стикер" /> : bare ? <p className="emoji-big">{m.body}</p> : <p>{m.body}</p>}
              </div>
            );
          })}
        </div>
        {picker && (
          <div className="sp">
            <div className="sp-tabs">
              <button type="button" className={picker === 'sticker' ? 'on' : ''} onClick={() => setPicker('sticker')}>Стикер</button>
              <button type="button" className={picker === 'emoji' ? 'on' : ''} onClick={() => setPicker('emoji')}>Эможи</button>
            </div>
            {picker === 'sticker' ? (
              <>
                <input className="sp-search" placeholder="Стикер хайх…" value={q} onChange={(e) => setQ(e.target.value)} />
                {!q && recents.length > 0 && (<><h4>Саяхан ашигласан</h4>
                  <div className="sticker-grid">{recents.map((s) => <button key={s.id} type="button" onClick={() => sendSticker(s)} title={s.name}><img src={s.url} alt={s.name || 'Стикер'} /></button>)}</div></>)}
                <h4>{q ? 'Үр дүн' : 'Бүх стикер'}</h4>
                {found.length > 0
                  ? <div className="sticker-grid">{found.map((s) => <button key={s.id} type="button" onClick={() => sendSticker(s)} title={s.name}><img src={s.url} alt={s.name || 'Стикер'} /></button>)}</div>
                  : <p className="muted" style={{ margin: '.3rem 0' }}>{stickers.length ? 'Стикер олдсонгүй.' : 'Стикер хараахан алга. Админ "Загвар" хэсгээс стикер нэмнэ.'}</p>}
              </>
            ) : (
              <div className="picker" style={{ border: 0, padding: 0, margin: 0 }}>{EMOJIS.map((e) => <button key={e} type="button" className="emo" onClick={() => { setPicker(null); post({ body: e }); }}>{e}</button>)}</div>
            )}
          </div>
        )}
        <form onSubmit={send} className="row chat-form">
          <button type="button" className="fb-ic" aria-label="Стикер" title="Стикер" onClick={() => setPicker((p) => (p === 'sticker' ? null : 'sticker'))}>
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true"><path d="M20 12.5V7a3 3 0 0 0-3-3H7a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h5.5L20 12.5z" /><path d="M20 12.5h-4a2 2 0 0 0-2 2V20" /><circle cx="9.5" cy="10" r="1" fill="currentColor" /><circle cx="14.5" cy="10" r="1" fill="currentColor" /></svg>
          </button>
          <button type="button" className="fb-ic" aria-label="Эможи" title="Эможи" onClick={() => setPicker((p) => (p === 'emoji' ? null : 'emoji'))}>😊</button>
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Мессеж бичих…" maxLength={2000} style={{ flex: 1 }} />
          <button className="btn">Илгээх</button>
        </form>
      </div>
    </div>
  );
}
