// Built-in generator. It needs NO internet and NO AI key, so a test or a sample paper can always be made.
// It is the last safety net: the app first asks the AI, then reuses saved questions, and only then uses this file.
//  - Mathematics (and statistics): endless fresh numeric questions with worked steps, matched to the class and, where possible, the chapter.
//  - Other subjects: a hand-checked bank of core questions, plus endless reasoning questions to fill any gap.
import { LEVELS } from '../data/curriculum.js';

const rnd = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const pick = (a) => a[rnd(0, a.length - 1)];
const shuffle = (a) => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = rnd(0, i); [x[i], x[j]] = [x[j], x[i]]; } return x; };
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const lcm = (a, b) => (a / gcd(a, b)) * b;
const fact = (n) => (n <= 1 ? 1 : n * fact(n - 1));
const nCr = (n, r) => fact(n) / (fact(r) * fact(n - r));
const nPr = (n, r) => fact(n) / fact(n - r);

// class level -> band: p (1-5), m (6-8), s (9-10), h (11-12 and college)
export const bandOf = (level = '') => { const m = /class\s*(\d+)/i.exec(level); if (!m) return 'h'; const c = +m[1]; return c <= 5 ? 'p' : c <= 8 ? 'm' : c <= 10 ? 's' : 'h'; };

// ---------- helpers for options ----------
const near = (c, { min = -Infinity, step = 1 } = {}) => {
  const base = [c + step, c - step, c + 2 * step, c - 2 * step, c + 10 * step, c * 2, Math.round(c / 2), c + 5 * step, c - 5 * step, c + 3 * step, c - 3 * step];
  return shuffle([...new Set(base.filter((x) => x !== c && x >= min && Number.isFinite(x)))]).slice(0, 3);
};
const fmt = (x) => (Number.isInteger(x) ? String(x) : String(+x.toFixed(2)));
const G = (text, ans, wrong, steps) => ({ text, ans: String(ans), wrong: wrong.map(String), steps });

// scale of numbers: easy -> small, hard -> big
let D = 2;
const n = (lo, hi) => rnd(lo, Math.max(lo + 1, Math.round(hi * (D === 1 ? 0.5 : D === 3 ? 1.7 : 1))));

