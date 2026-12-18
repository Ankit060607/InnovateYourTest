import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getUser } from '../api.js';
import { usePlan, timeLeft } from './usePlan.js';
import { dt } from '../ui.jsx';

const seen = (k) => { try { return sessionStorage.getItem(k) === '1'; } catch { return false; } };
const mark = (k) => { try { sessionStorage.setItem(k, '1'); } catch { /* private window: it simply shows again */ } };

// Top banner on every page: "Paid plan ends in N days" (from REMIND_DAYS before the end) and "Paid plan ended".
export default function PlanBar() {
  const s = usePlan(), nav = useNavigate(), role = getUser()?.role, [, again] = useState(0);
  if (!s || role === 'superadmin') return null;
  let kind = null, text = '', key = '';
  const whose = (by) => (by === 'college' ? (role === 'institution' ? 'Your college' : `Your college${s.collegeName ? ` (${s.collegeName})` : ''}`) : 'Your');
  if (s.premium && s.expiringSoon) { kind = 'soon'; key = `plan-soon-${s.expiry}`; text = `${whose(s.by)} Paid plan ends in ${timeLeft(s.expiry)} (${dt(s.expiry)}). After that Premium AI questions stop.`; }
  else if (s.expired && s.expiredAt && Date.now() - +new Date(s.expiredAt) < 30 * 864e5) { kind = 'ended'; key = `plan-end-${s.expiredAt}`; text = `${whose(s.expiredBy)} Paid plan ended on ${dt(s.expiredAt)}. Premium AI questions are off until it is renewed. Free tests still work.`; }
  if (!kind || seen(key)) return null;
  const tone = kind === 'soon' ? 'border-amber-300 bg-amber-50 text-amber-900' : 'border-rose2/40 bg-rose2/10 text-ink';
  const mine = s.by === 'college' && role !== 'institution' ? 'college' : 'own';
  return (
    <div role="alert" className={`no-print mb-5 flex flex-wrap items-center gap-3 rounded-xl border px-4 py-3 text-sm ${tone}`}>
      <p className="min-w-[200px] flex-1 font-medium">{text}{mine === 'college' && role === 'staff' ? ' Ask your college admin to renew.' : ''}</p>
      <button className="btn !px-4 !py-1.5" onClick={() => nav('/my-plan')}>{s.canBuy ? (kind === 'soon' ? 'Renew now' : 'Renew plan') : 'See plan'}</button>
      <button className="btn-ghost !py-1.5" onClick={() => { mark(key); again((x) => x + 1); }}>Dismiss</button>
    </div>
  );
}
