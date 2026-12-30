/* Motherbase: the body map. Which muscles his sets worked, how far back each
   one is, and the figure they are drawn on. HOME's BODY HEATMAP and the native
   Main Menu (desktop/native) both ask it, so a rule or a line of the drawing
   changes here. It writes no colour down: a muscle says how far back it is and
   whoever draws it asks the theme. No document in it. */
;(function (g) {
'use strict';
const { setIsWarm, setCounts } = g.Cards;
/* ══════════════ the body heatmap's figure ══════════════
   Tom, 2026-10-01: "like a buff vitruvian man". Leonardo's figure, front and
   back, without the circle and square since 2026-10-05 (Tom: "remove the
   circle and square"); each pose's `box` is the figure and a margin, so
   the figure fills its panel. Standing, arms at his sides, by
   default (Tom, 2026-10-05); Vitruvian (arms out) and Double biceps are
   the card's other poses. Only the arms change: one torso, an arm set per
   pose in BODY_POSES. Proportioned as a 5'8" man, 156.2 units tall, so one
   unit is about 1.1 cm, with the golden ratio where it applies ("follow
   golden ratio where applicable, definitely shoulders"): the navel at his
   height over 1.618, where Leonardo centred his circle. The shoulders were
   1.618 times the waist until Tom, 2026-10-05: "make the waist smaller";
   the waist is 13% narrower since, about 1.85. The double biceps' shoulders
   are a round cap standing above the arm (Tom, 2026-10-05: "that's not what
   the shoulders look like from the front"). Every muscle is its own shape and the
   shapes tile the body, so a lit one reads as part of a figure rather than a
   patch on one; the head, neck, hands, knees, shins and feet are the figure
   and never light. Shapes are the LEFT half of a 200 x 200 panel; the right
   is the same drawing mirrored, so the figure stays symmetrical. */
const BODY_NAMES = { chest: 'CHEST', delts: 'SHOULDERS', traps: 'TRAPS', lats: 'LATS', lowback: 'LOWER BACK',
  biceps: 'BICEPS', triceps: 'TRICEPS', forearms: 'FOREARMS', core: 'CORE',
  glutes: 'GLUTES', quads: 'QUADS', hams: 'HAMSTRINGS', calves: 'CALVES' };
/* a muscle-group NAME onto body parts, first match wins, most specific first */
const BODY_RULES = [
  [/lower ?back|erector|spinal/, ['lowback']], [/trap/, ['traps']], [/\blats?\b/, ['lats']],
  [/back/, ['lats', 'traps', 'lowback']], [/chest|pec/, ['chest']], [/shoulder|delt/, ['delts']],
  [/bicep/, ['biceps']], [/tricep/, ['triceps']], [/forearm|grip/, ['forearms']],
  [/\barms?\b/, ['biceps', 'triceps', 'forearms']], [/\babs?\b|core|oblique|stomach/, ['core']],
  [/glute|\bhips?\b|butt/, ['glutes']], [/quad/, ['quads']], [/ham/, ['hams']], [/cal(f|ves)/, ['calves']],
  [/leg|lower body/, ['quads', 'hams', 'glutes', 'calves']],
];
const bodyParts = name => {
  const n = String(name || '').toLowerCase();
  for (let i = 0; i < BODY_RULES.length; i++) if (BODY_RULES[i][0].test(n)) return BODY_RULES[i][1];
  return null;
};
/* every muscle on the master list (shared/muscles.js) onto the figure, read
   from the suite's one muscle key (shared/muscle-key.js, decision D3).
   Adductors light the glutes, where TRAIN files them; Neck has no shape. */
const BODY_MUS = MuscleKey.homeMap();
/* What one set of a lift gives each body part: Muscles.forLift with the
   lift's own `mus`, FORGE's tag, the list, then its group (TRAIN.musOf
   asks the same). Two muscles on one part give the part the bigger share,
   so a bench is one set of chest, not one and a half. `top` is the parts at
   the lift's biggest share, the ones its weight measures. */
function bodyShare(id, ex, cats, memo) {
  if (memo[id]) return memo[id];
  const g = ex.cat && cats[ex.cat] ? cats[ex.cat].name : null;
  let also = null, sh;
  if (ex.also) { also = {}; Object.keys(ex.also).forEach(c => { if (c !== ex.cat && cats[c]) also[cats[c].name] = +ex.also[c] || 0; }); }
  if (window.Muscles) {
    const t = ex.name ? Rec.get('ftag', null, String(ex.name).trim().toLowerCase()) : null;
    sh = Muscles.forLift(ex.name || '', ex.mus, t && Array.isArray(t.mus) ? t.mus : null, g, also).share;
  } else {
    sh = {}; if (g) sh[g] = 1;
    if (also) Object.keys(also).forEach(k => { if (k !== g && also[k] > 0) sh[k] = also[k]; });
  }
  const parts = {}, off = {}, hi = Math.max(0, ...Object.values(sh));
  const top = {};
  Object.keys(sh).forEach(m => {
    const ps = BODY_MUS[m] ? [BODY_MUS[m]] : bodyParts(m);
    if (ps) ps.forEach(k => { parts[k] = Math.max(parts[k] || 0, sh[m]); if (sh[m] === hi) top[k] = 1; });
    else if (!/cardio/i.test(m)) off[m] = Math.max(off[m] || 0, sh[m]);
  });
  return (memo[id] = { parts: parts, off: off, top: top });
}
function bodyHeat(from, to) {
  const exs = Rec.map('exercise'), cats = Rec.map('excat'), today = Day.today();
  const v = {}, offN = {}, memo = {};
  Rec.all('set').forEach(r => {
    if (!r.date || r.date < from || r.date > to) return;
    const p = r.payload || {};
    if (setIsWarm(p) || !setCounts(p, r.date, today)) return;
    const ex = exs[p.ex];
    if (!ex) return;
    const b = bodyShare(p.ex, ex, cats, memo);
    Object.keys(b.parts).forEach(k => { v[k] = (v[k] || 0) + b.parts[k]; });
    Object.keys(b.off).forEach(n => { offN[n] = (offN[n] || 0) + b.off[n]; });
  });
  return { v: v, off: Object.keys(offN).map(k => ({ name: k, n: offN[k] })).sort((a, b) => b.n - a.n) };
}
/* when a set was done. TRAIN's own key carries the moment it was made
   (`local-<base36 ms>-...`, `k-` in front on a client); an imported set has
   none, so the day's session end, else its start, else six in the evening. */
function setTime(r, sess) {
  const m = /(?:^|-)([0-9a-z]{8})-/.exec(r.key || '');
  if (m) { const t = parseInt(m[1], 36); if (t > 1.5e12 && t < Date.now() + 864e5) return t; }
  const s = sess[r.date], at = s ? Date.parse(s.end || s.start || '') : NaN;
  return isNaN(at) ? Date.parse(r.date + 'T18:00:00') : at;
}
/* How long a muscle takes to come back (Tom, 2026-11-16: "not just hyper
   individualized to me ... the number of sets done, or how well performance
   increases per session, calculated against time between sessions").
   Two parts, for anyone's log:
   1. The sets it got on its last day set the starting window: the window for
      a full day of work (6 sets) is 72 hours for a big muscle and 48 for a
      small one, the usual figures for hard training; 1 set is half that,
      9 or more a quarter more (`bodyDose`). Half a set from an exercise that
      also works it counts as half. [ASSUMED: the textbook figures, not
      measured on him.]
   2. His own log corrects it (`bodyLearn`): every pair of back-to-back days
      within 4 days that trained the muscle, the hours between them, and how
      the estimated 1RM on the same lifts moved, the middle pair of each gap.
      The shortest gap after which he held it is when that muscle is back,
      scaled to the sets of the day in question. A gap counts only with 8
      pairs or more, and as not held only past a 2% drop, and the log counts for pairs / (pairs + 20). Tom's own
      log, 16 Nov: most muscles have under 6 such pairs, so sets decide. Lifts with no plain weight (assisted, below
      zero, time or distance) are left out of the comparison. */
const BODY_BIG = MuscleKey.HOME_BIG;
const bodyDose = n => Math.max(0.5, Math.min(1.25, 0.4 + 0.1 * n));
/* gaps that can say anything about recovery: past 4 days every muscle is
   back, and a pair that far apart measures the block, not the rest */
const BODY_GAPS = [[0, 36, 24], [36, 60, 48], [60, 96, 72]];
let bodyLearnMemo = null;
function bodyLearn() {
  const all = Rec.all('set'), today = Day.today(), key = today + '|' + all.length;
  if (bodyLearnMemo && bodyLearnMemo.key === key) return bodyLearnMemo.out;
  const exs = Rec.map('exercise'), cats = Rec.map('excat'), from = Day.shift(today, -180);
  const sess = {};
  Rec.all('session').forEach(r => { if (r.date >= from) sess[r.date] = r.payload || {}; });
  const M = {}, memo = {};   /* muscle -> date -> {t0, t1, n, best: {ex: e1rm}} */
  all.forEach(r => {
    if (!r.date || r.date < from || r.date > today) return;
    const p = r.payload || {};
    if (setIsWarm(p) || !setCounts(p, r.date, today)) return;
    const ex = exs[p.ex];
    if (!ex) return;
    const t = setTime(r, sess), kg = +p.kg || 0, reps = +p.r || 0;
    const plain = kg > 0 && reps >= 1 && reps <= 20 && !(ex.assist === 1 || (ex.assist !== 0 && /assist/i.test(ex.name || '')));
    const b = bodyShare(p.ex, ex, cats, memo);
    Object.keys(b.parts).forEach(k => {
      const d = (M[k] = M[k] || {})[r.date] || (M[k][r.date] = { t0: t, t1: t, n: 0, best: {} });
      d.t0 = Math.min(d.t0, t); d.t1 = Math.max(d.t1, t); d.n += b.parts[k];
      if (b.top[k] && plain) { const e = E1RM.calc(kg, reps, p.rir); if (!(d.best[p.ex] >= e)) d.best[p.ex] = e; }
    });
  });
  const out = {};
  Object.keys(M).forEach(k => {
    const ds = Object.keys(M[k]).sort(), pairs = [];
    for (let i = 1; i < ds.length; i++) {
      const a = M[k][ds[i - 1]], b = M[k][ds[i]];
      const both = Object.keys(b.best).filter(e => a.best[e]);
      if (!both.length) continue;
      const ch = both.reduce((s, e) => s + b.best[e] / a.best[e] - 1, 0) / both.length;
      pairs.push({ gap: (b.t0 - a.t1) / 36e5, ch: ch, n: a.n });
    }
    if (!pairs.length) return;
    /* the middle pair of each gap, not the average: in Tom's log one pair
       read +50% after a day and another -17% after four, which is the lift
       and the rep range moving, not recovery (2026-11-16) */
    const mid = a => { const z = a.slice().sort((x, y) => x - y), h = z.length >> 1; return z.length % 2 ? z[h] : (z[h - 1] + z[h]) / 2; };
    const B = BODY_GAPS.map(g => { const ps = pairs.filter(p => p.gap >= g[0] && p.gap < g[1]);
      return { mid: g[2], n: ps.length, ch: ps.length ? mid(ps.map(p => p.ch)) : 0 }; });
    const ok = B.filter(b => b.n >= 8);
    if (!ok.length) return;
    /* within 2% is the same day twice: the noise of a rep or two */
    const fine = b => b.ch >= -0.02;
    /* the first gap with enough pairs already held: back by then, maybe
       sooner (an upper bound). Not held: back by the first longer gap that
       did (a lower bound), else by the longest seen. */
    let ready, bound;
    if (fine(ok[0])) { ready = ok[0].mid; bound = 'up'; }
    else { const f = ok.find(fine); ready = f ? f.mid : 96; bound = 'down'; }
    const ns = pairs.map(p => p.n).sort((x, z) => x - z), typ = ns[Math.floor(ns.length / 2)];
    out[k] = { ready: ready, bound: bound, typ: typ, pairs: ok.reduce((s, b) => s + b.n, 0) };
  });
  bodyLearnMemo = { key: key, out: out };
  return out;
}
function bodyRecovery(now) {
  const exs = Rec.map('exercise'), cats = Rec.map('excat'), today = Day.today(), from = Day.shift(today, -6);
  const sess = {}, last = {}, day = {}, memo = {};
  Rec.all('session').forEach(r => { if (r.date >= from) sess[r.date] = r.payload || {}; });
  Rec.all('set').forEach(r => {
    if (!r.date || r.date < from || r.date > today) return;
    const p = r.payload || {};
    if (setIsWarm(p) || !setCounts(p, r.date, today)) return;
    const ex = exs[p.ex];
    if (!ex) return;
    const t = setTime(r, sess), b = bodyShare(p.ex, ex, cats, memo);
    Object.keys(b.parts).forEach(k => {
      const d = day[k] || (day[k] = {});
      d[r.date] = (d[r.date] || 0) + b.parts[k];
      if (!last[k] || t > last[k].t) last[k] = { t: t, date: r.date };
    });
  });
  const L = bodyLearn(), out = {};
  Object.keys(last).forEach(k => {
    const n = day[k][last[k].date], base = BODY_BIG[k] ? 72 : 48;
    const dose = base * bodyDose(n);
    let win = dose, why = (Math.round(n * 2) / 2) + ' sets last time';
    const me = L[k];
    if (me) {
      /* his gap, at his usual sets, scaled to this day's sets; an upper
         bound only ever shortens the window, a lower bound only lengthens it */
      const mine = me.ready * bodyDose(n) / bodyDose(me.typ);
      const usable = me.bound === 'up' ? Math.min(mine, dose) : Math.max(mine, dose);
      const w = me.pairs / (me.pairs + 20);
      win = w * usable + (1 - w) * dose;
      if (Math.abs(usable - dose) >= 1) why += '; your log, ' + me.pairs + ' pairs of sessions within 4 days: back to your best ' + (me.bound === 'up' ? 'within' : 'only after') + ' about ' + me.ready + ' hours';
    }
    win = Math.round(Math.max(12, Math.min(120, win)));
    const left = win - (now - last[k].t) / 36e5;
    if (left > 0) out[k] = { left: left, win: win, why: why };
  });
  return out;
}
const bodyHours = h => h < 1 ? '<1H' : Math.ceil(h) + 'H';
const BODY_SKIN = 'M100,40 C95.4,40 93,44 93,49.2 C93,53.7 94,56.6 95.4,58.5 L94.6,59.5 C92.6,61.1 89.4,62.6 86,63.4 ' +
  'C84.6,63.8 83.2,64.8 82.6,66.6 C82,69 81.8,71.4 82.2,73.6 C82.4,75 82.8,76 83.2,76.6 C82.6,78.6 ' +
  '82.2,80.9 82.4,83.3 C82.9,86.5 83.8,89.6 85,92.3 C86.8,95.4 88.3,98.6 88.6,102.3 C88.5,106.2 87.4,110.7 ' +
  '86,114.6 C84.5,119.8 83.8,124.3 84,127.4 C83.7,132.8 83.9,139 85.2,144 C85.7,146.8 86.5,149.2 86.7,151.5 ' +
  'C85.5,156.6 85.2,162.4 85.6,168 C85.7,173 86.8,177.6 87.8,181.4 C87.9,184.4 87.8,187.5 87.5,190 ' +
  'C86.5,191.6 85.1,193.5 84.6,195.1 C84.5,195.8 85.2,196.2 86.4,196.2 L93.5,196.2 C94,195.2 94,192.9 ' +
  '93.4,190.9 C93.8,187 95.1,182.7 96.2,177.6 C97.1,172.5 97.3,165.4 96.5,160.4 C95.9,157.1 95.4,154.5 ' +
  '95.1,152 C95.4,148.4 96.2,143.7 96.8,139.4 C97.5,134.4 98.4,128.9 99.3,124.6 C99.6,123.5 99.8,122.9 ' +
  '100,122.7';

const BODY_FRONT = [
  ['traps', 'M93.6,60.2 C91,61.9 88.6,62.8 86,63.4 C85.2,63.6 84.6,63.6 84.2,63.4 C84.6,64.4 85.2,65.2 85.6,65.6 ' +
    'C88.3,65.1 91.1,64.1 93.6,63.1 Z'],
  ['chest', 'M99.4,65.5 L85.8,65.9 C83.8,67.9 82.7,70.8 82.8,73.6 C82.9,74.9 83.1,75.8 83.6,76.5 C87.3,80.9 91.8,83.8 ' +
    '95.7,84 C97.3,84 98.7,83.5 99.5,82.8 Z'],
  ['lats', 'M83.5,77.1 C85.5,79.2 87.5,81.1 89.4,82.6 L88.6,89 C87.6,90.9 86.6,92.5 85.7,94 C84.3,90.7 83,86.7 ' +
    '82.6,83.5 C82.6,80.9 81.9,78.6 83.5,77.1 Z'],
  ['core', 'M89.9,83.3 C91.3,84 92.5,84.4 93.6,84.4 L93.8,107.4 C92,110.7 89.6,113.3 87,114.9 C87.9,110.2 88.7,105.8 ' +
    '88.4,101.8 C87.8,98.4 86.8,96.1 86.1,94.6 C86.9,92.9 87.9,91.3 88.9,89.2 Z'],
  ['core', 'M94.1,84.8 C96,85.2 97.9,85 99.5,84.4 L99.5,91.7 L94.3,91.7 Z'],
  ['core', 'M94.4,92.9 L99.5,92.9 L99.6,99.8 L94.6,99.8 Z'],
  ['core', 'M94.5,101.2 L99.6,101.2 L99.5,108.5 L94.2,108.5 Z'],
  ['core', 'M94.1,109.8 L99.5,109.8 L99.5,121.8 C97,119.2 94.8,114.6 94.1,109.8 Z'],
  ['quads', 'M91.6,120.4 C94.7,125.8 95.7,132 95.2,138.3 C94.7,142.9 93.4,146.8 91.9,149.9 C90.7,146.8 89.6,142.9 ' +
    '89.2,138.3 C88.7,132 89.6,125.8 91.6,120.4 Z'],
  ['quads', 'M86.5,116.3 C88.3,118.3 89.9,119.8 91.1,120.7 C89.1,126.3 88.3,132 88.7,138.3 C89.1,143.4 90.3,147.3 ' +
    '91.4,150.4 L88.7,152 C87.4,149.9 86.2,146.8 85.6,143.7 C84.4,138.3 84,132 84.2,126.6 C84.2,123.3 ' +
    '84.9,119.2 86.5,116.3 Z'],
  ['quads', 'M96.5,137.8 C97.1,142.2 96.7,146.8 95.6,150.6 C94.2,152 92.9,151.5 92.2,150.4 C93.9,146.5 95.4,142.2 ' +
    '96.5,137.8 Z'],
  ['calves', 'M94.9,154.5 C96.5,158.6 97,165.4 96.4,171.8 C95.9,176.3 95.3,179.1 94.4,181.1 C94.1,175.6 93.9,168 ' +
    '94,162.9 C94,159.1 94.3,156.6 94.9,154.5 Z'],
  ['calves', 'M87.5,153.5 C85.9,157.3 85.5,162.4 85.9,168 C86,173 86.8,177.1 87.7,180.1 C89.1,175.1 89.7,169.2 ' +
    '89.8,164.2 C89.6,159.9 88.7,156.3 87.5,153.5 Z'],
];
const BODY_BACK = [
  ['traps', 'M99.4,54.6 C98.1,57.5 96,60.2 93.6,61.6 C89.4,62.8 86,63.6 82.6,63.4 C83.4,65.4 87.8,68.6 91.4,71.1 ' +
    'C95.2,75.3 98.1,82.8 99.5,91.3 Z'],
  ['lats', 'M84.8,65.9 C87.7,67.7 90,69.5 91.6,71.3 C93,72.9 93.9,74.6 94.3,76.2 C91.3,77.1 87.6,76.8 83.9,75.9 ' +
    'C82.7,75.2 81.9,74.2 81.8,73 C81.8,70.4 82.8,67.9 84.8,65.9 Z'],
  ['lats', 'M83.7,76.8 C87.4,78.3 91.3,78.5 94.7,77.3 C96.7,84 98,90.2 98.9,95.4 C97.5,100 95.2,103.6 92.7,105.4 ' +
    'C91,105.6 89.6,104.5 88.8,102.3 C87.9,97.9 86.3,94.4 84.9,91.9 C83.4,88.8 82.7,85.7 82.6,83.3 C82.6,80.9 ' +
    '81.9,78.6 83.7,76.8 Z'],
  ['lowback', 'M99.5,92.9 C98.2,96.1 97,99.8 96,104.5 C95.2,108.5 95.1,112.2 96,115.7 C97.3,116.6 98.5,116.9 99.5,116.9 ' +
    'Z'],
  ['core', 'M88.7,103.4 C89.7,105.6 91,106.7 92.7,106.5 C93.9,106 94.9,105.6 95.5,105.8 C95,107.8 94.7,110 ' +
    '94.4,111.8 C91.8,111.6 89.2,112.4 86.9,114 C87.8,110.5 88.4,106.9 88.7,103.4 Z'],
  ['hams', 'M86.7,127.1 C88.1,128.6 90,129.9 92.2,130.5 C91.9,135.9 91.7,141.4 91.5,146.5 C91.4,148.2 91.1,149.8 ' +
    '90.5,151.2 L88.1,151.8 C87,149.2 86.1,146.4 85.6,143.4 C84.4,138.3 84.1,132.5 84.6,129.4 C85.1,128.5 ' +
    '85.9,127.7 86.7,127.1 Z'],
  ['hams', 'M93.2,130.6 C95.2,131 97.6,130.6 98.9,130.2 C98.4,134.1 97.4,138.7 96.6,142.9 C95.9,146.1 95.5,148.7 ' +
    '95.3,151.2 L92,151.5 C92.4,148.4 92.5,145.3 92.6,142.2 C92.7,138 92.9,134.1 93.2,130.6 Z'],
  ['glutes', 'M99.5,110.2 C97.2,109.1 93.8,109.3 90.9,111.1 C87.6,113.1 85.7,117.8 86,123.2 C86.3,126.6 88.1,129.7 ' +
    '91.3,131 C94.1,131.9 97.5,131.6 99.5,130.3 Z'],
  ['calves', 'M88.4,153.3 C86.2,156.6 85.3,162.1 85.7,168 C85.9,173 87.1,177.6 88.8,180.1 C89.8,181.4 91.2,180.6 ' +
    '91.8,178.6 L91.3,155.3 C90.3,154 89.4,153.3 88.4,153.3 Z'],
  ['calves', 'M92.1,154.8 C93.7,154.8 95.4,156.6 96.4,159.9 C97.1,164.2 97,169.2 96.2,173.8 C95.6,177.6 94.4,180.6 ' +
    '93.1,181.4 C92.7,180.6 92.7,179.6 92.7,178.6 Z'],
];
/* the drawing inside the muscles, faint, over lit and unlit alike: fibres, edges, a kneecap, a shin */
const BODY_LINES_FRONT = 'M94.2,56.6 C95.4,59.8 97,62.8 98.6,65.1 M98.4,70.1 C93.2,70.4 88.5,71.2 84.9,72.6 M98.6,74.6 C94.1,75.2 ' +
  '89.9,75 85.2,74.3 M86.2,85.5 L89,84.4 M87,89.2 L89.4,88 M90,94.4 C91.6,97.5 92.6,101.2 93.3,104.7 ' +
  'M89.6,153.5 C90.3,151.3 92.7,151.2 93.8,153.3 C93.9,156.1 92.9,157.6 91.9,157.6 C91,157.6 89.9,156.1 ' +
  '89.6,153.5 Z M92.1,160.4 C92.1,169.2 92.2,179.4 92,188.2';
const BODY_LINES_BACK = 'M100,91.3 L100,110.7 M87.8,83.5 C90.9,87.7 93.9,92.7 96.5,99 M91.9,181.1 C91.4,184.4 91.1,188.2 ' +
  '91.2,190.8 M90.3,92.9 C91.6,96.5 92.3,100.3 92.3,104';
/* the arms, one set per pose, made from where the shoulder, elbow, wrist and fingertips sit, so every
   pose carries the same muscles. `skin` is the arm filled, `line` its outline without the edge it shares
   with the body. Standing is the default; the others are on the card's menu, Pose. */
const BODY_POSES = {
  stand: {
    nm: 'Standing', box: '66.9 37.5 66.1 161',
    skin: 'M84.4,63.6 C84.1,63.4 82.2,63 81.3,63.1 C80.4,63.3 79.6,63.9 78.9,64.5 C78.1,65 77.5,65.7 77,66.5 ' +
      'C76.5,67.2 76.1,68.1 75.9,69.2 C75.6,70.2 75.4,71.5 75.3,72.7 C75.2,73.9 75.3,75.2 75.1,76.4 C74.8,77.6 ' +
      '74.3,78.5 73.9,79.8 C73.6,81.2 73.3,82.8 73,84.5 C72.7,86.3 72.2,89.2 71.9,90.5 C71.7,91.7 71.6,91.5 ' +
      '71.4,92 C71.2,92.5 70.9,92.6 70.8,93.6 C70.6,94.7 70.6,96.5 70.6,98.4 C70.6,100.3 70.5,103.2 70.5,105.1 ' +
      'C70.4,107 70.3,109 70.2,109.8 C70.2,110.7 70.3,109.4 70.2,110 C70.1,110.7 69.6,112.6 69.5,113.8 ' +
      'C69.3,115.1 69.3,116.5 69.4,117.7 C69.5,118.9 69.7,120.5 70.1,121.3 C70.5,122.2 71.4,122.7 71.7,123 ' +
      'C72,123.3 71.9,123 72,123 C72.1,123 72,123.2 72.3,123 C72.6,122.9 73.2,122.7 73.7,122.1 C74.1,121.5 ' +
      '74.6,120.5 74.9,119.3 C75.2,118.1 75.3,116.4 75.4,114.9 C75.5,113.4 75.4,111.1 75.4,110.4 C75.4,109.6 ' +
      '75.3,111.1 75.4,110.6 C75.5,110 75.8,108.4 76.1,106.8 C76.4,105.3 76.9,103.1 77.4,101.3 C77.8,99.4 ' +
      '78.5,97.1 78.7,95.7 C79,94.3 78.8,93.6 78.8,93 C78.8,92.4 78.5,93.2 78.8,92.3 C79,91.4 79.8,89.3 ' +
      '80.3,87.7 C80.8,86.2 81.4,84.7 81.9,83.2 C82.4,81.7 82.9,80.1 83.3,78.6 C83.7,77 84.3,75.8 84.4,73.9 ' +
      'C84.5,72.1 84,69.2 83.8,67.5 C83.6,65.9 82.9,64.7 83,64.1 C83.1,63.4 84.7,63.8 84.4,63.6 Z',
    line: 'M84.4,63.6 C83.9,63.5 82.2,63 81.3,63.1 C80.4,63.3 79.6,63.9 78.9,64.5 C78.1,65 77.5,65.7 77,66.5 ' +
      'C76.5,67.2 76.1,68.1 75.9,69.2 C75.6,70.2 75.4,71.5 75.3,72.7 C75.2,73.9 75.3,75.2 75.1,76.4 C74.8,77.6 ' +
      '74.3,78.5 73.9,79.8 C73.6,81.2 73.3,82.8 73,84.5 C72.7,86.3 72.2,89.2 71.9,90.5 C71.7,91.7 71.6,91.5 ' +
      '71.4,92 C71.2,92.5 70.9,92.6 70.8,93.6 C70.6,94.7 70.6,96.5 70.6,98.4 C70.6,100.3 70.5,103.2 70.5,105.1 ' +
      'C70.4,107 70.3,109 70.2,109.8 C70.2,110.7 70.3,109.4 70.2,110 C70.1,110.7 69.6,112.6 69.5,113.8 ' +
      'C69.3,115.1 69.3,116.5 69.4,117.7 C69.5,118.9 69.7,120.5 70.1,121.3 C70.5,122.2 71.4,122.7 71.7,123 ' +
      'C72,123.3 71.9,123 72,123 C72.1,123 72,123.2 72.3,123 C72.6,122.9 73.2,122.7 73.7,122.1 C74.1,121.5 ' +
      '74.6,120.5 74.9,119.3 C75.2,118.1 75.3,116.4 75.4,114.9 C75.5,113.4 75.4,111.1 75.4,110.4 C75.4,109.6 ' +
      '75.3,111.1 75.4,110.6 C75.5,110 75.8,108.4 76.1,106.8 C76.4,105.3 76.9,103.1 77.4,101.3 C77.8,99.4 ' +
      '78.5,97.1 78.7,95.7 C79,94.3 78.8,93.6 78.8,93 C78.8,92.4 78.5,93.2 78.8,92.3 C79,91.4 79.8,89.3 ' +
      '80.3,87.7 C80.8,86.2 81.4,84.7 81.9,83.2 C82.4,81.7 82.9,80.1 83.3,78.6 C83.7,77 84.2,74.7 84.4,73.9',
    front: [
      ['biceps', 'M82,75.8 C82.6,76.2 82.6,78.2 82.4,79.6 C82.3,81 81.7,82.7 81.1,84.2 C80.5,85.8 79.7,87.7 78.8,88.8 ' +
        'C78,90 77,90.7 76.3,90.9 C75.5,91.1 74.9,90.7 74.5,89.9 C74,89.1 73.6,87.4 73.6,86 C73.6,84.5 74,82.5 ' +
        '74.5,81.2 C74.9,79.9 75.8,79 76.5,78.3 C77.2,77.5 77.8,77.3 78.7,76.9 C79.7,76.5 81.4,75.3 82,75.8 Z'],
      ['delts', 'M82.8,63.6 C82.2,63.5 80.4,64.5 79.4,65.1 C78.4,65.8 77.3,66.4 76.7,67.4 C76.1,68.4 75.9,69.9 75.7,71.1 ' +
        'C75.5,72.3 75.4,73.4 75.6,74.5 C75.7,75.7 76.1,77.6 76.8,77.9 C77.5,78.1 78.8,77 79.7,76.1 C80.6,75.3 ' +
        '81.7,74 82.5,72.9 C83.3,71.8 84.2,70.6 84.4,69.4 C84.5,68.2 83.7,66.7 83.4,65.7 C83.1,64.7 83.5,63.7 ' +
        '82.8,63.6 Z'],
      ['forearms', 'M78.2,92.8 C78.8,93.4 78.8,94.1 78.6,95.7 C78.4,97.2 77.5,100.1 77,102.2 C76.5,104.3 76.1,107 75.4,108.3 ' +
        'C74.7,109.5 73.7,109.7 72.9,109.6 C72.1,109.5 71.1,109 70.8,107.6 C70.4,106.2 70.7,103.5 70.7,101.3 ' +
        'C70.7,99.1 70.6,96.2 70.8,94.6 C71.1,93 71.3,92.4 72,91.9 C72.8,91.4 74.3,91.6 75.3,91.8 C76.4,91.9 ' +
        '77.7,92.1 78.2,92.8 Z'],
    ],
    back: [
      ['triceps', 'M83.3,75.1 C83.8,75.9 83.2,78 82.7,79.7 C82.3,81.4 81.5,83.7 80.7,85.4 C80,87 79.1,88.7 78.2,89.7 ' +
        'C77.3,90.6 76.3,91.1 75.5,90.9 C74.8,90.7 74.1,89.7 73.8,88.5 C73.5,87.3 73.6,85.1 73.8,83.5 C73.9,81.9 ' +
        '74.2,80 74.7,78.8 C75.2,77.6 75.9,77 76.8,76.4 C77.6,75.7 78.6,75.4 79.7,75.2 C80.8,75 82.8,74.4 ' +
        '83.3,75.1 Z'],
      ['delts', 'M82.8,63.6 C82.2,63.5 80.4,64.5 79.4,65.1 C78.4,65.8 77.3,66.4 76.7,67.4 C76.1,68.4 75.9,69.9 75.7,71.1 ' +
        'C75.5,72.3 75.4,73.4 75.6,74.5 C75.7,75.7 76.1,77.6 76.8,77.9 C77.5,78.1 78.8,77 79.7,76.1 C80.6,75.3 ' +
        '81.7,74 82.5,72.9 C83.3,71.8 84.2,70.6 84.4,69.4 C84.5,68.2 83.7,66.7 83.4,65.7 C83.1,64.7 83.5,63.7 ' +
        '82.8,63.6 Z'],
      ['forearms', 'M78.2,92.8 C78.8,93.4 78.8,94.1 78.6,95.7 C78.4,97.2 77.5,100.1 77,102.2 C76.5,104.3 76.1,107 75.4,108.3 ' +
        'C74.7,109.5 73.7,109.7 72.9,109.6 C72.1,109.5 71.1,109 70.8,107.6 C70.4,106.2 70.7,103.5 70.7,101.3 ' +
        'C70.7,99.1 70.6,96.2 70.8,94.6 C71.1,93 71.3,92.4 72,91.9 C72.8,91.4 74.3,91.6 75.3,91.8 C76.4,91.9 ' +
        '77.7,92.1 78.2,92.8 Z'],
    ],
    lines: ['M80.3,66.9 C79.9,67.6 78.7,69.7 78.1,71.2 C77.5,72.8 77,75.1 76.8,75.9 M78.6,80.3 C78.4,81 77.7,83.1 ' +
      '77.3,84.4 C76.8,85.7 76.3,87.5 76.1,88.1 M73.8,92.7 C73.8,93.9 73.6,97.2 73.5,99.8 C73.4,102.3 ' +
      '73.1,106.6 73,107.9',
      'M81,79.5 C80.6,80.5 79.5,84.1 78.7,85.3 C78,86.6 76.9,87.4 76.3,87.2 C75.8,86.9 75.5,85.3 75.4,84 ' +
      'C75.4,82.6 76.1,80 76.2,79.2 M76.4,93.1 C76.2,94.2 75.4,97.5 74.9,100 C74.4,102.4 73.5,106.6 73.2,108'],
  },
  vitruvian: {
    nm: 'Vitruvian', box: '21 37.5 158 161',
    skin: 'M84.6,63.6 C84.3,62.4 84.9,64.2 84.3,64 C83.7,63.8 82.1,62.9 81.2,62.6 C80.3,62.3 79.7,62.2 78.6,62.4 ' +
      'C77.6,62.6 76.1,63.2 74.8,63.6 C73.5,64 72.4,64.5 70.9,64.7 C69.4,64.9 67.5,64.9 65.8,65 C64.1,65.1 ' +
      '62.4,65.3 60.6,65.4 C58.9,65.5 56.5,65.7 55.5,65.7 C54.5,65.7 54.8,65.5 54.4,65.4 C53.9,65.3 53.9,64.9 ' +
      '52.6,65 C51.4,65.1 49,65.6 47,65.9 C44.9,66.2 42,66.8 40.3,67 C38.6,67.2 37.1,67.1 36.5,67.2 C35.9,67.3 ' +
      '37.2,67.4 36.5,67.3 C35.9,67.2 33.9,66.8 32.6,66.7 C31.3,66.7 30,66.7 28.7,66.9 C27.5,67 26,67.3 ' +
      '25.1,67.7 C24.2,68.2 23.8,69.2 23.5,69.5 C23.2,69.8 23.5,69.7 23.5,69.8 C23.5,69.9 23.3,69.8 23.5,70.1 ' +
      'C23.7,70.4 23.9,71.1 24.5,71.5 C25.2,71.9 26.1,72.4 27.4,72.7 C28.6,72.9 30.4,72.9 31.9,72.9 C33.4,72.9 ' +
      '35.7,72.7 36.5,72.7 C37.2,72.7 36,72.8 36.5,72.8 C37,72.8 37.8,72.8 39.4,72.9 C40.9,73 43.9,73.2 46,73.4 ' +
      'C48.1,73.6 50.3,74.2 51.7,74.3 C53.1,74.4 53.7,74.1 54.4,74.1 C55,74 54.2,73.9 55.5,74 C56.8,74.1 ' +
      '59.8,74.3 61.9,74.4 C64.1,74.5 66.4,74.7 68.3,74.8 C70.3,74.9 71.9,75.1 73.5,75.2 C75.1,75.3 76.8,75.4 ' +
      '78.1,75.6 C79.4,75.8 80.5,76.9 81.2,76.6 C81.9,76.3 81.7,74.6 82.5,73.7 C83.3,72.8 85.5,72.8 85.8,71.1 ' +
      'C86.2,69.4 84.9,64.8 84.6,63.6 Z',
    line: 'M84.6,63.6 C84.5,63.7 84.9,64.2 84.3,64 C83.7,63.8 82.1,62.9 81.2,62.6 C80.3,62.3 79.7,62.2 78.6,62.4 ' +
      'C77.6,62.6 76.1,63.2 74.8,63.6 C73.5,64 72.4,64.5 70.9,64.7 C69.4,64.9 67.5,64.9 65.8,65 C64.1,65.1 ' +
      '62.4,65.3 60.6,65.4 C58.9,65.5 56.5,65.7 55.5,65.7 C54.5,65.7 54.8,65.5 54.4,65.4 C53.9,65.3 53.9,64.9 ' +
      '52.6,65 C51.4,65.1 49,65.6 47,65.9 C44.9,66.2 42,66.8 40.3,67 C38.6,67.2 37.1,67.1 36.5,67.2 C35.9,67.3 ' +
      '37.2,67.4 36.5,67.3 C35.9,67.2 33.9,66.8 32.6,66.7 C31.3,66.7 30,66.7 28.7,66.9 C27.5,67 26,67.3 ' +
      '25.1,67.7 C24.2,68.2 23.8,69.2 23.5,69.5 C23.2,69.8 23.5,69.7 23.5,69.8 C23.5,69.9 23.3,69.8 23.5,70.1 ' +
      'C23.7,70.4 23.9,71.1 24.5,71.5 C25.2,71.9 26.1,72.4 27.4,72.7 C28.6,72.9 30.4,72.9 31.9,72.9 C33.4,72.9 ' +
      '35.7,72.7 36.5,72.7 C37.2,72.7 36,72.8 36.5,72.8 C37,72.8 37.8,72.8 39.4,72.9 C40.9,73 43.9,73.2 46,73.4 ' +
      'C48.1,73.6 50.3,74.2 51.7,74.3 C53.1,74.4 53.7,74.1 54.4,74.1 C55,74 54.2,73.9 55.5,74 C56.8,74.1 ' +
      '59.8,74.3 61.9,74.4 C64.1,74.5 66.4,74.7 68.3,74.8 C70.3,74.9 71.9,75.1 73.5,75.2 C75.1,75.3 76.8,75.4 ' +
      '78.1,75.6 C79.4,75.8 80.7,76.4 81.2,76.6',
    front: [
      ['biceps', 'M73.5,72.9 C73.2,73.7 71.1,74.1 69.6,74.3 C68.1,74.5 66.3,74.3 64.5,74.1 C62.7,73.9 60.5,73.6 59.1,73 ' +
        'C57.7,72.5 56.7,71.6 56.3,70.8 C55.9,70 56.1,69.2 56.8,68.5 C57.5,67.7 59.1,66.8 60.6,66.4 C62.1,66 ' +
        '64.3,65.8 65.8,65.9 C67.2,66 68.4,66.6 69.4,67.1 C70.3,67.7 70.7,68.4 71.4,69.3 C72.1,70.3 73.8,72 ' +
        '73.5,72.9 Z'],
      ['delts', 'M86.3,70 C86.3,68.8 84.7,66.5 83.8,65.3 C82.8,64.1 81.9,63.1 80.7,62.7 C79.5,62.4 77.9,62.9 76.6,63.2 ' +
        'C75.3,63.5 74.1,63.9 73,64.6 C71.9,65.3 70,66.4 69.9,67.4 C69.8,68.3 71.3,69.4 72.5,70.3 C73.6,71.1 ' +
        '75.2,72 76.6,72.7 C77.9,73.5 79.4,74.8 80.7,74.8 C82,74.8 83.3,73.6 84.3,72.8 C85.2,71.9 86.4,71.2 ' +
        '86.3,70 Z'],
      ['forearms', 'M54.5,73.5 C54,74.2 53.3,74.2 51.7,74.2 C50.1,74.1 47.2,73.4 45,73.2 C42.9,72.9 40.1,73 38.8,72.4 ' +
        'C37.5,71.9 37.1,70.8 37.1,70 C37.1,69.2 37.5,68.1 38.8,67.5 C40.1,66.9 42.9,66.8 45,66.4 C47.2,66 ' +
        '50.1,65.3 51.7,65.3 C53.3,65.3 54,65.4 54.5,66.1 C55.1,66.9 55.1,68.8 55.1,70 C55.1,71.2 55.1,72.8 ' +
        '54.5,73.5 Z'],
    ],
    back: [
      ['triceps', 'M74.5,74.3 C73.9,75.1 71.5,74.7 69.6,74.7 C67.8,74.6 65.1,74.4 63.2,74 C61.3,73.7 59.3,73.3 58.1,72.6 ' +
        'C56.9,71.9 56,70.9 56,70 C56,69.1 56.9,68 58.1,67.3 C59.3,66.6 61.5,66.2 63.2,65.9 C64.9,65.5 67,65.2 ' +
        '68.3,65.4 C69.7,65.5 70.6,66 71.4,66.7 C72.3,67.5 73,68.7 73.5,70 C74,71.3 75.2,73.6 74.5,74.3 Z'],
      ['delts', 'M86.3,70 C86.3,68.8 84.7,66.5 83.8,65.3 C82.8,64.1 81.9,63.1 80.7,62.7 C79.5,62.4 77.9,62.9 76.6,63.2 ' +
        'C75.3,63.5 74.1,63.9 73,64.6 C71.9,65.3 70,66.4 69.9,67.4 C69.8,68.3 71.3,69.4 72.5,70.3 C73.6,71.1 ' +
        '75.2,72 76.6,72.7 C77.9,73.5 79.4,74.8 80.7,74.8 C82,74.8 83.3,73.6 84.3,72.8 C85.2,71.9 86.4,71.2 ' +
        '86.3,70 Z'],
      ['forearms', 'M54.5,73.5 C54,74.2 53.3,74.2 51.7,74.2 C50.1,74.1 47.2,73.4 45,73.2 C42.9,72.9 40.1,73 38.8,72.4 ' +
        'C37.5,71.9 37.1,70.8 37.1,70 C37.1,69.2 37.5,68.1 38.8,67.5 C40.1,66.9 42.9,66.8 45,66.4 C47.2,66 ' +
        '50.1,65.3 51.7,65.3 C53.3,65.3 54,65.4 54.5,66.1 C55.1,66.9 55.1,68.8 55.1,70 C55.1,71.2 55.1,72.8 ' +
        '54.5,73.5 Z'],
    ],
    lines: ['M82.2,67.6 C81.4,67.4 78.8,66.6 77.1,66.4 C75.4,66.3 72.8,66.6 71.9,66.6 M67.8,70.2 C67.1,70.2 64.7,70.1 ' +
      '63.2,70 C61.8,69.9 59.8,69.8 59.1,69.8 M54,68.4 C52.8,68.5 49.5,68.9 47,69.2 C44.4,69.4 40.1,69.7 ' +
      '38.8,69.9',
      'M69.4,72.7 C68.3,72.5 64.2,72.4 62.7,71.9 C61.2,71.4 60,70.4 60.1,69.8 C60.2,69.1 61.8,68.3 63.2,67.8 ' +
      'C64.6,67.4 67.5,67.3 68.3,67.2 M54,71.4 C52.8,71.3 49.5,70.9 47,70.7 C44.4,70.5 40.1,70.2 38.8,70.1'],
  },
  flex: {
    nm: 'Double biceps', box: '50.3 34.8 99.3 163.7',
    skin: 'M84.6,63.6 C84.6,62.3 85.6,64.1 85.3,63.7 C85,63.3 83.7,61.5 82.9,61 C82.1,60.4 81.4,60.4 80.6,60.3 ' +
      'C79.8,60.2 79,60.3 78.1,60.6 C77.2,60.9 76,61.8 75.3,62.1 C74.6,62.3 74.6,62.6 73.8,62.2 C73.1,61.8 ' +
      '72.1,60.4 70.9,59.6 C69.7,58.7 68,57.2 66.5,57 C65.1,56.9 63.6,57.9 62.3,58.6 C60.9,59.3 58.5,60.2 ' +
      '58.3,61.1 C58.2,62 60.7,63.7 61.4,63.9 C62.1,64.2 62.3,63.8 62.5,62.5 C62.8,61.3 62.8,58.7 62.9,56.5 ' +
      'C63,54.4 63,51.5 63,49.7 C63.1,47.9 63.2,46.5 63.3,45.8 C63.3,45.1 63.1,46.1 63.4,45.7 C63.7,45.3 ' +
      '64.6,44.3 64.9,43.4 C65.2,42.5 65.2,41 65,40.2 C64.8,39.3 64.2,38.7 63.6,38.3 C63.1,37.8 62,37.6 ' +
      '61.5,37.5 C61,37.3 61.1,37.4 60.9,37.4 C60.7,37.4 60.8,37.3 60.3,37.3 C59.8,37.4 58.7,37.4 58.1,37.8 ' +
      'C57.4,38.1 56.8,38.6 56.4,39.4 C56.1,40.2 55.8,41.7 55.9,42.6 C56,43.6 56.8,44.7 57,45.1 C57.2,45.5 ' +
      '57.3,44.4 57.1,45 C57,45.6 56.7,47 56.2,48.8 C55.8,50.5 55,53.3 54.4,55.4 C53.8,57.4 53.1,59.8 52.8,61 ' +
      'C52.6,62.3 52.6,61.7 52.8,62.8 C53.1,63.9 53.6,66.8 54.2,67.8 C54.8,68.8 55.7,68.5 56.7,68.9 C57.7,69.3 ' +
      '58.6,69.7 60.2,70.1 C61.7,70.6 64.1,71.1 66,71.6 C68,72.1 70.1,72.6 71.9,73 C73.6,73.4 75.2,73.7 ' +
      '76.5,74.2 C77.9,74.6 79,76 79.9,75.9 C80.7,75.7 80.8,74 81.6,73.3 C82.5,72.5 84.7,73 85.2,71.3 ' +
      'C85.7,69.7 84.6,64.9 84.6,63.6 Z',
    line: 'M84.6,63.6 C84.7,63.6 85.6,64.1 85.3,63.7 C85,63.3 83.7,61.5 82.9,61 C82.1,60.4 81.4,60.4 80.6,60.3 ' +
      'C79.8,60.2 79,60.3 78.1,60.6 C77.2,60.9 76,61.8 75.3,62.1 C74.6,62.3 74.6,62.6 73.8,62.2 C73.1,61.8 ' +
      '72.1,60.4 70.9,59.6 C69.7,58.7 68,57.2 66.5,57 C65.1,56.9 63.6,57.9 62.3,58.6 C60.9,59.3 58.5,60.2 ' +
      '58.3,61.1 C58.2,62 60.7,63.7 61.4,63.9 C62.1,64.2 62.3,63.8 62.5,62.5 C62.8,61.3 62.8,58.7 62.9,56.5 ' +
      'C63,54.4 63,51.5 63,49.7 C63.1,47.9 63.2,46.5 63.3,45.8 C63.3,45.1 63.1,46.1 63.4,45.7 C63.7,45.3 ' +
      '64.6,44.3 64.9,43.4 C65.2,42.5 65.2,41 65,40.2 C64.8,39.3 64.2,38.7 63.6,38.3 C63.1,37.8 62,37.6 ' +
      '61.5,37.5 C61,37.3 61.1,37.4 60.9,37.4 C60.7,37.4 60.8,37.3 60.3,37.3 C59.8,37.4 58.7,37.4 58.1,37.8 ' +
      'C57.4,38.1 56.8,38.6 56.4,39.4 C56.1,40.2 55.8,41.7 55.9,42.6 C56,43.6 56.8,44.7 57,45.1 C57.2,45.5 ' +
      '57.3,44.4 57.1,45 C57,45.6 56.7,47 56.2,48.8 C55.8,50.5 55,53.3 54.4,55.4 C53.8,57.4 53.1,59.8 52.8,61 ' +
      'C52.6,62.3 52.6,61.7 52.8,62.8 C53.1,63.9 53.6,66.8 54.2,67.8 C54.8,68.8 55.7,68.5 56.7,68.9 C57.7,69.3 ' +
      '58.6,69.7 60.2,70.1 C61.7,70.6 64.1,71.1 66,71.6 C68,72.1 70.1,72.6 71.9,73 C73.6,73.4 75.2,73.7 ' +
      '76.5,74.2 C77.9,74.6 79.3,75.6 79.9,75.9',
    front: [
      ['biceps', 'M73.6,70.6 C73.1,71.4 71.7,71.8 70.4,71.8 C69.1,71.9 67.3,71.5 65.6,71 C64,70.5 61.7,69.8 60.4,68.9 ' +
        'C59.1,68.1 58.4,66.8 58.1,65.8 C57.8,64.9 58,64.2 58.6,63.1 C59.3,62 60.8,60.3 62.1,59.3 C63.4,58.3 ' +
        '65.1,57.1 66.5,57.2 C67.9,57.3 69.4,58.6 70.4,59.7 C71.4,60.8 72,62.6 72.5,63.9 C73,65.1 73.1,66.1 ' +
        '73.3,67.2 C73.5,68.3 74.1,69.9 73.6,70.6 Z'],
      ['delts', 'M85.9,70.4 C86.1,69 85.6,66.2 85.1,64.6 C84.6,63.1 83.8,61.7 82.9,61 C82.1,60.3 81,60.2 80.1,60.4 ' +
        'C79.2,60.5 78.3,60.9 77.4,61.6 C76.5,62.4 75.3,63.8 74.8,64.7 C74.3,65.7 74.1,66.5 74.2,67.4 C74.4,68.3 ' +
        '75,69.3 75.6,70.2 C76.3,71.2 77.1,72.2 78,73 C78.9,73.7 80.1,74.8 81.1,74.8 C82.1,74.7 83.2,73.5 84,72.8 ' +
        'C84.8,72 85.7,71.7 85.9,70.4 Z'],
      ['forearms', 'M53.6,63.1 C52.8,62.4 53,61.7 53.2,60.1 C53.5,58.5 54.5,55.6 55.1,53.5 C55.8,51.4 56.2,48.6 57.1,47.3 ' +
        'C57.9,46.1 59.2,45.9 60.1,46 C61.1,46.1 62.2,46.6 62.7,48.1 C63.1,49.5 62.8,52.3 62.8,54.5 C62.7,56.8 ' +
        '62.8,59.8 62.5,61.3 C62.1,62.9 61.5,63.6 60.7,64 C59.9,64.5 58.8,64.4 57.7,64.2 C56.5,64.1 54.3,63.8 ' +
        '53.6,63.1 Z'],
    ],
    back: [
      ['triceps', 'M74.2,72.6 C73.4,73.3 71.3,72.5 69.6,72.2 C67.8,71.9 65.5,71.2 63.8,70.5 C62.1,69.8 60.3,68.9 59.4,68 ' +
        'C58.4,67 57.9,65.8 58.1,64.7 C58.3,63.6 59.3,62.7 60.7,61.6 C62,60.6 64.6,58.5 66.3,58.3 C67.9,58.1 ' +
        '69.7,59.3 70.8,60.3 C71.9,61.3 72.4,62.8 72.9,64.1 C73.5,65.4 73.9,66.6 74.1,68 C74.3,69.4 74.9,71.9 ' +
        '74.2,72.6 Z'],
      ['delts', 'M85.9,70.4 C86.1,69 85.6,66.2 85.1,64.6 C84.6,63.1 83.8,61.7 82.9,61 C82.1,60.3 81,60.2 80.1,60.4 ' +
        'C79.2,60.5 78.3,60.9 77.4,61.6 C76.5,62.4 75.3,63.8 74.8,64.7 C74.3,65.7 74.1,66.5 74.2,67.4 C74.4,68.3 ' +
        '75,69.3 75.6,70.2 C76.3,71.2 77.1,72.2 78,73 C78.9,73.7 80.1,74.8 81.1,74.8 C82.1,74.7 83.2,73.5 84,72.8 ' +
        'C84.8,72 85.7,71.7 85.9,70.4 Z'],
      ['forearms', 'M53.6,63.1 C52.8,62.4 53,61.7 53.2,60.1 C53.5,58.5 54.5,55.6 55.1,53.5 C55.8,51.4 56.2,48.6 57.1,47.3 ' +
        'C57.9,46.1 59.2,45.9 60.1,46 C61.1,46.1 62.2,46.6 62.7,48.1 C63.1,49.5 62.8,52.3 62.8,54.5 C62.7,56.8 ' +
        '62.8,59.8 62.5,61.3 C62.1,62.9 61.5,63.6 60.7,64 C59.9,64.5 58.8,64.4 57.7,64.2 C56.5,64.1 54.3,63.8 ' +
        '53.6,63.1 Z'],
    ],
    lines: ['M82.7,66.9 C82,66.5 79.8,65 78.3,64.6 C76.7,64.1 74.2,64.4 73.4,64.4 M68.9,67.2 C68.2,67 66,66.4 64.7,66 ' +
      'C63.4,65.7 61.6,65.1 61,64.9 M59.2,63.2 C59.2,62.1 59.5,58.7 59.6,56.1 C59.7,53.5 60,49.1 60.1,47.7',
      'M69.8,70.1 C68.8,69.7 65.1,68.9 63.8,68 C62.5,67.2 61.6,66.1 61.9,65.1 C62.2,64.1 64.1,62.3 65.5,62 ' +
      'C66.9,61.6 69.4,62.8 70.2,62.9 M56.1,62.8 C56.4,61.7 57.3,58.4 57.9,55.8 C58.5,53.3 59.4,49 59.7,47.7'],
  },
};

/* a trained muscle's colour, Tom, 2026-10-05: "Red - just hit, Green - ready
   to go, Brightness - amount of work this week". Red to the theme's warning
   colour over the first half of its window, warning to green over the
   second, so the middle of a recovery reads as amber rather than as mud. */
const bodyBack = r => r ? Math.max(0, Math.min(1, 1 - r.left / r.win)) : 1;
const bodyMix = g => g < 0.5
  ? 'color-mix(in oklab, var(--warn) ' + Math.round(g * 200) + '%, var(--danger))'
  : 'color-mix(in oklab, var(--success) ' + Math.round((g - 0.5) * 200) + '%, var(--warn))';
const bodyColour = r => bodyMix(bodyBack(r));
/* an untrained muscle is ready, so it is green at the floor, never grey:
   the body after days off reads all go, not empty (Tom, 2026-11-16: "this
   is meant to motivate me to train more often, not guilt me") */
const bodyBright = (n, max) => (0.4 + 0.6 * (max ? n / max : 0)).toFixed(2);
/* Wider collarbones, Tom, 2026-10-18: "widen the clavicles". Every point
   outside the neck moves out BODY_CLAV units (about 3.3 cm a side, so the
   shoulders go from about 35 to 41 cm across), the whole move at the
   shoulder and none by the waist, so the chest and lats broaden and the
   hips and legs stay. An arm moves out whole. Done here rather than in
   the drawings, so the number is one edit. */
const BODY_CLAV = 3;
const bodyWideCache = {};
function bodyWide(d, arm) {
  const k = (arm ? 'a' : 'b') + d;
  if (bodyWideCache[k]) return bodyWideCache[k];
  return (bodyWideCache[k] = d.replace(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g, (m, x, y) => {
    x = +x; y = +y;
    let f = 1;
    if (!arm) {
      const s = Math.max(0, Math.min(1, (94 - x) / 10));
      const u = Math.max(0, Math.min(1, (y - 66) / 38));
      f = y < 57 ? 0 : s * (1 - u * u * (3 - 2 * u));
    }
    return (Math.round((x - BODY_CLAV * f) * 100) / 100) + ',' + y;
  }));
}
const bodyWideList = (l, arm) => l.map(m => [m[0], bodyWide(m[1], arm)]);
/* The side view, Tom, 2026-10-18: "Body heatmap should have a side view".
   Standing, facing left, the arm hanging, on the same 156.2-unit man as the
   front and back, so a muscle is the same size in all three. It stands in
   every pose: it is there for what only the side shows (the side of the
   shoulder, the glutes and the calves in profile), not to repeat the pose.
   Not mirrored. The body first, then the arm over it. */
const BODY_SIDE = {
  box: '82.5 37.5 31.5 161',
  skin: 'M100.5,40 C105,40 108.5,43.5 108.5,48.5 C108.5,52 107,54.5 105.5,56 C104.8,57.5 104.5,59.5 105,61 ' +
    'C106.5,62.3 108.8,63.5 110,65.5 C111.3,68 111.6,72 111.2,76 C110.8,82 109.6,88 108.4,93 C107.6,96.5 107.4,99 107.8,102 ' +
    'C108.4,106 111.6,111 112.3,117 C112.8,122 112,127 110,130.5 C109.2,131.5 108.8,132.5 108.9,134 C109,139 107.6,145 106,150 ' +
    'C105.5,151.5 105.3,152.5 105.6,154 C107.8,157 109,161 108.8,165 C108.6,170 106.2,176 104.4,181 C103.6,184 103.4,187 103.6,190 ' +
    'C103.8,192 105,193.5 104.6,195.2 C104.4,196 103.8,196.2 103,196.2 L85,196.2 C84,196.2 83.6,195.2 84.4,194.6 ' +
    'C87,193.4 91.5,191.5 94.5,189 C95.6,188 96,186.5 95.9,185 C95.9,178 96.4,168 95.6,159 C95.4,156.5 95.8,155 95.4,153.4 ' +
    'C95,151.5 94.2,150 93.4,148.5 C91,143 89.8,136 89.9,130 C90,125 90.8,121 92,118.5 C91.4,116 90.6,113 90.4,110 ' +
    'C90,106 89.8,101 89.9,97 C90,92 90.3,88 90.8,85.5 C90,84.6 88.8,83.6 88,82 C87.3,79.5 87.2,75.5 88,72.5 ' +
    'C88.8,69.5 91,67 93.5,65.3 C94.6,64.5 95.2,62.5 95.4,60.5 C95.5,59 95.3,58 94.6,57.4 C93.8,57 92.8,57 92.4,56.4 ' +
    'C91.9,55.8 92.1,54.6 92.4,54.2 C91.7,53.6 91.9,52.6 91.4,52.1 C90.8,51.6 89.5,51.2 89.7,50.4 C90,49.6 91,48.2 91.2,46.8 ' +
    'C91.3,45.6 91,44.8 91.3,44 C91.8,41.5 95.5,40 100.5,40 Z',
  body: [
    ['traps', 'M105.4,57 C104.8,58.6 104.7,60 105,61 C106.5,62.3 108.8,63.5 110,65.5 C110.4,66.2 110.6,66.8 110.7,67.5 ' +
      'C109.4,67.4 108,67.1 106.8,66.6 C106,64.6 104.4,62.8 102.8,62 C103.6,60.4 104.4,58.6 105.4,57 Z'],
    ['chest', 'M93.5,65.3 C94.2,65.5 94.8,65.7 95.2,66 C94.8,68.5 95.2,72 95.9,74.6 C95.6,76 95.4,77.6 95.5,80 ' +
      'C95.5,82.2 95.6,84.4 95.7,86.6 C93.6,86.8 91.8,86.4 90.8,85.5 C90.3,85 89,83.8 88,82 C87.3,79.5 87.2,75.5 88,72.5 ' +
      'C88.8,69.5 91,67 93.5,65.3 Z'],
    ['lats', 'M110.7,67.5 C111.4,70.5 111.5,73.5 111.2,76 C110.8,82 109.6,88 108.4,93 C107.9,95 107.6,96.8 107.5,98.5 ' +
      'C106.4,97.2 105.4,95.6 104.6,94 C105,92 105.4,90 105.7,88.4 C106.6,84 106.9,79 106.7,75.5 C107.2,72.5 107.2,69.2 ' +
      '106.8,66.6 C108,67.1 109.4,67.4 110.7,67.5 Z'],
    ['lowback', 'M107.5,98.5 C107.4,100 107.5,101 107.8,102 C108.1,104 108.6,106 109,107.6 C107.4,108.6 105.6,109.2 104,109.4 ' +
      'C104,104.5 104.2,99 104.6,94 C105.4,95.6 106.4,97.2 107.5,98.5 Z'],
    ['core', 'M90.8,85.5 C91.8,86.4 93.6,86.8 95.7,86.6 C95.9,90 96.6,93 96.9,95.5 C97.3,99 98.2,105 98.8,110.6 ' +
      'C98.9,112 99,114 99,115.5 C96.6,114.8 93,113.4 90.6,111.6 C90.4,110.9 90.4,110.4 90.4,110 C90,106 89.8,101 89.9,97 ' +
      'C90,92 90.3,88 90.8,85.5 Z'],
    ['glutes', 'M108.6,105.5 C109.8,108 111.6,111.5 112.3,117 C112.8,122 112,127 110,130.5 C109.2,131.5 108.8,132.5 108.9,134 ' +
      'C106.6,133.2 104.4,131.6 102.8,129.4 C102.6,124.5 103.2,118 103.9,113 C104,111.6 104,110.4 104,109.4 ' +
      'C105.6,109.2 107.2,108.4 108.6,105.5 Z'],
    ['quads', 'M92,118.5 C94.5,118.2 97.2,117.6 99,117 C100.2,122 100.6,130 100.4,137 C100.2,142 99.2,147 97.8,150.6 ' +
      'C96.6,150 95,149.4 93.4,148.5 C91,143 89.8,136 89.9,130 C90,125 90.8,121 92,118.5 Z'],
    ['hams', 'M102.8,129.8 C104.6,131.8 106.6,133.2 108.9,134 C109,139 107.6,145 106,150 C104.6,151 102.8,151.4 101,151.2 ' +
      'C101.6,146 101.8,140 101.6,134.5 C101.8,132.8 102.2,131.2 102.8,129.8 Z'],
    ['calves', 'M105.6,154 C107.8,157 109,161 108.8,165 C108.6,170 106.2,176 104.4,181 C103,179 101.8,174 101.4,168 ' +
      'C101.2,163 101.6,158 102.6,154.6 C103.6,154.6 104.6,154.4 105.6,154 Z'],
  ],
  lines: 'M101.2,48.6 C102.6,48.4 103.4,49.6 103.2,51.2 C103,52.6 102,53.4 101.4,53.2 M93.6,148.8 C94.6,150.2 95.2,152 95.2,153.6 ' +
    'M98,158 C98.4,168 98.4,178 98.2,186 M100.6,121 C101.2,130 101,140 99.8,150',
  arm: 'M95.2,66 C96.2,63.3 98.2,62 100.6,62 C103.4,62 105.8,63.6 106.6,66.4 C107.3,69 107.2,72.5 106.6,75.5 ' +
    'C106.8,79 106.6,84 105.6,88.5 C105.2,90.5 105,92.2 104.6,93.5 C104.4,98 103.8,104 103.2,110.5 C103.4,113.5 103.6,117 103.1,120 ' +
    'C102.8,122 101.8,123.2 100.7,123.2 C99.4,123.2 98.9,121.8 99,120 C99.1,117 99.1,113.5 98.8,110.8 C98.2,105 97.2,99 96.9,95.5 ' +
    'C96.7,93.5 97,92 97.2,91 C96.4,88 95.6,84 95.5,80 C95.4,77 95.6,75.5 95.9,74.6 C95.2,72 94.8,68.5 95.2,66 Z',
  arms: [
    ['delts', 'M95.2,66 C96.2,63.3 98.2,62 100.6,62 C103.4,62 105.8,63.6 106.6,66.4 C107.3,69 107.2,72.5 106.6,75.5 ' +
      'C104.6,76.6 102.4,78.8 100.8,80 C99.4,78.4 97.4,76 95.9,74.6 C95.2,72 94.8,68.5 95.2,66 Z'],
    ['biceps', 'M95.9,75.2 C97.6,76.8 99.4,78.8 100.6,80.6 C101,83.5 100.8,86.5 100.2,89.8 C99.2,90.8 98.2,91.2 97.2,91 ' +
      'C96.4,88 95.6,84 95.5,80 C95.4,77.6 95.6,76 95.9,75.2 Z'],
    ['triceps', 'M106.4,76.2 C106.8,79 106.6,84 105.6,88.5 C105.2,90.5 105,92.2 104.6,93.5 C103.2,93.2 102,92.4 101,91.2 ' +
      'C101.6,87.5 101.6,84 101.3,80.8 C103.2,79.6 105,78 106.4,76.2 Z'],
    ['forearms', 'M97.2,92 C98.6,92.8 100.4,93.4 101.8,93.4 C102.8,93.6 103.8,93.8 104.5,94.2 C104.3,99 103.8,104.5 103.2,110.2 ' +
      'C101.7,110.8 100.2,110.8 98.8,110.4 C98.2,105 97.2,99 96.9,95.5 C96.8,94 97,92.8 97.2,92 Z'],
  ],
  armLines: 'M101,80.6 C101.2,84 101,87.5 100.6,90.8',
};
/* The three figures as data, each a list of groups in the order they are drawn:
   `k` skin (filled), fibre, edge or m (muscles), `mir` drawn again mirrored,
   and a muscle's part, how far back it is (`g` 0 just hit to 1 ready), its
   brightness and its words. bodySvg makes the page's drawing of it and
   Main Menu.exe strokes the same paths. */
function bodyFig(v, rec, pose) {
  const key = BODY_POSES[pose] ? pose : 'stand', P = BODY_POSES[key];
  const bx = P.box.split(' ').map(Number), S = BODY_SIDE;
  const box = (bx[0] - BODY_CLAV) + ' ' + bx[1] + ' ' + (bx[2] + 2 * BODY_CLAV) + ' ' + bx[3];
  const max = Math.max(0, ...Object.keys(v).map(k => v[k]));
  const one = (k, d, mir) => ({ k: k, mir: mir ? 1 : 0, l: [{ d: d }] });
  const muscles = (l, mir) => ({ k: 'm', mir: mir ? 1 : 0, l: l.map(m => {
    const n = v[m[0]] || 0, r = rec && rec[m[0]];
    return { d: m[1], part: m[0], g: bodyBack(r), o: bodyBright(n, max),
      tip: BODY_NAMES[m[0]] + ' · ' + (Math.round(n * 2) / 2) + ' sets' + (r ? ' · ' + Math.ceil(r.left) + 'h to recover' : ' · ready') };
  }) });
  const skin = bodyWide(BODY_SKIN);
  const panel = (list, lines, arm, armLines) => ({ box: box, wide: bx[2] + 2 * BODY_CLAV, g: [
    one('skin', skin + ' L100.6,122.7 L100.6,40 Z', 1), muscles(bodyWideList(list), 1), one('fibre', bodyWide(lines), 1), one('edge', skin, 1),
    /* the arms over the body, so a shoulder sits in front of the chest and back in every pose */
    one('skin', bodyWide(P.skin, 1), 1), muscles(bodyWideList(arm, 1), 1), one('fibre', bodyWide(armLines, 1), 1), one('edge', bodyWide(P.line, 1), 1)] });
  return { pose: key, panels: [panel(BODY_FRONT, BODY_LINES_FRONT, P.front, P.lines[0]),
    { box: S.box, wide: +S.box.split(' ')[2], side: 1, g: [one('skin', S.skin), muscles(S.body), one('fibre', S.lines), one('edge', S.skin),
      one('skin', S.arm), muscles(S.arms), one('fibre', S.armLines), one('edge', S.arm)] },
    panel(BODY_BACK, BODY_LINES_BACK, P.back, P.lines[1])] };
}
function bodySvg(v, rec, pose) {
  const F = bodyFig(v, rec, pose);
  const css = { skin: 'fill:var(--surface-3);stroke:none',
    edge: 'fill:none;stroke:var(--text-muted);stroke-opacity:.7;stroke-width:.55;stroke-linejoin:round',
    fibre: 'fill:none;stroke:var(--surface-1);stroke-opacity:.45;stroke-width:.35;stroke-linecap:round' };
  const path = (g, x) => g.k !== 'm' ? '<path d="' + x.d + '" style="' + css[g.k] + '"/>'
    : '<path d="' + x.d + '" style="fill:' + bodyMix(x.g) + ';fill-opacity:' + x.o + ';stroke:var(--surface-1);stroke-opacity:.85;stroke-width:.5"><title>' + x.tip + '</title></path>';
  const mir = s => s + '<g transform="matrix(-1,0,0,1,200,0)">' + s + '</g>';
  return '<div class="bh-pair bh-p-' + F.pose + '">' + F.panels.map(p =>
    '<svg ' + (p.side ? 'class="bh-sv" ' : '') + 'viewBox="' + p.box + '" preserveAspectRatio="xMidYMid meet" style="--bw:' + p.wide + '">' +
      p.g.map(g => { const s = g.l.map(x => path(g, x)).join(''); return g.mir ? mir(s) : s; }).join('') + '</svg>').join('') + '</div>';
}
/* What the BODY HEATMAP card says beside the figure, in both windows. `off` in
   the card's settings leaves a part out, as everywhere. */
function bodyCard(cfg) {
  const days = (cfg && cfg.days) || 7, to = Day.today(), heat = bodyHeat(Day.shift(to, -(days - 1)), to);
  const regs = Object.keys(BODY_NAMES).filter(k => heat.v[k] > 0).sort((a, b) => heat.v[b] - heat.v[a]);
  const none = !regs.length && !heat.off.length, rec = none ? {} : bodyRecovery(Date.now());
  const fmt = n => (Math.round(n * 2) / 2).toString(), most = Math.max(0, ...regs.map(k => heat.v[k])), on = id => Cards.partOn(cfg, id);
  return { none: none ? 'Every muscle is ready to train' : '', heat: heat.v, rec: rec, fig: none || on('fig') ? 1 : 0,
    /* the muscles at 0 sets, one line at the top of the list, so a short
       card that leaves rows off still shows them (Tom, 2026-11-16: "show
       sets done always so that I can see if I did 0 sets") */
    zero: on('list') ? Object.keys(BODY_NAMES).filter(k => !(heat.v[k] > 0)).map(k => BODY_NAMES[k]) : [],
    rows: on('list') ? regs.map(k => ({ name: BODY_NAMES[k], n: fmt(heat.v[k]), g: bodyBack(rec[k]), o: bodyBright(heat.v[k], most),
      rec: rec[k] && on('rec') ? bodyHours(rec[k].left) : '', say: rec[k] && on('rec') ? Math.ceil(rec[k].left) + ' of its ' + rec[k].win + ' hours to recover: ' + rec[k].why : '' })) : [],
    list: on('list') ? 1 : 0, off: on('off') && heat.off.length ? 'Not on the body: ' + heat.off.map(o => o.name + ' ' + fmt(o.n)).join(', ') : '' };
}

g.Body = { BODY_NAMES, BODY_POSES, bodyParts, bodyShare, bodyHeat, bodyRecovery, bodyHours, bodyColour, bodyMix, bodyBack, bodyBright, bodyFig, bodySvg, bodyCard };
})(typeof window !== 'undefined' ? window : this);
