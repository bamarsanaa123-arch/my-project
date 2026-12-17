'use client';
import { useEffect, useRef, useState } from 'react';
import { EMOJIS } from '@/lib/emojis';

type Msg = { id: number; sender_email: string; sender_name: string; body: string; at: string; sticker_url: string | null };
type U = { email: string; name: string };
type Sticker = { id: string; url: string };
const onlyEmoji = (s: string) => /^(?:\p{Extended_Pictographic}|\u200d|\ufe0f|\s){1,6}$/u.test(s) && s.trim().length > 0;

export default function ChatClient({ me, users, stickers, initialPeer }: { me: string; users: U[]; stickers: Sticker[]; initialPeer: string }) {
  const [peer, setPeer] = useState(initialPeer);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState('');
  const [picker, setPicker] = useState(false);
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
    setText(''); setPicker(false);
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
          <div className="picker chat-picker">
            {EMOJIS.map((e) => <button key={e} type="button" className="emo" onClick={() => { setPicker(false); post({ body: e }); }}>{e}</button>)}
            {stickers.length > 0 && <div className="sticker-grid">{stickers.map((s) => (
              <button key={s.id} type="button" onClick={() => { setPicker(false); post({ sticker: s.id }); }}><img src={s.url} alt="Стикер" /></button>
            ))}</div>}
          </div>
        )}
        <form onSubmit={send} className="row chat-form">
          <button type="button" className="fb-ic" aria-label="Стикер, эможи" onClick={() => setPicker((p) => !p)}>😊</button>
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Мессеж бичих…" maxLength={2000} style={{ flex: 1 }} />
          <button className="btn">Илгээх</button>
        </form>
      </div>
    </div>
  );
}