// ---------- MATHS generators: each returns { text, ans, wrong[], steps[] } ----------
const MG = {
  add: () => { const a = n(5, 60), b = n(5, 60); return G(`What is ${a} + ${b}?`, a + b, near(a + b), [`Given: ${a} and ${b}.`, `Step 1: Add the two numbers: ${a} + ${b} = ${a + b}.`, `Answer: ${a + b}`]); },
  sub: () => { const a = n(30, 99), b = n(5, 29); return G(`What is ${a} − ${b}?`, a - b, near(a - b, { min: 0 }), [`Given: ${a} and ${b}.`, `Step 1: Subtract: ${a} − ${b} = ${a - b}.`, `Answer: ${a - b}`]); },
  after: () => { const a = n(10, 500); return G(`Which number comes just after ${a}?`, a + 1, [a - 1, a + 2, a + 10], [`Concept: the next number is 1 more.`, `Step 1: ${a} + 1 = ${a + 1}.`, `Answer: ${a + 1}`]); },
  evenodd: () => { const e = 2 * n(2, 40), o = [1, 2, 3].map(() => 2 * n(1, 40) + 1); return G('Which of these is an even number?', e, o, [`Concept: an even number ends in 0, 2, 4, 6 or 8.`, `Step 1: ${e} ends in ${e % 10}, so it is even.`, `Answer: ${e}`]); },
  skip: () => { const d = pick([2, 3, 5, 10]), a = d * n(1, 5); return G(`Fill in the blank: ${a}, ${a + d}, ${a + 2 * d}, ___`, a + 3 * d, near(a + 3 * d, { step: 1 }), [`Given: the numbers go up by the same amount.`, `Step 1: ${a + d} − ${a} = ${d}.`, `Step 2: ${a + 2 * d} + ${d} = ${a + 3 * d}.`, `Answer: ${a + 3 * d}`]); },
  mul: () => { const a = n(2, 12), b = n(2, 12); return G(`What is ${a} × ${b}?`, a * b, near(a * b, { min: 1 }), [`Given: ${a} times ${b}.`, `Step 1: ${a} × ${b} = ${a * b}.`, `Answer: ${a * b}`]); },
  div: () => { const b = n(2, 12), q = n(2, 15); return G(`What is ${b * q} ÷ ${b}?`, q, near(q, { min: 1 }), [`Given: ${b * q} divided by ${b}.`, `Step 1: ${b} × ${q} = ${b * q}, so the quotient is ${q}.`, `Answer: ${q}`]); },
  place: () => { const d = rnd(1, 9), t = d * 10; const num = rnd(1, 9) * 1000 + rnd(0, 9) * 100 + d * 10 + rnd(0, 9); return G(`In the number ${num}, what is the place value of the digit ${d} in the tens place?`, t, [d, d * 100, d * 1000], [`Given: ${num}, the digit ${d} is in the tens place.`, `Step 1: Place value = digit × 10 = ${d} × 10 = ${t}.`, `Answer: ${t}`]); },
  rectP: () => { const l = n(4, 30), b = n(2, 20); return G(`The length of a rectangle is ${l} cm and its breadth is ${b} cm. What is its perimeter?`, 2 * (l + b), near(2 * (l + b), { min: 1, step: 2 }), [`Given: l = ${l} cm, b = ${b} cm.`, `Formula: Perimeter = 2 × (l + b).`, `Step 1: 2 × (${l} + ${b}) = 2 × ${l + b} = ${2 * (l + b)} cm.`, `Answer: ${2 * (l + b)} cm`]); },
  rectA: () => { const l = n(4, 30), b = n(2, 20); return G(`The length of a rectangle is ${l} cm and its breadth is ${b} cm. What is its area?`, `${l * b} cm²`, near(l * b, { min: 1 }).map((x) => `${x} cm²`), [`Given: l = ${l} cm, b = ${b} cm.`, `Formula: Area = l × b.`, `Step 1: ${l} × ${b} = ${l * b}.`, `Answer: ${l * b} cm²`]); },
  fracAdd: () => { const d = pick([5, 6, 7, 8, 9, 10, 12]), a = rnd(1, d - 2), b = rnd(1, d - a - 1 || 1); const s = a + b; return G(`What is ${a}/${d} + ${b}/${d}?`, `${s}/${d}`, [`${s + 1}/${d}`, `${Math.max(1, s - 1)}/${d}`, `${s}/${2 * d}`], [`Given: both fractions have the same denominator ${d}.`, `Step 1: Add the numerators: ${a} + ${b} = ${s}.`, `Step 2: Keep the denominator: ${s}/${d}.`, `Answer: ${s}/${d}`]); },
  time: () => { const h = n(2, 9); return G(`How many minutes are there in ${h} hours?`, h * 60, [h * 24, h * 100, h * 30], [`Concept: 1 hour = 60 minutes.`, `Step 1: ${h} × 60 = ${h * 60}.`, `Answer: ${h * 60} minutes`]); },
  round: () => { const x = n(11, 989); const r = Math.round(x / 10) * 10; return G(`Round off ${x} to the nearest ten.`, r, [r + 10, r - 10, Math.floor(x / 100) * 100], [`Concept: look at the ones digit. 5 or more rounds up, less than 5 rounds down.`, `Step 1: The ones digit of ${x} is ${x % 10}.`, `Answer: ${r}`]); },
  intg: () => { const a = n(2, 20), b = n(2, 20); return G(`Find the value of (−${a}) + ${b}.`, b - a, near(b - a), [`Given: (−${a}) + ${b}.`, `Step 1: Adding a positive number to a negative number means ${b} − ${a}.`, `Step 2: ${b} − ${a} = ${b - a}.`, `Answer: ${b - a}`]); },
  percent: () => { const p = pick([10, 20, 25, 50, 5]), base = p * pick([4, 8, 10, 20, 30]); const ans = (p * base) / 100; return G(`Find ${p}% of ${base}.`, fmt(ans), near(ans, { min: 0 }).map(fmt), [`Given: ${p}% of ${base}.`, `Formula: p% of N = (p ÷ 100) × N.`, `Step 1: (${p} ÷ 100) × ${base} = ${fmt(ans)}.`, `Answer: ${fmt(ans)}`]); },
  hcf: () => { const g = n(2, 9), a = g * rnd(2, 9), b = g * rnd(2, 9); const h = gcd(a, b); return G(`What is the HCF of ${a} and ${b}?`, h, [...new Set([h * 2, lcm(a, b), Math.max(1, h - 1), h + 1])].filter((x) => x !== h).slice(0, 3), [`Given: ${a} and ${b}.`, `Step 1: Write the common factors of both numbers.`, `Step 2: The greatest common factor is ${h}.`, `Answer: ${h}`]); },
  lcm: () => { const a = rnd(2, 12), b = rnd(2, 12); const l = lcm(a, b); return G(`What is the LCM of ${a} and ${b}?`, l, [...new Set([a * b === l ? a + b : a * b, gcd(a, b), l * 2, l + a])].filter((x) => x !== l).slice(0, 3), [`Given: ${a} and ${b}.`, `Step 1: LCM = (a × b) ÷ HCF.`, `Step 2: HCF = ${gcd(a, b)}, so LCM = ${a * b} ÷ ${gcd(a, b)} = ${l}.`, `Answer: ${l}`]); },
  sq: () => { const a = n(5, 25); return G(`What is the square of ${a}?`, a * a, near(a * a, { step: a }), [`Concept: square of a = a × a.`, `Step 1: ${a} × ${a} = ${a * a}.`, `Answer: ${a * a}`]); },
  sqrt: () => { const a = n(4, 25); return G(`What is the square root of ${a * a}?`, a, near(a, { min: 1 }), [`Given: √${a * a}.`, `Step 1: ${a} × ${a} = ${a * a}.`, `Answer: ${a}`]); },
  lin1: () => { const x = n(2, 15), a = rnd(2, 9), b = rnd(1, 20); return G(`Solve for x: ${a}x + ${b} = ${a * x + b}`, x, near(x, { min: 0 }), [`Given: ${a}x + ${b} = ${a * x + b}.`, `Step 1: Subtract ${b} from both sides: ${a}x = ${a * x}.`, `Step 2: Divide both sides by ${a}: x = ${x}.`, `Answer: x = ${x}`]); },
  triA: () => { const b = 2 * n(2, 20), h = n(3, 20); return G(`Find the area of a triangle with base ${b} cm and height ${h} cm.`, `${(b * h) / 2} cm²`, [`${b * h} cm²`, `${b + h} cm²`, `${(b * h) / 2 + b} cm²`], [`Given: base = ${b} cm, height = ${h} cm.`, `Formula: Area = ½ × base × height.`, `Step 1: ½ × ${b} × ${h} = ${(b * h) / 2}.`, `Answer: ${(b * h) / 2} cm²`]); },
  ratio: () => { const a = rnd(1, 5), b = rnd(2, 6), k = n(2, 12), tot = (a + b) * k; return G(`Divide ₹${tot} in the ratio ${a}:${b}. What is the larger share?`, `₹${Math.max(a, b) * k}`, [`₹${Math.min(a, b) * k}`, `₹${tot / 2}`, `₹${Math.max(a, b) * k + k}`], [`Given: total = ₹${tot}, ratio = ${a}:${b}.`, `Step 1: Total parts = ${a} + ${b} = ${a + b}.`, `Step 2: One part = ${tot} ÷ ${a + b} = ${k}.`, `Step 3: Larger share = ${Math.max(a, b)} × ${k} = ${Math.max(a, b) * k}.`, `Answer: ₹${Math.max(a, b) * k}`]); },
  si: () => { const P = 100 * n(5, 50), R = pick([5, 8, 10, 12]), T = pick([2, 3, 4, 5]); const I = (P * R * T) / 100; return G(`Find the simple interest on ₹${P} at ${R}% per year for ${T} years.`, `₹${I}`, [`₹${I + P / 10}`, `₹${P + I}`, `₹${I / 2}`], [`Given: P = ₹${P}, R = ${R}%, T = ${T} years.`, `Formula: SI = (P × R × T) ÷ 100.`, `Step 1: (${P} × ${R} × ${T}) ÷ 100 = ${I}.`, `Answer: ₹${I}`]); },
  angle: () => { const a = rnd(30, 80), b = rnd(30, 80); const c = 180 - a - b; return G(`Two angles of a triangle are ${a}° and ${b}°. What is the third angle?`, `${c}°`, [`${c + 10}°`, `${c - 10}°`, `${a + b}°`], [`Given: two angles ${a}° and ${b}°.`, `Concept: the angles of a triangle add up to 180°.`, `Step 1: ${a} + ${b} = ${a + b}.`, `Step 2: 180 − ${a + b} = ${c}.`, `Answer: ${c}°`]); },
  mean: () => { const m = n(5, 40), d = [rnd(1, 5), rnd(1, 5)], v = [m - d[0], m + d[0], m - d[1], m + d[1], m]; return G(`Find the mean of ${v.join(', ')}.`, m, near(m, { min: 0 }), [`Given: ${v.join(', ')}.`, `Formula: Mean = sum of values ÷ number of values.`, `Step 1: Sum = ${v.reduce((x, y) => x + y)}.`, `Step 2: Mean = ${v.reduce((x, y) => x + y)} ÷ 5 = ${m}.`, `Answer: ${m}`]); },
  poly: () => { const a = rnd(1, 6), b = rnd(-6, 6), k = rnd(1, 5); const v = k * k + a * k + b; const sgn = b < 0 ? '−' : '+'; return G(`If p(x) = x² + ${a}x ${sgn} ${Math.abs(b) || 0}, find p(${k}).`, v, near(v), [`Given: p(x) = x² + ${a}x ${sgn} ${Math.abs(b)}.`, `Step 1: Put x = ${k}: ${k}² + ${a}(${k}) ${sgn} ${Math.abs(b)}.`, `Step 2: ${k * k} + ${a * k} ${sgn} ${Math.abs(b)} = ${v}.`, `Answer: ${v}`]); },
  roots: () => { let p = rnd(1, 9), q = rnd(1, 9); if (p === q) q += 1; const S = p + q, P = p * q; return G(`What are the roots of x² − ${S}x + ${P} = 0?`, `${p} and ${q}`, [`${p + 1} and ${q}`, `−${p} and −${q}`, `${p} and ${q + 1}`], [`Given: x² − ${S}x + ${P} = 0.`, `Step 1: Find two numbers with sum ${S} and product ${P}: ${p} and ${q}.`, `Step 2: Factorise: (x − ${p})(x − ${q}) = 0.`, `Answer: x = ${p} or x = ${q}`]); },
  disc: () => { const a = rnd(1, 4), b = rnd(-8, 8), c = rnd(-6, 6); const d = b * b - 4 * a * c; return G(`Find the discriminant of ${a}x² ${b < 0 ? '−' : '+'} ${Math.abs(b)}x ${c < 0 ? '−' : '+'} ${Math.abs(c)} = 0.`, d, near(d, { step: 4 }), [`Given: a = ${a}, b = ${b}, c = ${c}.`, `Formula: D = b² − 4ac.`, `Step 1: D = (${b})² − 4 × ${a} × (${c}) = ${b * b} − (${4 * a * c}).`, `Step 2: D = ${d}.`, `Answer: ${d}`]); },
  ap: () => { const a = rnd(1, 20), d = rnd(2, 9), k = rnd(5, 15); const t = a + (k - 1) * d; return G(`Find the ${k}th term of the AP: ${a}, ${a + d}, ${a + 2 * d}, …`, t, near(t, { step: d }), [`Given: first term a = ${a}, common difference d = ${d}.`, `Formula: aₙ = a + (n − 1)d.`, `Step 1: a${k} = ${a} + (${k} − 1) × ${d}.`, `Step 2: = ${a} + ${(k - 1) * d} = ${t}.`, `Answer: ${t}`]); },
  apSum: () => { const a = rnd(1, 10), d = rnd(1, 6), k = pick([6, 8, 10, 12]); const S = (k * (2 * a + (k - 1) * d)) / 2; return G(`Find the sum of the first ${k} terms of the AP with first term ${a} and common difference ${d}.`, S, near(S, { step: d }), [`Given: a = ${a}, d = ${d}, n = ${k}.`, `Formula: Sₙ = n/2 × [2a + (n − 1)d].`, `Step 1: S = ${k}/2 × [${2 * a} + ${(k - 1) * d}].`, `Step 2: S = ${k / 2} × ${2 * a + (k - 1) * d} = ${S}.`, `Answer: ${S}`]); },
  dist: () => { const k = n(1, 6); return G(`Find the distance between the points (0, 0) and (${3 * k}, ${4 * k}).`, 5 * k, near(5 * k, { min: 1 }), [`Given: points (0, 0) and (${3 * k}, ${4 * k}).`, `Formula: d = √[(x₂ − x₁)² + (y₂ − y₁)²].`, `Step 1: d = √(${9 * k * k} + ${16 * k * k}) = √${25 * k * k}.`, `Answer: ${5 * k}`]); },
  trig: () => { const T = [['sin 30°', '1/2', ['√3/2', '1', '1/√2']], ['cos 60°', '1/2', ['√3/2', '0', '1']], ['tan 45°', '1', ['0', '√3', '1/2']], ['sin 90°', '1', ['0', '1/2', '√3/2']], ['cos 0°', '1', ['0', '1/2', '√3/2']], ['tan 60°', '√3', ['1/√3', '1', '0']], ['sin 60°', '√3/2', ['1/2', '1', '1/√2']]]; const [t, a, w] = pick(T); return G(`What is the value of ${t}?`, a, w, [`Concept: standard trigonometric values.`, `Step 1: From the table, ${t} = ${a}.`, `Answer: ${a}`]); },
  cyl: () => { const h = n(2, 20); return G(`Find the volume of a cylinder with radius 7 cm and height ${h} cm. (Use π = 22/7)`, `${154 * h} cm³`, [`${44 * h} cm³`, `${154 * h + 154} cm³`, `${308 * h} cm³`], [`Given: r = 7 cm, h = ${h} cm.`, `Formula: V = πr²h.`, `Step 1: V = (22/7) × 7 × 7 × ${h}.`, `Step 2: V = 154 × ${h} = ${154 * h}.`, `Answer: ${154 * h} cm³`]); },
  sphere: () => { return G('Find the surface area of a sphere of radius 7 cm. (Use π = 22/7)', '616 cm²', ['154 cm²', '308 cm²', '1232 cm²'], [`Given: r = 7 cm.`, `Formula: Surface area = 4πr².`, `Step 1: 4 × (22/7) × 7 × 7 = 4 × 154.`, `Answer: 616 cm²`]); },
  prob: () => { const r = rnd(2, 9), b = rnd(2, 9), t = r + b; const g = gcd(r, t); return G(`A bag has ${r} red balls and ${b} blue balls. One ball is drawn at random. What is the probability that it is red?`, `${r / g}/${t / g}`, [`${b / gcd(b, t)}/${t / gcd(b, t)}`, `${r}/${b}`, `1/${t}`], [`Given: red = ${r}, blue = ${b}, total = ${t}.`, `Formula: P = favourable outcomes ÷ total outcomes.`, `Step 1: P(red) = ${r}/${t}${g > 1 ? ` = ${r / g}/${t / g}` : ''}.`, `Answer: ${r / g}/${t / g}`]); },
  pyth: () => { const [a, b, c] = pick([[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25]]); const k = rnd(1, 3); return G(`The two shorter sides of a right-angled triangle are ${a * k} cm and ${b * k} cm. Find the hypotenuse.`, `${c * k} cm`, [`${(a + b) * k} cm`, `${c * k + 1} cm`, `${c * k - 1} cm`], [`Given: sides ${a * k} cm and ${b * k} cm.`, `Formula: hypotenuse² = a² + b².`, `Step 1: ${a * a * k * k} + ${b * b * k * k} = ${c * c * k * k}.`, `Step 2: √${c * c * k * k} = ${c * k}.`, `Answer: ${c * k} cm`]); },
  deriv: () => { const a = rnd(2, 9), e = rnd(2, 6); return G(`Differentiate ${a}x^${e} with respect to x.`, `${a * e}x^${e - 1}`, [`${a}x^${e - 1}`, `${a * e}x^${e}`, `${a * (e - 1)}x^${e - 1}`], [`Formula: d/dx (xⁿ) = n xⁿ⁻¹.`, `Step 1: ${a} × ${e} = ${a * e}.`, `Step 2: Power becomes ${e} − 1 = ${e - 1}.`, `Answer: ${a * e}x^${e - 1}`]); },
  integ: () => { const k = pick([2, 4, 6, 8]); const v = (k * k) / 2; return G(`Evaluate the definite integral of x dx from 0 to ${k}.`, v, near(v), [`Formula: ∫ x dx = x²/2.`, `Step 1: Put the limits: ${k}²/2 − 0²/2.`, `Step 2: ${k * k}/2 = ${v}.`, `Answer: ${v}`]); },
  det: () => { const a = rnd(1, 9), b = rnd(1, 9), c = rnd(1, 9), d = rnd(1, 9); const v = a * d - b * c; return G(`Find the determinant of the matrix [[${a}, ${b}], [${c}, ${d}]].`, v, near(v), [`Formula: |a b; c d| = ad − bc.`, `Step 1: ${a} × ${d} − ${b} × ${c} = ${a * d} − ${b * c}.`, `Answer: ${v}`]); },
  ncr: () => { const N = rnd(5, 9), r = rnd(2, 4); return G(`Find the value of ${N}C${r}.`, nCr(N, r), near(nCr(N, r)), [`Formula: nCr = n! ÷ [r! (n − r)!].`, `Step 1: ${N}C${r} = ${N}! ÷ (${r}! × ${N - r}!).`, `Answer: ${nCr(N, r)}`]); },
  npr: () => { const N = rnd(5, 8), r = rnd(2, 3); return G(`Find the value of ${N}P${r}.`, nPr(N, r), near(nPr(N, r)), [`Formula: nPr = n! ÷ (n − r)!.`, `Step 1: ${N}P${r} = ${Array.from({ length: r }, (_, i) => N - i).join(' × ')}.`, `Answer: ${nPr(N, r)}`]); },
  sets: () => { const A = rnd(10, 40), B = rnd(10, 40), I = rnd(2, 9); return G(`If n(A) = ${A}, n(B) = ${B} and n(A ∩ B) = ${I}, find n(A ∪ B).`, A + B - I, near(A + B - I), [`Formula: n(A ∪ B) = n(A) + n(B) − n(A ∩ B).`, `Step 1: ${A} + ${B} − ${I} = ${A + B - I}.`, `Answer: ${A + B - I}`]); },
  limit: () => { const a = rnd(2, 9); return G(`Find the limit of (x² − ${a * a}) ÷ (x − ${a}) as x tends to ${a}.`, 2 * a, near(2 * a, { min: 1 }), [`Step 1: Factorise: x² − ${a * a} = (x − ${a})(x + ${a}).`, `Step 2: Cancel (x − ${a}): the expression becomes x + ${a}.`, `Step 3: Put x = ${a}: ${a} + ${a} = ${2 * a}.`, `Answer: ${2 * a}`]); },
  complex: () => { const a = rnd(1, 8), b = rnd(1, 8); return G(`Find the value of (${a} + ${b}i)(${a} − ${b}i).`, a * a + b * b, near(a * a + b * b), [`Formula: (a + bi)(a − bi) = a² + b².`, `Step 1: ${a}² + ${b}² = ${a * a} + ${b * b}.`, `Answer: ${a * a + b * b}`]); },
  gp: () => { const a = rnd(1, 5), r = rnd(2, 4), k = rnd(3, 6); const t = a * r ** (k - 1); return G(`Find the ${k}th term of the GP: ${a}, ${a * r}, ${a * r * r}, …`, t, near(t, { step: r }), [`Given: a = ${a}, r = ${r}.`, `Formula: aₙ = a × rⁿ⁻¹.`, `Step 1: ${a} × ${r}^${k - 1} = ${a} × ${r ** (k - 1)}.`, `Answer: ${t}`]); },
  slope: () => { const m = rnd(1, 6), x1 = rnd(0, 4), y1 = rnd(0, 6), dx = rnd(1, 4); return G(`Find the slope of the line through (${x1}, ${y1}) and (${x1 + dx}, ${y1 + m * dx}).`, m, near(m, { min: 0 }), [`Formula: slope = (y₂ − y₁) ÷ (x₂ − x₁).`, `Step 1: (${y1 + m * dx} − ${y1}) ÷ (${x1 + dx} − ${x1}) = ${m * dx} ÷ ${dx}.`, `Answer: ${m}`]); },
  log: () => { const b = pick([2, 3, 5, 10]), k = rnd(2, 4); return G(`Find the value of log base ${b} of ${b ** k}.`, k, near(k, { min: 1 }), [`Concept: log_b (b^k) = k.`, `Step 1: ${b ** k} = ${b}^${k}.`, `Answer: ${k}`]); },
  binom: () => { const N = rnd(4, 10); return G(`What is the coefficient of x in the expansion of (1 + x)^${N}?`, N, near(N, { min: 1 }), [`Formula: (1 + x)ⁿ = 1 + nx + …`, `Step 1: The coefficient of x is n = ${N}.`, `Answer: ${N}`]); },
};
const BAND = {
  p: ['add', 'sub', 'after', 'evenodd', 'skip', 'mul', 'div', 'place', 'rectP', 'rectA', 'fracAdd', 'time', 'round'],
  m: ['intg', 'percent', 'hcf', 'lcm', 'sq', 'sqrt', 'lin1', 'triA', 'ratio', 'si', 'angle', 'mean', 'rectA', 'fracAdd'],
  s: ['poly', 'roots', 'disc', 'ap', 'apSum', 'dist', 'trig', 'cyl', 'sphere', 'prob', 'pyth', 'mean', 'lin1'],
  h: ['deriv', 'integ', 'det', 'ncr', 'npr', 'sets', 'limit', 'complex', 'gp', 'slope', 'log', 'binom', 'ap'],
};
const CHAPTER = [
  [/percent|compar|profit|discount/, ['percent', 'si']], [/quadratic/, ['roots', 'disc']], [/linear equation|simple equation|equation/, ['lin1']],
  [/progression|sequence|series/, ['ap', 'apSum', 'gp']], [/trigonom/, ['trig']], [/triangle|pythag|euclid|congruen/, ['pyth', 'angle', 'triA']],
  [/area|mensur|surface|volume|perimeter|heron/, ['rectA', 'rectP', 'triA', 'cyl', 'sphere']], [/probab/, ['prob']], [/statistic|data/, ['mean']],
  [/polynom/, ['poly']], [/coordinate|straight line|geometry/, ['dist', 'slope']], [/deriv|continu|differenti|limit/, ['deriv', 'limit']], [/integra/, ['integ']],
  [/matri|determin/, ['det']], [/permut|combin|binomial/, ['ncr', 'npr', 'binom']], [/\bsets?\b/, ['sets']], [/complex/, ['complex']],
  [/ratio|proportion/, ['ratio']], [/square|cube|root|exponent|power/, ['sq', 'sqrt']], [/number|integer|rational|whole|playing/, ['hcf', 'lcm', 'intg']],
  [/fraction|decimal/, ['fracAdd']], [/log/, ['log']], [/time|money/, ['time']], [/angle|line/, ['angle']],
];
const genIds = (level, chapter) => {
  const ids = []; const c = String(chapter || '').toLowerCase();
  if (c) for (const [re, g] of CHAPTER) if (re.test(c)) ids.push(...g);
  return ids.length ? [...new Set(ids)].filter((i) => MG[i]) : BAND[bandOf(level)];
};
const toMcq = (g) => {
  const wrong = [...new Set(g.wrong)].filter((x) => x !== g.ans);
  if (wrong.length < 3) return null;
  const opts = shuffle([g.ans, ...shuffle(wrong).slice(0, 3)]);
  return { text: g.text, options: opts, answerIndex: opts.indexOf(g.ans), explanation: g.steps.join('\n') };
};
const mathItem = (level, chapter) => { for (let i = 0; i < 40; i++) { const g = MG[pick(genIds(level, chapter))](); const q = g && toMcq(g); if (q) return { q, g }; } return null; };

