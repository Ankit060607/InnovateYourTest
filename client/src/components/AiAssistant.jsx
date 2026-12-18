import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';

const HELLO = { role: 'assistant', content: 'Hi! I am the InnovateYourTest assistant. Ask me anything about the website: tests, plans and prices, login, registration, attendance, marks, fees or chat. Hindi ya English, dono chalega.' };
const CHIPS = ['Talk to a person', 'Plans and prices', 'How to register my college', 'How does student login work?'];
const wa = (p) => 'https://wa.me/' + String(p).replace(/\D/g, '');

function Person({ title, name, phone, email }) {
  if (!phone && !email) return null;
  return (
    <div className="rounded-lg border border-line bg-white p-2.5 text-xs">
      <p className="font-bold text-ink">{title}{name ? ` · ${name}` : ''}</p>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {phone && <a className="rounded-md bg-ink px-2 py-1 font-semibold text-white" href={`tel:+${String(phone).replace(/\D/g, '')}`}>Call +{String(phone).replace(/\D/g, '')}</a>}
        {phone && <a className="rounded-md bg-mint px-2 py-1 font-semibold text-white" href={wa(phone)} target="_blank" rel="noreferrer">WhatsApp</a>}
        {email && <a className="rounded-md border border-line px-2 py-1 font-semibold" href={`mailto:${email}`}>{email}</a>}
      </div>
    </div>
  );
}

export default function AiAssistant() {
  const [open, setOpen] = useState(false), [msgs, setMsgs] = useState([HELLO]), [text, setText] = useState(''), [busy, setBusy] = useState(false);
  const end = useRef(null), inp = useRef(null), nav = useNavigate();
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }); }, [msgs, open, busy]);

  // Never gets stuck: the request has a 25 second limit, and the box is always usable again afterwards (no page refresh needed).
  const send = async (t = text, base = msgs) => {
    t = t.trim();
    if (!t || busy) return;
    const next = [...base, { role: 'user', content: t }];
    setMsgs(next); setText(''); setBusy(true);
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 25000);
    try {
      const r = await fetch('/api/bot/chat', { method: 'POST', signal: ctl.signal, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (localStorage.getItem('token') || '') },
        body: JSON.stringify({ messages: next.filter((m) => m !== HELLO && !m.failed).map(({ role, content }) => ({ role, content })) }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || 'Something went wrong. Please try again.');
      setMsgs([...next, { role: 'assistant', content: d.reply, contacts: d.contacts, actions: d.actions, loggedIn: d.loggedIn }]);
    } catch (e) {
      setMsgs([...next, { role: 'assistant', failed: true, retry: t, content: e.name === 'AbortError' ? 'This is taking longer than usual. Please try again, or tap “Talk to a person”.' : e.message || 'Could not reach the server. Please try again.' }]);
    } finally { clearTimeout(timer); setBusy(false); setTimeout(() => inp.current?.focus(), 50); }
  };
  const reset = () => { setMsgs([HELLO]); setText(''); };

  return (
    <div className="no-print fixed bottom-4 right-4 z-40 flex flex-col items-end gap-3">
      {open && (
        <div role="dialog" aria-label="AI assistant" className="flex h-[520px] max-h-[78vh] w-[340px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-2xl">
          <div className="flex items-center justify-between bg-ink px-4 py-3 text-white">
            <div><p className="text-sm font-bold">AI Assistant</p><p className="text-[11px] text-white/60">Ask anything · Hindi or English</p></div>
            <div className="flex items-center gap-1">{msgs.length > 1 && <button onClick={reset} className="rounded-lg px-2 py-1 text-xs font-semibold hover:bg-white/10">New chat</button>}<button aria-label="Close assistant" onClick={() => setOpen(false)} className="rounded-lg px-2 py-1 text-lg leading-none hover:bg-white/10">×</button></div>
          </div>
          <div className="flex-1 space-y-3 overflow-y-auto bg-paper p-3">
            {msgs.map((m, i) => (
              <div key={i} className={m.role === 'user' ? 'flex justify-end' : ''}>
                <div className={`max-w-[88%] space-y-2 ${m.role === 'user' ? 'rounded-2xl rounded-br-sm bg-brand px-3 py-2 text-sm text-white' : ''}`}>
                  {m.role === 'user' ? m.content : (
                    <>
                      <p className={`whitespace-pre-wrap rounded-2xl rounded-bl-sm px-3 py-2 text-sm shadow-sm ${m.failed ? 'bg-rose2/10' : 'bg-white'}`}>{m.content}</p>
                      {m.failed && <button className="rounded-md bg-brand px-2.5 py-1.5 text-xs font-semibold text-white" onClick={() => send(m.retry, msgs.slice(0, -2))}>Try again</button>}
                      {m.actions?.map((a) => <button key={a.to + a.label} className="rounded-md bg-brand px-2.5 py-1.5 text-xs font-semibold text-white" onClick={() => { setOpen(false); nav(a.to); }}>{a.label}</button>)}
                      {m.contacts && <><Person title="Platform admin" phone={m.contacts.admin?.phone} email={m.contacts.admin?.email} />
                        {m.contacts.college && <Person title="Your college" name={m.contacts.college.admin} phone={m.contacts.college.phone} email={m.contacts.college.email} />}
                        {m.loggedIn && <button className="rounded-md bg-brand px-2.5 py-1.5 text-xs font-semibold text-white" onClick={() => { setOpen(false); nav('/chat'); }}>Chat with admin or college in the app</button>}</>}
                    </>
                  )}
                </div>
              </div>
            ))}
            {busy && <p className="flex items-center gap-1 text-xs text-slate-500" aria-live="polite"><span className="inline-flex gap-0.5"><i className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400" /><i className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400 [animation-delay:.15s]" /><i className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400 [animation-delay:.3s]" /></span>Thinking…</p>}
            {msgs.length === 1 && <div className="flex flex-wrap gap-1.5">{CHIPS.map((c) => <button key={c} onClick={() => send(c === 'Talk to a person' ? 'I need support, please share the contact numbers' : c === 'Plans and prices' ? 'What are the plans and prices?' : c)} className="rounded-full border border-brand/30 bg-white px-3 py-1 text-xs font-semibold text-brand hover:bg-brand/5">{c}</button>)}</div>}
            <div ref={end} />
          </div>
          <form className="flex gap-2 border-t border-line p-2.5" onSubmit={(e) => { e.preventDefault(); send(); }}>
            <input ref={inp} className="input !py-2" placeholder="Type your question…" value={text} onChange={(e) => setText(e.target.value)} aria-label="Message" maxLength={800} />
            <button className="btn !px-3" disabled={busy || !text.trim()}>Send</button>
          </form>
        </div>
      )}
      <button aria-label={open ? 'Close AI assistant' : 'Open AI assistant'} onClick={() => setOpen(!open)} className="grid h-14 w-14 place-items-center rounded-full bg-brand text-white shadow-xl transition hover:scale-105 hover:bg-brand-dark">
        <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a8 8 0 0 1-11.5 7.2L4 20l1-4.2A8 8 0 1 1 21 12Z" /><path d="M9 11h.01M12 11h.01M15 11h.01" /></svg>
      </button>
    </div>
  );
}
