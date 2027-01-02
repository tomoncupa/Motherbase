/* ══════════════════════════════════════════════════════════════════════
   MOTHERBASE · STATUS
   What STATUS says and writes, with no drawing and no document in it.

   Out of status/index.html since 2026-12-30, so Main Menu.exe can draw
   STATUS itself (Tom, 2026-12-24: "Everything, apps included"). The page and
   the program both ask this file, so a tile, a grade and a saved line come
   out the same in each. Change a rule here, never in one of the two.

   tiles(d, o)           Today's card: the big number, the letter, the tiles
   sheet(f, d)           what logging one measure asks and offers
   log(d, id, v)         a reading written. {error} in words, or {hit, done}
   dayWork(d)            the working behind a day's letter
   journal(d)            the day's lines, and the ones folded away
   lineForm(x), saveLine(x, d, a), dropLine(x, d), moveLine(d, x, dir),
   saveSummary(d, text)  one line, or the day's summary, written
   TD, WM                the TDEE estimate and the water in a weigh-in
   scoreFor, adherence   a day's letter, and a stretch of days
   foodSum(d), saveTyped, logAmount, saveMeal, saveFood
                         the Food tab: the day's totals, a typed row, how much,
                         a meal and a food changed
   rankReport, goodReport, tdeeReport, weightReport, weightPlan, stepsReport,
   monthReport, dayShape
                         the Report tab, a card each
   hooks.exe             a page inside STATUS.exe says so here: only there
                         does WM write
   ══════════════════════════════════════════════════════════════════════ */
