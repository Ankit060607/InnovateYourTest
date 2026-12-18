import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { Loading, PageHeader, tm, Notice } from '../ui.jsx';

// Platform admin only. Chats stay locked behind a fixed vault ID + password (set once, no reset option).
// The vault token lives only in memory: reloading the page locks it again.
const vapi = (path, token, method, body) => fetch('/api/chat' + path, { method: method || 'GET', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + localStorage.getItem('token'), ...(token ? { 'x-vault-token': token } : {}) }, body: body ? JSON.stringify(body) : undefined })
  .then(async (r) => { const d = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(d.error || 'Something went wrong'), { locked: d.vault === 'locked' }); return d; });

function Gate({ st, onOpen }) {
  const [id, setId] = useState(''), [pw, setPw] = useState(''), [pw2, setPw2] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const setup = !st.configured;
  const go = async (e) => {
    e.preventDefault(); setErr('');
    if (setup && pw !== pw2) return setErr('The two passwords are not the same');
    setBusy(true);
    try {
      if (setup) await vapi('/vault/setup', null, 'POST', { id, password: pw });
      const d = await vapi('/vault/login', null, 'POST', { id, password: pw });
      onOpen(d.token);
    } catch (x) { setErr(x.message); }
    setBusy(false);
  };
  return (
    <form onSubmit={go} className="card mx-auto max-w-md space-y-3 !p-6">
      <h2 className="text-xl font-bold">{setup ? 'Set up the chat vault (one time only)' : 'Open the chat vault'}</h2>
      <p className="text-sm text-slate-600">{setup ? 'Choose a vault ID and a strong password. They are saved once and can never be reset or changed from the app, so write them down safely.' : 'Chats of all colleges are locked. Enter the vault ID and password.'}</p>
      <label className="block"><span className="label">Vault ID</span><input className="input" value={id} onChange={(e) => setId(e.target.value)} autoComplete="off" required minLength={setup ? 6 : 1} /></label>
      <label className="block"><span className="label">Vault password</span><input className="input" type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="off" required minLength={setup ? 10 : 1} /></label>
      {setup && <label className="block"><span className="label">Type the password again</span><input className="input" type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} autoComplete="off" required /></label>}
      <Notice kind="err">{err}</Notice>
      <button className="btn w-full" disabled={busy}>{busy ? 'Please wait…' : setup ? 'Save and open vault' : 'Open vault'}</button>
      <p className="text-center text-xs text-slate-500">No forgot-password option. The vault locks again after 30 minutes.</p>
    </form>
  );
}

export default function ChatAudit() {
  const [st, setSt] = useState(null), [token, setToken] = useState(null), [rows, setRows] = useState(null), [q, setQ] = useState(''), [open, setOpen] = useState(null), [msgs, setMsgs] = useState([]);
  useEffect(() => { vapi('/vault/status').then(setSt).catch(() => setSt({ configured: true })); }, []);
  const lock = () => { setToken(null); setRows(null); setOpen(null); setMsgs([]); };
  useEffect(() => { if (token) vapi('/audit/conversations', token).then(setRows).catch((e) => e.locked && lock()); }, [token]);
  useEffect(() => { if (!token) return; const t = setTimeout(lock, 30 * 60000); return () => clearTimeout(t); }, [token]);
  const view = async (c) => { setOpen(c); setMsgs(await vapi(`/audit/${c._id}/messages`, token).catch(() => [])); };
  if (!st) return <Loading />;
  if (!token) return <div className="space-y-4"><PageHeader title="Chat vault" sub="Only you, the platform admin, can read chats. Colleges cannot see any chat history." /><Gate st={st} onOpen={(t) => { setSt({ ...st, configured: true }); setToken(t); }} /></div>;
  if (!rows) return <Loading />;
  const f = rows.filter((c) => !q || (c.name + ' ' + c.people.join(' ')).toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="space-y-4">
      <PageHeader title="Chat vault" sub="Every chat and group of every college. Visible only to you."><button className="btn-ghost" onClick={lock}>Lock now</button></PageHeader>
      <input className="input max-w-md" placeholder="Search by person or group" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search chats" />
      <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
        <ul className="max-h-[70vh] divide-y divide-line overflow-y-auto rounded-xl border border-line bg-white">
          {f.map((c) => (
            <li key={c._id}><button onClick={() => view(c)} className={`w-full px-3 py-3 text-left hover:bg-slate-50 ${open?._id === c._id ? 'bg-brand/5' : ''}`}>
              <p className="truncate text-sm font-semibold">{c.kind === 'group' ? `# ${c.name}` : c.people.join(' ↔ ')}</p>
              <p className="truncate text-xs text-slate-500">{c.kind === 'group' ? `${c.people.length} members · ` : ''}{c.lastText}</p>
              <p className="text-[10px] text-slate-400">{c.lastAt && tm(c.lastAt)}</p></button></li>))}
          {!f.length && <li className="p-6 text-center text-sm text-slate-500">No chats yet.</li>}
        </ul>
        <div className="rounded-xl border border-line bg-white p-4">
          {!open ? <p className="py-10 text-center text-sm text-slate-500">Select a chat to read its full history.</p> : (
            <>
              <p className="font-semibold">{open.kind === 'group' ? `# ${open.name}` : open.people.join(' ↔ ')}</p>
              {open.kind === 'group' && <p className="text-xs text-slate-500">{open.people.join(', ')}</p>}
              <div className="mt-3 max-h-[60vh] space-y-2 overflow-y-auto">
                {msgs.map((m) => <div key={m._id} className="rounded-lg bg-slate-50 px-3 py-2 text-sm"><p className="text-xs"><b>{m.senderName}</b> <span className="text-slate-400">{tm(m.createdAt)}</span></p><p className="whitespace-pre-wrap break-words">{m.kind === 'meeting' ? `📹 ${m.text}` : m.text}</p></div>)}
              </div>
            </>)}
        </div>
      </div>
    </div>
  );
}
