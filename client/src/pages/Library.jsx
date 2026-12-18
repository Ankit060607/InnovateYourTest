import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import LoginsMenu from '../components/LoginsMenu.jsx';
import { api, getUser } from '../api.js';
import { Icon, Logo, Loading, Msg, useMsg, inr } from '../ui.jsx';
import SecureViewer from '../components/SecureViewer.jsx';

const loadRzp = () => new Promise((ok, bad) => {
  if (window.Razorpay) return ok();
  const s = document.createElement('script'); s.src = 'https://checkout.razorpay.com/v1/checkout.js'; s.onload = ok; s.onerror = () => bad(new Error('Could not load the payment window. Check your internet.')); document.body.appendChild(s);
});
const Chip = ({ on, children, ...p }) => <button type="button" aria-pressed={on} {...p} className={`rounded-xl border-2 px-3.5 py-2 text-sm font-semibold transition ${on ? 'border-brand bg-brand text-white' : 'border-line bg-white hover:border-brand'}`}>{children}</button>;
const Step = ({ n, t, children }) => <section><h2 className="mb-2 flex items-center gap-2 text-base font-bold"><span className="grid h-6 w-6 place-items-center rounded-full bg-ink text-xs text-white">{n}</span>{t}</h2><div className="flex flex-wrap gap-2">{children}</div></section>;

