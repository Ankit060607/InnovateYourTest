import { useEffect, useMemo, useRef, useState } from 'react';
import { api, getUser } from '../api.js';
import PayPlans from '../components/PayPlans.jsx';
import { usePlan, refreshPlan, timeLeft } from '../components/usePlan.js';
import LibraryButtons from '../components/LibraryButtons.jsx';
import { Icon, Modal, PageHeader, Select, Notice, Ring, Stat, Table, Loading, Solution, useCurriculum, dt } from '../ui.jsx';

const COUNTS = ['5', '10', '15', '20', '25', '30', '40', '50'].map((v) => ({ value: v, label: `${v} questions` }));
const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

function Setup({ cur, onStart }) {
  const user = getUser();
  const own = useMemo(() => { const m = /class\s*(\d{1,2})/i.exec(user.programme || ''); const l = m ? `Class ${m[1]}` : user.programme; return cur.levels[l] ? l : ''; }, [cur]);
  const [s, setS] = useState({ level: own, subject: '', chapter: '', count: '10', difficulty: 'medium', engine: 'standard' }), [pay, setPay] = useState(null), plan = usePlan();
  const [ask, setAsk] = useState(''), [err, setErr] = useState(''), [note, setNote] = useState(''), [busy, setBusy] = useState(false);
  const subjects = s.level ? Object.keys(cur.levels[s.level]) : [], chapters = s.level && s.subject ? cur.levels[s.level][s.subject] || [] : [];
  const set = (k) => (v) => setS((p) => ({ ...p, [k]: v, ...(k === 'level' ? { subject: '', chapter: '' } : {}), ...(k === 'subject' ? { chapter: '' } : {}) }));
  const levels = [...cur.school, ...cur.college].map((l) => ({ value: l, label: l }));

  async function parse(e) {
    e.preventDefault(); setErr(''); setNote('');
    const d = await api('/tests/parse', 'POST', { text: ask }).catch(() => ({}));
    if (!d.level && !d.subject && !d.count) return setErr('Could not understand. Try: class 10 maths 50 questions');
    setS((p) => ({ ...p, level: d.level || p.level, subject: d.subject || (d.level && d.level !== p.level ? '' : p.subject), chapter: '', count: d.count ? String(COUNTS.map((c) => Number(c.value)).reduce((a, b) => (Math.abs(b - d.count) < Math.abs(a - d.count) ? b : a))) : p.count }));
    setNote(`Filled in: ${[d.level, d.subject, d.count && `${d.count} questions`].filter(Boolean).join(', ')}. ${d.subject ? 'Press Start test.' : 'Now choose the subject.'}`);
  }
  async function start(e) {
    e.preventDefault(); setErr('');
    // Premium AI is Paid. If the plan is not running (never bought, or it ended), the plan window opens right here, before anything is written.
    // A college that has paid counts for its students and staff: then there is nothing to pay and the test just starts.
    if (s.engine === 'premium' && plan && !plan.premium) return setPay(plan.expired ? `Your Paid plan ended on ${dt(plan.expiredAt)}. Renew to write questions with Premium AI.` : 'Questions written by Premium AI are part of the Paid plan. Choose a plan to continue.');
    setBusy(true);
    try { onStart(await api('/tests/start', 'POST', s)); }
    catch (x) { if (x.needPlan) { setPay(x.message); refreshPlan(); } else setErr(x.message); }
    setBusy(false);
  }
  return (
    <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
      <form onSubmit={start} className="card space-y-4">
        <h2 className="text-xl font-bold">Start a practice test</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Select label="Class or course" value={s.level} onChange={set('level')} options={levels} placeholder="Select class" />
          <Select label="Subject" value={s.subject} onChange={set('subject')} options={subjects} disabled={!s.level} placeholder={s.level ? 'Select subject' : 'Choose class first'} />
          <Select label="Chapter" value={s.chapter} onChange={set('chapter')} options={chapters} disabled={!s.subject} placeholder={chapters.length || !s.subject ? 'All chapters' : 'Full syllabus'} />
          <Select label="Number of questions" value={s.count} onChange={set('count')} options={COUNTS} placeholder="Count" />
          <Select label="Difficulty" value={s.difficulty} onChange={set('difficulty')} options={['easy', 'medium', 'hard']} placeholder="Difficulty" />
        </div>
        <div role="radiogroup" aria-label="Who writes the questions" className="grid gap-2 sm:grid-cols-3">
          {[['standard', 'Standard (free)', 'Fresh questions written by AI for you, right now.'], ['premium', 'Premium AI (Paid)', plan?.premium ? `Included in your plan${plan.by === 'college' ? ' (paid by your college)' : ''}. Active for ${timeLeft(plan.expiry)}.` : plan?.expired ? `Your plan ended on ${dt(plan.expiredAt)}. Renew to use it.` : 'Fresh, sharper questions at your class level. You pay first.']].map(([k, t, d]) => (
            <button key={k} type="button" role="radio" aria-checked={s.engine === k} onClick={() => setS((p) => ({ ...p, engine: k }))} className={`rounded-lg border-2 p-3 text-left transition ${s.engine === k ? 'border-brand bg-brand/5' : 'border-line hover:border-brand/40'}`}><p className="text-sm font-bold">{t}</p><p className="text-xs text-slate-600">{d}</p></button>))}
        </div>
        <Notice kind="err">{err}</Notice>
        <button className="btn !px-6 !py-3" disabled={busy || !s.level || !s.subject}>{busy ? 'Preparing your questions…' : 'Start test'}</button>
        {busy && <p className="text-sm text-slate-500">Preparing exactly {s.count} questions{s.engine === 'standard' ? '. Bank questions are instant, new ones take a few seconds.' : ' written fresh by AI, about 10 to 40 seconds.'}</p>}
      </form>

      <div className="space-y-4">
        <form onSubmit={parse} className="card">
          <h3 className="font-bold">Or just type what you want</h3>
          <p className="mt-1 text-sm text-slate-600">Example: <button type="button" className="font-medium text-brand underline" onClick={() => setAsk('class 10 maths 50 questions')}>class 10 maths 50 questions</button></p>
          <div className="mt-3 flex gap-2"><input className="input" value={ask} onChange={(e) => setAsk(e.target.value)} placeholder="class 12 physics 20 questions" /><button className="btn-dark shrink-0" disabled={!ask.trim()}>Fill in</button></div>
          {note && <p className="mt-3 text-sm text-mint" role="status">{note}</p>}
        </form>
        <div className="card bg-ink text-white">
          <p className="font-semibold">How it works</p>
          <ul className="mt-2 space-y-1.5 text-sm text-white/80"><li>Questions match the class you pick, chapter by chapter.</li><li>Every test is written fresh by AI, just for you.</li><li>Solutions for every question appear after you submit.</li></ul>
          <p className="mt-3 text-xs text-white/50">A Class 12 student can also practise Class 10. Just pick the class.</p>
        </div>
      </div>
      {pay && <Modal title="Choose a Paid plan to continue" onClose={() => setPay(null)} wide><p className="mb-4 text-sm text-slate-600">{pay}</p><PayPlans onPaid={() => { setPay(null); refreshPlan(); setNote('Payment done. Your Paid plan is active. Press Start test.'); }} /></Modal>}
    </div>
  );
}

