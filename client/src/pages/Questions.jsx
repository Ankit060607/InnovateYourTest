import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { Icon, PageHeader, Select, Msg, useMsg, useCurriculum, Loading, Solution } from '../ui.jsx';

export default function Questions() {
  const cur = useCurriculum();
  const [f, setF] = useState({ level: '', skill: '', chapter: '', difficulty: 'medium', count: '10', plan: 'free' });
  const [flt, setFlt] = useState({ level: '', skill: '' }), [list, setList] = useState(null), [busy, setBusy] = useState(false), [m, msg] = useMsg();
  const load = () => api(`/questions?${new URLSearchParams(Object.fromEntries(Object.entries(flt).filter(([, v]) => v)))}`).then(setList).catch(msg.err);
  useEffect(() => { load(); }, [flt.level, flt.skill]);
  if (!cur) return <Loading />;
  const levels = [...cur.school, ...cur.college], subjects = f.level ? Object.keys(cur.levels[f.level]) : [], chapters = f.level && f.skill ? cur.levels[f.level][f.skill] || [] : [];
  const set = (k) => (v) => setF((p) => ({ ...p, [k]: v, ...(k === 'level' ? { skill: '', chapter: '' } : {}), ...(k === 'skill' ? { chapter: '' } : {}) }));

  async function generate(e) {
    e.preventDefault(); setBusy(true); msg.clear();
    try { const d = await api('/questions/generate', 'POST', { ...f, count: Number(f.count) }); msg.ok(`${d.length} questions written and live. Students can use them now.`); load(); } catch (x) { msg.err(x); }
    setBusy(false);
  }
  const del = async (id) => { await api(`/questions/${id}`, 'DELETE'); setList(list.filter((q) => q._id !== id)); };
  return (
    <div className="space-y-6">
      <PageHeader title="Question bank" sub="Questions go live as soon as they are written. Students never see the same question twice." />
      <form onSubmit={generate} className="card space-y-4">
        <h2 className="font-bold">Write new questions</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Select label="Class or course" value={f.level} onChange={set('level')} options={levels} placeholder="Select class" />
          <Select label="Subject" value={f.skill} onChange={set('skill')} options={subjects} disabled={!f.level} placeholder="Select subject" />
          <Select label="Chapter" value={f.chapter} onChange={set('chapter')} options={chapters} disabled={!f.skill} placeholder="All chapters" />
          <Select label="Difficulty" value={f.difficulty} onChange={set('difficulty')} options={['easy', 'medium', 'hard']} placeholder="Difficulty" />
          <Select label="How many" value={f.count} onChange={set('count')} options={['10', '20', '30', '40', '50']} placeholder="Count" />
          <Select label="Written by" value={f.plan} onChange={set('plan')} options={[{ value: 'free', label: 'Standard AI (free)' }, { value: 'premium', label: 'Premium AI (paid)' }]} placeholder="AI" />
        </div>
        <button className="btn" disabled={busy || !f.level || !f.skill}>{busy ? 'Writing questions…' : 'Write and publish'}</button>
        <Msg m={m} />
      </form>
      <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-bold">Recent questions {list && `(${list.length})`}</h2>
        <div className="flex gap-2"><Select value={flt.level} onChange={(v) => setFlt({ level: v, skill: '' })} options={levels} placeholder="All classes" /><Select value={flt.skill} onChange={(v) => setFlt({ ...flt, skill: v })} options={flt.level ? Object.keys(cur.levels[flt.level]) : []} placeholder="All subjects" disabled={!flt.level} /></div></div>
      {!list ? <Loading /> : !list.length ? <p className="py-8 text-center text-sm text-slate-500">No questions yet. Write some above, or they will be written when a student starts a test.</p> : list.map((q) => (
        <article key={q._id} className="card">
          <div className="flex items-start justify-between gap-3"><p className="text-xs text-slate-500">{q.level}, {q.skill}{q.chapter ? `, ${q.chapter}` : ''}, {q.difficulty}, by {q.source}</p>
            <button className="text-slate-400 hover:text-rose2" aria-label="Delete question" onClick={() => del(q._id)}><Icon name="trash" className="h-4 w-4" /></button></div>
          <p className="my-2 font-semibold">{q.text}</p>
          <ol className="list-[upper-alpha] space-y-0.5 pl-6 text-sm">{q.options.map((o, i) => <li key={i} className={i === q.answerIndex ? 'font-bold text-mint' : ''}>{o}</li>)}</ol>
          <div className="mt-3 rounded-lg bg-slate-50 p-3"><p className="text-sm font-semibold">Solution</p><Solution text={q.explanation} /></div>
        </article>))}
    </div>
  );
}