// Previous year papers and books: pick class, board, subject. Pay once, then read inside the app.
export default function Library() {
  const u = getUser(), nav = useNavigate(), [sp, setSp] = useSearchParams(), kind = sp.get('kind') === 'book' ? 'book' : 'paper';
  const [meta, setMeta] = useState(null), [f, setF] = useState(() => { try { return JSON.parse(sessionStorage.getItem('libf') || '') || { classLevel: '', board: '', subject: '' }; } catch { return { classLevel: '', board: '', subject: '' }; } }), [packs, setPacks] = useState(null), [mine, setMine] = useState(null);
  const [open, setOpen] = useState(null), [items, setItems] = useState(null), [view, setView] = useState(null), [tab, setTab] = useState('find'), [m, msg] = useMsg();
  const [busy, setBusy] = useState(''), lock = useRef(false);

  useEffect(() => { api('/library/meta').then(setMeta).catch(msg.err); }, []);   // eslint-disable-line
  const loadMine = () => u && api('/library/mine').then(setMine).catch(() => setMine([]));
  useEffect(() => { loadMine(); }, []);   // eslint-disable-line
  useEffect(() => {
    setPacks(null); if (!(f.classLevel && f.board && f.subject)) return;
    api(`/library/packs?kind=${kind}&board=${encodeURIComponent(f.board)}&classLevel=${encodeURIComponent(f.classLevel)}&subject=${encodeURIComponent(f.subject)}`).then(setPacks).catch((e) => { setPacks([]); msg.err(e); });
  }, [kind, f.classLevel, f.board, f.subject]);   // eslint-disable-line

  useEffect(() => { try { sessionStorage.setItem('libf', JSON.stringify(f)); } catch {} }, [f]);
  const pick = (k, v) => setF((p) => ({ ...p, [k]: v, ...(k === 'classLevel' ? { subject: '' } : {}) }));
  const openPack = async (p) => { setOpen(p); setItems(null); try { setItems(await api(`/library/packs/${p._id}/items`)); } catch (e) { msg.err(e); setOpen(null); } };

  async function buy(p) {
    if (!u) return nav('/login');
    if (lock.current) return;                         // one click = one order, however many times it is tapped
    lock.current = true; setBusy(p._id); msg.clear();
    try {
      const o = await api('/library/order', 'POST', { packId: p._id });
      await loadRzp();
      const rz = new window.Razorpay({
        key: o.keyId, amount: o.amount, currency: o.currency, order_id: o.orderId, name: 'InnovateYourTest', description: o.label,
        prefill: { name: u.name, email: u.email, contact: u.whatsapp || '' }, theme: { color: '#4f46e5' },
        modal: { ondismiss: () => { lock.current = false; setBusy(''); } },
        handler: async (r) => {
          try { await api('/library/verify', 'POST', { orderId: r.razorpay_order_id, paymentId: r.razorpay_payment_id, signature: r.razorpay_signature }); msg.ok('Payment received. You can read it now.'); loadMine(); setPacks((l) => l?.map((x) => (x._id === p._id ? { ...x, owned: true } : x))); openPack({ ...p, owned: true }); }
          catch (e) { msg.err(`${e.message} If money was deducted, contact the admin with payment ID ${r.razorpay_payment_id}`); }
          lock.current = false; setBusy('');
        },
      });
      rz.on('payment.failed', (r) => { msg.err(r.error?.description || 'Payment failed. Please try again.'); lock.current = false; setBusy(''); });
      rz.open();
    } catch (e) { msg.err(e); lock.current = false; setBusy(''); }
  }

  const Card = ({ p }) => (
    <div className="card space-y-2 !p-4">
      <div className="flex items-start justify-between gap-3"><div><p className="font-bold">{p.title}</p><p className="text-xs text-slate-500">{p.board} · {p.classLevel} · {p.subject}</p></div>
        <span className={`shrink-0 rounded-full px-3 py-1 text-sm font-bold ${p.price ? 'bg-amber-100 text-amber-800' : 'bg-mint/15 text-mint'}`}>{p.price ? inr(p.price) : 'Free'}</span></div>
      <p className="text-sm text-slate-600">{p.kind === 'paper' ? `${p.shown} previous year paper${p.shown === 1 ? '' : 's'} included (latest years first)` : 'Free official book. Opens directly on the publisher\'s own website, no sign in or payment needed.'}</p>
      {p.kind === 'book' && p.link ? <div className="flex flex-wrap gap-2"><a className="btn" href={p.link} target="_blank" rel="noopener noreferrer">Open book on official site ↗</a>{p.items > 0 && <button className="btn-ghost" onClick={() => openPack(p)}>Read extra notes</button>}</div>
        : p.owned ? <button className="btn" onClick={() => openPack(p)}>Open and read</button>
        : <button className="btn" disabled={busy === p._id || !p.shown} onClick={() => buy(p)}>{busy === p._id ? 'Please wait…' : !p.shown ? 'Coming soon' : u ? `Pay ${inr(p.price)} and read` : 'Sign in to buy'}</button>}
    </div>
  );

  const body = !meta ? <Loading /> : (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap gap-1 rounded-xl bg-slate-200/70 p-1 sm:w-fit" role="tablist">
        {[['paper', 'Previous year papers'], ['book', 'Books']].map(([k, l]) => <button key={k} role="tab" aria-selected={kind === k} onClick={() => { setSp({ kind: k }); setTab('find'); setOpen(null); }} className={`rounded-lg px-4 py-2 text-sm font-semibold ${kind === k && tab === 'find' ? 'bg-white shadow-sm' : 'text-slate-600'}`}>{l}</button>)}
        {u && <button role="tab" aria-selected={tab === 'mine'} onClick={() => { setTab('mine'); setOpen(null); loadMine(); }} className={`rounded-lg px-4 py-2 text-sm font-semibold ${tab === 'mine' ? 'bg-white shadow-sm' : 'text-slate-600'}`}>My papers and books</button>}
      </div>

      {tab === 'mine' ? (!mine ? <Loading /> : <div className="grid gap-3 sm:grid-cols-2">{mine.map((p) => <Card key={p._id} p={p} />)}{!mine.length && <p className="text-sm text-slate-500">You have not bought anything yet.</p>}</div>) : <>
        <Step n="1" t="Class">{meta.classes.map((c) => <Chip key={c} on={f.classLevel === c} onClick={() => pick('classLevel', c)}>{c.replace('Class ', '')}</Chip>)}</Step>
        {f.classLevel && <Step n="2" t="Board">{meta.boards.map((b) => <Chip key={b} on={f.board === b} onClick={() => pick('board', b)}>{b}</Chip>)}</Step>}
        {kind === 'book' && f.classLevel && f.board && meta.official?.[f.board] && <a className="btn w-fit" href={meta.official[f.board]} target="_blank" rel="noopener noreferrer">Open all {f.classLevel} books ({f.board}) on official site ↗</a>}
        {f.classLevel && f.board && <Step n="3" t="Subject">{(meta.subjects[f.classLevel] || []).map((s) => <Chip key={s} on={f.subject === s} onClick={() => pick('subject', s)}>{s}</Chip>)}</Step>}
        {f.classLevel && f.board && f.subject && (!packs ? <Loading /> : <div className="grid gap-3 sm:grid-cols-2">{packs.map((p) => <Card key={p._id} p={p} />)}
          {!packs.length && kind === 'book' && meta.official?.[f.board] && <Card p={{ _id: 'default', kind: 'book', title: `${f.subject}, ${f.classLevel} (${f.board})`, board: f.board, classLevel: f.classLevel, subject: f.subject, price: 0, shown: 0, items: 0, owned: true, link: meta.official[f.board] }} />}
          {!packs.length && kind === 'paper' && <p className="rounded-xl border border-dashed border-line p-5 text-sm text-slate-600 sm:col-span-2">{kind === 'paper' ? 'Papers' : 'Books'} for {f.subject}, {f.classLevel} ({f.board}) are not added yet. Please check again soon or try another board.</p>}</div>)}
      </>}

      {open && <div className="card space-y-3">
        <div className="flex items-center justify-between gap-3"><h3 className="font-bold">{open.title}</h3><button className="btn-ghost !py-1" onClick={() => setOpen(null)}>Close</button></div>
        {!items ? <Loading /> : <ul className="divide-y divide-line">{items.map((i) => <li key={i._id} className="flex items-center justify-between gap-3 py-2.5"><span className="min-w-0 text-sm"><b>{i.title}</b>{i.year ? ` · ${i.year}` : ''}{i.examType ? ` · ${i.examType}` : ''}</span><button className="btn !py-1.5" onClick={() => setView(i)}>Read</button></li>)}{!items.length && <li className="py-3 text-sm text-slate-500">Files are being added.</li>}</ul>}
        <p className="text-xs text-slate-500">Files open inside the website only. Download, print and screenshots are switched off, and your name is shown faintly on every page.</p>
      </div>}
    </div>
  );

  const content = <>
    <div className="mb-6"><h1 className="text-2xl font-bold md:text-3xl">{kind === 'paper' ? 'Previous year papers' : 'Books'}</h1><p className="mt-1 max-w-2xl text-sm text-slate-600">Choose your class, board and subject. {kind === 'paper' ? 'Papers of the last 10 years, matched to the real exams.' : 'Free books straight from the official publisher. One tap and the book opens.'}</p></div>
    <Msg m={m} />{body}{view && <SecureViewer item={view} onClose={() => setView(null)} />}
  </>;
  // Signed-out visitors get a simple page with their own header. Signed-in users are already inside the app menu.
  return u ? content : <div className="min-h-screen bg-paper"><header className="border-b border-line bg-white"><div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-3"><Link to="/"><Logo /></Link><div className="flex items-center gap-2"><LoginsMenu align="right" /><Link to="/login" className="btn">Sign in</Link></div></div></header><div className="mx-auto max-w-5xl px-5 py-8">{content}</div></div>;
}