(function (g) {
'use strict';
const Rec = g.Rec, Day = g.Day, Journal = g.Journal, Grade = g.Grade, Dose = g.Dose;
const ME = 'status';
const hooks = { exe: () => false };
/* a time of day as the device writes it. The engine in the Windows programs
   has no such words of its own, so they are put together here. */
const clock = ms => {
  const t = new Date(ms);
  if (typeof Intl !== 'undefined' && !g.PLAIN) return t.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  return (t.getHours() % 12 || 12) + ':' + String(t.getMinutes()).padStart(2, '0') + (t.getHours() < 12 ? ' AM' : ' PM');
};
/* ── settings, all namespaced under status. ───────────────────────────── */
const S = {
  get(k, d) { const v = Rec.setting(ME, k); return v == null ? d : v; },
  set(k, v) { Rec.setting(ME, k, v); },
};
const num = (v, d) => { const n = parseFloat(v); return isFinite(n) ? n : (d == null ? null : d); };
const r1 = n => Math.round(n * 10) / 10;

/* ══════════════ THE MEASURES ══════════════ */
const fields = () => Rec.map('field');
const field = id => fields()[id] || null;
const WHENS = [
  { id: 'morning', label: 'Morning' },
  { id: 'midday',  label: 'Midday' },
  { id: 'afternoon', label: 'Afternoon' },
  { id: 'evening', label: 'Evening' },
  { id: 'bed',     label: 'Before bed' },
];
const whenLabel = id => (WHENS.filter(w => w.id === id)[0] || {}).label || '';
/* where a field sits in the day. No answer sorts last, keeping the manual
   order you set with the arrows. */
const whenRank = f => {
  const i = WHENS.findIndex(w => w.id === f.slot);
  return i < 0 ? WHENS.length : i;
};
/* `has` lists the controls this kind of thing actually has. Anything not
   listed is not drawn and not stored. */
/* Tom, 2026-09-18, the groups: Pillars (what the grade is made of), Physical
   stats, Mental stats, Intake. The ids of the old three stay, so nothing
   anyone filed moves by itself: Body is Physical stats, Feeling is Mental
   stats. Only Intake has a half-life. */
const CATS = [
  { id: 'pillar',   label: 'Pillars',        note: 'sleep, steps, training: what the grade is made of',
    has: ['target', 'chips', 'edges', 'days', 'when'] },
  { id: 'body',     label: 'Physical stats', note: 'weight, resting heart rate',
    has: ['target', 'chips', 'edges', 'days', 'when'] },
  { id: 'feeling',  label: 'Mental stats',   note: 'mood, energy, focus',
    has: ['scale', 'days', 'when'] },
  { id: 'intake',   label: 'Intake',         note: 'anything you take or drink, daily or now and then',
    has: ['target', 'chips', 'half', 'from', 'days', 'when'] },
  { id: 'activity', label: 'Activity',       note: 'minutes moved',
    has: ['target', 'chips', 'edges', 'days', 'when'] },
  { id: 'other',    label: 'Other',          note: 'everything else',
    has: ['target', 'chips', 'edges', 'from', 'days', 'when'] },
];
const catOf = id => CATS.filter(c => c.id === id)[0] || CATS[CATS.length - 1];
const catLabel = id => (CATS.filter(c => c.id === id)[0] || {}).label || '';
/* An older field with no category set keeps every control, so nothing a field
   already carries can be hidden by a category it never chose. */
const catHas = (f, what) => !f.cat ? true : catOf(f.cat).has.indexOf(what) > -1;
/* ── the tracker list, grouped ──
   Sorting by order alone and emitting a heading whenever it changes gives you
   "Body" twice the moment an uncategorised field sits between two Body ones.
   So the groups are collected first and only then flattened: the unnamed group
   leads, because a field with no category is not in a group and should not be
   filed under whichever name happens to sort first, and every named category
   follows in the order its first field appears.

   The flattened result is also the order the arrows renumber, so what the
   tracker screen shows and what Today shows stay the same list. */
function groupedFields() {
  const list = Object.values(fields()).sort((a, b) => (a.order || 0) - (b.order || 0));
  const byCat = Object.create(null), order = [];
  list.forEach(f => {
    const c = f.cat || '';
    if (!byCat[c]) { byCat[c] = []; order.push(c); }
    byCat[c].push(f);
  });
  /* The groups in CATS's order (2026-09-18), anything else after, and a field
     with no group last, where a stray copy is easy to see. */
  const out = [];
  CATS.forEach(c => (byCat[c.id] || []).forEach(f => out.push(f)));
  order.forEach(c => { if (c && !CATS.some(k => k.id === c)) byCat[c].forEach(f => out.push(f)); });
  (byCat[''] || []).forEach(f => out.push(f));
  return out;
}
/* A field's colour as a token, never a hex. An explicit slot wins; otherwise
   it is dealt round the ramp by position, so a screen of fields that nobody
   has coloured still reads as six distinct things rather than six greys. */
const fieldColor = f => 'var(--data-' + ((num(f.color, 0) || (((f.order || 0) % 6) + 1))) + ')';
/* Tile order on Today: where a field sits in the day first, then the order you
   set with the arrows. A field with no When sorts last, so setting it on one
   thing does not reshuffle everything else. */
const liveFields = () => Object.values(fields()).filter(f => f.on)
  .sort((a, b) => (whenRank(a) - whenRank(b)) || ((a.order || 0) - (b.order || 0)));

/* ══════════════ READINGS ══════════════ */
/* ── values ── */
function evList(date, fid) { const r = Rec.get('ev', date, fid); return r && r.e ? r.e : []; }
/* An empty or 0 weigh-in is not one, and none is saved (Tom, 2026-12-29:
   one had got in and every average took it for 0 lb). shared/dose.js, `real`. */
const realW = v => v != null && Number(v) > 0;
const notReal = (fid, v) => fid === 'weight' && !realW(v);
function evDrop(date, fid, t) {
  const e = evList(date, fid).filter(x => x.t !== t);
  if (e.length) Rec.set('ev', date, fid, { e: e }); else Rec.del('ev', date, fid);
}
/* Every reading for a field on a day, in the order they happened.
   shared/dose.js decides it, the same answer HOME's HALF-LIFE card reads
   (Tom, 2026-10-30: one day read 10g there and blank here). A measure a
   HALF-LIFE tracker names also counts that tracker's journal lines and BLOCK
   ticks. A reading keeps `et`, the time stored on it; a food reading keeps
   `food`; a line or a tick (`src` journal or block) has no row of its own
   here, so it has no delete button. */
function entries(date, fid) {
  return Dose.day(Dose.forField(fid) || { field: fid }, date);
}
const fromElsewhere = e => e.src === 'journal' || e.src === 'block';
function value(date, fid) { return Grade.value(date, fid); }
/* A session in TRAIN ticks Trained. Tom, 2026-09-18: "Data in TRAIN should
   toggle TRAIN in STATUS". Read, not written: the grade already counted TRAIN's
   rows, and now the tile says what the grade knew. */
const trainField = fid => fid === 'trained' || /^train/i.test(fid);
/* TRAIN's sets are read once the rest of the store is in, never before. A
   read before Rec.ready made ready wait for all of them, and the iPhone app
   sat on its start screen 3 seconds for it (2026-10-18). Until they land a
   day reads as no sets; their arrival redraws (Rec.on), so the Trained tick
   and the rank fill in a moment later. Nothing written reads this. */
const setsOn = date => (Rec.hydrated || Rec.loaded('set')) ? Rec.all('set', { date: date }) : [];
const trainLogged = date => !!Rec.get('session', date, '') || setsOn(date).length > 0;
const logged = (date, fid) => entries(date, fid).length > 0 || (trainField(fid) && trainLogged(date));
const meals = date => Rec.all('meal', { date: date }).map(r => Object.assign({ key: r.key }, r.payload)).sort((a, b) => a.t - b.t);
function dayTotals(date) {
  const t = { p: 0, c: 0, f: 0, kcal: 0, na: 0, k: 0, ca: 0, caff: 0, price: 0 };
  meals(date).forEach(m => { Object.keys(t).forEach(n => { t[n] += num(m[n], 0) || 0; }); });
  /* how many of today's calories are guessed rather than read off a label */
  t.kerr = meals(date).reduce((a, m) => a + (num(m.kcal, 0) || 0) * (num(m.err, 0) || 0), 0);
  return t;
}
const TARGETS = () => Grade.targets();
/* One number, one place it comes from. Either you set it, or it is derived
   from the measured TDEE and a goal rate you chose. Never invented.      */
function calTarget() {
  const mode = S.get('calMode', 'fixed');
  if (mode === 'tdee') {
    const t = TD.targetIntake();
    if (t != null) return { v: t, src: 'tdee' };
  }
  if (mode === 'macros') {
    /* 4 kcal per gram of protein and carbohydrate, 9 per gram of fat — the
       Atwater factors, the rounded figures every food label uses. Only the
       macros you actually target count toward it. */
    const t = TARGETS(), on = S.get('macroOn', { p: 1, c: 1, f: 1 });
    let k = 0;
    [['p', 4], ['c', 4], ['f', 9]].forEach(x => { if (on[x[0]]) k += (num(t[x[0]], 0) || 0) * x[1]; });
    if (k > 0) return { v: Math.round(k), src: 'macros' };
  }
  return { v: num(TARGETS().kcal, 2220), src: 'fixed' };
}
const spends = date => Rec.all('spend', { date: date }).map(r => Object.assign({ key: r.key }, r.payload)).sort((a, b) => a.t - b.t);
const spendTotal = date => spends(date).reduce((a, s) => a + (num(s.amt, 0) || 0), 0);
/* Spending is what you paid, on the day you paid it. The price on a meal is
   the value of the food eaten, which is a different fact: the groceries were
   very likely bought on some other day. It is kept for cost-per-protein and
   never added to spending.                                                 */
const dayMoney = date => spendTotal(date);
const accts = () => Object.values(Rec.map('acct')).sort((a, b) => (a.order || 0) - (b.order || 0));

/* ══════════════ A DAY NOT FULLY LOGGED ══════════════ */
function dayUnlogged(date) {
  const r = Rec.get('day', date, '') || {};
  return r.unmeals != null ? Math.max(0, Math.round(Number(r.unmeals) || 0)) : (r.untracked ? 1 : 0);
}
/* Tom, 2026-11-16: "I've not once been able to set a day as not fully
   tracked", and he named the fix: the morning check asks what percent of
   yesterday was tracked (`day.tracked`, 0 to 100). Under 100 is the same
   flag, so `untracked` stays the one thing TDEE and grade.js read, written
   from both the count and the percent. */
function dayTracked(date) {
  const v = (Rec.get('day', date, '') || {}).tracked;
  return v == null || v === '' || !isFinite(+v) ? null : Math.max(0, Math.min(100, +v));
}
function dayUntracked(date) { const t = dayTracked(date); return dayUnlogged(date) > 0 || (t != null && t < 100); }
function untrackedFlag(n, t) { return n > 0 || (t != null && t < 100) ? 1 : undefined; }
function setDayUnlogged(date, n) {
  n = Math.max(0, Math.round(n || 0));
  Rec.patch('day', date, '', { unmeals: n || undefined, untracked: untrackedFlag(n, dayTracked(date)) });
}
function setDayTracked(date, pct) {
  const t = pct == null ? null : Math.max(0, Math.min(100, Math.round(pct)));
  Rec.patch('day', date, '', { tracked: t == null ? undefined : t, untracked: untrackedFlag(dayUnlogged(date), t) });
}
function setDayUntracked(date, on) {
  if (on) { setDayUnlogged(date, Math.max(1, dayUnlogged(date))); return; }
  Rec.patch('day', date, '', { unmeals: undefined, tracked: undefined, untracked: undefined });
}

/* ══════════════ TDEE ══════════════
   A personal metabolic model that keeps learning, not a static calculator.

   The hierarchy of evidence is fixed and deliberate:

     1. what you ate against what your weight actually did   ← strongest
     2. steps and training, as learned personal predictors
     3. sleep, as context that explains the other two
     4. population averages, only ever as a fallback

   Nothing below rule 1 may overrule it. Steps are allowed to move the
   estimate before the scale has confirmed the change, but the scale is what
   settles the argument, every time.

   Missing is missing. A day with no food logged is excluded from the intake
   average; it is never counted as a zero-calorie day. Same for weight,
   steps and sleep.

   Every parameter lives in P(). Nothing numeric is hard-coded in the maths
   below, so backtest() can sweep any of them.                              */

const dayKcal = d => {
  const m = meals(d);
  if (!m.length) return null;                 /* nothing logged ≠ ate nothing */
  const k = m.reduce((a, x) => a + (num(x.kcal, 0) || 0), 0);
  return k > 0 ? k : null;
};
/* the guessed part of a day's calories, in calories */
const dayKerr = d => {
  const m = meals(d);
  if (!m.length) return null;
  return m.reduce((a, x) => a + (num(x.kcal, 0) || 0) * (num(x.err, 0) || 0), 0);
};

const TD = {
  P(over) {
    const p = {
      halfLife:  S.get('halfLife', 21),      /* days until an observation counts half */
      ed:        S.get('ed', 3500),          /* kcal per lb of scale change — see TD.lbPer() */
      alpha:     S.get('alpha', .25),        /* how fast the estimate adapts */
      trendWin:  S.get('win', 28),           /* days the weight trend looks at */
      /* ── how far back anything is read at all ──
         This was 120 days, which quietly capped the weight chart: a weigh-in
         from five months ago was in the store and not on the screen.

         0 now means "everything since your first weigh-in". That is safe for
         the estimate as well as right for the chart, because `halfLife` has
         already made old readings weigh nothing — at the default 21 days, a
         reading from 120 days ago counts about 2% and one from a year ago
         counts about two millionths. The cutoff was saving arithmetic, not
         protecting the number. */
      lookback:  num(S.get('lookback', 0), 0) || 0,
      smooth:    S.get('smooth', 'roll7'),   /* roll7 | ewma */
      perLb:     S.get('perLb', 13),         /* population fallback: weight × this */
      guard:     S.get('guard', 250),        /* most one update may move it */
      minCal:    S.get('minCal', 7),         /* valid food days before measuring */
      minPts:    S.get('minPts', 14),        /* trend points before measuring */
      blockDays: S.get('blockDays', 14),     /* size of one learning block */
      stepPrior: S.get('stepPrior', .0002),  /* kcal per step per lb — population only */
      adjCap:    S.get('adjCap', 400),       /* most steps and training may shift it */
    };
    if (over) Object.keys(over).forEach(k => { p[k] = over[k]; });
    return p;
  },
  /* the accessors the settings panel and the export still speak to */
  ed: () => TD.P().ed, alpha: () => TD.P().alpha, win: () => TD.P().trendWin,
  perLb: () => TD.P().perLb, guard: () => TD.P().guard,

  /* ── pounds per logged unit ──
     BOTH energy constants above are PER POUND: perLb is upkeep per pound of
     body, ed is calories per pound of scale change. The weight field's unit
     has only ever been a LABEL - nothing converted it. So a client logging in
     kilos got her kilos multiplied by a per-pound number: 65 x 13 = 845, and
     an 845 kcal TDEE told her to eat almost nothing.

     Found by Tom on 2026-09-05 on a real client. The fix is here rather than
     on every weight, because scaling the two constants is the same arithmetic
     and it leaves every reading, chart and label showing the number she
     actually typed. */
  unit() { const f = fields()['weight']; return String((f && f.unit) || 'lb').toLowerCase().trim(); },
  lbPer() { return /^(kg|kilo|kilos|kilogram|kilogrammes?|kilograms)$/.test(TD.unit()) ? 2.20462 : 1; },
  /* the two constants, in the unit she actually logs in */
  perUnit: () => TD.P().perLb * TD.lbPer(),
  edUnit:  () => TD.P().ed * TD.lbPer(),

  /* ── one row per day, with recency weight. Missing stays null. ── */
  /** The first day there is anything to read, so "all of it" has a length.
      Capped at five years so a stray date far in the past cannot make the
      chart draw ten thousand columns. */
  span() {
    const rows = Rec.all('ev').filter(r => r.date && (r.key === 'weight'));
    const first = rows.length ? rows[0].date : null;
    if (!first) return 120;
    return Math.max(14, Math.min(1825, Day.diff(Day.today(), first) + 1));
  },

  /* ── one day's figures, kept until that day changes (1.0.136) ──
     The estimate reads every day since the first weigh-in, and every tap threw
     all of it away and read it again. A day is now read once and dropped only
     when a row of that day is written (tdHeard, below). */
  _row: Object.create(null),
  row(d) {
    let o = TD._row[d];
    if (!o) {
      /* A day he marked as not fully tracked has no usable intake, so it is
         null here and every reader already knows what null means: the day is
         skipped for intake and its weigh-in still counts toward the trend.
         Done here rather than at each reader, so a rule added later cannot
         forget it. */
      const un = dayUntracked(d);
      o = TD._row[d] = {
        w: value(d, 'weight'),
        kcal: un ? null : dayKcal(d),
        kerr: un ? null : dayKerr(d),
        steps: value(d, 'steps'),
        sleep: value(d, 'sleep'),
        train: value(d, 'train'),
      };
    }
    return o;
  },

  frame(P, end, len) {
    const days = Day.last(len || P.lookback || TD.span(), end || Day.today());
    const last = days.length - 1;
    return days.map((d, i) => {
      const o = TD.row(d);
      return {
        d: d, i: i, age: last - i,
        rw: Math.exp(-Math.LN2 * (last - i) / P.halfLife),
        /* the weigh-in less the water WM can account for (zero until it has
           learned enough, and zero for a day it cannot read) */
        w: WM.clean(d),
        kcal: o.kcal, kerr: o.kerr, steps: o.steps, sleep: o.sleep, train: o.train,
      };
    });
  },

  /* a skipped day sits on the line between the weigh-ins either side
     (Dose.fill): one value a day, for averages only, never for a count */
  /* an open can pair this page with a kept, older dose.js: then no estimates */
  fill(rows) { const w = rows.map(r => r.w); return Dose.fill ? Dose.fill(w) : w; },

  /* ── a smoothed weight signal, never raw day-to-day change ──
     A window still needs three real weigh-ins in it, so estimates move an
     average and never make one, nor bring a measured TDEE any sooner.
     roll7 windows must be a FULL seven days: partial windows at the start of
     a range are averages of a different width, which bends the line and
     flattened the trend by 4% on a straight test series.                    */
  smooth(rows, P, filled) {
    const out = [], fw = filled || TD.fill(rows);
    if (P.smooth === 'ewma') {
      const a = 2 / 8; let s = null, n = 0;
      rows.forEach((r, i) => {
        if (fw[i] != null) s = s == null ? fw[i] : s + a * (fw[i] - s);
        if (r.w != null) n++;
        if (s != null && n >= 3) out.push({ i: r.i, d: r.d, y: s });
      });
      return out;
    }
    for (let i = 6; i < rows.length; i++) {
      let real = 0, n = 0, sum = 0;
      for (let k = i - 6; k <= i; k++) {
        if (rows[k].w != null) real++;
        if (fw[k] != null) { n++; sum += fw[k]; }
      }
      if (real >= 3) out.push({ i: i, d: rows[i].d, y: sum / n });
    }
    return out;
  },

  /* weighted least squares. wOf returns the weight of a point, or null for
     an unweighted fit. */
  wls(pts, wOf) {
    const n = pts.length;
    if (n < 2) return { m: 0, b: 0, r2: 0, n: n };
    let S0 = 0, S1 = 0, S2 = 0, Sy = 0, Sxy = 0;
    pts.forEach(p => { const w = wOf ? wOf(p) : 1; S0 += w; S1 += w * p.i; S2 += w * p.i * p.i; Sy += w * p.y; Sxy += w * p.i * p.y; });
    const den = S0 * S2 - S1 * S1;
    if (!den || !S0) return { m: 0, b: 0, r2: 0, n: n };
    const m = (S0 * Sxy - S1 * Sy) / den, b = (Sy - m * S1) / S0, ybar = Sy / S0;
    let ssRes = 0, ssTot = 0;
    pts.forEach(p => { const w = wOf ? wOf(p) : 1; ssRes += w * Math.pow(p.y - (m * p.i + b), 2); ssTot += w * Math.pow(p.y - ybar, 2); });
    /* the standard error of the slope: how much the line could tilt and still
       fit the points this well. It is what turns "losing 1.2 lb a week" into
       "losing 1.2, give or take", and the give-or-take is most of the
       uncertainty in a measured TDEE. */
    const se = (n > 2 && den > 0 && S0 > 0) ? Math.sqrt(Math.max(0, ssRes / (n - 2)) * S0 / den) : 0;
    return { m: m, b: b, se: se, r2: ssTot > 0 ? Math.max(0, 1 - ssRes / ssTot) : 0, n: n };
  },

  /* recency-weighted mean, skipping missing values entirely */
  wmean(rows, pick) {
    let sw = 0, sv = 0;
    rows.forEach(r => { const v = pick(r); if (v == null) return; sw += r.rw; sv += r.rw * v; });
    return sw > 0 ? sv / sw : null;
  },
  mean(rows, pick) {
    const v = rows.map(pick).filter(x => x != null);
    return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
  },

  /* ── rule 1: intake against the weight trend ── */
  observed(rows, P, filled) {
    const all = TD.smooth(rows, P, filled);
    const cut = rows.length - P.trendWin;
    const pts = all.filter(p => p.i >= cut);
    const cal = rows.filter(r => r.kcal != null);
    const res = { pts: pts, calDays: cal.length, weighIns: rows.filter(r => r.w != null).length,
      tdee: null, intake: null, rate: null, r2: 0 };
    if (cal.length < P.minCal || pts.length < P.minPts) return res;
    const last = rows.length - 1;
    const fit = TD.wls(pts, p => Math.exp(-Math.LN2 * (last - p.i) / P.halfLife));
    res.intake = TD.wmean(cal, r => r.kcal);
    res.rate = fit.m;                      /* lb per day, negative = losing */
    res.r2 = fit.r2;
    res.tdee = res.intake - fit.m * P.ed * TD.lbPer();  /* losing weight means burning above intake */

    /* ── the give-or-take ──
       The points fed to the fit are a 7-day rolling average, so neighbours
       share six of their seven days and the fit thinks it has seven times
       more independent evidence than it does. Widening by the square root of
       the window width undoes roughly that. It is an approximation and the
       band is indicative, not exact — but a band that is roughly right beats
       a single number that is confidently wrong. */
    const overlap = P.smooth === 'ewma' ? 4 : 7;
    res.seRate = (fit.se || 0) * Math.sqrt(overlap);   /* lb per day */
    res.guess = TD.wmean(cal, r => r.kerr || 0) || 0;  /* kcal a day of guessed food */
    return res;
  },

  /* ── learning blocks: each is an independent little experiment ── */
  blocks(rows, P, filled) {
    const out = [], fw = filled || TD.fill(rows);
    for (let start = 0; start + P.blockDays <= rows.length; start += P.blockDays) {
      const seg = rows.slice(start, start + P.blockDays);
      const cal = seg.filter(r => r.kcal != null);
      const pts = TD.smooth(seg, P, fw.slice(start, start + P.blockDays));
      if (cal.length < Math.ceil(P.blockDays * .4) || pts.length < 5) continue;
      const fit = TD.wls(pts, null);
      out.push({
        from: seg[0].d, to: seg[seg.length - 1].d,
        tdee: (cal.reduce((a, r) => a + r.kcal, 0) / cal.length) - fit.m * P.ed,
        steps: TD.mean(seg, r => r.steps),
        train: TD.mean(seg, r => r.train),
        sleep: TD.mean(seg, r => r.sleep),
      });
    }
    return out;
  },

  /* regress block TDEE against one predictor. Refuses to claim a
     relationship it cannot see. */
  learn(blocks, key, lo, hi) {
    const b = blocks.filter(x => x[key] != null && isFinite(x.tdee));
    if (b.length < 5) return { k: null, n: b.length, r2: 0, why: b.length + ' of 5 blocks with ' + key };
    const fit = TD.wls(b.map(x => ({ i: x[key], y: x.tdee })), null);
    if (fit.r2 < .3) return { k: null, n: b.length, r2: fit.r2, why: 'no clear pattern yet' };
    if (fit.m < lo || fit.m > hi) return { k: null, n: b.length, r2: fit.r2, why: 'the fit is not physically sensible' };
    return { k: fit.m, n: b.length, r2: fit.r2 };
  },

  state() { return S.get('tdeeState', null); },
  lastWeight(rows) {
    for (let i = rows.length - 1; i >= 0; i--) if (rows[i].w != null) return rows[i].w;
    return null;
  },

  estimate() {
    if (TD._cache && !TD._dirty) return TD._cache;
    TD._cache = TD.compute(); TD._dirty = false;
    return TD._cache;
  },

  compute(over) {
    const P = TD.P(over);
    const rows = TD.frame(P);
    const filled = TD.fill(rows);
    const obs = TD.observed(rows, P, filled);
    const lastW = TD.lastWeight(rows);
    const baseline = lastW ? Math.round(lastW * P.perLb * TD.lbPer()) : null;
    const st = TD.state();
    /* The smoothing exists to damp day-to-day updates, not to make the very
       first estimate crawl up from a population guess. With no saved state,
       start where the evidence already points.                            */
    const prev = st && st.v ? st.v
      : (obs.tdee != null ? Math.round(obs.tdee) : baseline);

    const o = {
      P: P, rows: rows, series: rows, roll: obs.pts, blocks: [],
      baseline: baseline, calDays: obs.calDays, weighIns: obs.weighIns,
      observed: null, tdee: prev, predicted: null, basis: 'baseline',
      rate: null, intake: null, r2: 0, conf: 0, why: null, gap: null,
      stepK: null, stepSrc: null, trainK: null, stepDelta: 0, trainDelta: 0,
      sleepNote: null, learn: {},
      estDays: filled.filter((v, i) => v != null && rows[i].w == null).length,
    };

    if (!lastW) { o.tdee = null; o.why = 'no weight logged yet'; return o; }
    if (obs.tdee == null) {
      o.why = obs.calDays < P.minCal
        ? obs.calDays + ' of ' + P.minCal + ' days of food logged'
        : obs.pts.length + ' of ' + P.minPts + ' days of weight trend';
      o.conf = Math.round(15 * Math.min(1, obs.calDays / P.minCal));
      return o;
    }

    /* rule 1 has spoken */
    o.basis = 'measured';
    o.observed = Math.round(obs.tdee);
    o.intake = Math.round(obs.intake);
    o.rate = obs.rate * 7;                  /* lb per week */
    o.r2 = obs.r2;

    /* rules 2 and 3: what steps and training say, learned from this person */
    const blocks = TD.blocks(rows, P, filled);
    o.blocks = blocks;
    const ls = TD.learn(blocks, 'steps', 0, .15);      /* kcal per step */
    const lt = TD.learn(blocks, 'train', 0, 40);       /* kcal per unit of training */
    o.learn = { steps: ls, train: lt };

    const recent = rows.slice(-7);
    const stepsNow = TD.wmean(recent, r => r.steps), stepsBase = TD.wmean(rows, r => r.steps);
    const trainNow = TD.wmean(recent, r => r.train), trainBase = TD.wmean(rows, r => r.train);
    const sleepNow = TD.wmean(recent, r => r.sleep), sleepBase = TD.wmean(rows, r => r.sleep);

    if (ls.k != null) { o.stepK = ls.k; o.stepSrc = 'learned from ' + ls.n + ' blocks'; }
    else if (lastW) { o.stepK = P.stepPrior * lastW; o.stepSrc = 'population figure, not yours yet'; }
    /* training gets no population figure at all. A generic calorie burn per
       workout is a guess dressed as data, so until it is learned it is zero. */
    if (lt.k != null) o.trainK = lt.k;

    let adj = 0;
    if (o.stepK != null && stepsNow != null && stepsBase != null) {
      o.stepDelta = stepsNow - stepsBase;
      adj += o.stepK * o.stepDelta;
    }
    if (o.trainK != null && trainNow != null && trainBase != null) {
      o.trainDelta = trainNow - trainBase;
      adj += o.trainK * o.trainDelta;
    }
    if (adj > P.adjCap) adj = P.adjCap;
    if (adj < -P.adjCap) adj = -P.adjCap;
    o.adj = adj;

    /* sleep is context, never calories */
    if (sleepNow != null && sleepBase != null && Math.abs(sleepNow - sleepBase) >= .75) {
      const dir = sleepNow < sleepBase ? 'down' : 'up';
      o.sleepNote = 'Sleep is ' + dir + ' ' + r1(Math.abs(sleepNow - sleepBase)) + ' hrs on your own average' +
        (o.stepDelta ? ', and steps are ' + (o.stepDelta < 0 ? 'down ' : 'up ') + Math.abs(Math.round(o.stepDelta)) : '') +
        '. Sleep explains the rest, it is not calories.';
    }

    /* confidence, before the update, so the update can use it */
    const c1 = Math.min(1, obs.calDays / (P.trendWin * .8));
    const c2 = Math.min(1, obs.weighIns / (P.trendWin * .7));
    const c3 = Math.min(1, obs.r2);
    const c4 = Math.min(1, rows.filter(r => r.w != null || r.kcal != null).length / 60);
    const c5 = 1 - Math.min(1, Math.abs(obs.tdee - prev) / 600);
    const c6 = 1 - Math.min(1, Math.abs(adj) / 400);
    o.conf = Math.round(100 * (.22 * c1 + .20 * c2 + .20 * c3 + .10 * c4 + .14 * c5 + .14 * c6));

    /* adapt faster on good recent data, slower on poor data */
    const aEff = P.alpha * (.3 + .7 * (o.conf / 100));
    o.alphaUsed = aEff;
    let next = prev + aEff * (obs.tdee - prev);
    if (Math.abs(next - prev) > P.guard) next = prev + (next > prev ? P.guard : -P.guard);
    o.tdee = Math.round(next);

    /* ── margin of error ──
       Three real sources, added in quadrature because they are independent of
       each other:

         trend   how much the weight line could tilt and still fit
         guess   food you told it you were unsure about, carried straight
                 through: a fifth of a restaurant meal never averages out
         ed      3,500 kcal per lb is a round number, not a constant. The
                 literature spread is roughly 8%, and it multiplies the rate.

       It deliberately does not include model error, so treat it as a floor on
       the uncertainty rather than the whole of it. */
    const eTrend = (obs.seRate || 0) * P.ed;
    const eGuess = obs.guess || 0;
    const eEd = Math.abs(obs.rate || 0) * P.ed * .08;
    o.errTrend = Math.round(eTrend);
    o.errGuess = Math.round(eGuess);
    o.err = Math.round(Math.sqrt(eTrend * eTrend + eGuess * eGuess + eEd * eEd) / 10) * 10;

    /* the two numbers, kept separate on purpose */
    o.predicted = Math.round(next + adj);
    o.gap = o.predicted - o.observed;
    return o;
  },

  /* the estimate moves once a day, so opening the app twice cannot walk it twice */
  tick() {
    const st = TD.state();
    if (st && st.at === Day.today()) return;
    const e = TD.estimate();
    if (e.tdee == null) return;
    S.set('tdeeState', { v: e.tdee, at: Day.today(), conf: e.conf, basis: e.basis });
    TD._dirty = true;
  },

  /* what to eat: the current best estimate of right now, minus the goal */
  targetIntake() {
    const e = TD.estimate();
    const base = e.predicted != null ? e.predicted : e.tdee;
    if (base == null) return null;
    return Math.round(base - (S.get('goalRate', 1.25) * TD.P().ed / 7));
  },

  /* ══════ BACKTEST ══════
     Walk history forward. At each day, estimate TDEE from that day's data
     only, then predict what the weight should do over the next `horizon`
     days given what was actually eaten, and compare with what it did.
     The score is mean absolute error in pounds. Lower is better.          */
  backtest(over, horizon) {
    const P = TD.P(over);
    const H = horizon || 14;
    const rows = TD.frame(P);
    const truth = TD.smooth(rows, P);
    const byI = {}; truth.forEach(p => { byI[p.i] = p.y; });
    let sum = 0, n = 0, est = null;
    for (let t = P.minPts + 6; t < rows.length - H; t++) {
      const sub = rows.slice(0, t + 1).map(r => ({
        i: r.i, d: r.d, w: r.w, kcal: r.kcal, steps: r.steps, sleep: r.sleep, train: r.train,
        rw: Math.exp(-Math.LN2 * (t - r.i) / P.halfLife),
      }));
      const obs = TD.observed(sub, P);
      if (obs.tdee == null) continue;
      /* walk the adaptive estimate forward exactly as the app would, so the
         adaptation rate and the brake are genuinely being scored and not
         quietly ignored. */
      if (est == null) est = obs.tdee;
      else {
        let nx = est + P.alpha * (obs.tdee - est);
        if (Math.abs(nx - est) > P.guard) nx = est + (nx > est ? P.guard : -P.guard);
        est = nx;
      }
      if (byI[t] == null || byI[t + H] == null) continue;
      const fwd = rows.slice(t + 1, t + 1 + H).filter(r => r.kcal != null);
      if (fwd.length < H * .6) continue;
      const predLb = fwd.reduce((a, r) => a + (r.kcal - est), 0) / P.ed;
      const realLb = byI[t + H] - byI[t];
      sum += Math.abs(predLb - realLb); n++;
    }
    return { mae: n ? sum / n : null, n: n, horizon: H };
  },

  /* sweep the parameters that matter and rank them honestly */
  optimise(onStep) {
    /* Energy density is deliberately NOT swept. It sits on both sides of the
       score — it sets the estimate and it converts the estimate back into
       pounds — so it cancels out and every value scores identically. A sweep
       would return a confident-looking number that means nothing. It stays a
       manual setting. */
    const grid = {
      halfLife: [10, 14, 21, 28, 42],
      alpha:    [.15, .25, .35],
      trendWin: [21, 28, 35],
    };
    const out = [];
    const keys = Object.keys(grid);
    const rec = (i, acc) => {
      if (i === keys.length) {
        const r = TD.backtest(acc, 14);
        if (r.mae != null && r.n >= 10) out.push({ p: Object.assign({}, acc), mae: r.mae, n: r.n });
        return;
      }
      grid[keys[i]].forEach(v => { acc[keys[i]] = v; rec(i + 1, acc); });
    };
    rec(0, {});
    out.sort((a, b) => a.mae - b.mae);
    return out;
  },
};

/* ══════════════ WATER AND GUESSES ══════════════
   Tom, 2026-11-16: "take into account time we eat, because if I have dinner
   at night, then I'm gonna just weigh 2 or 5 pounds heavier", and the water
   and sodium question. Two things learned from his own weigh-ins:

   WATER. A morning weight is fat plus water plus food still in the gut. Three
   things he already logs move the water: calories eaten in the 14 hours
   before the weigh-in (food in the gut), the last 3 days of carbs against his
   own 28-day normal (glycogen holds about 3 g of water a gram), and the last
   2 days of sodium against his normal (body water holds about 3.2 g of sodium
   a litre, and the kidneys pass most of a rise within days). Each day's
   weight less its local trend is regressed on those three, pulled toward the
   physiology figures in PRIOR by 14 days' worth of evidence, so it starts
   near the textbook and becomes his. TD.frame reads weight through clean(),
   so the whole TDEE runs on the cleaner line, and only once the fit has 21
   days and explains a real share of the swing. Water drunk is left out on
   purpose: it is gone within hours and says nothing about the morning.

   GUESSES. Claude's food guesses may run low or high for him. Weekly, eaten
   minus what the scale says is burn; across weeks with more and less guessed
   food, the slope of that against the guessed calories is the factor. It is
   pulled toward 1 (no correction) until the weeks argue otherwise, kept
   between 0.6 and 1.8, and written onto every guessed meal by STATUS.exe only
   (one writer, so two devices cannot argue): `g0` keeps Claude's own figures,
   `gf` the factor applied. Every reader (totals, grade, TDEE, export) then
   sees the corrected number with nothing else changed.                  */

const WM = {
  /* kilos per unit, converted to the weight unit in prior() */
  PRIOR: { late: 0.0005, carb: 0.004, na: 0.15, hour: 0.08 },
  MIN_DAYS: 21, PRIOR_DAYS: 14,
  _m: null, _day: Object.create(null), _x: Object.create(null),
  /* each day's carbs, sodium and whether food was logged, read once per fit */
  day(d) {
    let o = WM._day[d];
    if (!o) o = WM._day[d] = { fed: !dayUntracked(d) && meals(d).some(m => num(m.kcal) != null), carb: null, na: null };
    if (o.fed && o.carb == null) { o.carb = WM.carb0(d); o.na = WM.na0(d); }
    return o;
  },

  ev(d) { const r = Rec.get('ev', d, 'weight'); const e = r && r.e && r.e.filter(x => realW(x.v)); return e && e.length ? e[e.length - 1] : null; },
  /* sodium in grams: what food carried, plus what ELEMENT had him weigh out */
  na0(d) {
    let mg = meals(d).reduce((a, m) => a + (num(m.na, 0) || 0), 0);
    Rec.all('dose', { date: d }).forEach(r => { const p = r.payload || {}; if (p.nut === 'na') mg += num(p.mg, 0) || 0; });
    return mg / 1000;
  },
  na(d) { return WM.day(d).na; },
  carb(d) { return WM.day(d).carb; },
  carb0(d) { return meals(d).reduce((a, m) => a + (num(m.c, 0) || 0), 0); },
  fed(d) { return WM.day(d).fed; },
  /* calories eaten in the 14 hours before this morning's weigh-in */
  late(d, e) {
    const at = e && e.t ? e.t : new Date(d + 'T08:00:00').getTime();
    let k = 0;
    [Day.shift(d, -1), d].forEach(x => meals(x).forEach(m => {
      const t = WM.ate(x, m); if (t != null && t <= at && t > at - 14 * 3600e3) k += num(m.kcal, 0) || 0;
    }));
    return k;
  },
  /* when it was eaten: the typed time if there is one, else when it was logged */
  ate(d, m) {
    const a = /^(\d{1,2}):(\d{2})$/.exec(String(m.at || ''));
    if (a) return new Date(d + 'T' + a[1].padStart(2, '0') + ':' + a[2] + ':00').getTime();
    return num(m.t);
  },
  /* the hour of the weigh-in: later in the day carries the day's food and drink */
  hour(d, e) { if (!e || !e.t) return null; const t = new Date(e.t); return t.getHours() + t.getMinutes() / 60; },
  mean(days, f) { const v = days.filter(x => WM.fed(x)).map(f); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; },
  /* kilos to the logged unit: lbPer() is pounds per logged unit */
  prior() { const u = 2.20462 / TD.lbPer(); return { late: WM.PRIOR.late * u, carb: WM.PRIOR.carb * u, na: WM.PRIOR.na * u, hour: WM.PRIOR.hour * u }; },

  /* the three numbers for one day, each against his own normal */
  x(d, e) {
    return d in WM._x ? WM._x[d] : (WM._x[d] = WM.x0(d, e));
  },
  x0(d, e) {
    if (!WM.fed(Day.shift(d, -1)) && !WM.fed(d)) return null;
    const back = n => Day.last(n, Day.shift(d, -1));
    const c3 = WM.mean(back(3), WM.carb), c28 = WM.mean(back(28), WM.carb);
    const n2 = WM.mean(back(2), WM.na), n28 = WM.mean(back(28), WM.na);
    return {
      late: WM.late(d, e),
      hour: WM.hour(d, e),
      carb: c3 != null && c28 != null ? c3 - c28 : 0,
      na: n2 != null && n28 != null ? n2 - n28 : 0,
    };
  },

  model() {
    if (WM._m) return WM._m;
    return (WM._m = WM.fit(Day.last(120, Day.today())));
  },

  fit(days) {
    /* `days` is a run of days with none missing, so places in it are days apart */
    const ws = days.map((d, i) => { const e = WM.ev(d); return e ? { d: d, i: i, e: e, w: num(e.v) } : null; }).filter(o => o && o.w != null);
    const P = WM.prior();
    const out = { k: P, n: 0, use: false, sdRaw: null, sdClean: null, share: 0, lateMean: 0, need: WM.MIN_DAYS };
    /* the local trend: a straight line through the weigh-ins a week either side */
    const pts = [];
    ws.forEach(o => {
      const near = ws.filter(q => Math.abs(q.i - o.i) <= 7);
      if (near.length < 5) return;
      const f = TD.wls(near.map(q => ({ i: q.i - o.i, y: q.w })), null);
      const x = WM.x(o.d, o.e);
      if (x) pts.push({ d: o.d, r: o.w - f.b, x: x });
    });
    out.n = pts.length;
    if (pts.length < 8) return out;
    /* late food is centred on his own average meal timing */
    const lm = pts.reduce((a, p) => a + p.x.late, 0) / pts.length;
    const hs = pts.filter(p => p.x.hour != null), hm = hs.length ? hs.reduce((a, p) => a + p.x.hour, 0) / hs.length : 0;
    out.lateMean = lm; out.hourMean = hm;
    const keys = ['late', 'carb', 'na', 'hour'];
    const X = pts.map(p => [p.x.late - lm, p.x.carb, p.x.na, p.x.hour == null ? 0 : p.x.hour - hm]);
    const y = pts.map(p => p.r);
    /* ridge toward the prior: A k = b, with A = X'X + L, b = X'y + L k0 */
    const K = keys.length, A = keys.map(() => keys.map(() => 0)), b = keys.map(() => 0);
    X.forEach((row, n) => { for (let i = 0; i < K; i++) { b[i] += row[i] * y[n]; for (let j = 0; j < K; j++) A[i][j] += row[i] * row[j]; } });
    keys.forEach((k, i) => {
      const v = X.reduce((a, r) => a + r[i] * r[i], 0) / X.length;
      const L = WM.PRIOR_DAYS * (v || 1);
      A[i][i] += L; b[i] += L * P[k];
    });
    const k = WM.solve(A, b);
    if (!k) return out;
    /* a sign the body cannot have is not learned: fall back to the prior */
    out.k = {};
    keys.forEach((name, i) => { out.k[name] = k[i] > 0 ? k[i] : P[name]; });
    const sd = a => Math.sqrt(a.reduce((s, v) => s + v * v, 0) / a.length);
    const fitted = X.map(r => keys.reduce((a, name, i) => a + out.k[name] * r[i], 0));
    out.sdRaw = sd(y);
    out.sdClean = sd(y.map((v, i) => v - fitted[i]));
    out.share = out.sdRaw > 0 ? Math.max(0, 1 - Math.pow(out.sdClean / out.sdRaw, 2)) : 0;
    out.use = pts.length >= WM.MIN_DAYS && out.share >= 0.05;
    return out;
  },

  solve(A, b) {
    const n = b.length, M = A.map((r, i) => r.concat([b[i]]));
    for (let c = 0; c < n; c++) {
      let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      if (Math.abs(M[p][c]) < 1e-12) return null;
      [M[c], M[p]] = [M[p], M[c]];
      for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let j = c; j <= n; j++) M[r][j] -= f * M[c][j]; }
    }
    return M.map((r, i) => r[n] / r[i]);
  },

  /* the water on one morning, in the weight unit, or 0 */
  water(d) {
    const m = WM.model();
    if (!m.use) return 0;
    const x = WM.x(d, WM.ev(d));
    if (!x) return 0;
    return m.k.late * (x.late - m.lateMean) + m.k.carb * x.carb + m.k.na * x.na +
      (x.hour == null ? 0 : m.k.hour * (x.hour - m.hourMean));
  },
  clean(d) {
    const w = TD.row(d).w;
    if (w == null || WM._busy) return w;
    WM._busy = true;            /* fit() reads raw weights; never recurse */
    try { return w - WM.water(d); } finally { WM._busy = false; }
  },

  /* ── the guess factor ── */
  guessed(m) { return m.gs === 'claude'; },
  orig(m) { return m.g0 && num(m.g0.k) != null ? num(m.g0.k) : num(m.kcal, 0) || 0; },
  factor() {
    const P = TD.P();
    const rows = TD.frame(P, Day.today(), 126);
    const weeks = [];
    for (let s = 0; s + 7 <= rows.length; s += 7) {
      const seg = rows.slice(s, s + 7);
      let known = 0, guess = 0, days = 0;
      seg.forEach(r => {
        if (dayUntracked(r.d)) return;
        const ms = meals(r.d);
        if (!ms.length || ms.some(m => m.gs === 'wait')) return;
        days++;
        ms.forEach(m => { if (WM.guessed(m)) guess += WM.orig(m); else known += num(m.kcal, 0) || 0; });
      });
      const pts = seg.filter(r => r.w != null).map(r => ({ i: r.i, y: r.w }));
      if (days < 4 || pts.length < 4) continue;
      const f = TD.wls(pts, null);
      weeks.push({ i: guess / days, y: known / days - f.m * P.ed * TD.lbPer() });
    }
    const withG = weeks.filter(w => w.i >= 100).length;
    const out = { v: 1, raw: null, se: null, weeks: weeks.length, withG: withG };
    if (weeks.length < 6 || withG < 3) return out;
    const f = TD.wls(weeks, null);
    if (!f.se) return out;
    /* y = burn - g × guessed, so the slope is -g; pulled toward 1 with a
       prior of give or take 0.25 */
    const g = -f.m, se = f.se, ps = 0.25;
    out.raw = g; out.se = se;
    const post = (g / (se * se) + 1 / (ps * ps)) / (1 / (se * se) + 1 / (ps * ps));
    out.v = Math.round(Math.max(0.6, Math.min(1.8, post)) * 100) / 100;
    return out;
  },

  /* STATUS.exe only, once a day: learn the factor and put it on the meals */
  apply() {
    if (!hooks.exe()) return;
    const st = S.get('guessFactor', null);
    if (st && st.at === Day.today()) return WM.stamp(st.v);
    const f = WM.factor();
    S.set('guessFactor', { v: f.v, raw: f.raw, se: f.se, weeks: f.weeks, withG: f.withG, at: Day.today() });
    WM.stamp(f.v);
  },
  stamp(g) {
    const n = Food.guess.stamp(g);
    if (n) TD._dirty = true;
    return n;
  },
};

