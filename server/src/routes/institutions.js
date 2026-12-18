import { Router } from 'express';
import { Institution, ClassRoom, key } from '../models/erp.js';
import { w } from '../middleware/auth.js';
const r = Router();
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Typeahead: ~15 lakh schools cannot sit in one <select>, so the list loads as the user types.
// claimed=true  -> only schools/colleges already registered on InnovateYourTest (students)
// claimed=false -> schools/colleges nobody has registered yet (new school sign-up)
r.get('/search', w(async (req, res) => {
  const q = key(req.query.q || '');
  const claimed = req.query.claimed === 'true';
  if (!claimed && q.length < 2) return res.json([]);
  const f = { claimedBy: claimed ? { $ne: null } : null, ...(q ? { nameKey: { $regex: '^' + esc(q) } } : {}) };
  res.json(await Institution.find(f).select('name type state district').limit(25));
}));
r.get('/:id/classes', w(async (req, res) => res.json(await ClassRoom.find({ institution: req.params.id }).select('name'))));
export default r;