// ---------- reasoning (any subject, endless) ----------
const ODD = [[['Apple', 'Mango', 'Banana', 'Potato'], 'Potato', 'the others are fruits'], [['Dog', 'Cat', 'Cow', 'Sparrow'], 'Sparrow', 'the others are animals that walk on four legs'], [['Red', 'Blue', 'Green', 'Chair'], 'Chair', 'the others are colours'], [['Delhi', 'Mumbai', 'Kolkata', 'Ganga'], 'Ganga', 'the others are cities'], [['Circle', 'Square', 'Triangle', 'Sphere'], 'Sphere', 'the others are flat (2-D) shapes'], [['Monday', 'Friday', 'July', 'Sunday'], 'July', 'the others are days of the week'], [['Pen', 'Pencil', 'Eraser', 'Banana'], 'Banana', 'the others are stationery items']];
const ANAL = [['Bird : Fly', 'Fish', 'Swim', ['Run', 'Walk', 'Jump']], ['Doctor : Hospital', 'Teacher', 'School', ['Court', 'Farm', 'Bank']], ['Hand : Glove', 'Foot', 'Sock', ['Cap', 'Belt', 'Ring']], ['Day : Night', 'Hot', 'Cold', ['Warm', 'Sun', 'Light']], ['Book : Read', 'Song', 'Listen', ['Write', 'Eat', 'Draw']]];
const RG = {
  series: () => { const a = rnd(1, 12), d = rnd(2, 9); const v = [a, a + d, a + 2 * d, a + 3 * d]; return G(`Find the next number in the series: ${v.join(', ')}, ___`, a + 4 * d, near(a + 4 * d, { step: d }), [`Step 1: The difference between neighbours is ${d}.`, `Step 2: ${v[3]} + ${d} = ${a + 4 * d}.`, `Answer: ${a + 4 * d}`]); },
  gseries: () => { const a = rnd(1, 4), r = rnd(2, 3); const v = [a, a * r, a * r * r, a * r ** 3]; return G(`Find the next number in the series: ${v.join(', ')}, ___`, a * r ** 4, near(a * r ** 4, { step: r }), [`Step 1: Each number is multiplied by ${r}.`, `Step 2: ${v[3]} × ${r} = ${a * r ** 4}.`, `Answer: ${a * r ** 4}`]); },
  odd: () => { const [set, ans, why] = pick(ODD); return G('Which one is the odd one out?', ans, set.filter((x) => x !== ans), [`Concept: find what three of them have in common.`, `Step 1: ${why}.`, `Answer: ${ans}`]); },
  analogy: () => { const [pair, c, ans, w] = pick(ANAL); return G(`${pair} :: ${c} : ?`, ans, w, [`Step 1: Find how the first pair is related (${pair}).`, `Step 2: The same relation holds for ${c} and ${ans}.`, `Answer: ${ans}`]); },
  letter: () => { const k = rnd(1, 26); const L = String.fromCharCode(64 + k); return G(`If A = 1, B = 2, C = 3 and so on, what is the value of ${L}?`, k, near(k, { min: 1 }), [`Step 1: ${L} is the ${k}th letter of the alphabet.`, `Answer: ${k}`]); },
};
const reasonItem = () => { for (let i = 0; i < 30; i++) { const g = RG[pick(Object.keys(RG))](); const q = g && toMcq(g); if (q) return { q, g }; } return null; };