/* ══ what a write changes (1.0.136, 2026-12-28) ══
   Tom: "yo we need status to speed up". Every write, from any app, threw away
   the whole estimate and redrew the screen. Now a dated row drops that day
   only, an undated one (a field, a setting) drops everything, and the rows in
   QUIET, which no screen of STATUS shows, drop nothing and draw nothing.
   A type STATUS starts to show comes OUT of QUIET. */
const QUIET = {};
('screen deskon device phone pplace papp cset cex cphase csession cexcat csgroup cgoal cprogram cprogday cprogex ' +
 'cprog ckeep cperson cfield cval cphoto cmark cref checkin fprog ftag fday fex take topic answer splan story smodel ' +
 'speaker draft tclip script postspeech draftmade map node link card crev attempt belief paper evid kpiece ' +
 'lpick lentry lcard ltap skin feat msg').split(' ').forEach(t => { QUIET[t] = 1; });
/** true when nothing in the list can change what STATUS shows. An empty list
    is a re-read of the whole store, so it never is. */
const quiet = list => !!(list && list.length) && list.every(r => r && QUIET[r.type]);
/* settings that change what is drawn but never what a past day adds up to */
const VIEWSET = /^status\.(desk\.|check\.|lookback$|rankDays$|tdeeState$|tileOrder$)/;
const KEPT = { days: null, good: null };
/* daysLoggedAll, goodDays */
function tdWipe() {
  TD._row = Object.create(null); WM._day = Object.create(null); WM._x = Object.create(null);
  KEPT.days = KEPT.good = null;
}
function tdHeard(list) {
  if (quiet(list)) return;
  TD._dirty = true; WM._m = null;
  if (!list || !list.length) return tdWipe();
  const dates = {};
  for (let i = 0; i < list.length; i++) {
    const r = list[i];
    if (!r || QUIET[r.type]) continue;
    if (r.type === 'setting' && VIEWSET.test(r.key)) continue;
    if (!r.date) return tdWipe();
    dates[r.date] = 1;
  }
  const ds = Object.keys(dates);
  if (!ds.length) return;
  if (ds.length > 40) return tdWipe();         /* live sync catching up */
  KEPT.days = KEPT.good = null;
  ds.forEach(d => {
    delete TD._row[d]; delete WM._day[d];
    /* a day's water looks back at the 28 days before it */
    for (let i = 0; i <= 29; i++) delete WM._x[Day.shift(d, i)];
  });
}
TD._dirty = true;
Rec.on(tdHeard);
Day.on(() => { TD._dirty = true; WM._m = null; KEPT.days = KEPT.good = null; });

/* ══════════════ WHERE COUNTING STARTS ══════════════
   Tom, 2026-11-16, NEW CHAPTER: every app counts from a day of its own,
   `Chapter.from('status')` (shared/chapter.js). STATUS already had FRESH
   START, so there is one cut, not two: the LATER of the fresh start and the
   chapter. Everything that judges a stretch reads this, never `fresh.from`
   directly: the rank, its week grid and training want, the letter run, the
   Last 28 days counts, the folded to-dos. Every reading, meal, spend and line
   stays saved and drawn; only the counting moves. */
const freshFrom = () => S.get('fresh.from', '') || null;
function chapterFrom() {
  const C = g.Chapter;
  try { return C && C.from ? C.from('status') : null; } catch (e) { return null; }
}
/* Which of the two set it, for the one quiet line that says so. A tie goes
   to the chapter, which has a name. */
function countWhy() {
  const f = freshFrom(), c = chapterFrom();
  if (c && (!f || c >= f)) {
    const ch = g.Chapter.current();
    return { kind: 'chapter', name: ch && ch.name ? ch.name : '' };
  }
  return f ? { kind: 'fresh' } : null;
}
function countFrom() {
  const f = freshFrom(), c = chapterFrom();
  return f && c ? (f > c ? f : c) : (f || c);
}
/* Machine-written todos (WEALTH's bills, ARC's reviews, the morning brief)
   are not the person showing up. */
const NOT_YOU = { wealth: 1, arc: 1, brief: 1 };
/* A day touched by ANY entry: a reading, a meal, a set, a spend, a line in
   the journal. Wider than the grade's `used`, which leaves out a day with
   only a journal line so that day cannot drag a letter down. */
function touched(date) {
  if (Rec.all('ev', { date: date }).length || Rec.all('meal', { date: date }).length ||
      Rec.all('spend', { date: date }).length || trainedOn(date)) return true;
  const dr = Rec.get('day', date, '') || {};
  if (dr.note || dr.rest) return true;
  return Rec.all('note', { date: date }).some(r => !NOT_YOU[(r.payload || {}).src]);
}
/* Every day ever touched, counted. Only grows; a fresh start leaves it be. */
function daysLoggedAll() {
  if (KEPT.days != null) return KEPT.days;
  const seen = {};
  ['ev', 'meal', 'spend', 'set', 'session'].forEach(t => (t !== 'set' || Rec.hydrated || Rec.loaded('set') ? Rec.all(t) : []).forEach(r => { if (r.date) seen[r.date] = 1; }));
  Rec.all('day').forEach(r => { if (r.date && r.payload && (r.payload.note || r.payload.rest)) seen[r.date] = 1; });
  Rec.all('note').forEach(r => { if (r.date && !NOT_YOU[(r.payload || {}).src]) seen[r.date] = 1; });
  const t = Day.today();
  return (KEPT.days = Object.keys(seen).filter(d => d <= t).length);
}
function lastTouched() {
  const t = Day.today();
  for (let i = 1; i <= 400; i++) { const d = Day.shift(t, -i); if (touched(d)) return d; }
  return null;
}

/* ══════════════ ADHERENCE, AND THE RANK IT EARNS ══════════════

   THE PILLARS. Five things build a physique and they are the only things
   scored: protein, sleep, steps, calories and training. Weight, mood and
   everything else is tracked and never scored - a number with no target is
   not an instruction, and scoring mood would be inventing a pass mark for how
   somebody felt.

   The list can be changed. It is deliberately not on the main settings screen,
   because a score you can quietly redefine is a score that means nothing.

   THE BANDS. Tom set S and A and said F is failing; the middle is spaced from
   those two and lives in one array, so it is one edit.

   NOTHING IS PASS OR FAIL. Six and a half hours of a seven hour target is
   most of a night's sleep, not a zero. Every pillar scores between 0 and 1:
   full marks within 5% of target, nothing at all once 20% away, and a straight
   line between. Going OVER a target you are meant to reach - protein, sleep,
   steps - is full marks and never more, so a huge day cannot pad the week.
   Calories taper both ways, because both directions are a miss.

   TRAINING IS NOT IN THE AVERAGE. It raises the grade a whole letter, and
   without it S is unreachable. That shape is deliberate: it is the strongest
   lever in the score without ever taking anything away from you, which is
   what CLAUDE.md means by "never remove earned progress" and "design for
   month 6, not week 2". A penalty would win week two and lose month six.

   TWO CAPS, one rule. A day cannot exceed A if it was a rest day, or if the
   day is not over yet. Rest matters and you cannot rest your way to a
   physique; and at eleven in the morning nobody has earned an S, because the
   hard pillars have not happened yet.                                        */
/* The ladder of letters, and every rule below that grades a day, live in
   shared/grade.js since 2026-11-03, so the home screen's DAY PLAN card
   reads the same letter. The comments here still say why each rule is so. */
const RANKS = Grade.RANKS;
const rankFor = pct => RANKS.find(r => pct >= r.at) || RANKS[RANKS.length - 1];
const rankUp = (k, n) => {
  const i = RANKS.findIndex(r => r.k === k);
  return RANKS[Math.max(0, i - (n || 1))].k;
};
const rankCap = (k, cap) => {
  const i = RANKS.findIndex(r => r.k === k), c = RANKS.findIndex(r => r.k === cap);
  return i < c ? cap : k;
};
/* The other direction: a letter this day cannot go below, whatever the four
   numbers say. Tom, 2026-08-28: "a day trained can never be F." Training is
   the day's hardest thing to do and the one the other four are in service of,
   so a day you trained is not a failed day even if you ate badly and slept
   badly on top of it. */
const rankFloor = (k, floor) => {
  const i = RANKS.findIndex(r => r.k === k), f = RANKS.findIndex(r => r.k === floor);
  return i > f ? floor : k;
};
/* ── the adherence standards ──
   From Tom's table, 2026-08-29. Each pillar is a LADDER, not a percentage of
   a target: a number gets a letter directly, and the day is the average of
   the letters it earned.

   This replaces one curve doing four jobs. A curve has to decide how far off
   is "half marks", which is a question with a different answer for hours of
   sleep than it has for grams of protein. A ladder does not ask it - the
   table says what eight hours is worth and what six is worth, and that is
   the whole answer.

   Sleep and steps are absolute: eight hours is an S whatever you set your
   own target to. Calories and protein are ACCURACY - how close you landed to
   your own target, either side - because a target of 2,400 means something
   different for each person and being 400 over is as wrong as 400 under.

   Kept as a setting so the standards can be raised without a code change. */
const STANDARDS = () => Grade.standards();
/* Training is graded against the plan you set rather than a flat number,
   because four sessions out of four is not the same day's work as four out
   of six. Straight from the table, one column per weekly plan. A plan of two
   or three tops out at A: you cannot rest your way to an S. */
const TRAIN_STANDARD = () => S.get('trainStandard', {
  6: { 6: 'S', 5: 'A', 4: 'B', 3: 'C', 2: 'D', 1: 'E', 0: 'F' },
  5: { 5: 'S', 4: 'A', 3: 'B', 2: 'C', 1: 'D', 0: 'F' },
  4: { 4: 'S', 3: 'A', 2: 'B', 1: 'D', 0: 'F' },
  3: { 3: 'A', 2: 'B', 1: 'D', 0: 'F' },
  2: { 2: 'A', 1: 'C', 0: 'F' },
});
/** where a letter sits: S is 0, F is the last one */
const rankIndex = k => Grade.rankIndex(k);
/** the letter a number earns on a ladder, or F if it clears nothing */
function ladderLetter(rungs, v) { return Grade.ladderLetter(rungs, v); }
/** how close you landed to a target, as a percentage.

    `free` names the direction that costs nothing: 'over' means at or above
    the target is full marks, 'under' means at or below it is. Anything else
    counts both ways.

    Tom, 2026-09-03: "Going above protein is okay, the accuracy only counts
    for under." Two hundred grams against a target of a hundred and seventy
    five is not a miss by fourteen percent, it is the target met, and grading
    it as a C was the model being tidy rather than right. Protein is always
    'over'; calories are whichever the user picked. */
function accuracy(v, target, free) { return Grade.accuracy(v, target, free); }
/** the letter for one pillar on one day, or null if it does not apply */
function pillarLetter(id, v, target) { return Grade.pillarLetter(id, v, target); }
/** the training letter for a stretch, against the plan */
function trainLetter(sessions, perWeek, weeks) {
  const table = TRAIN_STANDARD();
  const plan = Math.max(2, Math.min(6, Math.round(num(perWeek, 4) || 4)));
  const col = table[plan] || table[4];
  /* Over more than a week the plan scales with it, and so does what you did. */
  const per = weeks > 0 ? sessions / weeks : sessions;
  const hit = Math.max(0, Math.min(plan, Math.round(per)));
  return col[hit] || 'F';
}
/** letters in, one letter out */
function averageLetter(letters) { return Grade.averageLetter(letters); }
/* ── which five ──
   The settle hours went with the model that needed them. A pillar used to be
   held out of today's average until its hour of the day, so that an unlogged
   evening meal did not read as a failure at noon. Every pillar is now in from
   midnight as an F and graded up, so there is no hour to wait for and nothing
   left to hold back. The `settle` setting is no longer read; a stored one is
   harmless and is left where it is rather than deleted out from under a
   backup. */
