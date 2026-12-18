// Student growth: streak, points, badges, daily question, weak areas, flashcards, leaderboards.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { Icon, PageHeader, Stat, Table, Loading, Msg, useMsg } from '../ui.jsx';

function Graph({ data }) {
  if (!data.length) return <p className="text-sm text-slate-500">Take a practice test and your progress graph appears here.</p>;
  const w = 600, h = 140, step = w / Math.max(data.length - 1, 1), pts = data.map((d, i) => [i * step, h - (d.score / 100) * h]);
  return (<svg viewBox={`0 0 ${w} ${h + 20}`} className="w-full" role="img" aria-label="Score of your tests over time"><polyline fill="none" stroke="#4f46e5" strokeWidth="3" points={pts.map((p) => p.join(',')).join(' ')} />{pts.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r="4" fill="#4f46e5"><title>{data[i].subject}: {data[i].score}%</title></circle>)}<line x1="0" x2={w} y1={h * 0.3} y2={h * 0.3} stroke="#0e9f8e" strokeDasharray="4" /><text x="4" y={h * 0.3 - 4} fontSize="10" fill="#0e9f8e">70%</text></svg>);
}
function Daily({ onDone }) {
  const [q, setQ] = useState(null), [res, setRes] = useState(null), [m, msg] = useMsg();
  useEffect(() => { api('/growth/daily').then(setQ).catch(() => setQ({ none: true })); }, []);
  if (!q) return <Loading />;
  if (q.none) return <p className="text-sm text-slate-500">No daily question for your class yet.</p>;
  const pick = async (i) => { try { const d = await api('/growth/daily/answer', 'POST', { id: q._id, chosen: i }); setRes({ ...d, i }); onDone(); } catch (e) { msg.err(e); } };
  return (<div><p className="text-xs font-bold uppercase text-brand">{q.skill}</p><p className="mt-1 font-semibold">{q.text}</p>
    <div className="mt-3 grid gap-2 sm:grid-cols-2">{q.options.map((o, i) => <button key={i} disabled={q.done || !!res} onClick={() => pick(i)} className={`rounded-lg border px-3 py-2 text-left text-sm font-medium ${res ? (i === res.answerIndex ? 'border-mint bg-mint/10' : i === res.i ? 'border-rose2 bg-rose2/10' : 'opacity-60') : 'border-slate-300 hover:border-brand'}`}>{'ABCD'[i]}. {o}</button>)}</div>
    {q.done && !res && <p className="mt-2 text-sm text-mint">Done for today. Come back tomorrow to keep your streak.</p>}{res && <p className="mt-2 text-sm font-semibold">{res.correct ? 'Correct! +15 points.' : 'Not quite. +3 points for trying.'}</p>}<Msg m={m} /></div>);
}
function Cards() {
  const [l, setL] = useState(null), [i, setI] = useState(0), [flip, setFlip] = useState(false);
  useEffect(() => { api('/growth/flashcards').then(setL).catch(() => setL([])); }, []);
  if (!l) return <Loading />;
  if (!l.length) return <p className="text-sm text-slate-500">Flashcards are made from the questions you got wrong. Take a test first.</p>;
  const c = l[i % l.length];
  return (<div className="mx-auto max-w-xl"><button onClick={() => setFlip(!flip)} className="card min-h-[200px] w-full text-left"><p className="text-xs font-bold uppercase text-brand">{c.subject}{c.chapter ? ` · ${c.chapter}` : ''} · tap to flip</p>
    {!flip ? <p className="mt-3 text-lg font-semibold">{c.front}</p> : <><p className="mt-3 text-lg font-bold text-mint">{c.answer}</p><p className="mt-2 whitespace-pre-line text-sm text-slate-600">{c.note}</p></>}</button>
    <div className="mt-3 flex items-center justify-between"><button className="btn-ghost" onClick={() => { setI(i + l.length - 1); setFlip(false); }}>Previous</button><span className="text-sm text-slate-500">{(i % l.length) + 1} / {l.length}</span><button className="btn" onClick={() => { setI(i + 1); setFlip(false); }}>Next</button></div></div>);
}
function Board() {
  const [scope, setScope] = useState('school'), [period, setPeriod] = useState('week'), [rows, setRows] = useState(null);
  useEffect(() => { setRows(null); api(`/growth/leaderboard?scope=${scope}&period=${period}`).then(setRows).catch(() => setRows([])); }, [scope, period]);
  const tabs = (v, set, list) => <div className="flex flex-wrap gap-1 rounded-xl bg-slate-200/70 p-1">{list.map(([k, l]) => <button key={k} onClick={() => set(k)} className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${v === k ? 'bg-white shadow-sm' : 'text-slate-600'}`}>{l}</button>)}</div>;
  return (<div className="space-y-3"><div className="flex flex-wrap gap-3">{tabs(scope, setScope, [['school', 'My school'], ['city', 'My city'], ['state', 'My state'], ['all', 'All India']])}{tabs(period, setPeriod, [['week', 'This week'], ['all', 'All time']])}</div>
    {!rows ? <Loading /> : <Table head={['Rank', 'Name', 'School', 'Points', 'Streak']} rows={rows.map((x) => [<b key="r">{x.rank <= 3 ? ['🥇', '🥈', '🥉'][x.rank - 1] : x.rank}</b>, <span key="n" className={x.me ? 'font-bold text-brand' : ''}>{x.name}{x.me ? ' (you)' : ''}</span>, x.school, x.points, `${x.streak} days`])} empty="No points yet. Take a test to get on the board." />}</div>);
}
export default function Growth() {
  const [tab, setTab] = useState('me'), [me, setMe] = useState(null), [weak, setWeak] = useState(null);
  const load = () => api('/growth/me').then(setMe);
  useEffect(() => { load(); api('/growth/weak').then(setWeak).catch(() => setWeak([])); }, []);
  if (!me) return <Loading />;
  return (
    <div className="space-y-6">
      <PageHeader title="My progress" sub="Keep your streak, earn points and badges, and fix your weak chapters."><Link to="/practice" className="btn"><Icon name="book" className="h-4 w-4" />Practice now</Link></PageHeader>
      <div className="flex flex-wrap gap-1 rounded-xl bg-slate-200/70 p-1 sm:w-fit">{[['me', 'Overview'], ['weak', 'Weak areas'], ['cards', 'Flashcards'], ['board', 'Leaderboard']].map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={`rounded-lg px-3.5 py-1.5 text-sm font-semibold ${tab === k ? 'bg-white shadow-sm' : 'text-slate-600'}`}>{l}</button>)}</div>
      {tab === 'me' && <>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"><Stat label="Day streak 🔥" value={me.streak} tone="brand" hint={`Best ${me.best || 0} days`} /><Stat label="Points" value={me.points} tone="mint" /><Stat label="Points this week" value={me.weekPoints || 0} /><Stat label="Badges" value={`${me.badges.length} of ${me.allBadges.length}`} /></div>
        <div className="grid gap-6 lg:grid-cols-2"><section className="card"><h2 className="mb-3 font-bold">Question of the day</h2><Daily onDone={load} /></section>
          <section className="card"><h2 className="mb-3 font-bold">Badges</h2><div className="flex flex-wrap gap-2">{me.allBadges.map((b) => { const got = me.badges.some((x) => x.key === b.key); return <span key={b.key} className={`rounded-full px-3 py-1.5 text-sm font-semibold ${got ? 'bg-mark text-ink' : 'bg-slate-100 text-slate-400'}`}>{got ? '🏅 ' : '🔒 '}{b.label}</span>; })}</div></section></div>
        <section className="card"><h2 className="mb-3 font-bold">Your scores over time</h2><Graph data={me.progress} /></section></>}
      {tab === 'weak' && (!weak ? <Loading /> : <Table head={['Class', 'Subject', 'Chapter', 'Accuracy', 'Questions']} rows={weak.map((x) => [x.level, x.subject, x.chapter || 'Full syllabus', <b key="a" className={x.accuracy < 50 ? 'text-rose2' : x.accuracy < 75 ? 'text-amber2' : 'text-mint'}>{x.accuracy}%</b>, x.total])} empty="Not enough tests yet. Take a few tests and your weak chapters show here." />)}
      {tab === 'cards' && <Cards />}{tab === 'board' && <Board />}
    </div>
  );
}