// ---------- hand-checked bank: [text, correct, [3 wrong], concept line, bands] ----------
const B = {
  english: [
    ["Choose the correct plural of 'child'.", 'children', ['childs', 'childes', 'childrens'], "'Child' has an irregular plural.", 'pm'],
    ['Which of these is a naming word (noun)?', 'Delhi', ['run', 'quickly', 'beautiful'], 'A noun names a person, place or thing.', 'pm'],
    ['Fill in the blank: She ___ a student.', 'is', ['are', 'am', 'were'], "The singular subject 'she' takes 'is'.", 'pm'],
    ["What is the opposite of 'hot'?", 'cold', ['big', 'soft', 'tall'], 'Opposite words are called antonyms.', 'pm'],
    ['Which sentence is correct?', 'He goes to school.', ['He go to school.', 'He going to school.', 'He gone to school.'], "With 'he', the verb takes -s/-es in the simple present.", 'pm'],
    ["Choose the past participle of 'write'.", 'written', ['wrote', 'writed', 'writing'], 'write – wrote – written.', 'ms'],
    ["In 'The tall boy ran fast', which word is an adjective?", 'tall', ['boy', 'ran', 'The'], 'An adjective describes a noun.', 'ms'],
    ['___ apple a day keeps the doctor away.', 'An', ['A', 'Many', 'Few'], "Use 'an' before a vowel sound.", 'ms'],
    ['A word with the same meaning as another word is called a ___.', 'synonym', ['antonym', 'homonym', 'acronym'], 'Synonym = same meaning.', 'ms'],
    ['The book is ___ the table (resting on top of it).', 'on', ['in', 'under', 'among'], "'On' shows contact with a surface.", 'pm'],
    ["Identify the figure of speech: 'The wind whispered through the trees.'", 'Personification', ['Simile', 'Metaphor', 'Hyperbole'], 'Giving human qualities to a non-living thing is personification.', 'sh'],
    ["Choose the passive voice of 'She writes a letter.'", 'A letter is written by her.', ['A letter was written by her.', 'A letter is being written by her.', 'A letter has been written by her.'], 'Simple present active becomes: object + is/are + past participle + by + subject.', 'sh'],
    ['Choose the correct sentence.', 'If it rains, we will stay home.', ['If it will rain, we will stay home.', 'If it rained, we will stay home.', 'If it rains, we would stayed home.'], 'First conditional: if + simple present, will + verb.', 'sh'],
    ["What does 'benevolent' mean?", 'kind and generous', ['cruel', 'lazy', 'angry'], 'Benevolent describes a person who does good for others.', 'sh'],
    ["Choose the correct reported speech: He said, 'I am tired.'", 'He said that he was tired.', ['He said that I am tired.', 'He said that he were tired.', 'He said that I was tired.'], 'In reported speech the pronoun changes and the present tense shifts to the past.', 'sh'],
  ],
  hindi: [
    ["'सूरज' का पर्यायवाची शब्द कौन-सा है?", 'दिनकर', ['चंद्र', 'सागर', 'पवन'], 'दिनकर, भास्कर और रवि सूर्य के पर्यायवाची हैं।', 'pms'],
    ["'दिन' का विलोम शब्द क्या है?", 'रात', ['सुबह', 'शाम', 'धूप'], 'दिन का उलटा रात होता है।', 'pms'],
    ["'पुस्तक' शब्द किस प्रकार की संज्ञा है?", 'जातिवाचक संज्ञा', ['व्यक्तिवाचक संज्ञा', 'भाववाचक संज्ञा', 'समूहवाचक संज्ञा'], 'एक ही प्रकार की सभी वस्तुओं का नाम जातिवाचक संज्ञा है।', 'ms'],
    ["'मीठा' शब्द क्या है?", 'विशेषण', ['संज्ञा', 'क्रिया', 'सर्वनाम'], 'जो संज्ञा की विशेषता बताए वह विशेषण है।', 'ms'],
    ["'राम स्कूल जाता है।' इस वाक्य में क्रिया कौन-सी है?", 'जाता है', ['राम', 'स्कूल', 'इस'], 'काम के होने को बताने वाला शब्द क्रिया है।', 'pm'],
    ["'विद्यालय' शब्द में कौन-सी संधि है?", 'दीर्घ संधि', ['गुण संधि', 'वृद्धि संधि', 'यण संधि'], 'विद्या + आलय में आ + आ मिलकर आ बनता है, यह दीर्घ संधि है।', 's'],
    ["'कमल' का पर्यायवाची शब्द कौन-सा है?", 'पंकज', ['नीर', 'गगन', 'वृक्ष'], 'पंकज, जलज और नीरज कमल के नाम हैं।', 'pms'],
    ["'पवन' का अर्थ क्या है?", 'हवा', ['पानी', 'आग', 'धरती'], 'पवन का अर्थ हवा है।', 'pm'],
    ["'नदी' का बहुवचन क्या है?", 'नदियाँ', ['नदीयां', 'नदिया', 'नदीएँ'], "'ई' से अंत होने वाले स्त्रीलिंग शब्दों का बहुवचन 'ियाँ' से बनता है।", 'ms'],
  ],
  science: [
    ['Which part of the plant makes food for it?', 'Leaf', ['Root', 'Stem', 'Flower'], 'Leaves contain chlorophyll and make food by photosynthesis.', 'p'],
    ['Water freezes to form ___.', 'ice', ['steam', 'cloud', 'smoke'], 'Water turns to ice at 0 °C.', 'p'],
    ['Which sense organ do we use to see?', 'Eyes', ['Ears', 'Nose', 'Tongue'], 'We see with our eyes.', 'p'],
    ['The Sun is a ___.', 'star', ['planet', 'moon', 'comet'], 'The Sun is the star at the centre of our solar system.', 'pm'],
    ['What is the process by which plants make food using sunlight called?', 'Photosynthesis', ['Respiration', 'Transpiration', 'Digestion'], 'Plants use sunlight, water and carbon dioxide to make food.', 'm'],
    ['Which gas do plants take in for photosynthesis?', 'Carbon dioxide', ['Oxygen', 'Nitrogen', 'Hydrogen'], 'Carbon dioxide + water + light gives glucose and oxygen.', 'ms'],
    ['The basic unit of life is the ___.', 'cell', ['tissue', 'organ', 'atom'], 'All living things are made of cells.', 'ms'],
    ['Which of these is a good conductor of electricity?', 'Copper', ['Rubber', 'Wood', 'Plastic'], 'Metals allow electric current to flow.', 'ms'],
    ['What is the chemical formula of water?', 'H₂O', ['CO₂', 'O₂', 'NaCl'], 'Water has 2 hydrogen atoms and 1 oxygen atom.', 'ms'],
    ['Which planet is known as the Red Planet?', 'Mars', ['Venus', 'Jupiter', 'Saturn'], 'Iron oxide on its surface gives Mars a red colour.', 'ms'],
    ['What is the SI unit of force?', 'Newton', ['Joule', 'Watt', 'Pascal'], 'Force is measured in newtons (N).', 's'],
    ['What is the pH of a neutral solution at 25 °C?', '7', ['0', '14', '1'], 'pH below 7 is acidic, above 7 is basic.', 's'],
    ['Which gas is released when a metal reacts with a dilute acid?', 'Hydrogen', ['Oxygen', 'Chlorine', 'Nitrogen'], 'Metal + dilute acid → salt + hydrogen.', 's'],
    ['Which lens is used to correct short-sightedness (myopia)?', 'Concave lens', ['Convex lens', 'Plane mirror', 'Cylindrical lens'], 'A concave lens diverges light so the image falls on the retina.', 's'],
    ['Which organelle is called the powerhouse of the cell?', 'Mitochondria', ['Nucleus', 'Ribosome', 'Golgi body'], 'Mitochondria release energy from food.', 's'],
  ],
  social: [
    ['Who was the first Prime Minister of independent India?', 'Jawaharlal Nehru', ['Mahatma Gandhi', 'Sardar Patel', 'B. R. Ambedkar'], 'Nehru became PM on 15 August 1947.', 'ms'],
    ['Which is the largest continent?', 'Asia', ['Africa', 'Europe', 'Australia'], 'Asia is the largest continent by area and population.', 'pm'],
    ["Who wrote India's national anthem?", 'Rabindranath Tagore', ['Bankim Chandra Chatterjee', 'Sarojini Naidu', 'Subramania Bharati'], "'Jana Gana Mana' was written by Rabindranath Tagore.", 'ms'],
    ['India became a republic on:', '26 January 1950', ['15 August 1947', '2 October 1950', '26 November 1949'], 'The Constitution came into force on 26 January 1950.', 'ms'],
    ['Who is known as the Father of the Nation in India?', 'Mahatma Gandhi', ['Jawaharlal Nehru', 'Subhas Chandra Bose', 'Bhagat Singh'], 'Mahatma Gandhi led the non-violent freedom movement.', 'pm'],
    ['How many Fundamental Rights does the Indian Constitution give today?', '6', ['7', '5', '8'], 'The Right to Property is no longer a Fundamental Right, leaving six.', 'sh'],
    ['Who is the head of the state in India?', 'The President', ['The Prime Minister', 'The Chief Justice', 'The Speaker'], 'The President is the constitutional head; the PM heads the government.', 'sh'],
    ['The Revolt of 1857 began at:', 'Meerut', ['Delhi', 'Jhansi', 'Kanpur'], 'It started at Meerut on 10 May 1857.', 'sh'],
    ['Which Article of the Constitution abolishes untouchability?', 'Article 17', ['Article 14', 'Article 21', 'Article 32'], 'Article 17 abolishes untouchability.', 'sh'],
    ['GDP stands for:', 'Gross Domestic Product', ['General Domestic Product', 'Gross Development Plan', 'Global Domestic Price'], 'GDP is the total value of goods and services produced in a country.', 'sh'],
  ],
  physics: [
    ['The SI unit of electric current is:', 'Ampere', ['Volt', 'Ohm', 'Coulomb'], 'Current is measured in amperes (A).', 'h'],
    ["Which law is expressed as F = ma?", "Newton's second law of motion", ["Newton's first law", "Newton's third law", "Ohm's law"], 'Force equals mass times acceleration.', 'h'],
    ['Kinetic energy of a body of mass m moving with speed v is:', '½mv²', ['mv²', '½mv', 'mv'], 'KE = ½mv².', 'h'],
    ["Ohm's law says V is proportional to I when this stays constant:", 'temperature', ['frequency', 'charge', 'power'], "Ohm's law holds at constant temperature.", 'h'],
    ['The SI unit of capacitance is:', 'Farad', ['Henry', 'Weber', 'Tesla'], 'Capacitance is measured in farads (F).', 'h'],
    ['In uniform circular motion, which quantity stays constant?', 'Speed', ['Velocity', 'Acceleration', 'Momentum'], 'The direction changes, but the speed does not.', 'h'],
    ['Work done by a force perpendicular to the displacement is:', 'zero', ['maximum', 'negative', 'infinite'], 'W = Fd cos θ, and cos 90° = 0.', 'h'],
    ['The speed of light in vacuum is about:', '3 × 10⁸ m/s', ['3 × 10⁶ m/s', '3 × 10⁵ m/s', '3 × 10¹⁰ m/s'], 'c ≈ 3 × 10⁸ m/s.', 'sh'],
  ],
  chemistry: [
    ['The atomic number of carbon is:', '6', ['12', '8', '14'], 'Carbon has 6 protons.', 'h'],
    ["Avogadro's number is approximately:", '6.022 × 10²³', ['6.022 × 10²²', '3.011 × 10²³', '6.022 × 10²⁴'], 'One mole has 6.022 × 10²³ particles.', 'h'],
    ['Which of these is a noble gas?', 'Argon', ['Nitrogen', 'Oxygen', 'Chlorine'], 'Group 18 elements are noble gases.', 'h'],
    ['The IUPAC name of CH₃CH₂OH is:', 'Ethanol', ['Methanol', 'Propanol', 'Ethanal'], 'Two carbons with an –OH group: ethanol.', 'h'],
    ['Which type of bond is present in NaCl?', 'Ionic bond', ['Covalent bond', 'Metallic bond', 'Hydrogen bond'], 'Sodium gives an electron to chlorine.', 'h'],
    ['The pH of a solution with [H⁺] = 10⁻³ mol/L is:', '3', ['11', '7', '1'], 'pH = −log[H⁺] = 3.', 'h'],
    ['Which gas is formed when zinc reacts with dilute H₂SO₄?', 'Hydrogen', ['Oxygen', 'Sulphur dioxide', 'Carbon dioxide'], 'Zn + H₂SO₄ → ZnSO₄ + H₂.', 'h'],
    ['The most electronegative element is:', 'Fluorine', ['Oxygen', 'Chlorine', 'Nitrogen'], 'Fluorine has the highest electronegativity.', 'h'],
  ],
  biology: [
    ['DNA stands for:', 'Deoxyribonucleic acid', ['Dinucleic acid', 'Diribonucleic acid', 'Deoxyribonuclear acid'], 'DNA carries genetic information.', 'h'],
    ['Which blood group is the universal donor?', 'O negative', ['AB positive', 'A positive', 'B negative'], 'O negative red cells have no A, B or Rh antigens.', 'h'],
    ['Photosynthesis takes place in:', 'Chloroplasts', ['Mitochondria', 'Ribosomes', 'Nucleus'], 'Chloroplasts contain chlorophyll.', 'h'],
    ['The functional unit of the kidney is the:', 'Nephron', ['Neuron', 'Alveolus', 'Villus'], 'Each kidney has about a million nephrons.', 'h'],
    ['Which hormone regulates blood sugar level?', 'Insulin', ['Thyroxine', 'Adrenaline', 'Oxytocin'], 'Insulin lowers blood glucose.', 'h'],
    ['Mendel is known as the father of:', 'Genetics', ['Botany', 'Zoology', 'Ecology'], 'Mendel worked on inheritance in pea plants.', 'h'],
    ['The number of chromosomes in a normal human body cell is:', '46', ['23', '44', '48'], 'Humans have 23 pairs, so 46.', 'h'],
    ['Which organelle is called the powerhouse of the cell?', 'Mitochondria', ['Nucleus', 'Ribosome', 'Golgi body'], 'Mitochondria produce most of the cell’s ATP.', 'h'],
  ],
  computer: [
    ['CPU stands for:', 'Central Processing Unit', ['Central Program Unit', 'Computer Personal Unit', 'Control Processing Unit'], 'The CPU is the brain of the computer.', 'sh'],
    ['Which of these is an input device?', 'Keyboard', ['Monitor', 'Printer', 'Speaker'], 'Input devices send data into the computer.', 'sh'],
    ['Which data structure follows LIFO (last in, first out)?', 'Stack', ['Queue', 'Tree', 'Graph'], 'The last item pushed is the first one popped.', 'h'],
    ['Which data structure follows FIFO (first in, first out)?', 'Queue', ['Stack', 'Tree', 'Graph'], 'The first item added leaves first.', 'h'],
    ['SQL stands for:', 'Structured Query Language', ['Simple Query Language', 'Sequential Query Logic', 'Standard Question Language'], 'SQL is used to work with relational databases.', 'h'],
    ['In C, which header file is needed for printf()?', 'stdio.h', ['stdlib.h', 'string.h', 'math.h'], 'printf is declared in stdio.h.', 'h'],
    ['The time complexity of binary search is:', 'O(log n)', ['O(n)', 'O(n²)', 'O(1)'], 'The search space halves in every step.', 'h'],
    ['HTML stands for:', 'HyperText Markup Language', ['HighText Machine Language', 'HyperTransfer Markup Language', 'Hyperlink Text Mark Language'], 'HTML structures web pages.', 'sh'],
    ['Which layer of the OSI model is responsible for routing?', 'Network layer', ['Transport layer', 'Data link layer', 'Session layer'], 'The network layer handles IP addressing and routing.', 'h'],
    ['Which protocol is used to send email?', 'SMTP', ['HTTP', 'FTP', 'SNMP'], 'Simple Mail Transfer Protocol sends mail.', 'h'],
    ['In OOP, one interface taking many forms is called:', 'Polymorphism', ['Encapsulation', 'Abstraction', 'Inheritance'], 'Poly = many, morph = form.', 'h'],
    ['A primary key in a table:', 'uniquely identifies each row', ['can have duplicate values', 'can always be null', 'is always a foreign key'], 'Primary key values are unique and not null.', 'h'],
    ['1 byte equals how many bits?', '8', ['4', '16', '2'], '1 byte = 8 bits.', 'sh'],
    ['What is the binary form of decimal 5?', '101', ['110', '100', '111'], '5 = 4 + 1 = 101 in binary.', 'sh'],
  ],
  commerce: [
    ['The accounting equation is:', 'Assets = Liabilities + Capital', ['Assets = Liabilities − Capital', 'Capital = Assets + Liabilities', 'Liabilities = Assets + Capital'], 'Everything a business owns is financed by owners or outsiders.', 'h'],
    ['Which of these is a current asset?', 'Cash in hand', ['Building', 'Machinery', 'Goodwill'], 'Current assets can be turned into cash within a year.', 'h'],
    ['In double-entry bookkeeping, every transaction affects:', 'at least two accounts', ['only one account', 'three accounts always', 'no account'], 'Every debit has an equal credit.', 'h'],
    ['The debit side of the cash book records:', 'Receipts', ['Payments', 'Depreciation', 'Outstanding expenses'], 'Cash received is debited, cash paid is credited.', 'h'],
    ['A normal demand curve slopes:', 'downward', ['upward', 'horizontally', 'vertically'], 'When price falls, quantity demanded rises.', 'h'],
    ['By the law of demand, if price rises (other things equal), quantity demanded:', 'falls', ['rises', 'stays the same', 'doubles'], 'Price and quantity demanded move in opposite directions.', 'h'],
    ['Inflation means a sustained rise in the:', 'general price level', ['production', 'employment', 'exports'], 'Inflation reduces the purchasing power of money.', 'h'],
    ['Who is called the father of scientific management?', 'F. W. Taylor', ['Henri Fayol', 'Peter Drucker', 'Elton Mayo'], 'Taylor introduced time and motion study.', 'h'],
    ['The four Ps of marketing are Product, Price, Place and:', 'Promotion', ['Profit', 'People', 'Planning'], 'Product, Price, Place, Promotion make the marketing mix.', 'h'],
    ['GST stands for:', 'Goods and Services Tax', ['General Sales Tax', 'Government Service Tax', 'Goods and Sales Transfer'], 'GST is levied on supply of goods and services.', 'h'],
    ['The arithmetic mean of 2, 4, 6, 8 is:', '5', ['4', '6', '8'], 'Sum = 20, and 20 ÷ 4 = 5.', 'h'],
    ['Net profit = Gross profit − ___.', 'indirect expenses', ['direct expenses', 'purchases', 'opening stock'], 'Operating (indirect) expenses are deducted from gross profit.', 'h'],
  ],
};
const FAMILY = (subject = '') => {
  const s = subject.toLowerCase();
  if (/math|statistic/.test(s)) return 'math';
  if (/english/.test(s)) return 'english';
  if (/hindi/.test(s)) return 'hindi';
  if (/^evs$|^science$/.test(s)) return 'science';
  if (/social|history|political|sociology/.test(s)) return 'social';
  if (/chemistry/.test(s)) return 'chemistry';
  if (/biology|botany|zoology/.test(s)) return 'biology';
  if (/physics|mechanics|thermodynamic|fluid|strength|digital|analog|signals|network theory|communication systems|material|manufactur|surveying|structural|concrete/.test(s)) return 'physics';
  if (/computer|information technology|programming|data structures|algorithms|operating|dbms|networks|object oriented|web/.test(s)) return 'computer';
  if (/account|business|econom|financ|cost|law|tax|marketing|management|organis|commerce/.test(s)) return 'commerce';
  return 'general';
};
const bankItems = (fam, band) => {
  const all = B[fam] || [];
  const mine = all.filter((x) => x[4].includes(band));
  return (mine.length ? mine : all).map(([text, ans, wrong, why]) => ({ q: toMcq(G(text, ans, wrong, [`Concept: ${why}`, `Answer: ${ans}`])), g: G(text, ans, wrong, [`Concept: ${why}`, `Answer: ${ans}`]) })).filter((x) => x.q);
};

