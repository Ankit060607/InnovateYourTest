import { useEffect, useRef, useState } from 'react';
import { api, getUser } from '../api.js';
import { Loading, Modal, tm } from '../ui.jsx';

const nice = (p) => (p.role === 'staff' ? p.designation || 'Staff' : p.role === 'student' ? [p.programme, p.rollNo && `Roll ${p.rollNo}`].filter(Boolean).join(' · ') || 'Student' : p.role === 'institution' ? 'College admin' : p.role === 'superadmin' ? 'Platform admin' : String(p.role).toUpperCase());
const ini = (n = '') => n.split(/\s+/).map((x) => x[0]).slice(0, 2).join('').toUpperCase();

export default function Chat() {
  const me = getUser(), [convs, setConvs] = useState(null), [people, setPeople] = useState([]), [tab, setTab] = useState('chats'), [q, setQ] = useState('');
  const [active, setActive] = useState(null), [msgs, setMsgs] = useState([]), [text, setText] = useState(''), [meet, setMeet] = useState(null), [group, setGroup] = useState(false), [err, setErr] = useState(''), [online, setOnline] = useState(true), [copied, setCopied] = useState(false);
  const last = useRef(null), end = useRef(null);

  const loadConvs = () => api('/chat/conversations').then(setConvs).catch(() => {});
  useEffect(() => { loadConvs(); api('/chat/contacts').then(setPeople).catch(() => {}); const t = setInterval(loadConvs, 4000); const v = () => { if (!document.hidden) loadConvs(); }; document.addEventListener('visibilitychange', v); return () => { clearInterval(t); document.removeEventListener('visibilitychange', v); }; }, []);

  useEffect(() => {   // open chat: load history, then ask for new messages every 2 seconds
    if (!active) return;
    let stop = false; last.current = null; setMsgs([]);
    const pull = async () => {
      try {
        // ask from 5 seconds BEFORE the newest message we hold and drop repeats by id: a message can never be missed, even if two people write at the same moment
        const since = last.current ? new Date(new Date(last.current).getTime() - 5000).toISOString() : '';
        const d = await api(`/chat/${active}/messages${since ? '?after=' + encodeURIComponent(since) : ''}`);
        if (stop) return;
        setOnline(true);
        if (!d.length) return;
        const newest = d[d.length - 1].createdAt;
        if (!last.current || new Date(newest) > new Date(last.current)) last.current = newest;
        setMsgs((m) => { const ids = new Set(m.map((x) => x._id)), add = d.filter((x) => !ids.has(x._id)); return add.length ? [...m, ...add].sort((x, y) => new Date(x.createdAt) - new Date(y.createdAt)) : m; });
      } catch { if (!stop) setOnline(false); }
    };
    pull();
    const t = setInterval(pull, 2000), v = () => { if (!document.hidden) pull(); };
    document.addEventListener('visibilitychange', v);
    return () => { stop = true; clearInterval(t); document.removeEventListener('visibilitychange', v); };
  }, [active]);
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }); }, [msgs.length, active]);

  const open = async (userId) => { try { const d = await api('/chat/direct', 'POST', { userId }); setActive(d._id); setTab('chats'); loadConvs(); } catch (e) { setErr(e.message); } };
  const send = async (e) => {
    e.preventDefault();
    const t = text.trim();
    if (!t) return;
    setText('');
    try { const m = await api(`/chat/${active}/messages`, 'POST', { text: t }); setMsgs((x) => (x.some((y) => y._id === m._id) ? x : [...x, m])); loadConvs(); setOnline(true); } catch (x) { setErr(x.message || 'Message not sent. Check your internet and try again.'); setText(t); }
  };
  const openMeeting = (link, win) => { if (win && !win.closed) { win.location.href = link; return; } const w = window.open(link, '_blank'); if (w) w.opener = null; else setMeet(link); };   // popup blocked: show the link instead
  const startMeeting = async () => {
    const win = window.open('', '_blank');   // opened right now, inside the click, so the browser does not block it
    if (win) win.document.title = 'Starting meeting…';
    try { const m = await api(`/chat/${active}/meeting`, 'POST'); setMsgs((x) => (x.some((y) => y._id === m._id) ? x : [...x, m])); loadConvs(); openMeeting(m.link, win); }
    catch (x) { if (win) win.close(); setErr(x.message || 'Could not start the meeting. Try again.'); }
  };
  const copy = async (l) => { try { await navigator.clipboard.writeText(l); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* the link is shown, copy by hand */ } };
  const cur = convs?.find((c) => c._id === active);
  const f = people.filter((p) => !q || (p.name + ' ' + nice(p)).toLowerCase().includes(q.toLowerCase())).slice(0, 150);
  const fc = (convs || []).filter((c) => !q || c.name.toLowerCase().includes(q.toLowerCase()));
  if (!convs) return <Loading />;

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">Chat and meetings</h1>
        <p className="text-xs text-slate-500">Your college cannot read your chats. For safety, only the InnovateYourTest platform team can review them if needed.</p>
      </div>
      {err && <p role="alert" className="mb-2 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose2" onClick={() => setErr('')}>{err}</p>}
      {!online && <p role="status" className="mb-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">Connection lost. Reconnecting… your messages will appear when it is back.</p>}
      <div className="flex h-[calc(100vh-11rem)] min-h-[460px] overflow-hidden rounded-xl border border-line bg-white">
        <div className={`${active ? 'hidden md:flex' : 'flex'} w-full shrink-0 flex-col border-r border-line md:w-80`}>
          <div className="space-y-2 border-b border-line p-3">
            <div className="flex gap-1 rounded-lg bg-slate-100 p-1 text-sm font-semibold">
              {[['chats', 'Chats'], ['people', 'People']].map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={`flex-1 rounded-md py-1.5 ${tab === k ? 'bg-white shadow-sm' : 'text-slate-500'}`}>{l}</button>)}
            </div>
            <input className="input !py-2" placeholder={tab === 'chats' ? 'Search chats' : 'Search name, class or role'} value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" />
            <button className="btn-ghost w-full !py-1.5" onClick={() => setGroup(true)}>+ New group</button>
          </div>
          <ul className="flex-1 divide-y divide-line overflow-y-auto">
            {tab === 'chats' ? fc.map((c) => (
              <li key={c._id}><button onClick={() => setActive(c._id)} className={`flex w-full items-center gap-3 px-3 py-3 text-left hover:bg-slate-50 ${active === c._id ? 'bg-brand/5' : ''}`}>
                <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-bold ${c.kind === 'group' ? 'bg-mint/15 text-mint' : 'bg-brand/10 text-brand'}`}>{c.kind === 'group' ? '#' : ini(c.name)}</span>
                <span className="min-w-0 flex-1"><span className="flex justify-between gap-2"><span className={`truncate text-sm ${c.unread ? 'font-bold' : 'font-medium'}`}>{c.name}</span><span className="shrink-0 text-[10px] text-slate-400">{c.lastAt && tm(c.lastAt)}</span></span>
                  <span className="block truncate text-xs text-slate-500">{c.lastText || c.sub}</span></span>
                {c.unread && <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-brand" aria-label="Unread" />}
              </button></li>)) : f.map((p) => (
              <li key={p._id}><button onClick={() => open(p._id)} className="flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-slate-50">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-slate-100 text-xs font-bold">{ini(p.name)}</span>
                <span className="min-w-0"><span className="block truncate text-sm font-medium">{p.name}</span><span className="block truncate text-xs text-slate-500">{nice(p)}</span></span>
              </button></li>))}
            {tab === 'chats' && !fc.length && <li className="p-6 text-center text-sm text-slate-500">No chats yet. Open the People tab and tap a name to start.</li>}
            {tab === 'people' && !f.length && <li className="p-6 text-center text-sm text-slate-500">No one found.</li>}
          </ul>
        </div>

        <div className={`${active ? 'flex' : 'hidden md:flex'} min-w-0 flex-1 flex-col`}>
          {!active ? <div className="grid flex-1 place-items-center p-6 text-center text-sm text-slate-500">Choose a chat or a person to begin.</div> : (
            <>
              <div className="flex items-center gap-3 border-b border-line px-3 py-2.5">
                <button className="rounded-lg px-2 py-1 text-lg md:hidden" aria-label="Back" onClick={() => setActive(null)}>←</button>
                <div className="min-w-0 flex-1"><p className="truncate font-semibold">{cur?.name}</p><p className="truncate text-xs text-slate-500 capitalize">{cur?.sub}</p></div>
                <button className="btn !py-1.5" onClick={startMeeting}>Start video meeting</button>
              </div>
              <div className="flex-1 space-y-2 overflow-y-auto bg-paper p-4">
                {msgs.map((m) => {
                  const mine = String(m.sender) === String(me._id);
                  return (
                    <div key={m._id} className={mine ? 'flex justify-end' : 'flex'}>
                      <div className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm shadow-sm ${mine ? 'rounded-br-sm bg-brand text-white' : 'rounded-bl-sm bg-white'}`}>
                        {!mine && cur?.kind === 'group' && <p className="mb-0.5 text-xs font-bold text-brand">{m.senderName}</p>}
                        {m.kind === 'meeting' ? <div className="space-y-2"><p className="font-semibold">{m.text}</p><button className={`rounded-lg px-3 py-1.5 text-xs font-bold ${mine ? 'bg-white text-brand' : 'bg-brand text-white'}`} onClick={() => openMeeting(m.link)}>Join meeting</button></div> : <p className="whitespace-pre-wrap break-words">{m.text}</p>}
                        <p className={`mt-1 text-right text-[10px] ${mine ? 'text-white/70' : 'text-slate-400'}`}>{tm(m.createdAt)}</p>
                      </div>
                    </div>);
                })}
                <div ref={end} />
              </div>
              <form onSubmit={send} className="flex gap-2 border-t border-line p-3">
                <input className="input" placeholder="Type a message" value={text} onChange={(e) => setText(e.target.value)} aria-label="Message" maxLength={2000} autoFocus />
                <button className="btn" disabled={!text.trim()}>Send</button>
              </form>
            </>)}
        </div>
      </div>
      {group && <GroupModal people={people} onClose={() => setGroup(false)} onDone={(id) => { setGroup(false); setActive(id); setTab('chats'); loadConvs(); }} />}
      {meet && (
        <Modal title="Video meeting" onClose={() => setMeet(null)}>
          <div className="space-y-3 text-sm">
            <p>Your meeting is ready. Open it in a new tab, allow the camera and microphone, and share this link with anyone who should join.</p>
            <p className="break-all rounded-lg bg-slate-100 p-3 font-mono text-xs">{meet}</p>
            <div className="flex flex-wrap gap-2"><a className="btn" href={meet} target="_blank" rel="noreferrer" onClick={() => setMeet(null)}>Open meeting</a><button type="button" className="btn-ghost" onClick={() => copy(meet)}>{copied ? 'Copied' : 'Copy link'}</button></div>
            <p className="text-xs text-slate-500">If the video page asks the first person to sign in, sign in once with Google. Everyone else joins with the link.</p>
          </div>
        </Modal>)}
    </div>
  );
}

