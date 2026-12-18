import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';

// Popup alerts inside the website (new test announced, meeting started, approval...). Checks every 8 seconds.
export default function Notifier() {
  const [items, setItems] = useState([]), nav = useNavigate(), shown = useRef(new Set());
  useEffect(() => {
    const tick = async () => {
      try {
        const d = await api('/notify/unread');
        setItems(d);
        d.forEach((n) => { if (!shown.current.has(n._id)) { shown.current.add(n._id); if ('Notification' in window && Notification.permission === 'granted') new Notification(n.title, { body: n.body }); } });
      } catch { /* offline: try again next time */ }
    };
    if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission();
    tick();
    const t = setInterval(tick, 8000);
    return () => clearInterval(t);
  }, []);
  const read = (n) => { setItems((x) => x.filter((i) => i._id !== n._id)); api('/notify/read', 'POST', { ids: [n._id] }).catch(() => {}); };
  if (!items.length) return null;
  return (
    <div className="no-print fixed right-4 top-4 z-[60] flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2" role="region" aria-live="polite" aria-label="Notifications">
      {items.slice(0, 3).map((n) => (
        <div key={n._id} className="rise rounded-xl border border-brand/20 bg-white p-4 shadow-2xl">
          <p className="text-sm font-bold text-ink">{n.title}</p>
          {n.body && <p className="mt-1 text-sm text-slate-600">{n.body}</p>}
          <div className="mt-3 flex gap-2">
            {n.link && <button className="btn !px-3 !py-1.5" onClick={() => { read(n); nav(n.link); }}>Open</button>}
            <button className="btn-ghost !py-1.5" onClick={() => read(n)}>Dismiss</button>
          </div>
        </div>))}
      {items.length > 3 && <p className="text-center text-xs text-slate-500">+{items.length - 3} more</p>}
    </div>
  );
}
