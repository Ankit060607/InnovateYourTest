import { useEffect, useState } from 'react';
import { api, getUser } from '../api.js';
import { Loading, Notice, PageHeader, Select, dt } from '../ui.jsx';

// Sample papers written by AI at the exact class level. Free for everyone (nothing to pay or upload).
// Free plan: standard AI. Paid plan (or student of a Paid college): premium AI.
export default function AutoPaper() {
  const u = getUser(), [meta, setMeta] = useState(null), [f, setF] = useState({ board: 'CBSE', classLevel: '', subject: '', marks: '40' });
  const [paper, setPaper] = useState(null), [mine, setMine] = useState([]), [busy, setBusy] = useState(false), [err, setErr] = useState(''), [showAns, setShowAns] = useState(false);
  const loadMine = () => api('/library/auto-paper/mine').then(setMine).catch(() => {});
  useEffect(() => { api('/library/meta').then(setMeta); loadMine(); }, []);
  const make = async () => {
    setErr(''); setBusy(true); setPaper(null);
    try { const d = await api('/library/auto-paper', 'POST', { ...f, marks: Number(f.marks) }); setPaper(d); setShowAns(false); loadMine(); } catch (e) { setErr(e.message); }
    setBusy(false);
  };
  const open = async (id) => { setErr(''); try { setPaper(await api(`/library/auto-paper/${id}`)); setShowAns(false); } catch (e) { setErr(e.message); } };
  if (!meta) return <Loading />;
  const d = paper?.data;
  return (
    <div className="space-y-6">
      <PageHeader title="Sample papers" sub="Free. Choose board, class and subject and a full paper with answer key is written for you, at your class level." />
      <div className="card no-print space-y-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Select label="Board" value={f.board} onChange={(board) => setF({ ...f, board })} options={meta.boards} />
          <Select label="Class" value={f.classLevel} onChange={(classLevel) => setF({ ...f, classLevel, subject: '' })} options={meta.classes} />
          <Select label="Subject" value={f.subject} onChange={(subject) => setF({ ...f, subject })} options={meta.subjects[f.classLevel] || []} disabled={!f.classLevel} />
          <Select label="Total marks" value={f.marks} onChange={(marks) => setF({ ...f, marks })} options={['20', '40', '80']} />
        </div>
        <button className="btn" disabled={busy || !f.board || !f.classLevel || !f.subject} onClick={make}>{busy ? 'Writing your paper… (up to a minute)' : 'Make my sample paper'}</button>
        <p className="text-xs text-slate-500">Written by {u?.plan === 'premium' ? 'Premium AI (Paid plan)' : 'Standard AI (free plan)'}. Check important answers with your teacher.</p>
        {err && <Notice kind="err">{err}</Notice>}
      </div>

      {paper?.notice && <Notice>{paper.notice}</Notice>}
      {d && (
        <article className="card space-y-5 print:border-0 print:shadow-none">
          <header className="border-b border-line pb-3 text-center">
            <h2 className="text-2xl font-bold">{d.title || `${paper.subject} sample paper`}</h2>
            <p className="text-sm text-slate-600">{paper.board} · {paper.classLevel} · {paper.subject} · {paper.totalMarks} marks{d.durationMinutes ? ` · ${d.durationMinutes} minutes` : ''}</p>
          </header>
          {!!d.instructions?.length && <ol className="list-decimal space-y-1 pl-5 text-sm">{d.instructions.map((x, i) => <li key={i}>{x}</li>)}</ol>}
          {d.sections.map((s, si) => {
            const L = (s.name.match(/[A-Z]$/) || [String.fromCharCode(65 + si)])[0];
            return (
              <section key={si}>
                <h3 className="font-bold">{s.name}{s.marksEach ? ` (${s.marksEach} mark${s.marksEach > 1 ? 's' : ''} each)` : ''}</h3>
                <ol className="mt-2 space-y-3">{s.questions.map((q, qi) => (
                  <li key={qi} className="text-sm"><span className="font-semibold">Q{qi + 1}.</span> {q.q} <span className="text-slate-500">[{q.marks ?? s.marksEach ?? ''}]</span>
                    {!!q.options?.length && <ul className="mt-1 grid gap-x-6 sm:grid-cols-2">{q.options.map((o, oi) => <li key={oi}>({String.fromCharCode(97 + oi)}) {o}</li>)}</ul>}
                    {showAns && <p className="mt-1 rounded bg-mint/10 px-2 py-1 text-xs"><b>Answer:</b> {(d.answers || []).find((a) => a.ref === `${L}${qi + 1}`)?.answer || '–'}</p>}
                  </li>))}</ol>
              </section>);
          })}
          <div className="no-print flex flex-wrap gap-2 border-t border-line pt-3">
            <button className="btn-ghost" onClick={() => setShowAns(!showAns)}>{showAns ? 'Hide answers' : 'Show answers'}</button>
            <button className="btn" onClick={() => window.print()}>Print / save as PDF</button>
          </div>
        </article>)}

      {!!mine.length && (
        <div className="card no-print">
          <h2 className="mb-2 font-bold">My earlier papers</h2>
          <ul className="divide-y divide-line text-sm">{mine.map((m) => <li key={m._id}><button className="flex w-full justify-between py-2 text-left hover:text-brand" onClick={() => open(m._id)}><span>{m.subject}, {m.classLevel} ({m.board}) · {m.totalMarks} marks</span><span className="text-slate-500">{dt(m.createdAt)}</span></button></li>)}</ul>
        </div>)}
    </div>
  );
}