function Test({ t, onDone }) {
  const [i, setI] = useState(0), [ans, setAns] = useState({}), [sec, setSec] = useState(0), [sure, setSure] = useState(false), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  useEffect(() => { const k = setInterval(() => setSec((x) => x + 1), 1000); return () => clearInterval(k); }, []);
  const q = t.questions[i], left = t.questions.length - Object.keys(ans).length;
  const top = useRef(); useEffect(() => { top.current?.scrollIntoView({ block: 'start' }); }, [i]);
  async function submit() { setBusy(true); setErr(''); try { onDone(await api('/tests/submit', 'POST', { attemptId: t.attemptId, answers: ans })); } catch (x) { setErr(x.message); setBusy(false); } }
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_280px]" ref={top}>
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3 text-sm">
          <p className="font-semibold">{t.level}, {t.subject}{t.chapter ? `, ${t.chapter}` : ''}</p>
          <p className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1 font-mono font-semibold shadow-sm" aria-label="Time taken"><Icon name="clock" className="h-4 w-4" />{mmss(sec)}</p>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-slate-200" role="progressbar" aria-valuenow={Object.keys(ans).length} aria-valuemax={t.questions.length}><div className="h-full bg-brand transition-all" style={{ width: `${(Object.keys(ans).length / t.questions.length) * 100}%` }} /></div>
        {t.notice && <Notice>{t.notice}</Notice>}
        {t.short && <Notice>Only {t.questions.length} unseen questions were available for this topic.</Notice>}
        <section className="card !p-6" aria-live="polite">
          <p className="text-sm font-semibold text-brand">Question {i + 1} of {t.questions.length}</p>
          <p className="mt-2 whitespace-pre-line text-lg font-semibold leading-snug">{q.text}</p>
          <div className="mt-5 space-y-2" role="radiogroup" aria-label="Options">
            {q.options.map((o, k) => (
              <button key={k} role="radio" aria-checked={ans[q._id] === k} onClick={() => setAns({ ...ans, [q._id]: k })}
                className={`flex w-full items-center gap-3 rounded-lg border px-3.5 py-3 text-left text-sm font-medium transition ${ans[q._id] === k ? 'border-brand bg-brand/10' : 'border-slate-300 hover:border-brand/60 hover:bg-slate-50'}`}>
                <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold ${ans[q._id] === k ? 'bg-brand text-white' : 'bg-slate-100'}`}>{'ABCD'[k]}</span>{o}</button>))}
          </div>
          {ans[q._id] !== undefined && <button className="mt-3 text-sm text-slate-500 underline" onClick={() => { const { [q._id]: _, ...rest } = ans; setAns(rest); }}>Clear my answer</button>}
        </section>
        <div className="flex items-center justify-between">
          <button className="btn-ghost" disabled={i === 0} onClick={() => setI(i - 1)}>Previous</button>
          {i < t.questions.length - 1 ? <button className="btn" onClick={() => setI(i + 1)}>Next</button> : <button className="btn-dark" onClick={() => setSure(true)}>Finish test</button>}
        </div>
      </div>
      <aside className="space-y-4">
        <div className="card">
          <p className="mb-3 text-sm font-semibold">Questions</p>
          <div className="grid grid-cols-5 gap-1.5">
            {t.questions.map((x, k) => <button key={x._id} onClick={() => setI(k)} aria-label={`Question ${k + 1}${ans[x._id] !== undefined ? ', answered' : ''}`}
              className={`aspect-square rounded-md text-xs font-semibold transition ${k === i ? 'ring-2 ring-ink' : ''} ${ans[x._id] !== undefined ? 'bg-brand text-white' : 'bg-slate-100 hover:bg-slate-200'}`}>{k + 1}</button>)}
          </div>
          <p className="mt-3 text-xs text-slate-500">{left} not answered</p>
        </div>
        <button className="btn-dark w-full" onClick={() => setSure(true)}>Submit test</button>
        {sure && (
          <div className="card border-brand" role="alertdialog" aria-label="Confirm submit">
            <p className="text-sm font-semibold">{left ? `${left} question${left > 1 ? 's are' : ' is'} not answered.` : 'All questions answered.'}</p>
            <p className="mt-1 text-sm text-slate-600">You cannot change answers after submitting.</p>
            <Notice kind="err">{err}</Notice>
            <div className="mt-3 flex gap-2"><button className="btn flex-1" onClick={submit} disabled={busy}>{busy ? 'Checking…' : 'Submit now'}</button><button className="btn-ghost" onClick={() => setSure(false)}>Go back</button></div>
          </div>)}
      </aside>
    </div>
  );
}

function Result({ r, onAgain }) {
  const [f, setF] = useState('all');
  const list = r.review.map((q, i) => ({ ...q, n: i + 1, st: q.correct ? 'right' : q.chosen === undefined ? 'skipped' : 'wrong' })).filter((q) => f === 'all' || q.st === f);
  return (
    <div className="space-y-6">
      <div className="card flex flex-wrap items-center gap-6">
        <Ring value={r.score} label="score" size={132} />
        <div className="min-w-[200px] flex-1">
          <h2 className="text-2xl font-bold">{r.score >= 80 ? 'Excellent work' : r.score >= 50 ? 'Good effort' : 'Keep practising'}</h2>
          <p className="text-sm text-slate-600">{r.level}, {r.subject}{r.chapter ? `, ${r.chapter}` : ''}</p>
          <div className="mt-4 grid grid-cols-3 gap-3 text-center"><Stat label="Right" value={r.right} tone="mint" /><Stat label="Wrong" value={r.wrong} tone="rose" /><Stat label="Skipped" value={r.skipped} /></div>
        </div>
        <button className="btn" onClick={onAgain}>Take another test</button>
      </div>
      <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Filter answers">
        {[['all', `All (${r.total})`], ['wrong', `Wrong (${r.wrong})`], ['skipped', `Skipped (${r.skipped})`], ['right', `Right (${r.right})`]].map(([k, l]) => (
          <button key={k} role="tab" aria-selected={f === k} onClick={() => setF(k)} className={`rounded-full px-3.5 py-1.5 text-sm font-semibold ${f === k ? 'bg-ink text-white' : 'bg-white text-slate-600 hover:bg-slate-100'}`}>{l}</button>))}
        <button className="btn-ghost no-print ml-auto" onClick={() => window.print()}><Icon name="print" className="h-4 w-4" />Print solutions</button>
      </div>
      {list.map((q) => (
        <article key={q.question} className="card break-inside-avoid">
          <div className="flex items-start justify-between gap-3"><p className="font-semibold">{q.n}. {q.text}</p>
            <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold ${q.st === 'right' ? 'bg-mint/15 text-mint' : q.st === 'wrong' ? 'bg-rose2/15 text-rose2' : 'bg-slate-100 text-slate-600'}`}>{q.st === 'right' ? 'Correct' : q.st === 'wrong' ? 'Wrong' : 'Skipped'}</span></div>
          <ul className="mt-3 space-y-1.5 text-sm">{q.options.map((o, k) => (
            <li key={k} className={`flex items-center gap-2 rounded-lg border px-3 py-2 ${k === q.answerIndex ? 'border-mint bg-mint/10 font-semibold' : k === q.chosen ? 'border-rose2 bg-rose2/10' : 'border-line'}`}>
              <span className="font-bold">{'ABCD'[k]}.</span>{o}{k === q.answerIndex && <span className="ml-auto text-xs text-mint">Correct answer</span>}{k === q.chosen && k !== q.answerIndex && <span className="ml-auto text-xs text-rose2">Your answer</span>}</li>))}</ul>
          {q.explanation && <div className="mt-3 rounded-lg bg-slate-50 p-3"><p className="text-sm font-semibold">Solution</p><Solution text={q.explanation} /></div>}
        </article>))}
      {!list.length && <p className="py-8 text-center text-slate-500">Nothing in this group.</p>}
    </div>
  );
}