/* ── counting, or just sending ──
   Tom, 2026-09-17: "Sometimes my clients don't want to track calories at
   all... just have it be sent food."

   A client who ate well and never opened the food screen was graded as though
   she had eaten nothing. Calories and protein both read zero, which is the
   bottom of both ladders, so two of the four scored pillars were an F for a
   reason that was never about food: seven hours of sleep and a real day's
   eating came out as E, "barely there". The letter was reporting on logging
   and calling it adherence.

   Off, the two counted pillars leave the grade and one plain question takes
   their place: was the food sent today. That is an ordinary check field, so
   it gets a tile, a logging sheet, a chart, the spreadsheet and LOG's column
   for nothing, and turning counting back on keeps every day already answered.

   It is a setting per device, because there is no server to set it from. Tom
   turns it off on a client's phone when he sets them up. */
const countCal = () => Grade.countCal();
const SENT = Grade.SENT;
const PILLARS = () => Grade.pillars();
/* Training comes from TRAIN if it is there, and from a tracked yes/no in here
   if it is not. Naming a body part is itself a yes. */
function trainedOn(date) { return Grade.trainedOn(date); }
/* ── one day ── */
function dayScore(date) {
  /* Each pillar earns a letter off its own ladder and the day is the average
     of those letters; every pillar is in from midnight as an F and graded
     up (Tom, 2026-09-09). shared/grade.js does it, for here and the home
     screen alike. */
  const g = Grade.day(date);
  const today = date === Day.today(), ate = meals(date).length > 0;
  const scored = g.parts, letter = g.letter, pct = g.pct, pending = g.pending;

  /* ── a day you never opened is not a day you failed ──

     Every pillar with no reading scores zero, which is right for a day you
     used and missed on, and wrong for a day the app was not open. Those two
     were being counted as the same thing, so the seven days before you started
     were seven zeroes and the badge said F, 0% — on a morning with eight hours
     of sleep, twelve thousand steps and every gram of protein in.

     A first impression of F is not a motivator, it is a reason to close the
     app, and CLAUDE.md is explicit that progress starts above zero and that
     earned progress is never taken away. So a day with nothing on it at all is
     left out of the average rather than counted as a nought, and the card says
     how many days the number is actually built from.

     This is about the PAST. Today starts at F on purpose, because today is a
     day you are in the middle of rather than one you were absent for. */
  const used = ate || trainedOn(date) ||
    !!(Rec.get('day', date, '') || {}).note ||
    !!(Rec.get('day', date, '') || {}).rest ||
    Object.values(fields()).some(f => logged(date, f.id));

  return {
    date: date, pct: pct, letter: letter, parts: scored, pending: pending,
    used: used, today: today,
    trained: trainedOn(date),
    rest: !!(Rec.get('day', date, '') || {}).rest,
    partial: pending.length > 0,
  };
}
/* ── a stretch of days ──
   Today is never in here. It moves all day and a rank that moves all day is
   one you stop reading; it is shown beside this instead. */
function adherence(days) {
  const rows = [], from = countFrom();
  /* A fresh start or a chapter cuts the window: days before it are kept and still drawn
     on Trends, they just stop counting towards the letter. */
  for (let i = days; i >= 1; i--) {
    const d = Day.shift(Day.today(), -i);
    if (!from || d >= from) rows.push(dayScore(d));
  }
  const span = rows.length;
  /* Only days that were actually used. A day with nothing on it says nothing
     about how you did, so it says nothing about the average either. */
  const scored = rows.filter(r => r.pct != null && r.used);
  const touched = rows.filter(r => r.used);
  const pct = scored.length ? Math.round(scored.reduce((a, r) => a + r.pct, 0) / scored.length) : null;

  /* Training has its own ladder, graded against the plan you set: four out of
     four is not the same week's work as four out of six. */
  const sessions = rows.filter(r => r.trained).length;
  const perWeek = num(S.get('trainPerWeek', 4), 4);
  const want = perWeek * (span / 7);
  const trainK = trainLetter(sessions, perWeek, span / 7);
  const hitTraining = sessions >= Math.floor(want);

  /* No days to go on means no letter. Showing F would be inventing a verdict
     out of an absence of evidence. */
  const dayLetters = scored.map(r => r.letter).filter(Boolean);
  let k = dayLetters.length ? averageLetter(dayLetters) : (pct == null ? null : rankFor(pct).k);
  if (k) {
    /* Training is the fifth pillar, so it averages in with the rest rather
       than being bolted on afterwards - but it can still only ever help, so
       a bad training week never drags a good one below where it stood. */
    const withTrain = averageLetter(dayLetters.concat([trainK]));
    if (rankIndex(withTrain) < rankIndex(k)) k = withTrain;
    if (!hitTraining) k = rankCap(k, 'A');   /* no training, no S */
  }

  /* what is costing the most, by how much it gave up rather than by count */
  const lost = {};
  rows.forEach(r => r.parts.forEach(p => {
    lost[p.label] = (lost[p.label] || 0) + (1 - p.score);
  }));
  const worst = Object.entries(lost).filter(w => w[1] > 0.5)
    .sort((a, b) => b[1] - a[1]).slice(0, 3);

  return { pct: pct, rank: k ? RANKS.find(r => r.k === k) : null, days: days, span: span,
           from: span < days ? from : null, rows: rows,
           sessions: sessions, want: Math.floor(want), hitTraining: hitTraining,
           trainRank: trainK, perWeek: perWeek,
           worst: worst, scoredDays: scored.length, loggedDays: touched.length };
}
/* One day on its own. Today opens at F and is graded up; a rest day tops at A.

   Takes a date, because the badge sits on a screen you can step backwards
   through. It used to be today and only today, so stepping back a day left the
   letter reporting THIS morning - and at eight in the morning this morning has
   nothing graded, so a finished day from last week showed a dash. The letter
   was not missing, it was answering a question about a different day. */
function scoreFor(date) {
  const d = dayScore(date || Day.today());
  if (d.pct == null) return d;
  /* A day in the PAST that was never opened is left out rather than failed -
     not being there is not the same as not doing it. Today is different: you
     are in the middle of it, so it starts at F and climbs. */
  if (!d.used && !d.today) { d.pct = null; return d; }
  /* The letter comes off the pillars' own letters rather than being read back
     out of a percentage, so the two can never disagree. */
  let k = d.letter || rankFor(d.pct).k;
  if (d.trained) k = rankFloor(rankUp(k, 1), 'E');
  /* The not-over-yet cap at A is gone. It existed because the average only
     held the pillars that had settled, so an unfinished day could show an S
     off one reading and needed holding down. Now every pillar is in from
     midnight, so the letter is already honest about the whole day - and a day
     genuinely finished by six in the evening should be allowed to say so. */
  if (d.rest) k = rankCap(k, 'A');
  d.rank = RANKS.find(r => r.k === k);
  return d;
}
const todayScore = () => scoreFor(Day.today());
function goodDays() {
  if (KEPT.good) return KEPT.good;
  const t = Day.today(), out = [];
  for (let i = 14; i <= 92; i++) {
    const d = Day.shift(t, -i), s = scoreFor(d);
    /* B or better: the best of a thin month can be a C, and a C is not a good day */
    if (s && s.pct != null && s.rank && rankIndex(s.rank.k) <= rankIndex('B')) out.push({ d: d, s: s });
  }
  return (KEPT.good = out.sort((a, b) => b.s.pct - a.s.pct || (a.d < b.d ? 1 : -1)).slice(0, 5));
}
function predictWeight(w0, days, intakeOver, tdeeOver) {
  const e = TD.estimate();
  const tdee = tdeeOver != null ? tdeeOver : (e.predicted != null ? e.predicted : e.tdee);
  const intake = intakeOver != null ? intakeOver : calTarget().v;
  if (!tdee || !intake || !w0) return null;

  const P = TD.P();
  /* Per logged unit, not per pound — see TD.lbPer(). */
  const ed = (P.ed || 3500) * TD.lbPer();
  const perLb = (P.perLb || 13) * TD.lbPer();
  /* split the measured TDEE into the part that follows body mass and the part
     that does not, using this body as the reference point */
  const fixed = tdee - w0 * perLb;

  const out = [];
  let w = w0;
  for (let i = 0; i <= days; i++) {
    out.push({ i: i, w: w });
    const burn = fixed + w * perLb;
    w = w - (burn - intake) / ed;
    if (!isFinite(w) || w <= 0) break;
  }
  return { pts: out, tdee: tdee, intake: intake, settles: perLb > 0 ? (intake - fixed) / perLb : null };
}
/* raw weights as dots, the 7-day average as the line, the goal as a dash */
/* ── the prediction ──
   Two different questions, and the chart should answer both:

     the LINE OF REALITY is where you have to be to arrive on time
     the PREDICTION is where you will actually be if nothing changes

   Above the reality line and below the prediction is the only combination
   that means "on track and going to make it".

   The arithmetic: eat `intake` against a measured TDEE and the daily shortfall
   is `tdee - intake`, which at `ed` kilocalories per pound is that much weight
   a day. But TDEE is not a constant — a smaller body costs less to run, so the
   shortfall shrinks as you lose and the loss slows. Modelling that is the
   difference between a line that is roughly right for a fortnight and one that
   is still honest in three months, and it is why real weight loss curves
   rather than running straight into the floor.

   The part of TDEE that scales with mass is taken as `perLb` kcal per pound —
   the same population figure the estimator already falls back on. Whatever is
   left over is treated as fixed. That is a simplification, and it is the
   reason this is drawn as a thin dotted line rather than a promise.        */
/* What intake actually lands on `goal` in `days`, according to the same model
   the line is drawn from. Solved by bisection rather than algebra, because the
   model recomputes the burn each day and inverting that in closed form buys
   nothing — twenty-four halvings on a bounded range is exact to the calorie
   and takes no measurable time.

   Doing it this way matters: the obvious shortcut is deficit = (lb to lose ×
   kcal per lb) ÷ days, which is the LINEAR answer. Recommending a linear
   number beside a curved line means the app disagrees with itself, and the
   recommendation would leave you short. */
function intakeToReach(w0, goalW, days) {
  if (!w0 || goalW == null || days < 1) return null;
  const at = intake => {
    const pr = predictWeight(w0, days, intake);
    return pr ? pr.pts[pr.pts.length - 1].w : null;
  };
  let lo = 500, hi = 6000;
  if (at(hi) < goalW) return hi;      /* even eating freely you would get there */
  if (at(lo) > goalW) return null;    /* not reachable on any sane intake */
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (at(mid) > goalW) hi = mid; else lo = mid;
  }
  return Math.round((lo + hi) / 2);
}

/* ══════════════ TODAY, THE TILES ══════════════ */
/* ── the order of the tiles on Today ──
   One list of tile names, and the only truth about the order. The field tiles
   are named by field id; the two that are not fields are named `@protein` and
   `@spent`, with the @ so a field could never collide with one.

   Anything missing from the list keeps the position it would have had and
   sits after everything listed, so a field added tomorrow appears at the end
   rather than being dropped or jumping to the front.

   Settings has two arrows per field that do the same job. They write here
   too, or the arrows and the tiles would each hold a different opinion about
   the order and the last one you touched would appear to be the only one that
   worked. */
const tileOrder = () => S.get('tileOrder', []) || [];
const setTileOrder = keys => S.set('tileOrder', keys);
/** put a list in tile order, given how to read a name off each entry */
function inTileOrder(list, keyOf) {
  const ord = tileOrder();
  if (!ord.length) return list;
  const at = x => { const i = ord.indexOf(keyOf(x)); return i < 0 ? Infinity : i; };
  return list.map((x, i) => [x, i]).sort((a, b) => (at(a[0]) - at(b[0])) || (a[1] - b[1])).map(x => x[0]);
}
/* Which pillar a field is. The names in PILLARS are the ideas - sleep, steps,
   training - and a field is called whatever you called it, so the two are
   matched loosely on purpose. */
const pillarKey = id => /sleep/i.test(id) ? 'sleep' : /step/i.test(id) ? 'steps'
  : /^train/i.test(id) ? 'training' : id;
/* ── which measure is the big one ──
   Tom, 2026-09-04: "We can set one metric as the main tracked to replace
   calories." So the hero is a choice, not a hard-coded thing. Whatever is
   picked here is the big number on Today AND the big number on the share
   picture, because they read the same function and cannot disagree.

   A reading is: what it is called, where you are, what you were aiming at,
   and what to call the gap. Calories are the odd one, and only because they
   count DOWN - the number worth seeing is what is left in the day, not what
   is gone. */
function statReading(id, d) {
  const t = dayTotals(d);
  if (id === '@kcal') {
    const ct = calTarget(), left = ct.v - Math.round(t.kcal);
    return { id: '@kcal', label: 'Calories', now: left, target: ct.v, unit: '', word: 'left', over: left < 0 };
  }
  if (id === '@protein') {
    return { id: '@protein', label: 'Protein', now: Math.round(t.p),
             target: Math.round(TARGETS().p) || null, unit: 'g' };
  }
  const f = liveFields().filter(x => x.id === id)[0];
  if (!f) return null;
  const v = value(d, f.id);
  return { id: f.id, label: f.label, unit: f.unit || '', target: f.target || null,
           now: v == null ? null : (f.dec || f.measure === 'scale' ? r1(v) : Math.round(v)),
           over: v != null && f.dir === 'lte' && f.target && v > f.target };
}
/* Everything that could be the big one. Calories first because it is the
   default and the one most people mean. */
function heroChoices() {
  /* Not counting: neither is a reading any more, so neither is on offer. */
  return (countCal() ? [{ id: '@kcal', label: 'Calories' },
                        { id: '@protein', label: 'Protein' }] : [])
    .concat(liveFields().map(f => ({ id: f.id, label: f.label })));
}
const heroPick = () => S.get('heroStat', '@kcal');
function heroReading(d) {
  const pick = heroPick();
  /* A stored pick of calories or protein has to give way when counting goes
     off, or the top of Today is a number nothing can change any more. Steps
     takes over where it is tracked, because it is the one that moves all day
     and it is already the second thing most people look at. */
  if (!countCal() && (pick === '@kcal' || pick === '@protein')) {
    const live = liveFields();
    const stand = live.filter(f => /step/i.test(f.id))[0] || live[0];
    /* Every field off and nothing counted is a screen with no reading on it
       at all. Vanishingly unlikely, and still not a reason to throw. */
    return stand ? statReading(stand.id, d)
                 : { id: '', label: 'Today', now: null, target: null, unit: '', word: '' };
  }
  return statReading(pick, d) || statReading(countCal() ? '@kcal' : pick, d)
      || { id: '', label: 'Today', now: null, target: null, unit: '', word: '' };
}
/* ── which card comes first ──
   Tom, 2026-09-17: "Have status input islands be changeable in order."
   Right click either card, or hold it. One setting, so the side it sits on
   at the desk is the order it stacks in on the phone. */
function isleFirst() { return S.get('isleFirst', 'day') === 'journal' ? 'journal' : 'day'; }
/* A field with `days` is only due on those weekdays — 0 is Sunday. Without
   `days` it is due every day, which is what everything used to be. `slot` is
   just a word for when, printed next to it: "Sunday morning". */
const dueToday = (f, date) => !f.days || !f.days.length || f.days.indexOf(Day.dow(date || Day.today())) > -1;
/* What is still unlogged today, and therefore what the + offers and what the
   amber dot on it counts.

   Training is not in it. Tom, 2026-09-04: "Remove trained from the FAB." He
   is right, and for a reason worth writing down: STATUS does not own whether
   you trained. trainedOn() reads it out of TRAIN - a session, or any logged
   set - and only falls back to the tracked yes/no when TRAIN has nothing. So
   a + that offers you Trained is offering to hand-write a fact another app
   already knows, which is how two apps start disagreeing. The tile is still
   there and still tappable for the day TRAIN was not used. */
const outstanding = d => inTileOrder(
  liveFields().filter(f => f.once && dueToday(f, d) && !logged(d, f.id)
    && pillarKey(f.id) !== 'training'), f => f.id);
/* ── the quick add ──
   Two halves, and the top one empties itself.

   Above: whatever is still unlogged today, in the order the tiles are in on
   Today. Same list, same sequence, so the button is where the gap was — you
   look at the island, see a dash, open the sheet, and the thing is in the
   position you just looked at. That is the part worth keeping: while there is
   a list, it is the shortest path to the end of it, and it shrinks by one
   every time you use it.

   Below: four that never move. Mood, Energy, Food, Spending — the things you
   do more than once a day, so they can never be "done" and can never leave.
   They stay in the same four places whether the list above is five items or
   nothing, which is what makes the sheet learnable rather than something you
   read each time.

   So it builds itself until everything once-a-day is in, then it settles down
   to the four. The amber dot on the + tracks the top half exactly, and when
   the top half is empty the dot is gone.

   Food and Spending sit below rather than in the list because they are never
   finished either — hiding them behind an unweighed morning would mean not
   logging lunch until you had stood on a scale.

   Mood and Energy are looked up rather than assumed, so turning one off takes
   its button with it instead of leaving one that opens nothing. QUICK is the
   line to change to pick a different two. */
const QUICK = ['mood', 'energy'];
/* In the + sheet: its own switch if it has one, else Mood and Energy. */
function fabOn(f) {
  if (!f) return false;
  if (f.fab != null) return !!f.fab;
  return QUICK.indexOf(f.id) > -1 || QUICK.indexOf(String(f.label || '').toLowerCase()) > -1;
}
function quickField(key) {
  const all = Object.values(fields());
  return all.filter(f => f.on && (f.id === key || String(f.label).toLowerCase() === key))[0] || null;
}
/* ── half-life ──
   For anything with a `half` (hours): every dose decays on its own clock and
   what is left is the sum of them. 200mg of caffeine at 8am with a 5 hour
   half-life is 100mg at 1pm and 50mg at 6pm. Doses from yesterday still count,
   which is the whole point — that is why an evening coffee shows up in your
   sleep.                                                                    */
function remaining(f, when) {
  if (!f.half) return null;
  const now = when == null ? Date.now() : when;
  let total = 0;
  /* three half-lives back is 12% left; anything older is noise */
  const span = Math.ceil(f.half * 4 / 24) + 1;
  Day.last(span).forEach(date => {
    /* food counts here too: an evening coffee is why you are awake, whether
       it was logged as a dose or eaten as a meal */
    entries(date, f.id).forEach(e => {
      const hrs = (now - e.t) / 3600000;
      if (hrs < 0) return;
      total += e.v * Math.pow(0.5, hrs / f.half);
    });
  });
  return total;
}
/** when the level will next fall below `to` — the practical question */
function clearsAt(f, to) {
  const now = remaining(f);
  if (!now || now <= to) return null;
  return Date.now() + f.half * Math.log(now / to) / Math.log(2) * 3600000;
}
/* ── the doses you actually take ──
   A fixed chip list is a guess made once, by whoever wrote the library, about
   what a coffee is. It is wrong within a week: the shots you actually drink
   are 95, 160, 210, not the round 100/150/200/300 that shipped.

   So the chips are read back out of your own log: the last three distinct
   amounts, most recent first. Three because a row of six is a list to read
   rather than a target to hit, and because the fourth-most-recent dose is not
   a thing anyone reaches for.

   The library's list only stands in until you have logged three of your own,
   so a field added this morning still has something on it. After that it is
   entirely yours and it keeps following you as what you take changes.      */
/* Five, because he asked for five and three was a dose-shaped number: a dose
   has two or three sizes and a measurement has as many as you have had. */