// ---------- public: questions ----------
// Returns exactly `count` questions, never throws. `avoid` = question texts this student already had.
export function offlineQuestions({ skill, level, chapter = '', difficulty = 'medium', count = 10, avoid = [] }) {
  D = difficulty === 'easy' ? 1 : difficulty === 'hard' ? 3 : 2;
  const fam = FAMILY(skill), band = bandOf(level), seen = new Set(avoid.map((t) => String(t).toLowerCase())), out = [];
  const add = (it) => { if (!it) return false; const k = it.q.text.toLowerCase(); if (seen.has(k)) return false; seen.add(k); out.push({ ...it.q, skill, chapter, level, difficulty, source: 'builtin', status: 'approved' }); return true; };
  if (fam !== 'math' && fam !== 'general') for (const it of shuffle(bankItems(fam, band))) { if (out.length >= count) break; add(it); }
  if (fam === 'general') for (const it of shuffle([...bankItems('english', band), ...bankItems('social', band), ...bankItems('science', band)])) { if (out.length >= Math.ceil(count / 2)) break; add(it); }
  let guard = 0;
  while (out.length < count && guard++ < count * 40) add(fam === 'math' ? mathItem(level, chapter) : reasonItem());
  if (fam !== 'math') { guard = 0; while (out.length < count && guard++ < count * 20) add(reasonItem()); }
  return shuffle(out).slice(0, count);
}

