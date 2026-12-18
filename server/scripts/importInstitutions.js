// Usage: npm run import -- data/schools.csv school     (or: data/colleges.csv college)
// CSV columns (header row required): name,state,district,code
// Official sources: UDISE+ (schools) and AISHE (colleges). Download the lists and convert to this format.
import '../src/env.js';
import fs from 'fs';
import mongoose from 'mongoose';
import { Institution, key } from '../src/models/erp.js';
const [file, type = 'school'] = process.argv.slice(2);
if (!file) { console.log('Usage: npm run import -- data/schools.csv school|college'); process.exit(1); }
const split = (l) => { const o = []; let c = '', q = false; for (const ch of l) { if (ch === '"') q = !q; else if (ch === ',' && !q) { o.push(c); c = ''; } else c += ch; } o.push(c); return o.map((s) => s.trim()); };
await mongoose.connect(process.env.MONGO_URI);
const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/).filter(Boolean);
const head = split(lines.shift()).map((h) => h.toLowerCase());
const col = (row, n) => row[head.indexOf(n)] || '';
let batch = [], n = 0;
const flush = async () => { if (batch.length) await Institution.bulkWrite(batch, { ordered: false }); n += batch.length; batch = []; };
for (const l of lines) {
  const row = split(l), name = col(row, 'name'); if (!name) continue;
  const [state, district, code] = ['state', 'district', 'code'].map((c) => col(row, c));
  batch.push({ updateOne: { filter: { uid: key(`${name} ${district} ${state}`) }, update: { $setOnInsert: { name, nameKey: key(name), uid: key(`${name} ${district} ${state}`), type, state, district, code } }, upsert: true } });
  if (batch.length >= 1000) await flush();
}
await flush(); console.log('Processed', n, 'rows'); process.exit(0);