const DOSE_CHIPS = 5;
function recentDoses(f) {
  const seen = Object.create(null), out = [];
  const days = Day.last(60);
  /* newest day first, and newest entry first within a day */
  for (let i = days.length - 1; i >= 0 && out.length < DOSE_CHIPS; i--) {
    const list = entries(days[i], f.id);
    for (let j = list.length - 1; j >= 0 && out.length < DOSE_CHIPS; j--) {
      /* a figure off a food label is not a dose you chose, so it is not
         offered back to you as one */
      if (list[j].src !== 'reading') continue;
      const v = r1(list[j].v);
      if (!v || seen[v]) continue;
      seen[v] = 1; out.push(v);
    }
  }
  (f.chips || []).forEach(v => { if (out.length < DOSE_CHIPS && !seen[v]) { seen[v] = 1; out.push(v); } });
  return out.sort((a, b) => a - b);
}
/* ── fast typing ──
   These ADD to what is in the box rather than replacing it, which is what
   makes a step count three taps instead of five digits.

   They used to be derived from the field's own step, and the arithmetic was
   right while the idea was wrong: weight steps by 0.1 and got +0.2 / +0.1,
   sleep got +1 / +0.5 / +0.1. Nobody adds a fifth of a pound to their body
   weight. A number you read off a scale is typed, not accumulated, and a row
   of buttons under it is noise on every single open.

   So a field says whether it wants them:

     `bump` on the field    exactly those, in that order — steps asks for
                            +1000 / +500 / +100
     a dose, and no bump    one button, its own step. Creatine is +5, caffeine
                            +50, water +0.5. A dose is the one thing you take
                            repeatedly in the same size, so one button covers
                            it and the rest comes off your own history below.
     anything else          none

   Which means weight and sleep get nothing, which is correct.              */
function bumpsFor(f) {
  if (f.bump && f.bump.length) return f.bump.filter(v => v > 0);
  if (f.measure === 'amount') { const b = num(f.step, 1) || 1; return b > 0 ? [b] : []; }
  return [];
}
/* how a field's value reads on its tile */
function halfLine(f) {
  if (!f.half) return null;
  const now = remaining(f);
  if (now == null || now < 1) return null;
  const gone = clearsAt(f, Math.max(1, (f.target || 0) * .25 || 25));
  return Math.round(now) + (f.unit || '') + ' still in body' +
    (gone ? ', down to a trace by ' + clock(gone) : '');
}
function tileValue(f, v) {
  if (v == null) return f.measure === 'check' ? '·' : '–';
  if (f.measure === 'check') return '✓';
  if (f.measure === 'scale') return r1(v);
  if (f.dec) return r1(v);
  return Math.round(v).toLocaleString();
}

/* ══════════════ THE JOURNAL ══════════════ */
/* Everything written on this day, plus any task still open from before it.

   An unfinished task is not finished because the date changed, so it comes
   with you. It stays one row on its original date — carrying it forward is a
   view, not a copy — which means the history stays honest and ticking a
   carried task closes the original rather than leaving a twin behind.

   Only tasks migrate. An entry, an event and an idea are records of a
   particular day and belong to that day. */
function notes(date) {
  /* Which day a line shows on is Journal.place in shared/journal.js: a todo
     with a `due` follows its due date (set in QUESTS, 2026-09-14), an open
     todo follows you forward, and a done one also shows on the day it was
     done. LOG, QUESTS and the home screen read the same rule. */
  return Journal.notes(date || Day.today()).sort(noteOrder);
}
/* Sorting. To-dos hold the top whatever else is chosen, because an open task
   is the one kind of line you need to see without looking for it. Everything
   below that follows the chosen order. */
/* Strip the view-only fields before storing.

   `key`, `date` and `carried` describe where a line is being *shown*, not what
   it is, and they must not end up in the payload. Setting them to undefined in
   an Object.assign does not remove them — the property is still there, and
   JSON only drops it on the way to storage. In memory the row keeps
   `key: undefined`, so the very next read overwrites the real key with
   nothing, and the row after that gets written to a fresh id called
   "undefined". Delete them properly. */
function bare(x) { return Journal.bare(x); }
/* The clock a line sorts by: its start. Tom, 2026-09-14: "use the start time
   for time sorting", replacing 2026-09-04's sorting a done task by when it was
   ticked. Journal.sortClock in shared/journal.js, which LOG uses too. */
function noteClock(x) { return Journal.sortClock(x); }
function noteOrder(a, b) {
  /* An open task holds the top whatever else is chosen: it is the one kind of
     line you need to see without looking for it. A DONE one does not - it has
     stopped being a task and gone back to being a thing that happened, which
     is exactly what everything else on this list is. */
  /* A todo moved to another day sinks to the bottom of the day it left, as >
     (Tom, 2026-09-14). */
  const top = x => x.movedAway ? 2 : (x.kind === 'todo' && !x.done && !x.cancelled) ? 0 : 1;
  if (top(a) !== top(b)) return top(a) - top(b);
  const mode = S.get('noteSort', 'manual');
  if (mode === 'manual') return (a.ord || 0) - (b.ord || 0);
  if (mode === 'time') {
    if (noteClock(a) !== noteClock(b)) return noteClock(a) - noteClock(b);
    return (a.t || 0) - (b.t || 0);
  }
  return mode === 'oldest' ? (a.t || 0) - (b.t || 0) : (b.t || 0) - (a.t || 0);
}


/* ══════════════ WHAT A SCREEN SHOWS ══════════════ */
/* Everything the first card holds, in order. `o.money` false leaves money out
   of a picture that goes to someone else. */
function tiles(d, o) {
  o = o || {};
  const t = dayTotals(d), h = heroReading(d), made = [];
  /* Which of these the grade is built from. A pillar keeps the full
     treatment; everything else steps back. */
  const live = PILLARS(), isPillar = id => live.indexOf(pillarKey(id)) > -1;
  /* What the big number ACTUALLY turned out to be, not what was stored. The two
     differ when a client stops counting calories: steps goes up there instead,
     and filtering on the stored pick left steps on screen twice. */
  const heroId = h.id || heroPick();
  liveFields().filter(f => f.tile !== 0 && dueToday(f, d) && f.id !== heroId).forEach(f => {
    const v = value(d, f.id);
    /* An edge outranks a target: being outside one is the thing to notice,
       whether or not you also hit what you were aiming at. */
    const over = v != null && ((f.target && f.dir === 'lte' && v > f.target) ||
      (f.min != null && v < f.min) || (f.max != null && v > f.max));
    /* a decaying field says what is still in you under its label, because the
       total you took today stops being the interesting number by mid-afternoon */
    const lf = f.half && Day.isToday(d) ? remaining(f) : null;
    made.push({ key: f.id, go: 'field', label: f.label, val: tileValue(f, v), unit: f.unit || '', todo: v == null,
      pillar: isPillar(f.id), over: !!over, pct: f.target && v != null ? v / f.target : null,
      sub: lf != null && lf >= 1 ? Math.round(lf) + (f.unit || '') + ' still in body' : '' });
  });
  if (countCal() && heroId !== '@protein') {
    made.push({ key: '@protein', go: 'food', label: 'Protein', val: Math.round(t.p) + '/' + Math.round(TARGETS().p), unit: 'g',
      todo: !t.p, pillar: true, over: false, pct: t.p / (TARGETS().p || 1), sub: '' });
  }
  if (o.money !== false && S.get('spendTile', 0)) {
    const m = dayMoney(d);
    made.push({ key: '@spent', go: 'money', label: 'Spent', val: Math.round(m).toLocaleString(), unit: '₱', todo: !m,
      pillar: false, over: false, pct: null, sub: '' });
  }
  const f = liveFields().filter(x => x.id === h.id)[0];
  return {
    hero: { id: h.id, label: h.label, now: h.now, target: h.target, word: h.word || h.unit || h.label.toLowerCase(), over: !!h.over, go: f ? 'field' : 'food' },
    tiles: inTileOrder(made, x => x.key),
    part: partSaid(d),
  };
}
/* what a day marked as not fully logged says about itself, or '' */
function partSaid(d) {
  if (!dayUntracked(d)) return '';
  const un = dayUnlogged(d), t = dayTracked(d);
  const said = [t != null && t < 100 ? t + '% of food tracked' : '', un ? un + (un === 1 ? ' meal' : ' meals') + ' not logged' : ''].filter(Boolean).join(', ');
  return said.charAt(0).toUpperCase() + said.slice(1);
}

/* ── logging one measure ── */
/* one reading on the day, and whether it can be taken back from here: a food,
   a journal line and a BLOCK tick have no row of their own to delete */
const entrySaid = (f, e) => ({ v: r1(e.v) + (f.unit ? ' ' + f.unit : ''), from: e.food || (fromElsewhere(e) ? (e.src === 'block' ? 'BLOCK tick' : 'journal') : ''),
  at: clock(e.t), et: e.src === 'reading' ? e.et : null });
const entriesSaid = (f, d) => entries(d, f.id).slice().reverse().map(e => entrySaid(f, e));
function sheet(f, d) {
  if (f.measure === 'check') return { kind: 'check', on: logged(d, f.id) };
  if (f.measure === 'scale') {
    const vals = [];
    for (let v = Journal.scaleLo(f); v <= Journal.scaleHi(f); v++) vals.push({ v: v, say: Journal.scaleWord(f, v) });
    return { kind: 'scale', title: f.label, vals: vals, list: entriesSaid(f, d) };
  }
  const dose = f.measure === 'amount';
  let last = null;
  if (!dose) {
    const back = Day.last(30, Day.shift(d, -1));
    for (let i = back.length - 1; i >= 0; i--) {
      const v = value(back[i], f.id), ago = v == null ? 0 : Day.diff(d, back[i]);
      if (v != null) { last = { v: v, say: 'Last ' + v + (f.unit ? ' ' + f.unit : '') + ' · ' + (ago === 1 ? 'yesterday' : ago + ' days ago') }; break; }
    }
  }
  /* Tom, 2026-09-05: "Just have an option to enable selecting the last 5
     entries as a quick pick." `recent` is what was logged, `list` exactly what
     the measure says, `none` no buttons at all. */
  const mode = f.picks || (dose ? 'recent' : (f.chips && f.chips.length ? 'list' : 'recent'));
  const list = dose ? entriesSaid(f, d) : [];
  return {
    kind: 'number', dose: dose, title: f.label + (Day.isToday(d) ? '' : ' · ' + Day.short(d)),
    /* for anything that wears off, what is still in you now */
    note: (Day.isToday(d) ? halfLine(f) : null) || '',
    v: dose ? null : value(d, f.id), step: f.step || 1, dec: f.dec ? 1 : 0, unit: f.unit || '',
    picks: mode === 'none' ? [] : mode === 'list' ? (f.chips || []) : recentDoses(f), bumps: bumpsFor(f), last: last,
    total: list.length ? 'Today: ' + r1(value(d, f.id)) + (f.unit ? ' ' + f.unit : '') : '', list: list,
  };
}
/** a reading saved. `hit` is on target, `done` the last thing due that day */
function log(d, fid, v) {
  if (v == null || !isFinite(v)) return { error: 'Type a number first' };
  if (notReal(fid, v)) return { error: 'A weigh-in has to be above 0' };
  const f = field(fid) || {}, was = outstanding(d).length, e = f.once ? [] : evList(d, fid).slice();
  e.push({ t: Date.now(), v: v });
  Rec.set('ev', d, fid, { e: e });
  /* Tom, 2026-09-14: "Day Complete coming up too early." Only on the log that
     cleared the last one. */
  return { hit: !!f.target && (f.dir === 'lte' ? v <= f.target : v >= f.target), done: was > 0 && !outstanding(d).length };
}
/** what the + offers: what is still due, then the ones that are never done */
function quickAdd(d) {
  return {
    warn: Day.isToday(d) ? '' : 'Logging into ' + Day.label(d) + ', not today.',
    due: outstanding(d).map(f => ({ id: f.id, label: f.label, aim: f.target ? (f.dir === 'lte' ? '≤' : '≥') + ' ' + f.target + (f.unit ? ' ' + f.unit : '') : '' })),
    always: inTileOrder(liveFields().filter(fabOn), f => f.id).map(f => ({ id: f.id, label: f.label })),
  };
}

/* ── the working behind a letter ── */
function dayWork(date) {
  const sc = scoreFor(date), k = sc && sc.rank ? sc.rank.k : (sc && sc.letter) || null, parts = (sc && sc.parts) || [];
  const rows = parts.map(pt => ({
    label: pt.label, k: pt.letter,
    val: (pt.val == null ? '–' : (pt.val % 1 ? r1(pt.val) : Math.round(pt.val)).toLocaleString()) + (pt.target ? ' / ' + pt.target.toLocaleString() : '') + (pt.unit ? ' ' + pt.unit : ''),
    note: pt.partial ? 'not fully logged' : pt.acc != null ? Math.round(pt.acc) + '% accurate' : '',
  }));
  /* Training is a lever on the letter and not in the average, so it reads as a
     fact, with no letter beside it and nothing said about what it did to the
     grade (Tom, 2026-09-05: "Absolutely remove it"). */
  if (parts.length && sc.trained) rows.unshift({ label: 'Trained', val: 'yes', k: '', yes: true, note: '' });
  return { k: k, pct: sc && sc.pct != null ? sc.pct : null, say: sc && sc.rank ? sc.rank.say : 'nothing logged on this day',
    rows: rows, pending: (sc && sc.pending) || [], rest: !!(sc && sc.rest) };
}

/* ── the journal ── */
const SORTS = [['manual', 'As you arranged them'], ['time', 'By time'], ['newest', 'Newest first']];
const sortSaid = () => SORTS.filter(s => s[0] === S.get('noteSort', 'manual'))[0] || SORTS[0];
/** the next way to sort, saved; hands back the words for it */
function sortNext() {
  const i = SORTS.indexOf(sortSaid()), n = SORTS[(i + 1) % SORTS.length];
  S.set('noteSort', n[0]);
  return n[1];
}
/** the day's lines as they stand, and the to-dos from before the count starts,
    which fold into one line so coming back does not open on a wall of them */
function journal(d) {
  const tasks = S.get('bulletTasks', 1) !== 0, from = countFrom();
  /* a todo made in STATUS shows whatever is set: not hidden with the tasks, and
     not folded away by a fresh start (Tom, 2027-01-02) */
  const old = x => x.here !== 'status' && !!from && d >= from && x.kind === 'todo' && !x.done && !x.cancelled && !!x.carried && (x.due || x.date) < from;
  const all = notes(d).filter(x => x.kind !== 'para' && (tasks || x.kind !== 'todo' || Journal.madeInStatus(x))), n = all.filter(old).length;
  /* `tasks`: whether the add-a-todo button shows, which the Windows STATUS asks.
     Always, since one made here always shows (Tom, 2027-01-02) */
  return { tasks: true, all: all, old: old, fold: n,
    foldSaid: n ? n + ' to-do' + (n === 1 ? '' : 's') + ' from before ' + ((countWhy() || {}).kind === 'chapter' ? 'this chapter' : 'your fresh start') : '',
    summary: (Rec.get('day', d, '') || {}).note || '' };
}
/* The day's summary, written the way LOG's saveSummary writes it: the rest
   of the day row carried across, an empty summary taken off. */
function saveSummary(d, text) {
  const v = String(text || '').trim(), cur = Rec.get('day', d, '') || {};
  if ((cur.note || '') === v) return false;
  const next = Object.assign({}, cur, { note: v });
  if (!v) delete next.note;
  if (Object.keys(next).length) Rec.set('day', d, '', next); else Rec.del('day', d, '');
  return true;
}
const publishNotes = d => Journal.publishNotes(d || Day.today(), ME);
/* A new entry or event is what he is on now, so any line Track left running
   gets its length (Tom, 2026-10-18). A todo is a plan and an idea a thought on
   the way past, so neither stops it. */
function addLine(d, kind, text, extra) {
  if ((kind === 'entry' || kind === 'event') && g.Strip) g.Strip.stop();
  return Journal.add(d, kind, text, extra, ME);
}
const feelAsked = () => S.get('bulletFeel', 1) !== 0;
/** the boxes a line opens with. `wrote` is when it was written, the start a
    line with none falls back to */
function lineForm(x) {
  const wrote = !x.key ? '' : Journal.wroteAt(x);
  return { at: x.at || '', by: x.by || Journal.endAt(x.at, x.dur) || '', wrote: wrote, start: x.at || (x.notime ? '' : wrote),
    end: Journal.endAt(x.at || wrote, x.dur) || (x.kind === 'todo' ? x.by || '' : '') };
}
/** a line saved, new or old. `a` is what the boxes hold: {kind, text, at, by,
    end, endTouched, startCleared, mood, feel, track}. Hands back {error} or
    {key} */
function saveLine(x, d, a) {
  const text = String(a.text || '').trim(), kind = a.kind, isNew = !x.key, own = x.date || d;
  if (!text) return { error: 'Nothing to save' };
  const timed = kind !== 'todo' && Journal.asks('times', kind), todoTimed = kind === 'todo' && Journal.asks('times', 'todo');
  const moodOn = Journal.asks('mood', kind), feelOn = feelAsked(), moodVal = a.mood != null && a.mood !== '' ? +a.mood : null;
  const atVal = a.at || '', endVal = a.end || '', wrote = lineForm(x).wrote;
  let byVal = a.by || '', key = x.key;
  /* the start and the length the two boxes say, or nulls */
  const endSpan = () => {
    if (!endVal) return { at: atVal || null, dur: null };
    const s = atVal || wrote || Journal.hhmm(Date.now());
    return { at: s, dur: Journal.spanMins(s, endVal) };
  };
  if (isNew) {
    const ex = {};
    if (timed) {
      const sp = endSpan();
      if (sp.at && (atVal || sp.dur)) ex.at = sp.at;
      if (sp.dur) ex.dur = sp.dur;
    }
    if (todoTimed) { if (atVal) ex.at = atVal; if (byVal) ex.by = byVal; }
    if (moodOn && moodVal != null) ex.mood = moodVal;
    if (moodOn && feelOn && a.feel) ex.feel = a.feel;
    /* Track: the clock runs from now, and the time is now unless set */
    if (a.track) { ex.run = g.Strip.runFrom(d, ex.at); delete ex.dur; if (!ex.at) ex.now = true; }
    key = addLine(d, kind, text, ex);
    if (moodOn && moodVal != null) {
      const nr = Rec.get('note', d, key) || {};
      Journal.moodToDay(d, key, moodVal, nr.at, nr.t);
    }
  } else {
    /* time tracking switched off reads no time out of the words */
    const pz = Journal.readLine(text, d);
    /* a range typed on a todo is its start and its end */
    if (kind === 'todo' && pz.at && pz.dur) {
      byVal = Journal.minsHM(+pz.at.split(':')[0] * 60 + (+pz.at.split(':')[1] || 0) + pz.dur); pz.dur = null;
    }
    /* What the sheet did not show is carried across as it was: a kind whose
       times or mood are switched off keeps what it already had (root
       CLAUDE.md, only write what you have shown). An untouched End on a line
       with no start leaves it with no start. */
    let at = x.at || null, dur = x.dur || null;
    const untouched = !a.endTouched && atVal === (x.at || '') && kind === x.kind;
    if (todoTimed) { at = atVal || null; dur = null; }
    else if (timed && !untouched) {
      const sp = endSpan();
      at = atVal || (a.endTouched ? sp.at : (x.at || null));
      dur = sp.dur;
    }
    /* Tom, 2026-10-19: "If I delete a time from a bullet, then that bullet is
       timeless." */
    const timeless = timed && !pz.at && !pz.dur && !atVal && !endVal && (a.startCleared || x.notime);
    if (timeless) { at = null; dur = null; }
    Rec.set('note', own, x.key, Object.assign(bare(x), {
      kind: kind, text: pz.text,
      /* made a todo here, so it is one of STATUS's */
      here: kind === 'todo' && x.kind !== 'todo' ? 'status' : x.here,
      /* A time typed into the line still wins: it is the more recent thing
         the person did. */
      at: pz.at || at,
      dur: pz.dur || dur,
      /* a length that was typed or ended stops the clock Track started */
      run: (pz.dur || dur || timeless) ? undefined : x.run,
      notime: timeless ? 1 : undefined,
      mood: moodOn ? moodVal : (x.mood != null ? x.mood : null),
      /* switched off, a feeling already on the line is left as it was */
      feel: moodOn && feelOn ? (a.feel || null) : (x.feel || null),
      by: kind === 'todo' ? (todoTimed ? (byVal || null) : (x.by || null)) : null,
      /* You set it, so it is yours: a later tick puts this aside rather
         than over the side, and un-ticking hands it back. */
      byAuto: 0,
    }));
    if (moodOn) {
      const nr = Rec.get('note', own, x.key) || {};
      Journal.moodToDay(own, x.key, moodVal, nr.at, nr.t);
    }
  }
  publishNotes(d);
  return { key: key };
}
/** a running line stopped: how long it ran becomes its length */
const ranFor = x => Math.max(1, Math.round((Date.now() - x.run) / 60000));
function stopLine(x, d) { Rec.patch('note', x.date || d, x.key, { dur: ranFor(x), run: undefined }); publishNotes(d); }
/** a line taken out, with its Mood reading; hands back the way to undo it */
function dropLine(x, d) {
  const own = x.date || d, keep = bare(x);
  Rec.del('note', own, x.key); publishNotes(own);
  Journal.moodToDay(own, x.key, null);
  return () => {
    Rec.set('note', own, x.key, keep); publishNotes(own);
    if (keep.mood != null && keep.mood !== '') Journal.moodToDay(own, x.key, +keep.mood, keep.at, keep.t);
  };
}
function moveLine(d, x, dir) {
  const list = notes(d).filter(y => y.kind !== 'para');
  const i = list.findIndex(y => y.key === x.key), j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return false;
  list.splice(j, 0, list.splice(i, 1)[0]);
  list.forEach((y, n) => Rec.set('note', y.date || d, y.key, Object.assign(bare(y), { ord: n })));
  return true;
}