// ---------- public: a full sample paper in the same JSON shape the AI makes ----------
export function offlinePaper({ board = 'CBSE', classLevel, subject, marks = 40 }) {
  D = 2;
  const fam = FAMILY(subject), band = bandOf(classLevel), chapters = LEVELS[classLevel]?.[subject] || [];
  const lay = marks === 20 ? { a: 8, b: 3, c: 2, bm: 2, cm: 3 } : marks === 80 ? { a: 20, b: 10, c: 10, bm: 2, cm: 4 } : { a: 10, b: 5, c: 5, bm: 2, cm: 4 };
  const letter = (i, n2) => `${'ABC'[i]}${n2 + 1}`;
  const A = offlineQuestions({ skill: subject, level: classLevel, count: lay.a }), answers = [];
  const secA = { name: 'Section A', marksEach: 1, questions: A.map((q, i) => { answers.push({ ref: letter(0, i), answer: `(${'abcd'[q.answerIndex]}) ${q.options[q.answerIndex]}` }); return { q: q.text, options: q.options, marks: 1 }; }) };
  const ch = (i) => chapters.length ? chapters[i % chapters.length] : subject;
  const desc = (kind, i) => {
    const c = ch(i), T = kind === 'b' ? [`Define the main term or idea of the chapter "${c}".`, `Write any two important points about "${c}".`, `Give one example related to "${c}" and explain it in two lines.`, `State why "${c}" is important in this subject.`] : [`Explain "${c}" in about 80 words, with an example.`, `Write a short note on "${c}".`, `Describe the key ideas of "${c}" and how they are used.`];
    return T[i % T.length];
  };
  const mk = (kind, cnt, m, si) => {
    const qs = [];
    for (let i = 0; i < cnt; i++) {
      if (fam === 'math') { const it = mathItem(classLevel, chapters.length ? ch(i * 2) : ''); const g = it?.g; qs.push({ q: g ? g.text : desc(kind, i), marks: m }); answers.push({ ref: letter(si, i), answer: g ? `${g.steps.join(' ')}` : `Refer to the chapter in your ${board} textbook.` }); }
      else { qs.push({ q: desc(kind, i), marks: m }); answers.push({ ref: letter(si, i), answer: `Refer to your ${board} ${classLevel} ${subject} textbook, chapter "${ch(i)}". A full-mark answer gives a definition, two key points and one example.` }); }
    }
    return { name: si === 1 ? 'Section B' : 'Section C', marksEach: m, questions: qs };
  };
  return {
    title: `${subject} sample paper, ${classLevel} (${board} style)`, durationMinutes: marks === 20 ? 45 : marks === 40 ? 90 : 180,
    instructions: [`This paper has three sections. All questions are compulsory.`, `Section A: ${lay.a} multiple-choice questions of 1 mark each.`, `Section B: ${lay.b} short-answer questions of ${lay.bm} marks each.`, `Section C: ${lay.c} long-answer questions of ${lay.cm} marks each.`, `Total marks: ${marks}.`],
    sections: [secA, mk('b', lay.b, lay.bm, 1), mk('c', lay.c, lay.cm, 2)], answers, builtin: true,
  };
}
