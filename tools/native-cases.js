/* tools/native-cases.js: merge cases for a native program, answered by records.js.

   A program with no browser that holds Motherbase rows must settle two
   copies of one row exactly as shared/records.js does (NATIVE.md). This makes
   2,000 made-up pairs, merges each through the real, unedited records.js, and
   writes the answers. A native store passes when it gives the same rows.

       node tools/native-cases.js <out.json> [count]

   Each case is {a, b, want, joined}: merge `a` into an empty store, then `b`,
   and the stored row must equal `want`, keys in any order. `joined: 1` means
   the answer is part of each side; records.js stamps that row with the time of
   the merge, so compare everything but `updated_at`. No real data is read.
   Node only runs it; it is not needed on Tom's PC and no app depends on it. */
'use strict';
const vm = require('vm'), fs = require('fs'), path = require('path');
const out = process.argv[2], COUNT = Number(process.argv[3]) || 2000;
if (!out) { console.error('node tools/native-cases.js <out.json> [count]'); process.exit(1); }

/* The whole of what records.js needs from a host: no document, no database. */
const g = {
  localStorage: { getItem: () => null, setItem() {}, removeItem() {}, key: () => null, length: 0 },
  console: { log() {}, warn() {} }, performance, setTimeout, clearTimeout,
  setInterval() {}, addEventListener() {}, location: { protocol: 'app:', pathname: '/', search: '' },
};
g.window = g;
vm.createContext(g);
['day', 'records'].forEach(f => vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'shared', f + '.js'), 'utf8'), g, { filename: f }));

/* a fixed seed, so every run makes the same cases */
let seed = 7;
const pick = n => {
  seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) % n;
};
const T0 = Date.parse('2026-01-01T00:00:00Z'), TYPES = ['note', 'ev', 'set', 'tick', 'food'];
function version(type, i) {
  /* six possible times, so exact ties are common */
  const t = T0 + pick(6) * 1000;
  const r = { id: 'local|' + type + '|2026-01-01|k' + i, user_id: 'local', type, date: '2026-01-01', key: 'k' + i,
    updated_at: new Date(t).toISOString(), deleted: pick(8) === 0, payload: {} };
  ['a', 'b', 'c'].forEach(k => { if (pick(3)) r.payload[k] = pick(4); });
  if (type === 'ev') r.payload.e = [1, 2, 3, 4].filter(() => pick(2)).map(x => ({ t: x, v: pick(3) }));
  if (pick(3)) {
    r.ft = {};
    Object.keys(r.payload).forEach(k => { if (pick(2)) r.ft[k] = T0 + pick(6) * 1000; });
    r.fb = T0 - pick(3) * 1000;
    if (type === 'ev' && pick(2)) r.gone = { [1 + pick(4)]: t };
  }
  if (r.deleted) r.payload = null;
  return r;
}
/* `set` is read late (KEPT OUT, records.js), so ask for it and wait */
g.Rec.need().then(() => {
  const cases = [];
  for (let i = 0; i < COUNT; i++) {
    const type = TYPES[pick(TYPES.length)], a = version(type, i), b = version(type, i);
    const text = JSON.stringify([a, b]);
    g.Rec.merge(JSON.parse(text).slice(0, 1)); g.Rec.merge(JSON.parse(text).slice(1));
    const want = JSON.parse(JSON.stringify(g.Rec._rows[a.id]));
    const c = { a, b, want };
    if (want.updated_at !== a.updated_at && want.updated_at !== b.updated_at) c.joined = 1;
    cases.push(c);
  }
  fs.writeFileSync(out, JSON.stringify(cases));
  console.log(cases.length + ' cases, ' + cases.filter(c => c.joined).length + ' of them joined from both sides, in ' + out);
  process.exit(0);
});