/* ══════════════ FOOD ══════════════
   Out of status/index.html on 2026-12-30 with the rest: what the Food tab
   says, what a typed row writes, how much of a food was eaten, and a meal or
   a food changed. shared/food.js holds a food's servings and the guess; this
   is the day's side of it. */
const Food = g.Food || {};
/* an amount in whatever unit it was typed in: UI.amount, or whatever a host
   with no page hands over */
hooks.amount = (t, u) => g.UI && g.UI.amount ? g.UI.amount(t, u) : num(t);
let seq = 0;
const uid = () => Rec.USER + '-' + Date.now().toString(36) + '-' + (seq++).toString(36) + Math.random().toString(36).slice(2, 5);
/* A food's id is its key, whatever its payload says: a food written without
   one was logged under "undefined" and split into ghost copies (2026-11-16). */
const foods = () => { const m = Rec.map('food'); for (const k in m) m[k].id = k; return m; };
const FOODCOLS = [['p', 'Protein'], ['c', 'Carbs'], ['f', 'Fat'], ['kcal', 'Cals']];
const NUT_UNIT = { p: 'g', c: 'g', f: 'g', na: 'mg', k: 'mg', ca: 'mg', caff: 'mg', kcal: '', price: '' };
const ERRS = [[0, 'Sure'], [.1, '±10%'], [.2, '±20%'], [.3, '±30%']];
const errTag = e => (num(e, 0) || 0) > 0 ? '±' + Math.round(e * 100) + '%' : '';
const macroKcal = (p, c, f) => (p == null && c == null && f == null) ? null
  : Math.round((p || 0) * 4 + (c || 0) * 4 + (f || 0) * 9);
/* logged from a saved food, here or in KITCHEN: its numbers come from the food */
const lockedMeal = x => !!(x.fid || x.src === 'kitchen');
const foodFig = (k, v) => k === 'kcal' ? String(Math.round(v)) : String(r1(v));
/* grams (or ml) in one logged meal: frozen on it when logged, else read off
   its unit, else off its food's weight for one unit */
function mealGrams(x) {
  if (!x) return null;
  if (num(x.gr) != null) return { v: num(x.gr), u: x.gu || 'g' };
  const u = String(x.unit || '').trim().toLowerCase();
  if ((u === 'g' || u === 'ml') && num(x.amt) != null) return { v: num(x.amt), u: u };
  const fd = x.fid && foods()[x.fid];
  const wt = fd && fd.base && !Food.weighed(fd) ? num(fd.base.wt, 0) : 0;
  if (wt > 0 && num(x.amt) != null && String(fd.base.unit || '').trim().toLowerCase() === u) return { v: num(x.amt) * wt, u: 'g' };
  return null;
}
/* ── how many of them ──
   Tom, 2026-09-17: "Status Food multiples entry needs polishing, shows up as
   just 1 serving but other numbers are correct." A leading "1 " is dropped
   when a count goes in front, so three of a "1 scoop" serve reads `3 × scoop`. */
function serveLabel(serve, mult) {
  const label = String((serve && serve.label) || '');
  const per = num(serve && serve.mult, 1) || 1;
  const qty = mult / per;
  if (!(qty > 0) || Math.abs(qty - 1) < 0.001) return label;
  return r1(qty) + ' × ' + label.replace(/^1\s+/, '');
}
/* The serving a logged meal was counted in, found by its words among its
   food's serving sizes. Null for a one-off, a food since deleted, or a meal
   logged by weight or to a target. */
function meal1Serve(x) {
  const fd = x && x.fid && foods()[x.fid];
  if (!fd || !fd.base) return null;
  const said = String(x.serve || '').replace(/^[\d.]+\s*×\s*/, '1 ').trim();
  return Food.serves(fd).find(s => s.label === said || s.label === String(x.serve || '')) || null;
}
/* ══ eating out is money leaving an account ══
   The price on a meal is normally the VALUE of what you ate, not a payment.
   A restaurant breaks that, so the account is the switch: name one and the
   meal becomes a real spend as well, keyed off the meal, so the two can never
   disagree; leave it blank and nothing changes. */
function mealSpend(date, key, row) {
  const id = 'meal-' + key;
  const paid = row && row.acct && (num(row.price, 0) || 0) > 0;
  if (!paid) { if (Rec.get('spend', date, id)) Rec.del('spend', date, id); return; }
  Rec.set('spend', date, id, {
    amt: num(row.price, 0) || 0, acct: row.acct, note: row.name,
    t: row.t || Date.now(), viaMeal: key,
  });
}
/** one serving of a saved food logged on day `d`; hands back the meal's key */
function logMeal(d, fd, mult, label, extra) {
  const s = Food.scale(fd, mult);
  const row = { fid: fd.id, name: fd.name, serve: label, unit: fd.base.unit, t: Date.now() };
  /* a mineral or caffeine the food does not state is not known, never 0 */
  Food.NUTS.forEach(n => { if (/^(p|c|f|kcal)$/.test(n) || num(fd.base[n]) != null) row[n] = s[n]; });
  row.price = s.price; row.amt = s.amt; row.mult = mult;
  const gp = Food.gramsPer(fd);
  if (gp) { row.gr = gp * mult; row.gu = Food.gramWord(fd); }
  /* calories the food works out from its macros stay worked out on the meal */
  if (fd.base.kx) row.kx = 1;
  Object.assign(row, extra || {});
  const key = uid();
  Rec.set('meal', d, key, row);
  mealSpend(d, key, row);
  Rec.set('food', null, fd.id, Object.assign({}, fd, { uses: (fd.uses || 0) + 1, last: Day.today() }));
  return key;
}
/** a meal taken out; hands back the way to undo it */
function dropMeal(d, key) {
  const was = Rec.get('meal', d, key);
  if (!was) return null;
  Rec.del('meal', d, key); mealSpend(d, key, null);
  return () => { Rec.set('meal', d, key, was); mealSpend(d, key, was); };
}
/* The time a meal was eaten, at the right end of its grey line (Tom,
   2026-12-02). Tom, 2026-09-18: "Food entry should have a time stamp". */
const mealAt = x => x.at || (x.t ? Journal.hhmm(x.t) : '');
/* how much, in his words: "1 Bottle", "x grams", "100 grams" */
const gramWords = q => q ? (q.v >= 100 ? Math.round(q.v) : r1(q.v)) + (q.u === 'ml' ? ' ml' : ' grams') : '';
/** the grey line under a meal's name, in pieces: {t, guess} */
function mealMarks(x) {
  const bits = [], put = (t, guess) => { if (t) bits.push({ t: String(t), guess: !!guess }); };
  if (lockedMeal(x)) {
    /* How much, said once. Tom, 2026-12-02: "Remove the word serving its
       redundant", "I only need to see 200g not .2x", and in his mockup "1
       Bottle", "100 grams". A meal logged by weight, to hit, or a part of a
       serving says its grams; a whole number of servings says how many, in
       the food's own unit where it has one (1 bottle) or of his own serving
       (2 Scoop). The count is read off `mult`, never trusted from old words
       (Tom, 2026-09-18, "1 Serving bug still persists"). */
    const mult = num(x.mult, 1) || 1;
    const said = String(x.serve || '');
    const q = mealGrams(x);
    const whole = n => n > 0 && Math.abs(n - Math.round(n)) < 0.001;
    const fdm = x.fid && foods()[x.fid];
    const bare = said.replace(/^[\d.]+\s*×\s*/, '');
    const own = meal1Serve(x) || (fdm && fdm.base ? Food.serves(fdm).find(s => s.label === bare) : null) || null;
    const mine = own && !/^1 serving\b/.test(own.label) && !/^100 (g|ml)$/.test(own.label);
    const unit = String(x.unit || '').trim();
    const perUnit = unit && !/^(g|ml|serving|servings)$/i.test(unit);
    if (/^[\d.]+ ?(g|ml)$/i.test(said) || /^to (target|hit)\b/.test(said)) {
      put(q ? gramWords(q) : said);
    } else if (mine && whole(mult / (num(own.mult, 1) || 1))) {
      put(Math.round(mult / (num(own.mult, 1) || 1)) + ' ' + own.label);
    } else if (!mine && whole(mult)) {
      const n = Math.round(mult * (perUnit ? (num(fdm && fdm.base && fdm.base.amt, 1) || 1) : 1));
      put(n + ' ' + (perUnit ? unit : n === 1 ? 'serving' : 'servings'));
    } else if (q) {
      put(gramWords(q));
    } else if (x.amt != null) {
      put(r1(x.amt) + ' ' + unit);
    }
  }
  if (x.src === 'journal') put('journal');
  if (x.gs === 'wait') put(x.shot ? 'guessing from the photo' : 'guessing', 1);
  else if (x.gs === 'claude') put('guess ' + Math.round(num(x.lo, 0)) + ' to ' + Math.round(num(x.hi, 0)) + ' kcal' + (x.gserve ? ', ' + x.gserve : ''), 1);
  else if (errTag(x.err)) put(errTag(x.err));
  if (x.acct) put(x.acct);
  return bits;
}
/** the figures of a meal, a draft or a past one-off as its boxes show them.
    Worked-out calories stay out of the box and show as its dim hint. */
function mealFigs(x) {
  const o = {};
  FOODCOLS.forEach(k => { const v = num(x && x[k[0]]); o[k[0]] = v == null || (k[0] === 'kcal' && x.kx) ? '' : foodFig(k[0], v); });
  return o;
}
/** the day's totals at the top of Food */
function foodSum(d) {
  const t = dayTotals(d), tg = TARGETS(), ct = calTarget(), left = ct.v - Math.round(t.kcal);
  /* Every macro gets a bar. A targeted one fills toward its target. An
     untargeted one fills by its share of the calories you actually ate — 4
     kcal a gram for protein and carbohydrate, 9 for fat — so it still shows
     the shape of the day without inventing a goal you never set. */
  const on = S.get('macroOn', { p: 1, c: 1, f: 1 }), KCALG = { p: 4, c: 4, f: 9 };
  const macros = [['p', 'Protein'], ['c', 'Carbs'], ['f', 'Fat']].map(row => {
    const k = row[0], v = t[k] || 0;
    if (on[k]) {
      const lim = tg[k] || 0, pct = lim ? v / lim : 0;
      return { key: k, label: row[1], on: true, over: k !== 'p' && v > lim, say: Math.round(v) + ' / ' + Math.round(lim), pct: Math.min(100, Math.round(pct * 100)) };
    }
    const share = t.kcal > 0 ? (v * KCALG[k]) / t.kcal : 0;
    return { key: k, label: row[1], on: false, over: false, say: Math.round(v) + 'g · ' + Math.round(share * 100) + '%', pct: Math.min(100, Math.round(share * 100)) };
  });
  const bits = [];
  if (on.p) bits.push(Math.max(0, Math.round(tg.p - t.p)) + 'g protein to go');
  /* the calorie band sat on the Calories bar; it is the one doubt that
     changes a decision, so it moved here rather than going */
  if (t.kerr >= 25) bits.push('±' + Math.round(t.kerr) + ' kcal guessed');
  bits.push(Math.round(t.na) + 'mg sodium', Math.round(t.k) + 'mg potassium');
  if (ct.src === 'tdee') bits.push('target from measured TDEE');
  if (ct.src === 'macros') bits.push('calories from macros');
  return { left: left, of: ct.v || 0, over: left < 0, macros: macros, note: bits.join(' · '), price: t.price };
}
/** his foods, most used first, and what he typed before and never saved */
function findFoods(term, n, m) {
  term = String(term || '').trim().toLowerCase();
  const all = Object.values(foods()).filter(f => f.base && (!term || (f.name + ' ' + (f.brand || '')).toLowerCase().indexOf(term) > -1))
    .sort((a, b) => (b.uses || 0) - (a.uses || 0) || String(a.name).localeCompare(String(b.name)));
  const list = all.slice(0, n);
  const past = Food.oneOffs().filter(o => (!term || o.key.indexOf(term) > -1) && !all.some(f => String(f.name).trim().toLowerCase() === o.key)).slice(0, m);
  return { foods: list, past: past, any: all.length > 0 };
}
const figSay = (k, p) => [num(k) != null ? Math.round(num(k)) + ' kcal' : '', num(p) != null ? r1(num(p)) + 'p' : ''].filter(Boolean);
/** a name he has logged before, exactly: the numbers that go with it */
function foodNamed(name) {
  const key = String(name || '').trim().toLowerCase();
  if (!key) return null;
  const f = Object.values(foods()).find(f => String(f.name).trim().toLowerCase() === key);
  if (f && f.base) { const sv = Food.dflt(f); return Food.scale(f, sv ? sv.mult : 1); }
  return Food.oneOffs().find(o => o.key === key) || null;
}
/** A typed row left: logged, changed, emptied, or half a row still.
    `key` is the meal's, or null for a new row; `v` the four figures, null for
    a blank. Hands back `as`: 'none' nothing typed or nothing changed, 'half'
    figures with no name, 'asked' a meal waiting for a guess, 'saved', or
    'gone' with `undo`. */
function saveTyped(d, key, name, v) {
  name = String(name || '').trim();
  const any = FOODCOLS.some(k => v[k[0]] != null);
  const kx = v.kcal == null ? macroKcal(v.p, v.c, v.f) : null;
  const put = row => {
    ['p', 'c', 'f'].forEach(k => { if (v[k] != null) row[k] = v[k]; else delete row[k]; });
    if (v.kcal != null) { row.kcal = v.kcal; delete row.kx; }
    else if (kx != null) { row.kcal = kx; row.kx = 1; }
    else { delete row.kcal; delete row.kx; }
    return row;
  };
  const fresh = o => Object.assign({ fid: null, food: '', name: name, amt: 1, unit: 'serving', serve: 'one off', t: Date.now() }, o);
  if (key) {
    const was = Rec.get('meal', d, key);
    if (!was) return { as: 'none' };
    /* A guessed meal: a new name asks again, a typed number makes the figures
       his own, and boxes left as they were keep the guess. */
    if (was.gs) {
      const figs = mealFigs(was), same = FOODCOLS.every(k => (v[k[0]] == null ? '' : foodFig(k[0], v[k[0]])) === figs[k[0]]);
      const renamed = name && name !== was.name;
      if (same && !renamed) return { as: 'none' };
      if (same || (was.gs === 'wait' && !any)) {
        if (!renamed) return { as: 'none' };
        const next = Food.guess.drop(Object.assign({}, was));
        next.name = name; next.gs = 'wait';
        FOODCOLS.forEach(k => { delete next[k[0]]; }); delete next.kx;
        Rec.set('meal', d, key, next);
        return { as: 'asked', key: key };
      }
    }
    /* every number taken out: the meal goes, with an undo */
    if (!any) return { as: 'gone', name: was.name, undo: dropMeal(d, key) };
    /* merged into what is there: price, account, sodium and the rest of a
       one-off stay as they were */
    const next = put(was.gs ? Food.guess.drop(Object.assign({}, was)) : Object.assign({}, was));
    if (name) next.name = name;
    if (JSON.stringify(next) === JSON.stringify(was)) return { as: 'none', name: was.name };
    Rec.set('meal', d, key, next); mealSpend(d, key, next);
    return { as: 'saved', key: key, row: next };
  }
  if (!name) return { as: any ? 'half' : 'none' };
  key = uid();
  /* a name and no numbers: Claude guesses them on the PC */
  if (!any) { Rec.set('meal', d, key, fresh({ gs: 'wait' })); return { as: 'asked', key: key }; }
  const row = put(fresh());
  Rec.set('meal', d, key, row);
  return { as: 'saved', key: key, row: row };
}
/** a meal from a saved food is named, its figures left alone */
function nameMeal(d, key, name) {
  name = String(name || '').trim();
  const cur = Rec.get('meal', d, key);
  if (!cur || !name || name === cur.name) return false;
  Rec.set('meal', d, key, Object.assign({}, cur, { name: name }));
  return true;
}
/** a typed meal, kept: Tom, 2026-10-08, a hold option to save it to the foods */
function mealToFood(x) {
  const key = String(x.name || '').trim().toLowerCase();
  const have = Object.values(foods()).find(f => String(f.name).trim().toLowerCase() === key);
  if (have) return { have: have.name };
  const base = { amt: 1, unit: 'serving' };
  ['kcal', 'p', 'c', 'f'].forEach(n => { if (num(x[n]) != null) base[n] = num(x[n]); });
  if (x.kx) base.kx = 1;
  /* the One-off sheet wrote 0 for a box left empty; a 0 here is not known */
  ['na', 'k', 'ca', 'caff', 'price'].forEach(n => { if ((num(x[n], 0) || 0) > 0) base[n] = num(x[n]); });
  /* the rest of the label, typed in Edit in full */
  if (g.Nutrients) g.Nutrients.keys().forEach(n => { if (num(x[n]) != null) base[n] = num(x[n]); });
  const past = Food.oneOffs().find(o => o.key === key), id = uid();
  Rec.set('food', null, id, { id: id, name: x.name, brand: '', base: base, serves: [], uses: past ? past.n : 1 });
  return { id: id };
}
/** a food taken out; meals already logged keep the numbers they were saved with */
function dropFood(id) {
  const row = Rec.get('food', null, id);
  if (!row) return null;
  Rec.del('food', null, id);
  return () => { Rec.set('food', null, id, row); };
}

/* ── MONEY ──
   What the Money tab says about a day and the last month, and what a spend
   saves. A spend changed keeps what its box never shows (the meal it paid for,
   the receipt it came from). */
function moneyDay(d) {
  const sp = spends(d), sum = n => Day.last(n).reduce((a, x) => a + dayMoney(x), 0), by = {}, month = sum(30);
  Day.last(30).forEach(x => spends(x).forEach(s => { by[s.acct] = (by[s.acct] || 0) + (num(s.amt, 0) || 0); }));
  return {
    total: dayMoney(d), rows: sp.slice().reverse(), food: dayTotals(d).price,
    paid: sp.reduce((a, x) => a + (x.viaMeal ? (num(x.amt, 0) || 0) : 0), 0),
    week: sum(7), month: month, avg: month / 30,
    accts: Object.keys(by).sort((a, z) => by[z] - by[a]).map(k => [k, by[k]]),
  };
}
/** saves a spend, new when `key` is empty. `o` is { amt, acct, note, at, shot },
    `at` the time as HH:MM. Nothing is saved without an amount. */