function GroupModal({ people, onClose, onDone }) {
  const [name, setName] = useState(''), [pick, setPick] = useState([]), [q, setQ] = useState(''), [err, setErr] = useState('');
  const list = people.filter((p) => !q || (p.name + ' ' + nice(p)).toLowerCase().includes(q.toLowerCase())).slice(0, 100);
  const toggle = (id) => setPick((x) => (x.includes(id) ? x.filter((i) => i !== id) : [...x, id]));
  const make = async () => { try { onDone((await api('/chat/group', 'POST', { name, members: pick }))._id); } catch (e) { setErr(e.message); } };
  return (
    <Modal title="New group" onClose={onClose}>
      <div className="space-y-3">
        <input className="input" placeholder="Group name, e.g. BCA Sem 3" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} aria-label="Group name" />
        <input className="input" placeholder="Search people" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search people" />
        <ul className="max-h-60 divide-y divide-line overflow-y-auto rounded-lg border border-line">
          {list.map((p) => <li key={p._id}><label className="flex cursor-pointer items-center gap-3 px-3 py-2 text-sm hover:bg-slate-50"><input type="checkbox" checked={pick.includes(p._id)} onChange={() => toggle(p._id)} /><span className="min-w-0 flex-1 truncate">{p.name}</span><span className="text-xs text-slate-500">{nice(p)}</span></label></li>)}
        </ul>
        {err && <p role="alert" className="text-sm text-rose2">{err}</p>}
        <button className="btn w-full" disabled={!name.trim() || !pick.length} onClick={make}>Create group ({pick.length} people)</button>
      </div>
    </Modal>
  );
}
