import { Link } from 'react-router-dom';
import { Icon } from '../ui.jsx';

// The two big buttons on the home screens: previous-year papers and books.
export default function LibraryButtons({ dark }) {
  const B = ({ to, ic, t, d }) => (
    <Link to={to} className={`group flex items-center gap-4 rounded-2xl border-2 p-4 text-left transition hover:-translate-y-0.5 hover:shadow-lg ${dark ? 'border-white/25 bg-white/10 text-white hover:bg-white/20' : 'border-brand/20 bg-white text-ink hover:border-brand'}`}>
      <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl ${dark ? 'bg-mark text-ink' : 'bg-brand text-white'}`}><Icon name={ic} className="h-6 w-6" /></span>
      <span className="min-w-0"><span className="block font-display text-lg font-extrabold leading-tight">{t}</span><span className={`block text-sm ${dark ? 'text-white/75' : 'text-slate-600'}`}>{d}</span></span>
      <Icon name="arrow" className="ml-auto h-5 w-5 shrink-0 opacity-60 transition group-hover:translate-x-1" />
    </Link>
  );
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <B to="/library?kind=paper" ic="file" t="Previous year papers" d="Last 10 years, class 1 to 12" />
      <B to="/library?kind=book" ic="book" t="Books" d="Class 1 to 12, as per the syllabus" />
    </div>
  );
}