function History() {
  const [h, setH] = useState(null);
  useEffect(() => { api('/tests/mine').then(setH).catch(() => setH([])); }, []);
  if (!h) return <Loading />;
  const avg = h.length ? Math.round(h.reduce((t, a) => t + a.score, 0) / h.length) : 0;
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3"><Stat label="Tests taken" value={h.length} /><Stat label="Average score" value={`${avg}%`} tone="brand" /><Stat label="Best score" value={`${Math.max(0, ...h.map((a) => a.score))}%`} tone="mint" /></div>
      <Table head={['Date', 'Class', 'Subject', 'Chapter', 'Questions', 'Score']} rows={h.map((a) => [dt(a.createdAt), a.level, a.skill, a.chapter || 'All chapters', a.questions.length, <b key={a._id} className={a.score >= 70 ? 'text-mint' : a.score < 40 ? 'text-rose2' : ''}>{a.score}%</b>])} empty="No tests yet. Take your first practice test." />
    </div>
  );
}

export default function Practice() {
  const cur = useCurriculum();
  const [tab, setTab] = useState('new'), [test, setTest] = useState(null), [res, setRes] = useState(null);
  if (!cur) return <Loading />;
  return (
    <div>
      <PageHeader title="Practice test" sub="Class-level questions with solutions. Pick a chapter or the full syllabus.">
        {!test && !res && <div className="flex gap-1 rounded-xl bg-slate-200/70 p-1" role="tablist">{[['new', 'New test'], ['history', 'My results']].map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`rounded-lg px-4 py-1.5 text-sm font-semibold ${tab === k ? 'bg-white shadow-sm' : 'text-slate-600'}`}>{l}</button>)}</div>}
      </PageHeader>
      {!test && !res && tab === 'new' && <div className="mb-6"><LibraryButtons /></div>}
      {res ? <Result r={res} onAgain={() => { setRes(null); setTest(null); setTab('new'); }} />
        : test ? <Test t={test} onDone={(r) => { setRes(r); setTest(null); window.scrollTo(0, 0); }} />
        : tab === 'new' ? <Setup cur={cur} onStart={setTest} /> : <History />}
    </div>
  );
}
