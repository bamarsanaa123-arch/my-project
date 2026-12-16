'use client';
import { useEffect, useRef, useState } from 'react';

type Msg = { id: number; sender_email: string; sender_name: string; body: string; at: string };
type U = { email: string; name: string };

export default function ChatClient({ me, users }: { me: string; users: U[] }) {
  const [peer, setPeer] = useState('all');
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState('');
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

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;
    setText('');
    await fetch('/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ to: peer, body }) });
    load(false);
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
          {msgs.map((m) => (
            <div key={m.id} className={`bubble${m.sender_email.toLowerCase() === me.toLowerCase() ? ' mine' : ''}`}>
              <small>{m.sender_name} · {m.at}</small>
              <p>{m.body}</p>
            </div>
          ))}
        </div>
        <form onSubmit={send} className="row chat-form">
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Мессеж бичих…" maxLength={2000} style={{ flex: 1 }} />
          <button className="btn">Илгээх</button>
        </form>
      </div>
    </div>
  );
}