function saveSpend(d, key, o) {
  const v = num(o.amt), was = key ? Rec.get('spend', d, key) : null;
  if (v == null || v <= 0) return { error: 'How much?' };
  const dt = new Date(was ? was.t : Date.now()), hm = String(o.at || '').split(':');
  if (hm.length === 2) dt.setHours(num(hm[0], 0) || 0, num(hm[1], 0) || 0, 0, 0);
  const k = key || uid();
  Rec.set('spend', d, k, Object.assign({}, was, { amt: v, acct: o.acct, note: String(o.note || '').trim(), t: dt.getTime(), shot: o.shot || null }));
  S.set('lastAcct', o.acct);
  return { key: k, undo: () => { if (was) Rec.set('spend', d, k, was); else Rec.del('spend', d, k); } };
}
/** takes a spend away, and hands back what puts it back */
function dropSpend(d, key) {
  const was = Rec.get('spend', d, key);
  if (!was) return null;
  Rec.del('spend', d, key);
  return () => { Rec.set('spend', d, key, was); };
}
/** the same spend again, today and now */
function againSpend(d, key) {
  const s = Rec.get('spend', d, key);
  if (!s) return null;
  const t = Day.today(), k = uid();
  Rec.set('spend', t, k, { amt: s.amt, acct: s.acct, note: s.note, t: Date.now() });
  return () => { Rec.del('spend', t, k); };
}
/** a meal's payment dropped, the meal kept */
function unpaidMeal(d, key) {
  const s = Rec.get('spend', d, key), m = s && s.viaMeal ? Rec.get('meal', d, s.viaMeal) : null;
  if (!s) return null;
  if (m) Rec.patch('meal', d, s.viaMeal, { acct: '' });
  Rec.del('spend', d, key);
  return () => { if (m) Rec.set('meal', d, s.viaMeal, m); Rec.set('spend', d, key, s); };
}

/* ── how much of it ──
   Servings, grams, or "however much hits 50g protein". Grams (ml for a drink)
   only on a food whose grams are known. To hit takes protein, carbs, fat or
   calories. */
const HITS = [['p', 'Protein g', 50, 5], ['c', 'Carbs g', 50, 5], ['f', 'Fat g', 20, 1], ['kcal', 'Calories', 500, 50]];
/** how a food's amount opens: the star, else the way it was last logged (Tom,
    2026-09-18, "remember last unit per food"), else its servings */
function amountStart(fd) {
  const list = Food.serves(fd), gp = Food.gramsPer(fd), star = Food.star(fd);
  const si = star ? star.si : Math.min(fd.lastServe != null ? fd.lastServe : (fd.dflt || 0), list.length - 1);
  return {
    mode: star ? star.mode : fd.lastMode === 'hit' ? 'hit' : (/^(grams|unit)$/.test(fd.lastMode || '') && gp) ? 'grams' : 'serve',
    si: si, mult: star ? star.mult : num(fd.lastMult) > 0 ? num(fd.lastMult) : list[si].mult,
    key: HITS.some(h => h[0] === fd.lastHit) ? fd.lastHit : 'p',
  };
}
/** what an amount comes to, under the boxes */
function amountSay(fd, mult) {
  const s = Food.scale(fd, mult), unit = String(fd.base.unit || ''), w = Food.weighed(fd), gp = Food.gramsPer(fd);
  return {
    head: r1(s.amt) + ' ' + unit + (!w && gp ? ' · ' + Food.gramText({ v: gp * mult, u: Food.gramWord(fd) }) : ''),
    sub: w ? r1(mult) + ' × ' + r1(num(fd.base.amt, 0)) + ' ' + unit + ' on the label' : r1(mult) + ' × the label serving',
    kcal: Math.round(s.kcal) + ' kcal', macros: r1(s.p) + 'p · ' + r1(s.c) + 'c · ' + r1(s.f) + 'f', price: s.price,
  };
}
/** To hit: what is left of the day's target for one figure, which the box
    starts on (Tom, 2026-12-03, "I should see how much protein I need to hit
    left here"). `none` when the food's label has no such figure. */
function amountHit(fd, key, d) {
  const h = HITS.find(x => x[0] === key), word = h[1].replace(/ g$/, '').toLowerCase();
  const on = S.get('macroOn', { p: 1, c: 1, f: 1 });
  const tgt = key === 'kcal' ? num(calTarget().v) : (on[key] ? num(TARGETS()[key]) : null);
  const left = tgt != null && tgt > 0 ? tgt - (num(dayTotals(d)[key], 0) || 0) : null, per = num(fd.base[key], 0) || 0;
  if (per <= 0) return { none: 'This food has no ' + word + ' figure on its label.', per: 0 };
  return {
    per: per, step: h[3], start: left != null && left > 0 ? (key === 'kcal' ? Math.round(left) : r1(left)) : h[2],
    note: left == null ? 'No ' + word + ' target set.'
      : left > 0 ? (key === 'kcal' ? Math.round(left) + ' kcal' : r1(left) + ' g ' + word) + ' left today.'
      : word.charAt(0).toUpperCase() + word.slice(1) + ' target reached today.',
  };
}
/** `o`: {mode, si, mult, key, err, acct}. {error} in words, or {key} */
function logAmount(d, fd, o) {
  const mult = o.mult;
  if (!mult || mult <= 0) return { error: 'How much?' };
  const gp = Food.gramsPer(fd), h = HITS.find(x => x[0] === o.key);
  const key = logMeal(d, fd, mult, o.mode === 'serve' ? serveLabel(Food.serves(fd)[o.si], mult)
    : o.mode === 'grams' ? Food.gramText({ v: mult * gp, u: Food.gramWord(fd) })
    : 'to hit ' + r1(mult * (num(fd.base[o.key], 0) || 0)) + (o.key === 'kcal' ? ' kcal' : ' g ' + h[1].split(' ')[0].toLowerCase()),
    { err: o.mode === 'hit' ? 0 : o.err || 0, acct: o.acct || '' });
  /* after logMeal, which rewrites the row with its use count */
  Rec.patch('food', null, fd.id, { lastMode: o.mode, lastServe: o.si, lastHit: o.key, lastMult: mult });
  return { key: key };
}
/** a meal with no food behind it, logged or (`keep`) saved as a food */
function onceMeal(d, name, k, p, keep) {
  /* A box left empty is not known, never 0: KITCHEN's GUIDE reads a 0 as
     none at all. Carbs and fat are never asked here, so never written. */
  const known = o => { if (k != null) o.kcal = k; if (p != null) o.p = p; return o; };
  name = String(name || '').trim();
  if (keep) {
    if (!name) return { error: 'Give it a name first' };
    const id = uid();
    Rec.set('food', null, id, { id: id, name: name, brand: '', base: known({ amt: 1, unit: 'serving' }), serves: [], uses: keep });
    return { id: id };
  }
  if (!name) return { error: 'What was it?' };
  if (!k && !p) return { error: 'Calories or protein, at least one' };
  const key = uid();
  Rec.set('meal', d, key, known({ food: '', name: name, amt: 1, unit: 'serving', serve: 'one off', t: Date.now() }));
  return { key: key };
}
/** One meal changed in full. `a`: {day, name, at, amt, err, acct, vals}, `vals`
    every figure as typed, keyed as on the row. Merged into the row, never
    rebuilt; a box left blank is not known and takes only its own figure off. */
function saveMeal(d, x, a) {
  const name = String(a.name || '').trim(), day = a.day || d;
  if (!name) return { error: 'Needs a name' };
  if (day > Day.today()) return { error: 'That day has not happened yet' };
  const was = Rec.get('meal', d, x.key);
  if (!was) return { gone: true };
  const row = Object.assign({}, was, { name: name }), rest = {};
  if (g.Nutrients) g.Nutrients.LIST.forEach(n => { rest[n.k] = n.unit; });
  Object.keys(a.vals).forEach(k => {
    const v = hooks.amount(a.vals[k], NUT_UNIT[k] != null ? NUT_UNIT[k] : rest[k]);
    if (v != null) row[k] = v; else delete row[k];
  });
  /* blank calories are worked out from the macros, as in the table */
  if (num(a.vals.kcal) != null) delete row.kx;
  else {
    const mk = macroKcal(num(row.p), num(row.c), num(row.f));
    if (mk != null) { row.kcal = mk; row.kx = 1; } else { delete row.kcal; delete row.kx; }
  }
  if (a.at) row.at = a.at; else delete row.at;
  const amt0 = num(x.amt, 0) || 0, q = mealGrams(x);
  if (a.amt !== undefined && lockedMeal(x) && amt0 > 0) {
    const v = num(a.amt);
    if (v == null || v <= 0) return { error: 'How much?' };
    const k = v / amt0;
    row.amt = v; row.mult = (num(x.mult, 1) || 1) * k;
    if (q) { row.gr = q.v * k; row.gu = q.u; }
    /* the words follow the new count, where they name a serving */
    const sv = meal1Serve(x);
    if (sv) row.serve = serveLabel(sv, row.mult);
    else if (/^[\d.]+ (g|ml)$/.test(String(x.serve || '')) && q) row.serve = Food.gramText({ v: row.gr, u: q.u });
  }
  row.err = a.err || 0; row.acct = a.acct || '';
  if (day !== d) { Rec.del('meal', d, x.key); mealSpend(d, x.key, null); }
  Rec.set('meal', day, x.key, row);
  mealSpend(day, x.key, row);
  return { key: x.key, moved: day !== d ? day : null, name: name };
}
/** One food written. `f` is it as opened, with `serves` and `def` as changed;
    `a`: {name, brand, cat, per: 'w' or 'u', unit, wt, vals, shot}, `vals` every
    figure as typed and `amt` among them.

    Merged, never rebuilt: this editor used to build the row from its own list
    of fields, so whatever it did not know about was deleted on Update. The row
    as stored is the starting point, the boxes on screen are written over it,
    and a box left blank clears only its own figure. */
function saveFood(f, a) {
  const name = String(a.name || '').trim();
  if (!name) return { error: 'Needs a name' };
  const rest = {}, unit = a.unit;
  if (g.Nutrients) g.Nutrients.LIST.forEach(n => { rest[n.k] = n.unit; });
  const base = Object.assign({}, f.base || {}, { amt: hooks.amount(a.vals.amt, unit) || 1, unit: unit });
  Object.keys(a.vals).forEach(n => {
    if (n === 'amt') return;
    const v = hooks.amount(a.vals[n], rest[n] || NUT_UNIT[n]);
    if (v != null) base[n] = v; else delete base[n];
  });
  if (num(a.vals.kcal) == null) {
    const k = macroKcal(num(base.p), num(base.c), num(base.f));
    if (k != null) { base.kcal = k; base.kx = 1; } else delete base.kx;
  } else delete base.kx;
  const wt = a.per === 'u' ? hooks.amount(a.wt, 'g') : null;
  if (wt != null && wt > 0) base.wt = wt; else delete base.wt;
  const row = Object.assign({}, f, { id: f.id, name: name, brand: String(a.brand || '').trim(), cat: String(a.cat || '').trim(),
    base: base, serves: f.serves || [], dflt: f.dflt || 0, uses: f.uses || 0, shot: a.shot || null });
  if (row.def && !Food.star(row)) delete row.def;
  Rec.set('food', null, f.id, row);
  return { row: row };
}
/** The logged servings a corrected food would change, or null when none:
    {n, run}. Never run unasked; rewriting history is not a side effect. */
function recost(row, before) {
  if (!before || !before.base) return null;
  /* a food moved from per serving to per 100 g: the old amounts are in the
     old unit, so there is nothing to rescale them by */
  if (String(before.base.unit || '').trim().toLowerCase() !== String(row.base.unit || '').trim().toLowerCase()) return null;
  if (!Food.NUTS.concat(['price', 'amt', 'wt']).some(n => (num(before.base[n], 0) || 0) !== (num(row.base[n], 0) || 0))) return null;
  const hits = Rec.all('meal').filter(r => r.payload && r.payload.fid === row.id);
  if (!hits.length) return null;
  return { n: hits.length, run() {
    hits.forEach(r => {
      const m = r.payload;
      /* rebuild from the amount actually eaten, not from the stored multiple —
         the multiple was relative to the old serving size */
      const mult = (num(row.base.amt, 1) || 1) ? num(m.amt, 0) / (num(row.base.amt, 1) || 1) : (m.mult || 1);
      const sc = Food.scale(row, mult);
      const next = Object.assign({}, m, { unit: row.base.unit, mult: mult, amt: sc.amt, price: sc.price, name: row.name });
      Food.NUTS.forEach(k => { next[k] = sc[k]; });
      const gp = Food.gramsPer(row);
      if (gp) { next.gr = gp * mult; next.gu = Food.gramWord(row); } else { delete next.gr; delete next.gu; }
      if (row.base.kx) next.kx = 1; else delete next.kx;
      Rec.set('meal', r.date, r.key, next);
    });
    return hits.length;
  } };
}

/* ── REPORT ──
   The Report tab: the letter over a stretch, a good day, the TDEE, the weight
   and where it is heading, steps, the last 28 days, and one day's shape. Each
   part comes back as figures and words, and as the points of its chart; the
   page and Main Menu.exe only draw. A sentence is a list whose second,
   fourth, sixth... pieces are the loud ones. */
/* a number with its commas; the engine in the Windows programs has none */
const big = v => typeof Intl !== 'undefined' && !g.PLAIN ? v.toLocaleString()
  : String(v).split('.').map((p, i) => i ? p : p.replace(/\B(?=(\d{3})+(?!\d))/g, ',')).join('.');
/** "Counting from Mon, 16 Nov in Cut. Every day before it is still saved." */
function countSaid(from) {
  const w = countWhy() || {}, end = '. Every day before it is still saved.', at = ['Counting from ', Day.label(from)];
  return w.kind !== 'chapter' ? at.concat([', your fresh start' + end])
    : w.name ? at.concat([' in ', w.name, end]) : at.concat([' in this chapter' + end]);
}
/** the letter over the last 7, 30 or 90 days, with the days behind it */
function rankReport() {
  const days = num(S.get('rankDays', 7), 7) || 7, a = adherence(days), notes = [];
  /* training, said plainly, because it is the only thing that moves a letter;
     not on a cut made today, where there is no stretch to train in yet */
  if (a.span) notes.push(['', a.sessions + ' sessions', ' against ' + a.want + (a.hitTraining ? '. Raised a letter.' : '. A letter is waiting.')]);
  if (a.worst.length) notes.push(['Costing the most: ' + a.worst.map(w => w[0]).join(', ') + '.']);
  if (a.from) notes.push(countSaid(a.from));
  if (!a.loggedDays) notes.push([a.span ? 'Nothing logged in this stretch, so there is nothing to grade. Log a day and the letter arrives tomorrow.' : 'Log today and the letter arrives tomorrow.']);
  /* Said out loud, because an average over two days and an average over
     thirty are not the same claim and the letter looks identical. */
  else if (a.loggedDays < a.span) notes.push(['Built from the ', String(a.loggedDays), ' day' + (a.loggedDays === 1 ? '' : 's') +
    ' you logged. Days the app was not opened are left out rather than counted as noughts.']);
  const all = daysLoggedAll();
  if (all) notes.push(['', String(all), ' day' + (all === 1 ? '' : 's') + ' logged in all.']);
  /* today, kept out of the number above */
  const t = todayScore(), now = t.pct == null ? [t.used ? 'Nothing due yet today.' : 'Nothing logged yet today.']
    : ['', t.pct + '%', (t.rank ? ' \u00b7 ' + t.rank.k : '') + (t.partial ? ' \u00b7 still going. No reading yet on ' + t.pending.join(', ') : '') + (t.rest ? ' \u00b7 rest day, tops out at A' : '')];
  return { days: days, spans: [[7, '7 days'], [30, '30 days'], [90, '90 days']], sub: a.loggedDays + ' of ' + a.span + ' days logged',
    k: a.rank ? a.rank.k : '', pct: a.pct, say: a.rank ? a.rank.say : 'Nothing to grade yet', notes: notes, today: now,
    grid: a.span && days === 7 ? weekGrid(a) : null, run: a.span && days !== 7 ? letterRun(days) : null };
}
/* Seven days by pillar: {days: [{d, wd, n}], rows: [{label, top, cells, week}]}.
   `yes` is a tick and no letter. */
function weekGrid(a) {
  const rows = a.rows;               /* adherence's days, oldest first, no today */
  const out = { days: rows.map(r => ({ d: r.date, wd: 'SMTWTFS'.charAt(new Date(r.date + 'T12:00:00').getDay()), n: +r.date.slice(8) })), rows: [] };
  const put = (label, top, pick, week) => out.rows.push({ label: label, top: top, week: week || '', cells: rows.map(r => {
    const v = (r.used ? pick(r) : null) || '';
    return { d: r.date, k: v, tip: Day.label(r.date) + (v ? ' \u2014 ' + label + ' ' + v : ' \u2014 nothing logged') };
  }) });
  put('Day', true, r => { const sc = scoreFor(r.date); return sc && sc.rank ? sc.rank.k : null; }, a.rank ? a.rank.k : null);
  /* the pillars in the order the day lists them */
  const order = [], label = {};
  rows.forEach(r => r.parts.forEach(p => { if (!label[p.id]) { label[p.id] = p.label; order.push(p.id); } }));
  order.forEach(id => {
    const of = r => { const p = r.parts.find(x => x.id === id); return p ? p.letter : null; };
    put(label[id], false, of, averageLetter(rows.filter(r => r.used).map(of)));
  });
  put('Trained', false, r => r.trained ? '\u2713' : null, a.trainRank);
  return out;
}
/* A letter for each of the last days, today last */
function letterRun(days) {
  const today = Day.today(), from = countFrom(), out = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = Day.shift(today, -i);
    if (from && d < from) continue;
    const sc = d === today ? todayScore() : scoreFor(d);
    const k = sc && sc.rank ? sc.rank.k : (sc && sc.letter) || '';
    out.push({ d: d, k: k, now: d === today, tip: Day.label(d) + (k ? ' \u2014 ' + k + (sc.pct != null ? ' \u00b7 ' + sc.pct + '%' : '') : ' \u2014 nothing logged') });
  }
  return out;
}
/** One of the good days, the n-th in turn, or null when there is none yet:
    what was written that day, not what was only meant to happen. */
function goodReport(n) {
  const list = goodDays();
  if (!list.length) return null;
  const x = list[n % list.length];
  const lines = notes(x.d).filter(y => !y.cancelled && !y.movedAway && (y.kind !== 'todo' || y.done));
  return { d: x.d, sub: Day.label(x.d) + ', ' + Math.round(Day.diff(Day.today(), x.d) / 7) + ' weeks ago', k: x.s.rank.k, pct: x.s.pct,
    lines: lines.slice(0, 8), more: Math.max(0, lines.length - 8), others: list.length > 1 };
}
/** What he burns: {sub, empty} or {sub, hero, unit} or {sub, now, nowSaid,
    measured, measuredSaid, conf}, each with its notes. */
