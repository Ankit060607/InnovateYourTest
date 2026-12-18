// Creates a FREE book pack for every board x class x subject (official NCERT / board link). Papers need no seeding: students make
// sample papers with AI on the Papers page. Safe to run again: existing packs are skipped.   Run:  npm run seed:library
import '../src/env.js';
import mongoose from 'mongoose';
import { LibPack } from '../src/models/library.js';
import { LEVELS, SCHOOL } from '../src/data/curriculum.js';
import { BOARDS, OFFICIAL } from '../src/routes/library.js';

await mongoose.connect(process.env.MONGO_URI);
const docs = [];
for (const board of BOARDS) for (const classLevel of Object.keys(SCHOOL)) for (const subject of Object.keys(LEVELS[classLevel] || {}))
  docs.push({ kind: 'book', board, classLevel, subject, price: 0, link: OFFICIAL[board] || '', active: true, title: `${subject} textbook, ${classLevel} (${board})` });
let made = 0;
try { made = (await LibPack.insertMany(docs, { ordered: false })).length; } catch (e) { made = e.insertedDocs?.length ?? e.result?.insertedCount ?? 0; }
console.log(`Free book packs created: ${made} (of ${docs.length}; the rest already existed)`);
await mongoose.disconnect();
