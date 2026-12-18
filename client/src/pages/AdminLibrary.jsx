import { useEffect, useRef, useState } from 'react';
import { api, upload } from '../api.js';
import { Field, Loading, Msg, PageHeader, Select, Table, useMsg, inr, dt } from '../ui.jsx';

const PRICES = ['0', '29', '49', '99', '149', '199', '299', '499', '799', '999'];
const EXAMS = ['Board exam', 'Pre-board', 'Half yearly', 'Annual', 'Quarterly', 'Sample paper'];
const EMPTY = { kind: '', board: '', classLevel: '', subject: '', price: '', paperCount: '10', link: '' };
const stem = (n) => n.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').trim();
const yearOf = (n) => { const y = (n.match(/(?:19|20)\d{2}/g) || []).map(Number).filter((v) => v <= new Date().getFullYear()); return y.length ? String(y[y.length - 1]) : ''; };

// Platform admin: set the price of every pack, how many papers a price includes, and upload the files.
export default function AdminLibrary() {
  const [meta, setMeta] = useState(null), [packs, setPacks] = useState(null), [sales, setSales] = useState([]), [f, setF] = useState(EMPTY), [edit, setEdit] = useState({}), [files, setFiles] = useState(null), [items, setItems] = useState([]);
  const [up, setUp] = useState({ title: '', year: '', examType: '' }), fileRef = useRef(null), lock = useRef(false), [working, setWorking] = useState(false), [prog, setProg] = useState(null), [bl, setBl] = useState({ board: '', classLevel: '', link: '' }), [m, msg] = useMsg();
  const load = () => { api('/library/admin/packs').then(setPacks).catch(msg.err); api('/library/admin/sales').then(setSales).catch(() => {}); };
  useEffect(() => { api('/library/meta').then(setMeta); load(); }, []);   // eslint-disable-line
  const loadItems = (id) => api(`/library/admin/packs/${id}/items`).then(setItems).catch(msg.err);
  // one click = one save; the form is emptied after it worked
  const run = (fn, done) => async (e) => { e?.preventDefault(); if (lock.current) return; lock.current = true; setWorking(true); try { const t = await fn(); done?.(); msg.ok(t); } catch (x) { if (x.message !== 'Cancelled') msg.err(x); } finally { lock.current = false; setWorking(false); } };
  if (!meta || !packs) return <Loading />;
  const paper = f.kind === 'paper', cur = (p, k) => edit[p._id]?.[k] ?? p[k], setE = (p, k, v) => setEdit({ ...edit, [p._id]: { ...edit[p._id], [k]: v } });

  return (
    <div className="space-y-8">
      <PageHeader title="Papers and books" sub="You decide the price of every pack and how many previous year papers that price includes. Students pay through your Razorpay account, then read inside the app only." />
      <Msg m={m} />
      <form onSubmit={run(async () => { await api('/library/admin/packs', 'POST', { ...f, price: f.kind === 'book' ? 0 : Number(f.price || 0) }); load(); return 'Pack created. Now upload its files.'; }, () => setF(EMPTY))} className="card grid gap-3 sm:grid-cols-3">
        <h3 className="font-bold sm:col-span-3">Create a pack</h3>
        <Select label="Type" value={f.kind} onChange={(v) => setF({ ...f, kind: v })} options={[{ value: 'paper', label: 'Previous year papers' }, { value: 'book', label: 'Books' }]} />
        <Select label="Board" value={f.board} onChange={(v) => setF({ ...f, board: v })} options={meta.boards} />
        <Select label="Class" value={f.classLevel} onChange={(v) => setF({ ...f, classLevel: v, subject: '' })} options={meta.classes} />
        <Select label="Subject" value={f.subject} onChange={(v) => setF({ ...f, subject: v })} options={f.classLevel ? meta.subjects[f.classLevel] : []} placeholder={f.classLevel ? 'Select' : 'Choose class first'} />
        {f.kind === 'book' ? <Field label="Official book link (optional, https://…)"><input className="input" type="url" placeholder="Leave empty to use NCERT / board default" value={f.link} onChange={(e) => setF({ ...f, link: e.target.value })} /></Field>
          : <Field label="Price (₹, 0 = free)"><input className="input" type="number" min="0" list="lp" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} required /><datalist id="lp">{PRICES.map((a) => <option key={a} value={a} />)}</datalist></Field>}
        {paper ? <Select label="Papers shown for this price" value={f.paperCount} onChange={(v) => setF({ ...f, paperCount: v })} options={Array.from({ length: 10 }, (_, i) => ({ value: String(i + 1), label: `Latest ${i + 1} year${i ? 's' : ''}` }))} placeholder="Select" /> : <div />}
        <button className="btn sm:col-span-3 sm:w-fit" disabled={working || !f.kind || !f.board || !f.classLevel || !f.subject || (f.kind !== 'book' && f.price === '')}>{working ? 'Saving…' : 'Create pack'}</button>
      </form>

      <form onSubmit={run(async () => { const r = await api('/library/admin/books/bulk-link', 'POST', bl); load(); return `Link set on ${r.updated} book pack${r.updated === 1 ? '' : 's'}.`; }, () => setBl({ board: '', classLevel: '', link: '' }))} className="card grid gap-3 sm:grid-cols-4">
        <h3 className="font-bold sm:col-span-4">Books: one official link for many packs <span className="text-xs font-normal text-slate-500">(books are always free and open straight on the official site)</span></h3>
        <Select label="Board (empty = all)" value={bl.board} onChange={(v) => setBl({ ...bl, board: v })} options={meta.boards} placeholder="All boards" />
        <Select label="Class (empty = all)" value={bl.classLevel} onChange={(v) => setBl({ ...bl, classLevel: v })} options={meta.classes} placeholder="All classes" />
        <Field label="Official link"><input className="input" type="url" value={bl.link} onChange={(e) => setBl({ ...bl, link: e.target.value })} placeholder="https://ncert.nic.in/…" required /></Field>
        <button className="btn sm:w-fit sm:self-end" disabled={working || !bl.link}>{working ? 'Saving…' : 'Apply link'}</button>
      </form>

      <section className="space-y-3"><h2 className="text-lg font-bold">All packs ({packs.length})</h2>
        <div className="overflow-x-auto rounded-xl border border-line bg-white"><table className="w-full text-sm">
          <thead className="bg-ink text-left text-white"><tr>{['Pack', 'Price ₹ / Link', 'Papers shown', 'Files', 'Sold', 'Earned', 'On', ''].map((h) => <th key={h} className="whitespace-nowrap px-3 py-2.5 font-semibold">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-line">{packs.map((p) => <tr key={p._id} className="align-middle">
            <td className="px-3 py-2"><b>{p.kind === 'paper' ? 'Papers' : 'Books'}</b> · {p.subject}<br /><span className="text-xs text-slate-500">{p.board} · {p.classLevel}</span></td>
            <td className="px-3 py-2">{p.kind === 'book' ? <input className="input !w-44 !py-1.5" type="url" placeholder="Official link" value={cur(p, 'link') || ''} onChange={(e) => setE(p, 'link', e.target.value)} /> : <input className="input !w-24 !py-1.5" type="number" min="0" value={cur(p, 'price')} onChange={(e) => setE(p, 'price', e.target.value)} />}</td>
            <td className="px-3 py-2">{p.kind === 'paper' ? <select className="input !w-20 !py-1.5" value={cur(p, 'paperCount')} onChange={(e) => setE(p, 'paperCount', e.target.value)}>{Array.from({ length: 10 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}</select> : 'All'}</td>
            <td className="px-3 py-2">{p.items}</td><td className="px-3 py-2">{p.sold}</td><td className="px-3 py-2">{inr(p.earned)}</td>
            <td className="px-3 py-2"><input type="checkbox" aria-label="Visible to students" checked={!!cur(p, 'active')} onChange={(e) => setE(p, 'active', e.target.checked)} /></td>
            <td className="whitespace-nowrap px-3 py-2">
              <button className="btn !py-1" disabled={working || !edit[p._id]} onClick={run(async () => { await api(`/library/admin/packs/${p._id}`, 'PUT', edit[p._id]); load(); return 'Saved.'; }, () => setEdit(({ [p._id]: _, ...rest }) => rest))}>Save</button>{' '}
              <button className="btn-ghost !py-1" onClick={() => { setFiles(files === p._id ? null : p._id); setItems([]); setUp({ title: '', year: '', examType: '' }); if (files !== p._id) loadItems(p._id); }}>{files === p._id ? 'Close' : 'Files'}</button>{' '}
              <button className="btn-ghost !py-1 !text-rose2" disabled={working} onClick={run(async () => { if (!confirm('Delete this pack and its files?')) throw new Error('Cancelled'); await api(`/library/admin/packs/${p._id}`, 'DELETE'); load(); return 'Pack deleted.'; })}>Delete</button></td></tr>)}
            {!packs.length && <tr><td colSpan={8} className="px-3 py-8 text-center text-slate-500">No packs yet. Create the first one above.</td></tr>}
            {files && (() => { const p = packs.find((x) => x._id === files); return p && <tr><td colSpan={8} className="space-y-3 bg-slate-50 p-4">
              <form onSubmit={async (e) => { e.preventDefault(); if (lock.current) return; const list = [...(fileRef.current?.files || [])]; if (!list.length) return msg.err(new Error('Choose one or more PDF files'));
                lock.current = true; setWorking(true); const bad = []; let ok = 0;
                for (let n = 0; n < list.length; n++) { const file = list[n]; setProg({ n: n + 1, total: list.length, name: file.name });
                  const title = (list.length === 1 && up.title) || stem(file.name), year = up.year || yearOf(file.name);
                  try { if (p.kind === 'paper' && !year) throw new Error('year not selected and not found in the file name'); await upload(`/library/admin/packs/${p._id}/items?${new URLSearchParams({ title, ...(p.kind === 'paper' ? { year, examType: up.examType } : {}) })}`, file); ok++; } catch (x) { bad.push(`${file.name}: ${x.message}`); } }
                setProg(null); lock.current = false; setWorking(false); loadItems(p._id); load();
                if (fileRef.current) fileRef.current.value = ''; setUp({ title: '', year: '', examType: '' });
                bad.length ? msg.err(new Error(`${ok} uploaded, ${bad.length} failed. ${bad.join(' | ')}`)) : msg.ok(`${ok} file${ok === 1 ? '' : 's'} uploaded.`); }} className="grid gap-3 sm:grid-cols-4">
                <Field label="Title (only for one file; else the file name is used)"><input className="input" value={up.title} onChange={(e) => setUp({ ...up, title: e.target.value })} placeholder={p.kind === 'paper' ? 'Mathematics Paper' : 'Book or chapter name'} /></Field>
                {p.kind === 'paper' && <><Select label="Year (empty = read from file name, e.g. maths_2023.pdf)" value={up.year} onChange={(v) => setUp({ ...up, year: v })} options={meta.years.map(String)} placeholder="Auto from file name" /><Select label="Exam" value={up.examType} onChange={(v) => setUp({ ...up, examType: v })} options={EXAMS} placeholder="Optional" /></>}
                <Field label="PDF files: select many at once (max 40 MB each)"><input ref={fileRef} className="input" type="file" accept="application/pdf" multiple required /></Field>
                <button className="btn sm:w-fit sm:self-end" disabled={working}>{working ? (prog ? `Uploading ${prog.n}/${prog.total}…` : 'Uploading…') : 'Upload all'}</button>
                {prog && <p className="text-xs text-slate-600 sm:col-span-4">{prog.name}</p>}</form>
              <Table head={['Title', 'Year', 'Exam', 'Pages', '']} rows={items.map((i) => [i.title, i.year, i.examType, i.pages, <button key="d" className="text-rose2 underline" onClick={run(async () => { if (!confirm('Delete this file?')) throw new Error('Cancelled'); await api(`/library/admin/items/${i._id}`, 'DELETE'); loadItems(p._id); load(); return 'File deleted.'; })}>Delete</button>])} empty="No files yet." />
            </td></tr>; })()}
          </tbody></table></div></section>

      <section className="space-y-3"><h2 className="text-lg font-bold">Recent sales</h2>
        <Table head={['Date', 'Student', 'Pack', 'Amount', 'Payment ID']} rows={sales.map((s) => [dt(s.at), <span key="w">{s.who}<br /><span className="text-xs text-slate-500">{s.email}</span></span>, s.pack, inr(s.amount), s.paymentId])} empty="No sales yet." /></section>
    </div>
  );
}
