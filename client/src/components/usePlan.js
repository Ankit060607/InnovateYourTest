import { useEffect, useState } from 'react';
import { api } from '../api.js';

// One shared copy of "what is my plan right now" for the whole app (menu chip, banner, Practice page, My plan page).
// It refreshes when the tab comes back, after a payment (refreshPlan) and by itself the moment the end date passes.
let cache = null, inflight = null;
const subs = new Set();
export const refreshPlan = () => {
  if (!localStorage.getItem('token')) return Promise.resolve(null);
  inflight = inflight || api('/billing/status').then((d) => { cache = d; subs.forEach((f) => f(d)); return d; }).catch(() => cache).finally(() => { inflight = null; });
  return inflight;
};
export const clearPlan = () => { cache = null; };

// "5 days", "3 hours", "20 minutes" until a date
export const timeLeft = (to, now = Date.now()) => {
  const ms = +new Date(to) - now;
  if (ms <= 0) return 'now';
  const d = Math.ceil(ms / 864e5);
  if (ms >= 864e5) return `${d} day${d > 1 ? 's' : ''}`;
  const h = Math.ceil(ms / 36e5);
  return h > 1 ? `${h} hours` : `${Math.max(1, Math.ceil(ms / 6e4))} minutes`;
};

export function usePlan() {
  const [s, setS] = useState(cache), [, tick] = useState(0);
  useEffect(() => {
    subs.add(setS);
    if (cache) setS(cache); else refreshPlan();
    const onShow = () => document.visibilityState === 'visible' && refreshPlan();
    document.addEventListener('visibilitychange', onShow);
    const t = setInterval(() => {
      tick((x) => x + 1);
      // the end date passed while the page was open: ask the server, it will say Free
      if (cache?.premium && cache.expiry && +new Date(cache.expiry) <= Date.now()) refreshPlan();
    }, 30000);
    return () => { subs.delete(setS); document.removeEventListener('visibilitychange', onShow); clearInterval(t); };
  }, []);
  // Never show Paid after the end date, even before the server answers
  if (s?.premium && s.expiry && +new Date(s.expiry) <= Date.now()) return { ...s, premium: false, expired: true, expiredAt: s.expiry, expiredBy: s.by, expiringSoon: false };
  return s;
}