function tdeeReport(e) {
  const out = { sub: e.basis === 'measured' ? 'measured' : 'starting estimate', notes: [], after: [] }, u = TD.unit();
  if (e.tdee == null) { out.empty = 'Log a weight and this starts working'; return out; }
  const say = s => out.notes.push([s]);
  if (e.basis !== 'measured') {
    out.hero = big(e.tdee);
    say('Your weight \u00d7 ' + TD.perLb() + '. Measured once there is ' + (e.why || 'more data'));
  } else {
    /* two numbers, kept apart on purpose */
    out.now = big(e.predicted || e.tdee); out.nowSaid = 'now' + (e.err ? ', \u00b1' + big(e.err) : '');
    out.measured = big(e.observed); out.measuredSaid = 'measured, ' + e.calDays + ' days';
    say('You ate ' + big(e.intake) + ' kcal a day while your weight went ' + (e.rate > 0 ? 'up ' : 'down ') + r1(Math.abs(e.rate)) + ' ' + u + ' a week.');
    /* rounded, because "reading lower by 0 kcal" is a sentence about nothing */
    if (Math.round(e.adj)) say('Reading ' + (e.adj > 0 ? 'higher' : 'lower') + ' by ' + Math.abs(Math.round(e.adj)) + ' kcal today: steps are ' +
      (e.stepDelta < 0 ? 'down ' : 'up ') + Math.abs(Math.round(e.stepDelta)) + ' on your normal. ' +
      (e.stepSrc && e.stepSrc.indexOf('population') === 0 ? 'Using a population figure until it has learned yours.' : 'Using your own rate, ' + (e.stepSrc || '') + '.'));
    if (e.sleepNote) say(e.sleepNote);
    /* Only when guessed food is actually part of it, because otherwise the
       band is the scale and saying so adds nothing. */
    if (e.errGuess >= 25) say('\u00b1' + big(e.errGuess) + ' of that is food you marked unsure. Weigh more of it and the band closes.');
    out.conf = e.conf;
  }
  /* WATER AND GUESSES: what the scale line has had taken out, and how far
     Claude's guesses are being moved */
  const wm = WM.model(), also = s => out.after.push([s]);
  if (wm.use) {
    const last = Day.last(14, Day.today()).filter(d => WM.ev(d)).pop(), wv = last ? WM.water(last) : 0;
    also('Water: ' + (Math.abs(wv) < .05 ? 'none' : (wv > 0 ? '+' : '') + r1(wv) + ' ' + u) +
      ' on the last weigh-in from food in you, the hour, carbs and sodium, taken out of the trend.');
  } else if (wm.n) {
    also('Water: learning from food in you, the hour, carbs and sodium, ' + Math.min(wm.n, WM.MIN_DAYS) + ' of ' + WM.MIN_DAYS + ' days.');
  }
  const gf = S.get('guessFactor', null);
  if (gf && Rec.all('meal').some(r => r.payload && r.payload.gs === 'claude')) {
    also(gf.v !== 1 ? 'Guessed food: Claude\'s figures times ' + gf.v.toFixed(2) + ', learned from ' + gf.weeks + ' weeks.'
      : 'Guessed food: no correction yet, ' + Math.min(gf.withG || 0, 3) + ' of 3 weeks with guesses.');
  }
  return out;
}
/** The weight chart's points, or null under two weigh-ins. Every x is days
    from `start`. Three things are drawn: the raw weigh-ins, the 7-day average,
    and, with a goal and its date, the three lines ahead. */
function weightPlan(e) {
  const ser = e.series || e.rows, roll = e.roll || [], pts = [];
  ser.forEach((x, i) => { if (x.w != null) pts.push([i, x.w]); });
  if (pts.length < 2) return null;
  const goal = num(S.get('goalWeight', null)), goalOn = S.get('goalDate', '') || '', today = Day.today(), unit = TD.unit();
  const start = ser[0].d || Day.shift(today, -(ser.length - 1)), at = i => Day.shift(start, i);
  const aheadDays = goal != null && goalOn && goalOn > today ? Day.diff(goalOn, today) : 0;
  const nowW = roll.length ? roll[roll.length - 1].y : pts[pts.length - 1][1];
  const avg = roll.map(p => [p.i, p.y]), line = avg.length > 1 ? avg : pts, from = line[0], t0 = Day.diff(today, start);
  /* the answer on top (Tom, 2026-09-14: "Graphs must be useful and feel cool,
     they must convey data quick"): the average on a day, and how far it has
     moved since the chart began */
  const said = p => {
    const n = p[0] - from[0], m = p[1] - from[1], d = at(p[0]);
    return { v: String(r1(p[1])), sub: !n ? 'the start of the chart' : (Math.abs(m) < 0.05 ? 'no change' : (m < 0 ? 'down ' : 'up ') + r1(Math.abs(m)) + ' ' + unit) + ' in ' + n + ' days',
      when: (avg.length > 1 ? '7-day average, ' : '') + (d === today ? 'today' : Day.label(d)) };
  };
  /* The scale. A range he set by hand is his. On auto it fits the weigh-ins
     and takes in the goal only while that does not crush them: past about
     double the data's own range it stops being a chart of your weight and
     becomes a chart of the gap. */
  const lo = num(S.get('wScaleLo', null)), hi = num(S.get('wScaleHi', null)), fixed = lo != null && hi != null && hi > lo;
  const ws = pts.map(p => p[1]), low = Math.min.apply(null, ws), high = Math.max.apply(null, ws), span = Math.max(1, high - low);
  const fit = goal != null && goal >= low - span && goal <= high + span ? [Math.min(low, goal), Math.max(high, goal)] : [low, high];
  /* Every weigh-in, thinned once they would overlap */
  const step = Math.max(1, Math.ceil(pts.length / 60));
  const out = { start: start, at: at, unit: unit, end: aheadDays > 0 ? t0 + aheadDays : ser.length - 1, today: t0, ahead: aheadDays,
    set: fixed ? [lo, hi] : null, fit: fit, goal: goal, goalSaid: goal != null ? 'goal ' + r1(goal) : '',
    dots: pts.filter((p, i) => !(i % step) || i === pts.length - 1).map(p => [p[0], p[1], Day.label(at(p[0])) + ' \u00b7 ' + r1(p[1]) + ' ' + unit]),
    line: line, said: said, cone: null, actual: null, target: null, reality: null };
  /* ══════════════ THE THREE LINES AHEAD ══════════════
     Tom, 2026-09-05. REALITY is where you have to travel to arrive on time,
     a straight line to the goal on the goal date: the deadline, not a
     prediction. TARGET is where you land eating the calorie target you set.
     ACTUAL is where you land eating what you have actually been eating, with
     a cone for its give-or-take: the same projection run at both ends of the
     TDEE error band, so it opens with time as the uncertainty does. Drawn as
     soon as there is a weight to start from. */
  if (aheadDays > 0 && nowW != null) {
    const go = pr => pr && pr.pts.length > 1 ? pr.pts.map(q => [t0 + q.i, q.w]) : null;
    const est = TD.estimate(), base = est.predicted != null ? est.predicted : est.tdee, eaten = est.intake;
    if (eaten != null && base && est.err) {
      const up = go(predictWeight(nowW, aheadDays, eaten, base - est.err));   /* burning less, heavier */
      const down = go(predictWeight(nowW, aheadDays, eaten, base + est.err));
      if (up && down && up.length === down.length) out.cone = [up, down];
    }
    if (eaten != null) out.actual = go(predictWeight(nowW, aheadDays, eaten));
    out.target = go(predictWeight(nowW, aheadDays));
    out.reality = [[t0, nowW], [t0 + aheadDays, goal]];
  }
  return out;
}
/* The three drawings, handed to Chart.make or Chart.mount (shared/chart.js).
   Each returns the points a drag along it stops at. */
function weightDraw(c, p) {
  const on = l => l.map(q => [p.at(q[0]), q[1], q[2]]), line = on(p.line), last = line[line.length - 1];
  c.xTime(p.start, p.at(p.end));
  if (p.set) c.ySet(p.set[0], p.set[1]); else c.yFit(p.fit);
  c.grid(v => c.step < 1 ? v.toFixed(1) : String(Math.round(v)));
  c.timeAxis();
  if (p.goal != null && p.goal >= c.lo && p.goal <= c.hi) c.rule(p.goal, p.goalSaid, 'goal');
  else if (p.goal != null) c.note(p.goalSaid + (p.goal < c.lo ? ', below' : ', above'));
  const today = c.X(p.at(p.today));
  if (p.ahead) c.add('line', { x1: today, y1: c.P.t, x2: today, y2: c.H - c.P.b }, 'now');
  if (p.cone) c.band(on(p.cone[0]), on(p.cone[1]), 'cone');
  if (p.actual) c.line(on(p.actual), 'actual');
  if (p.target) c.line(on(p.target), 'predict');
  if (p.reality) c.line(on(p.reality), 'reality');
  /* Every weigh-in, quiet; the average through them in the accent with a
     wash beneath, its latest value marked. */
  c.dots(on(p.dots), 'raw', 2);
  c.area(line);
  c.line(line);
  c.end(last, String(r1(last[1])));
  return line;
}
/* calories as the day filling up, the target as a line, a dot for every meal */
function dayDraw(c, p) {
  const last = p.steps[p.steps.length - 1], line = [[0, 0]].concat(p.steps, [[1440, last[1]]]);
  c.xLinear(0, 1440);
  c.yFit(p.steps.map(s => s[1]).concat([p.target, 0]), { min: 0 });
  c.grid(v => big(v));
  c.hourAxis(6);
  /* the wash under it climbs in the same steps, never on a slope */
  c.area(line.reduce((a, q, i) => a.concat(i ? [[q[0], line[i - 1][1]], q] : [q]), []));
  c.step_(line);
  if (p.target) c.rule(p.target, p.targetSaid);
  c.dots(p.steps, 'mb-dot', 3);
  c.end(last, p.endSaid);
  return p.steps;
}
function wearsDraw(c, w) {
  c.xLinear(0, 1440);
  c.yFit(w.pts.map(q => q[1]), { min: 0, lines: 2 });
  c.grid();
  c.hourAxis(6);
  c.area(w.pts, 'decaya');
  c.line(w.pts, 'decay');
  return w.pts;
}
/** The weight card's words: the range it reads, the key, the verdict. */
function weightReport(e) {
  const w = TD.lastWeight(e.rows), goal = num(S.get('goalWeight', null)), on = S.get('goalDate', '') || '', u = TD.unit();
  const ahead = goal != null && on && on > Day.today(), predict = ahead && !!(e.predicted || e.tdee);
  const out = { sub: (e.series || e.rows).length + ' days', back: num(S.get('lookback', 0), 0) || 0, spans: [[30, '30d'], [90, '90d'], [365, '1y'], [0, 'All']], keys: [], derived: [], notes: [] };
  /* Three lines is two more than the eye can identify unaided, so name them,
     each for the question it answers, and only the ones actually drawn. */
  if (ahead) out.keys.push(['avg', '7-day average'], ['reality', 'to hit ' + r1(goal) + ' by ' + Day.short(on)]);
  if (predict) out.keys.push(['predict', 'if you eat your target']);
  if (ahead && e.intake != null) out.keys.push(['actual', 'if you keep eating as you have']);
  if (ahead && e.intake != null && e.err) out.keys.push(['cone', 'the give-or-take on that']);
  /* ── the verdict ──
     The whole reason for two future lines: one says where you must be, the
     other where you will be. The useful sentence is the gap between them. */
  if (predict) {
    const now = e.roll && e.roll.length ? e.roll[e.roll.length - 1].y : w, days = Day.diff(on, Day.today()), pr = predictWeight(now, days);
    if (pr && pr.pts.length) {
      const end = pr.pts[pr.pts.length - 1].w, miss = end - goal, rate = (now - end) / Math.max(1, days) * 7, by = ' by ' + Day.short(on), at = 'At ' + big(pr.intake) + ' kcal you ';
      let line;
      if (Math.abs(miss) < 1) line = [at + 'land on ', String(r1(end)), by + '. That is your goal.'];
      else if (miss > 0) {
        /* short of it: say by how much, and what it would actually take,
           solved with the same model the line uses, not a linear shortcut */
        const need = intakeToReach(now, goal, days);
        line = [at + 'reach ', String(r1(end)), by + ', which is ' + r1(miss) + ' ' + u + ' short.' + (need ? ' ' : '')];
        if (need) line.push(big(need), ' a day would get you there.');
      } else line = [at + 'pass your goal, reaching ', String(r1(end)), by + '.'];
      /* Say which TDEE this rests on. A number from your own logging and one
         from bodyweight × 13 deserve different amounts of trust, and the only
         way you can weigh that is if the sentence tells you which it is. */
      const src = e.basis === 'measured' ? 'a measured TDEE of ' + big(Math.round(pr.tdee)) + ', ' + e.conf + '% confident'
        : 'a starting estimate of ' + big(Math.round(pr.tdee)) + ' (bodyweight \u00d7 ' + r1(TD.perUnit()) + '), which sharpens as you log';
      line[line.length - 1] += ' That is ' + r1(Math.abs(rate)) + ' ' + u + ' a week, from ' + src + '.';
      out.derived.push(line);
      if (pr.settles && pr.settles > 0 && Math.abs(pr.settles - goal) > 2) out.derived.push(['Held forever, that intake settles you around ', r1(pr.settles) + ' ' + u, '.']);
    }
  }
  out.notes.push([(w ? r1(w) + ' ' + u : 'nothing logged') + (goal != null && w ? ' \u00b7 ' + r1(Math.abs(w - goal)) + ' ' + u + ' to go' : '') +
    (e.rate != null ? ' \u00b7 ' + (e.rate > 0 ? '+' : '') + r1(e.rate) + ' ' + u + ' a week' : '')]);
  if (e.estDays) out.notes.push([(e.estDays === 1 ? '1 skipped day is' : e.estDays + ' skipped days are') + ' averaged from the weigh-ins either side. Dots are real weigh-ins.']);
  return out;
}
/** What steps do to him, or null until the TDEE is measured */
function stepsReport(e) {
  const l = e.basis === 'measured' && e.learn && e.learn.steps;
  return !l ? null : l.k != null ? { hero: big(Math.round(l.k * 1000)), unit: 'kcal per 1,000 steps', note: 'Learned from ' + l.n + ' two-week blocks of your own data.' }
    : { empty: 'Not learned yet: ' + (l.why || '') + '. Needs a few two-week blocks with food and weight logged.' };
}
/** The last 28 days, a row a measure: `cells` is 2 on target, 1 logged, 0
    nothing, and the first `pre` of them are before the count starts. Only what
    he asked to see. */
function monthReport() {
  const days = Day.last(28), cut = countFrom(), pre = days.filter(d => cut && d < cut).length;
  return { sub: cut && cut > days[0] ? 'since ' + Day.short(cut) : '', pre: pre, rows: liveFields().filter(f => f.viz !== 0).map(f => {
    const cells = days.map(d => { const v = value(d, f.id); return v == null ? 0 : !f.target || (f.dir === 'lte' ? v <= f.target : v >= f.target) ? 2 : 1; });
    return { label: f.label, color: fieldColor(f), cells: cells, said: cells.filter((c, i) => i >= pre && c === 2).length + '/' + (28 - pre) };
  }) };
}
/** One day as it ran, on a clock: calories as the day filling up, and what is
    left in the body of anything that wears off. x is minutes from midnight. */
function dayShape(d) {
  /* Minutes into day `d`. One logged for it after midnight sits at the end of
     that day, or the line runs backwards; one typed with a time has that. */
  const next = new Date(Day.shift(d, 1) + 'T00:00:00').getTime();
  const mins = x => {
    const m = /^(\d{1,2}):(\d{2})$/.exec(String(x.at || ''));
    if (m) return +m[1] * 60 + +m[2];
    if ((x.t || 0) >= next) return 1439;
    const t = new Date(x.t || 0); return t.getHours() * 60 + t.getMinutes();
  };
  /* filled in days later, nobody knows when it was eaten: drawn, never said */
  const known = x => !!x.at || (x.t || 0) < next + 6 * 3600e3;
  const at = mn => Journal.clockLabel(String(Math.floor(mn / 60) % 24).padStart(2, '0') + ':' + String(mn % 60).padStart(2, '0'));
  const ms = meals(d).slice().sort((a, b) => mins(a) - mins(b) || (a.t || 0) - (b.t || 0)), out = { label: Day.label(d), at: at, steps: [] };
  if (!ms.length) return out;
  let run = 0, late = 0;
  ms.forEach(x => {
    const k = num(x.kcal, 0) || 0, mn = mins(x); run += k; if (mn >= 1200 && known(x)) late += k;
    out.steps.push([mn, run, at(mn) + ' \u00b7 ' + x.name + ' \u00b7 ' + Math.round(k) + ' kcal']);
  });
  out.target = calTarget().v || 0; out.targetSaid = 'target ' + big(Math.round(out.target)); out.endSaid = big(Math.round(run));
  out.said = p => at(p[0]) + ' \u00b7 ' + big(Math.round(p[1])) + ' kcal';
  /* The two facts the chart is drawn to expose, said in words underneath,
     because a shape you have to interpret is a shape you stop looking at. */
  const first = ms.filter(known)[0];
  out.note = first ? ['First food at ', at(mins(first))] : [];
  if (first && run && late) out.note.push(' \u00b7 ', Math.round(late / run * 100) + '%', ' of it after 8pm');
  const f = liveFields().filter(x => x.half && dueToday(x, d) && entries(d, x.id).length)[0];
  if (f) {
    const es = entries(d, f.id).map(e => [mins(e), num(e.v, 0) || 0]), pts = [];
    for (let mn = 0; mn <= 1440; mn += 15) pts.push([mn, es.reduce((a, e) => mn < e[0] ? a : a + e[1] * Math.pow(0.5, (mn - e[0]) / 60 / f.half), 0)]);
    const unit = f.unit || '', peak = pts.reduce((a, p) => Math.max(a, p[1]), 0);
    out.wears = { label: f.label, pts: pts, note: [f.label + ' still in body, at most ', Math.round(peak) + unit], said: p => at(p[0]) + ' \u00b7 ' + Math.round(p[1]) + unit };
  }
  /* Where the day was spent, if BLOCK published one. Same clock, so the two
     read together. */
  const plan = g.Fit ? g.Fit.plan(d) : Rec.get('plan', d, 'routine');
  if (plan && (plan.blocks || []).length) out.plan = { name: plan.name || '', rows: plan.blocks.slice(0, 12).map(b => [b.s == null ? '' : at(b.s), b.name]) };
  return out;
}

g.StatusBook = {
  S, num, r1, fields, field, WHENS, whenLabel, whenRank, CATS, catOf, catLabel, catHas,
  groupedFields, fieldColor, liveFields, evList, realW, notReal, evDrop, entries, fromElsewhere,
  value, trainField, setsOn, trainLogged, logged, meals, dayTotals, TARGETS, calTarget, spends,
  moneyDay, saveSpend, dropSpend, againSpend, unpaidMeal,
  spendTotal, dayMoney, accts, dayUnlogged, dayTracked, dayUntracked, untrackedFlag,
  setDayUnlogged, setDayTracked, setDayUntracked, dayKcal, dayKerr, TD, WM, QUIET, quiet,
  VIEWSET, KEPT, tdWipe, tdHeard, freshFrom, chapterFrom, countWhy, countFrom, NOT_YOU, touched,
  daysLoggedAll, lastTouched, RANKS, rankFor, rankUp, rankCap, rankFloor, STANDARDS,
  TRAIN_STANDARD, rankIndex, ladderLetter, accuracy, pillarLetter, trainLetter, averageLetter,
  countCal, SENT, PILLARS, trainedOn, dayScore, adherence, scoreFor, todayScore, goodDays,
  predictWeight, intakeToReach, tileOrder, setTileOrder, inTileOrder, pillarKey, statReading,
  heroChoices, heroPick, heroReading, isleFirst, dueToday, outstanding, QUICK, fabOn, quickField,
  remaining, clearsAt, DOSE_CHIPS, recentDoses, bumpsFor, halfLine, tileValue, notes, bare,
  noteClock, noteOrder, tiles, partSaid, entrySaid, entriesSaid, sheet, log, quickAdd, dayWork,
  SORTS, sortSaid, sortNext, journal, saveSummary, publishNotes, addLine, feelAsked, lineForm,
  saveLine, ranFor, stopLine, dropLine, moveLine, hooks, clock,
  uid, foods, FOODCOLS, NUT_UNIT, ERRS, macroKcal, lockedMeal, foodFig, mealGrams, serveLabel,
  errTag, mealSpend, logMeal, dropMeal, mealAt, mealMarks, mealFigs, foodSum, findFoods, figSay, foodNamed,
  saveTyped, nameMeal, mealToFood, dropFood, HITS, amountStart, amountSay, amountHit, logAmount,
  onceMeal, saveMeal, saveFood, recost,
  big, countSaid, rankReport, goodReport, tdeeReport, weightPlan, weightReport, stepsReport, monthReport, dayShape,
  weightDraw, dayDraw, wearsDraw,
};
})(typeof window !== 'undefined' ? window : this);
