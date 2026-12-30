/* ELEMENT's sums: what to weigh out today, from the day's food and training,
   and what STATUS is told once a dose has gone down.

   Moved out of mix/index.html on 2026-12-30, unchanged. ELEMENT, HOME's
   ELEMENT DOSES and DRINKS cards and the native Main Menu all ask this file.
   Until then the only way to have today's plan was to run ELEMENT, so HOME
   kept it open in a frame nobody could see. No drawing in here and no
   document: it runs in a page and in a C# program alike.

   Needs records.js and day.js. */
(function (g) {
'use strict';
if (g.ElementPlan) return;

const Rec = g.Rec || (typeof window !== 'undefined' && window.Rec), Day = g.Day;
const S = {
  get(k, d) { const v = Rec.setting('mix', k); return v == null ? d : v; },
  set(k, v) { Rec.setting('mix', k, v); },
};
const num = (s, d) => { const v = parseFloat(String(s).replace(/,/g, '')); return isFinite(v) ? v : d; };
const r1 = v => (Math.round(v * 10) / 10).toLocaleString('en-US');
const clamp0 = v => Math.max(0, v);

/* ══════════════ THE FOOD TABLE ══════════════
   Per 100 g as eaten. Thirteen of these came over from protocol.html
   unchanged. Four are new and marked `usda`, because they were typed from
   USDA FoodData Central rather than carried over, and nothing here has been
   checked against a live lookup - so the app says which ones they are rather
   than quietly mixing them in with the rest.

   zn zinc mg · mg magnesium mg · k potassium mg · na sodium mg · ca calcium mg
   cu copper mg · ch choline mg · va preformed vitamin A mcg                  */
const F = {
  chkOn:     { nm: 'Chicken, skin on',   kcal: 165.8, p: 17.6, c: 0,    f: 10.6, zn: 1.6, mg: 25,  k: 230, na: 80,   ca: 12,   cu: .08, ch: 70,  va: 15 },
  chkOff:    { nm: 'Chicken, skinless',  kcal: 112,   p: 19.4, c: 0,    f: 3.9,  zn: 1.8, mg: 27,  k: 250, na: 85,   ca: 12,   cu: .08, ch: 75,  va: 8 },
  liver:     { nm: 'Beef liver',         kcal: 135,   p: 20.4, c: 3.9,  f: 3.6,  zn: 4.0, mg: 18,  k: 313, na: 69,   ca: 5,    cu: 9.8, ch: 330, va: 4970 },
  giz:       { nm: 'Gizzard',            kcal: 94,    p: 17.7, c: 0,    f: 2.1,  zn: 2.7, mg: 15,  k: 179, na: 69,   ca: 11,   cu: .1,  ch: 80,  va: 0 },
  pot:       { nm: 'Potato',             kcal: 87,    p: 2.0,  c: 20.1, f: .1,   zn: .3,  mg: 23,  k: 379, na: 5,    ca: 8,    cu: .19, ch: 13,  va: 0 },
  rice:      { nm: 'Rice',               kcal: 130,   p: 2.7,  c: 28,   f: .3,   zn: .5,  mg: 12,  k: 35,  na: 1,    ca: 10,   cu: .07, ch: 2,   va: 0 },
  dilis:     { nm: 'Dilis',              kcal: 210,   p: 45,   c: 0,    f: 4,    zn: 3.0, mg: 100, k: 400, na: 3500, ca: 2300, cu: .5,  ch: 100, va: 15 },
  sard:      { nm: 'Sardines',           kcal: 208,   p: 24.6, c: 0,    f: 11.5, zn: 1.3, mg: 39,  k: 397, na: 505,  ca: 382,  cu: .19, ch: 75,  va: 32 },
  pechay:    { nm: 'Pechay',             kcal: 12,    p: 1.6,  c: 1.8,  f: .2,   zn: .2,  mg: 11,  k: 250, na: 34,   ca: 105,  cu: .02, ch: 6,   va: 0 },
  saluyot:   { nm: 'Saluyot',            kcal: 34,    p: 4.6,  c: 5.8,  f: .25,  zn: .8,  mg: 64,  k: 559, na: 8,    ca: 184,  cu: .26, ch: 8,   va: 0 },
  malunggay: { nm: 'Malunggay',          kcal: 64,    p: 9.4,  c: 8.3,  f: 1.4,  zn: .6,  mg: 147, k: 337, na: 9,    ca: 185,  cu: .1,  ch: 10,  va: 0 },
  kangkong:  { nm: 'Kangkong',           kcal: 19,    p: 2.6,  c: 3.1,  f: .2,   zn: .2,  mg: 71,  k: 312, na: 113,  ca: 77,   cu: .2,  ch: 6,   va: 0 },
  kalabasa:  { nm: 'Kalabasa',           kcal: 26,    p: 1.0,  c: 6.5,  f: .1,   zn: .3,  mg: 12,  k: 340, na: 1,    ca: 21,   cu: .13, ch: 8,   va: 0 },
  brocc:     { nm: 'Broccoli',           kcal: 34,    p: 2.8,  c: 6.6,  f: .4,   zn: .41, mg: 21,  k: 316, na: 33,   ca: 47,   cu: .049, ch: 18.7, va: 0, usda: 1 },
  carrot:    { nm: 'Carrot',             kcal: 41,    p: .9,   c: 9.6,  f: .2,   zn: .24, mg: 12,  k: 320, na: 69,   ca: 33,   cu: .045, ch: 8.8,  va: 0, usda: 1 },
  egg:       { nm: 'Egg, whole',         kcal: 143,   p: 12.6, c: .7,   f: 9.5,  zn: 1.29, mg: 12, k: 138, na: 142,  ca: 56,   cu: .072, ch: 293.8, va: 160, usda: 1 },
  banana:    { nm: 'Banana',             kcal: 89,    p: 1.1,  c: 22.8, f: .3,   zn: .15, mg: 27,  k: 358, na: 1,    ca: 5,    cu: .078, ch: 9.8,  va: 0, usda: 1 },
};
const NUTS = ['kcal', 'p', 'c', 'f', 'zn', 'mg', 'k', 'na', 'ca', 'cu', 'ch', 'va'];

/* Reading a logged meal's NAME back into the table. STATUS keeps sodium,
   potassium and calcium on the meal itself, so this is only ever asked for
   the five it does not keep: zinc, magnesium, copper, choline, vitamin A.
   Order matters - liver before chicken, skinless before chicken. */
const MATCH = [
  [/liver|atay/i, 'liver'],
  [/gizzard|balunbalunan/i, 'giz'],
  [/dilis|anchov/i, 'dilis'],
  [/sardin/i, 'sard'],
  [/pechay|bok\s*choy/i, 'pechay'],
  [/saluyot|jute/i, 'saluyot'],
  [/malunggay|moringa/i, 'malunggay'],
  [/kangkong|water\s*spinach/i, 'kangkong'],
  [/kalabasa|squash|pumpkin/i, 'kalabasa'],
  [/broccoli|brocolli/i, 'brocc'],
  [/carrot/i, 'carrot'],
  [/banana|saging/i, 'banana'],
  [/egg|itlog/i, 'egg'],
  [/potato|patatas/i, 'pot'],
  [/rice|kanin/i, 'rice'],
  [/skinless.*chicken|chicken.*skinless/i, 'chkOff'],
  [/chicken|manok/i, 'chkOn'],
];
const matchFood = name => { for (const [re, k] of MATCH) if (re.test(name || '')) return k; return null; };

/* ══════════════ INPUTS ══════════════
   One table, so a default lives in exactly one place and the settings row,
   the reset and the reader all read the same number. */
const IN = [
  ['sess',   120,  'Session minutes'],
  ['bike',   40,   'Biking minutes, round trip'],
  ['walk',   0,    'Walking minutes'],
  ['rLift',  .5,   'Lifting sweat, L per hour'],
  ['rBike',  1.0,  'Biking sweat, L per hour'],
  ['rWalk',  .3,   'Walking sweat, L per hour'],
  ['sweatNa', 830, 'Sweat sodium, mg per L'],
  ['repl',   75,   'Sweat replacement, %'],
  ['preNa',  1000, 'Pre-workout sodium, mg'],
  ['sweatK', 200,  'Sweat potassium, mg per L'],
  ['kRatio', 1.7,  'Potassium per sodium, mg:mg'],
  ['kFloor', 4700, 'Potassium floor, mg'],
  ['mgKg',   6,    'Magnesium per kg bodyweight, mg'],
  ['znT',    36,   'Zinc total target, mg'],
  ['pctNa',  39.3, 'Table salt, % sodium'],
  ['pctK',   36.2, 'Potassium citrate, % potassium'],
  ['pctZn',  28,   'Zinc glycinate, % zinc'],
  ['pctMg',  11,   'Magnesium glycinate, % magnesium'],
  ['capK',   5.0,  'Potassium citrate max per day, g'],
  ['capK1',  1000, 'Potassium single dose cap, mg'],
  ['capZn1', 20,   'Zinc single-dose cap, mg'],
  ['capZnT', 40,   'Zinc total ceiling, mg'],
  ['capMg',  350,  'Magnesium supplement cap, mg'],
  ['win',    21,   'Micro window, days'],
  ['pitch',  2,    'Number of day pitchers'],
  ['trainAt', '17:00', 'Training starts'],
  ['preLead', 60,  'Pre-workout, minutes before'],
  ['prePitch', 2,  'Pre-workout drink is day pitcher'],
  ['bed',   '22:30', 'Bedtime'],
  ['saltCut', '18:00', 'No salt on food after'],
  ['litres', 1.0,  'Litres per pitcher'],
  ['splitK', 50,   'Potassium, % in day pitchers'],
  ['splitMg', 50,  'Magnesium, % with meal'],
  ['bw',     null, 'Bodyweight'],
  ['yield',  72,   'Bone yield, edible %'],
  ['drip',   25,   'Fat lost to the pan, %'],
  ['skin',   'on', 'Chicken skin'],
];
const DEF = {}; IN.forEach(([k, v]) => { DEF[k] = v; });
const v = k => {
  const raw = S.get('in.' + k, null);
  const d = DEF[k];
  if (typeof d === 'string') return raw == null || raw === '' ? d : String(raw);
  return raw == null ? d : (num(raw, d) == null ? d : num(raw, d));
};
const setV = (k, val) => S.set('in.' + k, val);

/* the manual food block: everything protocol.html asked for, kept for the
   days STATUS has nothing in it, or for a food it has never heard of */
const MANUAL = ['chk', 'liver', 'giz', 'pot', 'rice', 'kalabasa', 'pechay', 'saluyot',
  'malunggay', 'kangkong', 'dilis', 'sard', 'brocc', 'carrot', 'egg', 'banana'];
const mv = k => num(S.get('man.' + k, 0), 0) || 0;

/* ══════════════ WHAT THE DAY GAVE YOU ══════════════ */
const today = () => Day.today();
const mealsOn = d => Rec.all('meal', { date: d }).map(r => Object.assign({ key: r.key }, r.payload));

/* The salt and citrate this app logs back into STATUS. Deterministic keys, so
   logging twice in one day updates one row rather than stacking two, and so
   the sodium base can find them again and take them out. */
const MIX_MEAL = { salt: 'mix-salt', cit: 'mix-cit' };
const isMixMeal = key => key === MIX_MEAL.salt || key === MIX_MEAL.cit;

/* ── one meal's micros ──
   From the food itself when the food carries them, which since 2026-09-22
   is any food FOODDÉX looked up in the USDA. The meal's `mult` is how many
   of the food's own servings it was, so the food's figures times that is
   the meal. Only when the food does not have a figure does the name table
   answer, and only when that fails too does the meal count as unread. */
const MICRO = ['zn', 'mg', 'cu', 'ch', 'va'];
function mealMicros(m) {
  const out = { zn: 0, mg: 0, cu: 0, ch: 0, va: 0, liver: 0, read: 0, from: '' };
  const fd = m.fid ? (Rec.get('food', null, m.fid) || null) : null;
  const mult = num(m.mult, null);
  const key = matchFood(m.name);
  const grams = (m.unit === 'g' || m.unit === 'ml') ? (num(m.amt, 0) || 0) : 0;
  MICRO.forEach(n => {
    const fv = fd && fd.base ? num(fd.base[n], null) : null;
    if (fv != null && mult > 0) { out[n] = fv * mult; out.read = 1; out.from = 'food'; return; }
    if (key && grams > 0) { out[n] = F[key][n] * grams / 100; out.read = 1; if (!out.from) out.from = 'table'; }
  });
  if (key === 'liver' && grams > 0) out.liver = grams;
  return out;
}

/* Today's food, from STATUS plus anything typed in by hand. Sodium, potassium
   and calcium come off the meal rows themselves. The other five are worked out
   from the food table by name, and any meal that could not be named or was not
   logged in grams is handed back so the screen can say so. */
function fromStore(d) {
  const t = {}; NUTS.forEach(n => { t[n] = 0; });
  const unnamed = [], mixed = [];
  mealsOn(d).forEach(m => {
    if (isMixMeal(m.key)) { mixed.push(m); return; }      /* our own doses are not food */
    t.na += num(m.na, 0) || 0;
    t.k  += num(m.k, 0) || 0;
    t.ca += num(m.ca, 0) || 0;
    t.kcal += num(m.kcal, 0) || 0;
    t.p += num(m.p, 0) || 0; t.c += num(m.c, 0) || 0; t.f += num(m.f, 0) || 0;
    const mm = mealMicros(m);
    if (mm.read) MICRO.forEach(n => { t[n] += mm[n]; });
    else unnamed.push(m.name + ((m.unit === 'g' || m.unit === 'ml') ? '' : ' (not logged in grams)'));
  });
  return { t: t, unnamed: unnamed, mixed: mixed, n: mealsOn(d).length - mixed.length };
}

function fromManual() {
  const t = {}; NUTS.forEach(n => { t[n] = 0; });
  const add = (food, grams) => { if (grams > 0) NUTS.forEach(n => { t[n] += (food[n] || 0) * grams / 100; }); };
  MANUAL.forEach(k => {
    if (k === 'chk') {
      const edible = mv('chk') * v('yield') / 100;
      const src = v('skin') === 'on' ? F.chkOn : F.chkOff;
      const cf = Object.assign({}, src);
      cf.f = cf.f * (1 - v('drip') / 100);
      cf.kcal = cf.p * 4 + cf.c * 4 + cf.f * 9;
      add(cf, edible);
    } else add(F[k], mv(k));
  });
  return t;
}

/* ── the sodium base ──
   Seven WHOLE days, yesterday backwards. Today is half-eaten and would drag
   the average down every morning. Only days with food logged count, so a
   week away does not read as a week of zero sodium. */
function sodiumBase() {
  const out = [];
  for (let i = 1; i <= 7; i++) {
    const d = Day.shift(today(), -i);
    const ms = mealsOn(d);
    const real = ms.filter(m => !isMixMeal(m.key));
    if (!real.length) continue;
    out.push({ d: d, na: real.reduce((a, m) => a + (num(m.na, 0) || 0), 0) });
  }
  if (out.length < 3) {
    const f = fromStore(today()).t.na + fromManual().na;
    return { base: f, days: out.length, settled: false };
  }
  return { base: out.reduce((a, x) => a + x.na, 0) / out.length, days: out.length, settled: true };
}

/* Bodyweight in kg. STATUS keeps weight in whatever unit the field says, and
   the field ships in pounds. Typing a number here overrides it. */
function bodyKg() {
  const typed = v('bw');
  const f = Rec.get('field', null, 'weight') || {};
  const unit = (f.unit || 'lb').toLowerCase();
  if (typed != null) return unit === 'kg' ? typed : typed / 2.20462;
  for (let i = 0; i <= 30; i++) {
    const r = Rec.get('ev', Day.shift(today(), -i), 'weight');
    const e = r && r.e ? r.e.filter(x => +x.v > 0) : [];      /* 0 is no weigh-in */
    if (e.length) {
      const last = e[e.length - 1].v;
      return unit === 'kg' ? last : last / 2.20462;
    }
  }
  return null;
}
const trainedToday = () => {
  const o = S.get('in.trained', null);
  if (o != null) return !!o;
  return !!Rec.get('session', today(), '') || Rec.all('set', { date: today() }).length > 0 || !!blockTrain();
};
const sessionMin = () => {
  const o = S.get('in.sess', null);
  if (o != null) return num(o, DEF.sess);
  const s = Rec.get('session', today(), '');
  /* TRAIN writes start and end as ISO strings, so they are read as dates:
     subtracting the strings gave NaN, and NaN ran into every sodium figure
     on a day TRAIN had a finished session (found 2026-10-05). */
  if (s && s.start && s.end) {
    const m = Math.round((new Date(s.end) - new Date(s.start)) / 60000);
    if (isFinite(m) && m > 0) return m;
  }
  const b = blockTrain();
  if (b && b.dur > 0) return b.dur;
  return DEF.sess;
};

/* ══════════════ THE STORED MICROS ══════════════

   Tom, 2026-09-20: a kilo of beef liver over three weeks.

   Preformed vitamin A and copper are not spent the way sodium is. They are
   stored, mostly in the liver, so what matters is the average over weeks and
   not what any one day looked like. Measuring them against a daily ceiling
   makes the gauge say two things and neither is true: on a liver day it reads
   five times over, and on the other twenty days it reads almost nothing. One
   of those is a red line nobody should act on and the other is a green line
   that has not been earned.

   A kilo of liver over 21 days is the case. That is 49,700 mcg of vitamin A,
   which is 2,367 a day, under the 3,000 ceiling. Read one day at a time, the
   day he ate 330 g of it reads 16,400 and the gauge screams. Same food, same
   three weeks, opposite answers - so the window is the honest unit and the
   day is not.

   The window is his, default 21 days, because that is the rhythm he actually
   eats it on. Calcium and choline stay on the day, because those are spent
   daily and a three-week average would hide a week of missing both.

   One limit, said on the screen rather than hidden: the window reads STATUS's
   meals only. Anything typed into "Food not in STATUS" counts for today and
   cannot count for a day that has gone.                                     */
function windowRead() {
  const days = Math.max(1, Math.round(v('win')));
  const t = { zn: 0, mg: 0, cu: 0, ch: 0, va: 0, ca: 0 };
  let liver = 0, seen = 0;
  for (let i = 0; i < days; i++) {
    const d = Day.shift(today(), -i);
    const ms = mealsOn(d).filter(m => !isMixMeal(m.key));
    if (ms.length) seen++;
    ms.forEach(m => {
      t.ca += num(m.ca, 0) || 0;
      const mm = mealMicros(m);
      MICRO.forEach(n => { t[n] += mm[n]; });
      liver += mm.liver;
    });
  }
  /* today's typed-in food is one day inside the window, counted once */
  const man = fromManual();
  ['zn', 'mg', 'cu', 'ch', 'va', 'ca'].forEach(n => { t[n] += man[n]; });
  liver += mv('liver');
  const per = {}; Object.keys(t).forEach(n => { per[n] = t[n] / days; });
  return { days: days, per: per, liver: liver, seen: seen };
}

/* ══════════════ CLOCKS ══════════════ */
const hm = t => { const m = /^(\d{1,2}):(\d{2})/.exec(String(t || '')); return m ? (+m[1]) * 60 + (+m[2]) : null; };
const clock = mins => {
  if (mins == null) return '';
  mins = ((Math.round(mins) % 1440) + 1440) % 1440;
  const h = Math.floor(mins / 60), m = mins % 60;
  return ((h + 11) % 12 + 1) + ':' + String(m).padStart(2, '0') + (h < 12 ? ' AM' : ' PM');
};
const nowMins = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
/* When training starts: TRAIN's own clock if a session is running today,
   otherwise the time he set. A TRAIN session is a fact; the setting is a
   plan, so the fact wins. */
function trainStart() {
  const s = Rec.get('session', today(), '');
  if (s && s.start) { const d = new Date(s.start); return { m: d.getHours() * 60 + d.getMinutes(), from: 'TRAIN' }; }
  const b = blockTrain();
  if (b) return { m: b.s, from: 'BLOCK', name: b.name };
  return { m: hm(v('trainAt')), from: 'set' };
}
/* Tom, 2026-12-02: "I'd like it to read when my training block is from my
   block calendar." Today's published BLOCK plan, the timed block whose whole
   name is a training word. Whole name, so "Pre Training Nutrition" and
   "Post Training Steps" are not taken for the session itself. */
const TRAIN_NAMES = ['train', 'training', 'lift', 'lifting', 'workout', 'gym', 'gym session', 'training session'];
function blockTrain() {
  const p = g.Fit ? g.Fit.plan(today()) : Rec.get('plan', today(), 'routine');
  const bl = (p && p.blocks) || [];
  return bl.find(b => b && b.s != null && TRAIN_NAMES.indexOf(String(b.name || '').trim().toLowerCase()) > -1) || null;
}

/* ══════════════ HOW MUCH GETS IN ══════════════

   Tom picked this one, 2026-09-22: show what each zinc and magnesium dose
   actually delivers, not only what goes in the glass.

   Zinc is read straight off Tran and Miller's measured points, joined by
   straight lines, and flat past the last one. No curve is fitted here,
   because a fitted curve is a second claim on top of the study and these
   six points are the study. They measured zinc sulfate in water after a
   meal, which is close to the best case there is, so every number this
   gives is labelled "at best".

   Magnesium has no dose study of that quality for glycinate, so it gets the
   range from the literature, 20 to 25%, and says it is a range.           */
const ZN_CURVE = [[0, 0], [2.2, 1.6], [5.2, 3.5], [10.4, 7.4], [15.2, 9.5], [20.3, 11.0], [30.1, 11.2]];
function znAbs(mg) {
  if (!(mg > 0)) return 0;
  for (let i = 1; i < ZN_CURVE.length; i++) {
    const a = ZN_CURVE[i - 1], b = ZN_CURVE[i];
    if (mg <= b[0]) return a[1] + (b[1] - a[1]) * (mg - a[0]) / (b[0] - a[0]);
  }
  return ZN_CURVE[ZN_CURVE.length - 1][1];
}
const MG_ABS = [.20, .25];

/* ══════════════ THE MATHS ══════════════ */
function compute() {
  const store = fromStore(today());
  const man = fromManual();
  const food = {}; NUTS.forEach(n => { food[n] = store.t[n] + man[n]; });

  const base = sodiumBase();
  const trained = trainedToday();
  const sess = sessionMin();

  /* Sweat is sweat. The bike happens on rest days too, so its loss is
     replaced on rest days too; only the pre-workout floor waits for a
     session. Without this a rest day with a 40-minute round trip replaced
     nothing, which is 550 mg of sodium walked out of the door. */
  const sweatL = (trained ? sess / 60 * v('rLift') : 0)
    + v('bike') / 60 * v('rBike') + v('walk') / 60 * v('rWalk');
  const sweatNa = sweatL * v('sweatNa');
  const replace = sweatNa * v('repl') / 100;

  const naGoal = base.base + (trained ? Math.max(v('preNa'), replace) : replace);
  /* Potassium is measured against the sodium you HOLD, not the sodium you
     sweat out and put back. A litre of sweat costs about 200 mg of potassium
     and about 830 mg of sodium, so scaling potassium by the sweat-inflated
     sodium goal asks for roughly five times the potassium you actually lost,
     and the citrate cap binds every training day for no reason. */
  const kGoal = Math.max(v('kFloor'), base.base * v('kRatio') + sweatL * v('sweatK'));
  const kg = bodyKg();
  const mgGoal = kg == null ? null : kg * v('mgKg');
  const znGoal = v('znT');

  /* ---- sodium ---- */
  const naAdd = clamp0(naGoal - food.na);
  const preSalt = trained ? Math.min(v('preNa'), naAdd) : 0;
  const bottleSalt = trained ? clamp0(Math.min(naAdd - preSalt, replace - preSalt)) : 0;
  const foodSalt = clamp0(naAdd - preSalt - bottleSalt);

  /* ---- potassium ---- */
  const kRoom = v('capK') * v('pctK') * 10;              /* g × %  → mg of element */
  const kWant = clamp0(kGoal - food.k);
  const kSupp = Math.min(kWant, kRoom);
  const kShort = clamp0(kWant - kSupp);
  const kDay = kSupp * v('splitK') / 100;
  const kNight = kSupp - kDay;
  const pitchers = Math.max(0, Math.round(v('pitch')));

  /* ---- zinc ----
     The gap can be bigger than one dose is allowed to be. Rather than stop at
     the single-dose cap and quietly miss the target, the rest goes with the
     food: zinc on a full stomach is better tolerated than zinc fasted, and
     the total still stops at the ceiling. */
  const znRoom = clamp0(v('capZnT') - food.zn);
  const znWant = Math.min(clamp0(znGoal - food.zn), znRoom);
  const znNight = Math.min(v('capZn1'), znWant);
  const znMeal = clamp0(znWant - znNight);

  /* ---- magnesium ---- */
  const mgSupp = mgGoal == null ? 0 : Math.min(v('capMg'), clamp0(mgGoal - food.mg));
  const mgMeal = mgSupp * v('splitMg') / 100;
  const mgNight = mgSupp - mgMeal;

  const grams = (mg, pct) => mg / (pct / 100) / 1000;

  /* Every dose is one row in one list. The cards are a view over it, which is
     what makes dragging one from here to there a change of one word. */
  const doses = [];
  for (let i = 0; i < pitchers; i++) {
    doses.push({ id: 'k-p' + (i + 1), nut: 'k', name: 'Potassium citrate',
      mg: kDay / pitchers, g: grams(kDay / pitchers, v('pctK')), home: 'pitcher' + (i + 1) });
  }
  if (!pitchers && kDay > 0) {
    doses.push({ id: 'k-am', nut: 'k', name: 'Potassium citrate',
      mg: kDay, g: grams(kDay, v('pctK')), home: 'meal' });
  }
  doses.push({ id: 'k-night', nut: 'k', name: 'Potassium citrate', mg: kNight, g: grams(kNight, v('pctK')), home: 'night' });
  const prePitch = Math.round(v('prePitch'));
  const preHome = trained && prePitch >= 1 && prePitch <= pitchers ? 'pitcher' + prePitch : 'pre';
  doses.push({ id: 'salt-pre', nut: 'na', name: 'Table salt', mg: preSalt, g: grams(preSalt, v('pctNa')), home: preHome });
  doses.push({ id: 'salt-bottle', nut: 'na', name: 'Table salt', mg: bottleSalt, g: grams(bottleSalt, v('pctNa')), home: 'bottle' });
  doses.push({ id: 'salt-food', nut: 'na', name: 'Salt on food', mg: foodSalt, g: grams(foodSalt, v('pctNa')), home: 'meal' });
  doses.push({ id: 'mg-meal', nut: 'mg', name: 'Magnesium glycinate', mg: mgMeal, g: grams(mgMeal, v('pctMg')), home: 'meal' });
  doses.push({ id: 'mg-night', nut: 'mg', name: 'Magnesium glycinate', mg: mgNight, g: grams(mgNight, v('pctMg')), home: 'night' });
  doses.push({ id: 'zn-meal', nut: 'zn', name: 'Zinc glycinate', mg: znMeal, g: grams(znMeal, v('pctZn')), home: 'meal' });
  doses.push({ id: 'zn-night', nut: 'zn', name: 'Zinc glycinate', mg: znNight, g: grams(znNight, v('pctZn')), home: 'night' });

  /* ── what has already gone down ──
     Tom, 2026-09-22: tick each drink as it is taken, instead of one LOG
     button that claimed the night drink before it was drunk.

     A ticked dose is a fact and keeps the number it had when it was
     ticked. What is still to take is worked out from what is left: the
     day's total for that mineral, minus what is already in you, shared
     across the untaken doses in the proportions they had. So logging more
     food at 3 PM shrinks the doses still to come, and never rewrites the
     one you drank at 9 AM. */
  const took = {};
  Rec.all('dose', { date: today() }).forEach(r => { took[r.key] = r.payload; });
  Object.keys(took).forEach(id => {
    if (!doses.some(d => d.id === id)) {
      const t = took[id];
      doses.push({ id: id, nut: t.nut, name: ({ na: 'Table salt', k: 'Potassium citrate', zn: 'Zinc glycinate', mg: 'Magnesium glycinate' })[t.nut] || id,
        mg: 0, g: 0, home: t.slot || 'meal' });
    }
  });
  ['na', 'k', 'zn', 'mg'].forEach(n => {
    const mine = doses.filter(d => d.nut === n);
    const total = mine.reduce((a, d) => a + d.mg, 0);
    const done = mine.filter(d => took[d.id]).reduce((a, d) => a + (num(took[d.id].mg, 0) || 0), 0);
    const rest = mine.filter(d => !took[d.id]);
    const was = rest.reduce((a, d) => a + d.mg, 0);
    const f = was > 0 ? clamp0(total - done) / was : 0;
    rest.forEach(d => { d.mg *= f; d.g *= f; });
    mine.filter(d => took[d.id]).forEach(d => {
      d.mg = num(took[d.id].mg, 0) || 0; d.g = num(took[d.id].g, 0) || 0; d.taken = 1; d.at = took[d.id].t;
    });
  });
  const supp = { na: 0, k: 0, zn: 0, mg: 0 };
  doses.forEach(d => { supp[d.nut] += d.mg; });
  const znPlan = znNight + znMeal;
  const ts = trainStart();

  return {
    store: store, food: food, base: base, trained: trained, sess: sess,
    sweatL: sweatL, sweatNa: sweatNa, replace: replace,
    naGoal: naGoal, kGoal: kGoal, mgGoal: mgGoal, znGoal: znGoal, kg: kg,
    naAdd: naAdd, kShort: kShort, kRoom: kRoom, pitchers: pitchers,
    doses: doses, supp: supp, znPlan: znPlan, znWant: znWant, tStart: ts.m, tFrom: ts.from, tName: ts.name,
    preHome: preHome,
  };
}

/* ══════════════ WHICH DRINKS EXIST TODAY ══════════════

   Tom, 2026-09-21: "Put toggles to disable certain drinks."

   A drink switched off does not make its dose disappear, because the dose
   is what his body is short of and the card is only furniture. It moves to
   the first drink that is on and is allowed to hold it, which for salt is
   never the night drink. Nothing is ever silently dropped. */
const offSet = () => S.get('off', {}) || {};
const slotOn = id => !offSet()[id];
function setSlotOn(id, on) {
  const o = Object.assign({}, offSet());
  if (on) delete o[id]; else o[id] = 1;
  S.set('off', o);
}

/* ══════════════ LAYOUT ══════════════
   Which card each dose sits in. Kept as a setting row rather than in
   localStorage, because a setting row is in the backup and reaches the
   laptop; localStorage is one browser on one machine and is silently
   emptied by iOS after a week of not visiting. */
const layout = () => S.get('layout', {}) || {};
const legal = (d, id) => !(d.nut === 'na' && id === 'night');
/* where a dose actually lands: where he dragged it, or its home, and then
   the first live drink that will take it if that one is switched off */
function slotOf(d, L, live) {
  const want = L[d.id] || d.home;
  if (!live) return want;
  const ids = live.map(x => x.id);
  if (ids.indexOf(want) > -1 && legal(d, want)) return want;
  const from = Math.max(0, ids.indexOf(want));
  for (let i = 0; i < ids.length; i++) {
    const id = ids[(from + i) % ids.length];
    if (legal(d, id)) return id;
  }
  return ids[0];
}
const ALL_SLOTS = c => {
  const s = [];
  const st = c.tStart, lead = Math.max(0, v('preLead'));
  const src = c.tFrom === 'TRAIN' ? 'from TRAIN' : c.tFrom === 'BLOCK' ? 'from BLOCK' : 'from your setting';
  const preSub = st == null ? lead + ' minutes before training'
    : 'about ' + clock(st - lead) + ', ' + (lead === 60 ? '1 hour' : lead + ' minutes') + ' before ' +
      (c.tFrom === 'BLOCK' ? 'your ' + clock(st) + ' ' + c.tName + ' block' : 'a ' + clock(st) + ' start') + ' ' + src;
  for (let i = 1; i <= c.pitchers; i++) {
    const pre = c.trained && c.preHome === 'pitcher' + i;
    s.push({ id: 'pitcher' + i, nm: 'DAY PITCHER ' + i + (pre ? ' · PRE-WORKOUT' : ''),
      sub: r1(v('litres')) + ' L' + (pre ? ' · ' + preSub : '') });
  }
  if (c.trained && c.preHome === 'pre') s.push({ id: 'pre', nm: 'PRE-WORKOUT', sub: preSub });
  if (c.trained) s.push({ id: 'bottle', nm: 'TRAINING BOTTLE',
    sub: st == null ? 'sipped through the session' : clock(st) + ' to ' + clock(st + c.sess) + ', through the session' });
  /* Tom, 2026-09-20: "I don't want it to assume any meals." It used to say
     WITH CHICKEN MEAL, which is a guess about what is on the plate, and a
     card that guesses wrong every time he eats something else is a card he
     has to translate before he can use it. It names the moment instead. */
  s.push({ id: 'meal', nm: 'WITH FOOD', sub: 'whichever meal you are eating · salt before ' + clock(hm(v('saltCut'))) });
  s.push({ id: 'night', nm: 'NIGHT DRINK', sub: 'at ' + clock(hm(v('bed'))) + ' · no sodium, ever' });
  return s;
};
/* the ones actually on. Never empty: with every drink switched off there is
   nowhere for a dose to go, so the last one standing cannot be switched off. */
const SLOTS = c => {
  const on = ALL_SLOTS(c).filter(x => slotOn(x.id));
  return on.length ? on : ALL_SLOTS(c).slice(-1);
};

/* ══════════════ THE PLAN ══════════════
   Each drink that is on, in order, with what goes in it. Whether a drink has
   gone down is not in here: that is the `dose` rows. */
function plan(c) {
  c = c || compute();
  const L = layout(), live = SLOTS(c);
  return { date: today(), drinks: live.map(s => ({
    id: s.id, nm: s.nm, sub: s.sub,
    /* the pre-workout salt is always listed on a training day, even at 0,
       so the home card has a sodium box to type into (Tom, 2026-12-02) */
    doses: c.doses.filter(d => slotOf(d, L, live) === s.id && (d.mg > 0.5 || (d.id === 'salt-pre' && c.trained)))
      .map(d => ({ id: d.id, name: d.name, g: +d.g.toFixed(3), nut: d.nut, mg: Math.round(d.mg) })),
  })).filter(x => x.doses.length) };
}

/* STATUS is told what has actually gone down, summed from the ticked rows,
   so unticking a drink takes it back out of STATUS too. */
function toStatus() {
  if (!S.get('writeBack', 1)) return;
  const d = today();
  const sum = { na: 0, k: 0, zn: 0, mg: 0 };
  Rec.all('dose', { date: d }).forEach(r => { const p2 = r.payload; if (p2 && sum[p2.nut] != null) sum[p2.nut] += num(p2.mg, 0) || 0; });

  /* zinc and magnesium: read, drop what we wrote before, append one entry */
  [['zinc', sum.zn], ['magnesium', sum.mg]].forEach(([fid, mg]) => {
    const r = Rec.get('ev', d, fid);
    const e = (r && r.e ? r.e : []).filter(x => x.src !== 'mix');
    if (mg > 0) e.push({ t: Date.now(), v: Math.round(mg), src: 'mix' });
    if (e.length) Rec.set('ev', d, fid, { e: e });
    else if (r) Rec.del('ev', d, fid);
  });

  /* salt and citrate as meals, so the sodium and potassium tiles are true */
  const meal = (key, name, na, k) => {
    if (!(na > 0 || k > 0)) { if (Rec.get('meal', d, key)) Rec.del('meal', d, key); return; }
    Rec.set('meal', d, key, {
      fid: null, name: name, serve: 'mixed by ELEMENT', unit: 'g', amt: 0, mult: 1,
      kcal: 0, p: 0, c: 0, f: 0, na: Math.round(na), k: Math.round(k), ca: 0, caff: 0,
      price: 0, t: Date.now(), src: 'mix',
    });
  };
  meal(MIX_MEAL.salt, 'Salt (ELEMENT)', sum.na, 0);
  meal(MIX_MEAL.cit, 'Potassium citrate (ELEMENT)', 0, sum.k);
}

g.ElementPlan = {
  num, clamp0, plan, toStatus,
  ALL_SLOTS, DEF, F, IN, MANUAL, MATCH, MG_ABS, MICRO, MIX_MEAL, NUTS, SLOTS, TRAIN_NAMES, ZN_CURVE, blockTrain, bodyKg, clock, compute, fromManual, fromStore, hm, isMixMeal, layout, legal, matchFood, mealMicros, mealsOn, mv, nowMins, offSet, sessionMin, setSlotOn, setV, slotOf, slotOn, sodiumBase, today, trainStart, trainedToday, v, windowRead, znAbs,
};
})(typeof window !== 'undefined' ? window : this);
