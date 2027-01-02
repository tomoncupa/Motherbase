/* ══════════════ TRAIN, the rules ══════════════
   What TRAIN says and does, since 2027-01-02: units, the index of his sets,
   groups and the starter list, records, what a comment means, muscles,
   blocks, last time, set-by-set comparison, setups and versions, routines,
   the coach's file, the spreadsheet. `train/index.html` draws it, and an
   iPhone app will.

   No drawing and no document in here, so it runs with no page. It needs
   `records.js`, `day.js`, `muscles.js` and `e1rm.js` before it, and
   `Rec.client` already set when the log is a coaching client's (the first
   script in train/index.html). Everything is on the one global, TRAIN; the
   page adds its screens to the same object, and may put its own state there
   (TRAIN.screen, TRAIN.exId). A rule that finds the screen out of date calls
   TRAIN.changed, which whoever draws replaces.

   Plain `var` and `function` at the top level on purpose: the page uses
   these names, and a harness has to be able to reach them. `train/CLAUDE.md`
   says what is deliberate and what would be a bug.

   Nothing in here is copied from FitNotes. What was taken from the app is its
   schema, its labels and its behaviour — facts about how it works — and every
   line below was written against those.
   ════════════════════════════════════════════════════════════════════ */

var APP = {
  id: 'train',
  name: 'Train',
  icon: '⛭',
  blurb: 'the training log',
  /* every type TRAIN owns. `tick` is not here: it is shared, and declaring it
     would claim a type the master brief says belongs to everyone. */
  types: ['excat', 'exercise', 'set', 'session', 'sgroup',
          'program', 'progday', 'progex', 'goal', 'phase'],
};
/* On a client's profile (see A CLIENT'S TRAIN, at the top) TRAIN never
   registers with the sheet: its rows are COACH's, and COACH sends them. */
var CLIENT = Rec.client || null;
/* and the bar says whose training this is, where TRAIN's name would be */
var CLIENT_NAME = CLIENT ? String((Rec.get('cperson', null, CLIENT) || {}).name || 'Client') : '';

/* Everything hangs off one global on purpose. `var` at the top level of a
   classic script is a property of window; `let` and `const` are not, and the
   test harness has to be able to reach in. */
var TRAIN = window.TRAIN = {};
/* whoever draws says how: the page sets this to its own draw */
TRAIN.changed = function () {};

/* ═══════════════════ UNITS ═══════════════════
   Every set stores kg, the true weight, and u, the unit it was typed in.
   Display converts. This is what let four years of mixed kg and lb entries
   survive in one log, and it is why nothing here ever writes a converted
   number back over a stored one. */
var LB_PER_KG = 2.20462262185;
var UNIT = { 0: 'kg', 1: 'lb', 2: 'lb' };   /* FitNotes: 0 metric, 1 and 2 imperial */

TRAIN.toUnit = function (kg, unit) {
  return unit === 'lb' ? kg * LB_PER_KG : kg;
};
TRAIN.toKg = function (v, unit) {
  return unit === 'lb' ? v / LB_PER_KG : v;
};
/* Everything on screen is shown in the unit currently chosen, not the unit
   each set was typed in. That is what FitNotes does: the stored kilograms are
   the truth, the display setting decides how they read, and its "Change
   Weight Unit → Convert Existing Values / Just Change Unit" dialog only makes
   sense on those terms. Every set of one exercise reads in one unit, and a
   total across exercises reads in the app's.

   `u` on a set is still recorded. It is what he typed, and it is how a set
   entered as 500 lb can be shown as exactly 500 again rather than 226.8. */
/* An exercise may carry its own unit, `wu`, 'kg' or 'lb' (Tom, 2026-09-25:
   "Option to denote lbs and kilos PER exercise"), so dumbbells can read in
   pounds beside a machine in kilograms. Hand this the exercise, its id or a
   set, and it answers for that exercise; hand it nothing and it answers for
   the whole app, which is what totals across exercises use. Not `unit`: the
   importer has written 'kg' there on every FitNotes exercise, from a 0 that
   means "the default". */
/* With no `wu` chosen, an exercise reads in the unit its LAST weighed set
   was typed in (1.0.102, Tom 2026-12-02: "Give movements the ability to show
   up as their native/ last set units so we can avoid awkward 5.7s"): 12.5 lb
   dumbbells read 12.5 lbs, not 5.7 kgs, in a kilogram app. A new set is saved
   in this unit, so it holds until he types in the other one or picks one in
   Edit Exercise. Only an exercise with no weighed set falls to the app's. */
TRAIN.unit = function (ex) {
  if (ex && typeof ex === 'object' && ex.ex && !ex.name) ex = ex.ex;   /* a set */
  var id = typeof ex === 'string' ? ex : null;
  if (id) ex = TRAIN.exercises()[id];
  if (ex && (ex.wu === 'kg' || ex.wu === 'lb')) return ex.wu;
  if (ex && !id) {
    var all = TRAIN.exercises();
    for (var k in all) if (all[k] === ex) { id = k; break; }
  }
  return (id && TRAIN.lastUnit(id)) || Rec.setting(APP.id, 'unit') || 'lb';
};
/* The unit the exercise's latest set with a weight was typed in, or null.
   Held on the index, so it is worked out once per store change. */
TRAIN.lastUnit = function (exId) {
  var idx = TRAIN.idx, lu = idx.lu || (idx.lu = {});
  if (exId in lu) return lu[exId];
  var h = idx.byEx[exId] || [], u = null;
  for (var i = h.length - 1; i >= 0 && !u; i--) {
    if ((h[i].u === 'kg' || h[i].u === 'lb') && +h[i].kg) u = h[i].u;
  }
  return (lu[exId] = u);
};

/* One decimal always, the way FitNotes prints it: 4.0 kgs, 12.5 kgs. A set
   typed in this unit is shown back exactly, without a float's fingerprints. */
TRAIN.showWeight = function (kg, typedIn, ex) {
  var unit = TRAIN.unit(ex);
  var v = TRAIN.toUnit(kg, unit);
  if (typedIn === unit) v = Math.round(v * 1000) / 1000;   /* it was typed here; trust it */
  return (Math.round(v * 10) / 10).toFixed(1);
};
/* FitNotes writes the unit plural in the log: "kgs", "lbs". */
TRAIN.unitLabel = function (ex) { return TRAIN.unit(ex) + 's'; };

/* ═══════════════════ CATEGORY COLOUR SLOTS ═══════════════════
   A category stores a slot, never a hex. Six theme colours, each in a light
   and a dark tint, so nine muscle groups all get something readable and every
   one of them changes when the skin changes. */
TRAIN.SLOTS = 12;
TRAIN.slotColor = function (slot) {
  var s = ((slot | 0) % TRAIN.SLOTS + TRAIN.SLOTS) % TRAIN.SLOTS;
  /* The token itself, not the colour it held when this ran, so changing the
     theme recolours every category without anything being redrawn. */
  var base = 'var(--data-' + (s % 6 + 1) + ')';
  /* The second tint is the same hue held further from the page background, so
     it stays distinct in a light skin and in a dark one. */
  return s < 6 ? base : 'color-mix(in srgb, ' + base + ' 62%, var(--text-1))';
};

/* ═══════════════════ IDS ═══════════════════
   The clock alone is not unique: two rows made in the same millisecond derive
   the same row id and the second silently replaces the first. Counter for
   this session, random tail for two devices in the same millisecond. */
var seq = 0;
/* An import on a client's profile lands in the client's rows */
TRAIN.mergeImport = function (rows) { return CLIENT ? Rec.mergeClient(rows) : Rec.merge(rows); };
TRAIN.newId = function () {
  /* `k-` on a client's profile is COACH's mark for a set Tom logged, which
     is the one kind WEALTH may bill as a session */
  return (CLIENT ? 'k-' : '') + Rec.USER + '-' + Date.now().toString(36) + '-' +
    (seq++).toString(36) + Math.random().toString(36).slice(2, 5);
};

/* ═══════════════════ THE INDEX ═══════════════════
   Rec.all walks every row in the store for each call. With twelve thousand
   sets that is fine once and wasteful thirty times, so TRAIN keeps its own
   two maps and rebuilds them when the store changes. Everything on screen
   reads these, never Rec.all. */
TRAIN.idx = { byDate: {}, byEx: {}, built: 0 };

/* Opening asked for this four times over the same rows, and it was most of the
   wait. Nothing it reads has changed while the store's count holds. */
/* ── the log behind the screen (1.0.128) ──
   Tom, 2026-12-31: "Train just took 10 seconds to open on my phone". The
   screen waited for every set he ever logged. Now it opens on the last 90
   days (MB_FIRST, at the top) and the rest comes in a moment later, however
   long the log gets. Until `logIn`:
     · a day before `logFrom()`, and any screen that adds up the whole log,
       says it is loading rather than show part of it as if it were all;
     · nothing worked out from the whole log is written: records wait here,
       and so do the actions that move or remove a lift's sets (BIG). */
TRAIN.logIn = false;
/* the phone could not hand the older sets over: today still logs, and nothing
   that needs the whole log runs on part of it */
TRAIN.logBad = false;
TRAIN.LOG_BAD = 'Your older sessions did not load. Close TRAIN and open it again';
TRAIN.logFrom = function () { return TRAIN.logIn ? '' : Rec.windowOf ? Rec.windowOf(CLIENT ? 'cset' : 'set') : ''; };
TRAIN._logQ = [];
TRAIN.whenLog = function (fn) { if (TRAIN.logIn) fn(); else TRAIN._logQ.push(fn); };
TRAIN.WHOLE_LOG = { calendar: 0, analysis: 1, records: 1, goals: 1, profile: 1, tidy: 1 };
TRAIN.logWaits = function () {
  var from = TRAIN.logFrom();
  if (!from) return false;
  if (TRAIN.WHOLE_LOG[TRAIN.screen]) return true;
  if (TRAIN.screen === 'training' && (TRAIN.tab === 'history' || TRAIN.tab === 'graph')) return true;
  return (TRAIN.screen === 'workout' || TRAIN.screen === 'training') && TRAIN.date < from;
};

TRAIN.reindex = function () {
  var turn = Rec.turn(['set', 'exercise', 'setting']);
  if (TRAIN.idx.turn === turn) {
    /* the sets stand; what was worked out from them may also read bodyweight */
    var was = TRAIN.idx;
    return (TRAIN.idx = { byDate: was.byDate, byEx: was.byEx, neg: was.neg, all: was.all, viaOn: was.viaOn, cmp: {}, turn: turn, built: Date.now() });
  }
  var byDate = {}, byEx = {}, neg = {}, via = {}, viaOn = {}, sw = TRAIN.splitWeights();
  var all = Rec.all('set');
  for (var i = 0; i < all.length; i++) {
    var r = all[i], p = r.payload;
    /* Named rather than copied wholesale, so a field added to a set has to be
       added here too or it silently never reaches anything that reads the
       index. `warm` was exactly that on the day it was added. */
    var rec = { key: r.key, date: r.date, ex: p.ex, kg: p.kg, r: p.r, u: p.u,
                done: p.done, pr: p.pr, prf: p.prf, dist: p.dist, dur: p.dur,
                note: p.note, ord: p.ord, su: p.su, plan: p.plan, sn: p.sn === 2 ? 2 : undefined, at: p.at, 'in': p['in'],
                /* Read off the comment, and a mark made by hand wins either
                   way. See "what a comment says". */
                warm: p.warm === 1 || p.warm === true ||
                  (p.warm !== 0 && p.warm !== false && TRAIN.noteWarm(p.note)) ? 1 : 0,
                split: p.note ? TRAIN.noteSplit(p.note, p.r) : null };
    /* a split set's effective reps, for strength only: see TRAIN.effReps */
    if (rec.split) rec.er = TRAIN.effReps(rec.split, p.r, sw);
    (byDate[r.date] || (byDate[r.date] = [])).push(rec);
    (byEx[p.ex] || (byEx[p.ex] = [])).push(rec);
    /* its comment names another lift: shown there too (TRAIN.alsoOf) */
    var as = p.note && p.also !== 0 ? TRAIN.alsoOf(p.ex, p.note) : null;
    if (as) {
      rec.as = as;
      var v = TRAIN.viewOf(rec);
      (via[as] || (via[as] = [])).push(v);
      (viaOn[r.date] || (viaOn[r.date] = [])).push(v);
    }
    /* a lift logged below zero is read against bodyweight: TRAIN.goesBelow */
    if ((+p.kg || 0) < 0) neg[p.ex] = 1;
  }
  var k;
  /* the store hands sets back by date, so most lists are in order already */
  var sorted = function (l, by) {
    for (var i = 1; i < l.length; i++) if (by(l[i - 1], l[i]) > 0) return l.sort(by);
    return l;
  };
  for (k in byDate) sorted(byDate[k], function (a, b) { return (a.ord || 0) - (b.ord || 0); });
  var inOrder = function (a, b) {
    return a.date < b.date ? -1 : a.date > b.date ? 1 : (a.ord || 0) - (b.ord || 0);
  };
  for (k in byEx) sorted(byEx[k], inOrder);
  var all2 = {};
  for (k in via) all2[k] = (byEx[k] || []).concat(via[k]).sort(inOrder);
  TRAIN.idx = { byDate: byDate, byEx: byEx, neg: neg, all: all2, viaOn: viaOn, cmp: {}, turn: turn, built: Date.now() };
  return TRAIN.idx;
};

TRAIN.setsOn = function (date) { return TRAIN.idx.byDate[date] || []; };
TRAIN.historyOf = function (exId) { return TRAIN.idx.byEx[exId] || []; };

/* ── one set, shown under two lifts (1.0.121) ──
   Tom, 2026-12-30: "I don't want a set taken away from my record that day.
   What about let a DB Bicep Curl Set with Cable in its set notes ALSO show
   up as a set under the cable curl movement?" and "we'll keep these entries
   seperated but now set comments would allow proper logging".

   The row never moves and nothing is copied. A comment that names another
   lift he has ("cable" on Dumbbell Curl, "seated" on Lateral Dumbbell
   Raise) marks the set `as` that lift, and the index lists a VIEW of it
   there: the same key, `ex` the other lift, `via` the one it was logged in.
   Read off the comment, never written, the way a warmup is. `also: 0` on
   the row turns it off for one set.

   historyOf   the lift's own rows. Anything that WRITES reads this.
   everyOf     its rows and the views: HISTORY, set counts.
   likeOf      what is compared: its rows less the ones that name another
               lift, and the views. Records, last time, fills, graphs.
   A day, a week and every total read byDate, so a set counts once. */
TRAIN.everyOf = function (exId) { return (TRAIN.idx.all && TRAIN.idx.all[exId]) || TRAIN.historyOf(exId); };
TRAIN.likeOf = function (exId) {
  var c = TRAIN.idx.cmp || (TRAIN.idx.cmp = {});
  return c[exId] || (c[exId] = TRAIN.everyOf(exId).filter(function (s) { return !s.as; }));
};
/* the same on one day */
TRAIN.likeOn = function (date, exId) {
  return TRAIN.setsOn(date).concat((TRAIN.idx.viaOn || {})[date] || [])
    .filter(function (s) { return s.ex === exId && !s.as; });
};
TRAIN.viewOf = function (s) {
  if (!s.as) return s;
  var v = {}, k;
  for (k in s) v[k] = s[k];
  v.ex = s.as; v.via = s.ex; delete v.as;
  return v;
};
/* The words that make a lift another one, by kind. A word may only take the
   place of one of its own kind: cable for dumbbell, seated for standing. */
TRAIN.ALSO = { dumbbell: 'gear', barbell: 'gear', cable: 'gear', machine: 'gear', smith: 'gear', ez: 'gear', kettlebell: 'gear', band: 'gear',
  seated: 'pos', standing: 'pos', lying: 'pos', kneeling: 'pos', incline: 'angle', decline: 'angle',
  neutral: 'grip', underhand: 'grip', overhand: 'grip', reverse: 'grip', hammer: 'grip', wide: 'width', close: 'width',
  one: 'side', rope: 'hand', v: 'hand', straight: 'hand' };
/* words that only go along with one of those */
TRAIN.ALSO_WITH = { grip: 1, bar: 1, arm: 1 };
TRAIN._alsoW = {};
TRAIN.alsoWords = function (text) {
  var c = TRAIN._alsoW;
  if (c[text]) return c[text];
  var t = String(text).toLowerCase().replace(/\b(single|1)[ -]?(arm|hand|side)(ed)?\b|\bone[ -](hand|side)\b/g, 'one arm')
    .replace(/\bparallel[ -]grip\b/g, 'neutral grip').replace(/\bnarrow\b/g, 'close');
  var out = {};
  TRAIN.liftWords(t).forEach(function (w) { out[w] = 1; });
  return (c[text] = out);
};
var ALSO_RX = /\b(dumb ?bells?|dbs?|bar ?bells?|bb|cables?|machines?|smith|sm|ez|kettle ?bells?|kbs?|bands?|seated|standing|lying|kneeling|incl?|incline|decl?|decline|neutral|parallel|underhand|overhand|rev|reverse|hammer|wide|close|narrow|one|single|1|ropes?|v|straight)\b/i;
/* The other lift a comment on this one names, or null. */
TRAIN.alsoOf = function (exId, note) {
  if (!note || !ALSO_RX.test(note)) return null;
  var exs = TRAIN.exercises(), c = TRAIN._alsoC;
  if (!c || c.exs !== exs) {
    /* the exercise map is remade on every write; the answers hold until a
       lift is added, renamed or gone */
    var ids = Object.keys(exs).filter(function (k) { return exs[k] && exs[k].name; });
    var sig = ids.map(function (k) { return k + '=' + exs[k].name; }).join('\n');
    if (c && c.sig === sig) c.exs = exs;
    else c = TRAIN._alsoC = { exs: exs, sig: sig, ids: ids, got: {} };
  }
  var key = exId + '\n' + note;
  if (key in c.got) return c.got[key];
  var ex = exs[exId], best = null, bestN = 0;
  if (!ex || !ex.name) return (c.got[key] = null);
  /* "not cable", "same as cable", "close to failure" name nothing */
  var said = TRAIN.alsoWords(note.toLowerCase().replace(/\b(no|not|than|vs|like|as|without)\s+(the\s+|a\s+)?[a-z]+/g, ' ')
    .replace(/\bclose\s+to\b/g, ' ')), mine = TRAIN.alsoWords(ex.name), K = TRAIN.ALSO,
    raw = note.toLowerCase().split(/[^a-z0-9]+/).filter(function (x) { return K[x]; });
  c.ids.forEach(function (id) {
    if (id === exId) return;
    var w = TRAIN.alsoWords(exs[id].name), add = {}, n = 0, pos = false, k;
    for (k in w) if (K[k] === 'pos') pos = true;
    for (k in w) if (!mine[k]) {
      if (K[k] && said[k]) { add[K[k]] = 1; n++; }
      else if (!TRAIN.ALSO_WITH[k]) return;
    }
    if (!n) return;
    for (k in mine) if (!w[k] && !(K[k] && add[K[k]]) && !TRAIN.ALSO_WITH[k]) {
      /* Seated Cable Row and Underhand Cable Row: a name may leave the
         position out, and one that keeps it is the better match */
      if (K[k] !== 'pos' || pos) return;
      n -= 0.5;
    }
    /* a bar on a cable is its attachment, not a barbell */
    if ((mine.cable || mine.machine) && ((w.ez && !mine.ez) || (w.barbell && !mine.barbell))) return;
    /* two that fit: the one whose name has his own word */
    if (Object.keys(add).length && raw.some(function (x) { return exs[id].name.toLowerCase().split(/[^a-z0-9]+/).indexOf(x) > -1; })) n += 0.1;
    if (n > bestN) { best = id; bestN = n; }
  });
  return (c.got[key] = best);
};
/* Read many times per draw, and each Rec.map walks every row in the store.
   Held until the store announces a change, which it does on every write. */
TRAIN._catC = null; TRAIN._exC = null;
TRAIN.cats = function () { return TRAIN._catC || (TRAIN._catC = Rec.map('excat')); };
Rec.on(function () { TRAIN._catC = null; TRAIN._exC = null; TRAIN._bw = null; });

/* ── the muscle groups you start with ──
   Categories only ever arrived with a FitNotes import. Without one there were
   none, CREATE NEW EXERCISE refused with "add a category first", and there was
   nowhere in the app to add one — so a fresh TRAIN could not log anything at
   all unless you happened to own a FitNotes backup.

   These are the groups FitNotes itself ships with. Each takes a theme colour
   slot rather than a colour, so they change with the skin like everything
   else. Made once, and only when there are none: an import brings its own and
   must not find these sitting in the way. */
/* Tom, 2026-09-24: "Add Forearms, Calves, Hamstrings, Glutes, Lower Back."
   Seven groups meant a leg day was one bar on the week's sets-per-muscle and
   said nothing about whether he had trained hamstrings at all. Twelve is also
   exactly how many colours there are, six hues in two tints, and the order
   here decides them: a group's slot is its place in this list, so Legs and
   Hamstrings come out as two tints of one hue, and so do Core and Lower Back.
   Do not reorder this list without looking at what the colours become. */
/* Tom, 2026-10-08: "Delete Arms and Legs as categories", their movements
   "into where they were always meant to go". Legs became Quads, Arms became
   Biceps and Triceps, and the movements that were really hamstrings went to
   Hamstrings. That is thirteen groups for twelve colours, so a group's colour
   is now `CAT_SLOT`, not its place here: every group kept the colour it had,
   Quads took Legs', Biceps took Arms', and Triceps shares Cardio's, the one
   group never trained beside it. This list is the order a new log shows. */
TRAIN.DEFAULT_CATS = ['Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Forearms',
  'Core', 'Quads', 'Hamstrings', 'Glutes', 'Calves', 'Lower Back', 'Cardio'];
TRAIN.CAT_SLOT = { Chest: 0, Back: 1, Shoulders: 2, Quads: 3, Biceps: 4, Core: 5, Cardio: 6,
  Forearms: 7, Calves: 8, Hamstrings: 9, Glutes: 10, 'Lower Back': 11, Triceps: 6 };
TRAIN.catSlot = function (nm) {
  if (TRAIN.CAT_SLOT[nm] != null) return TRAIN.CAT_SLOT[nm];
  var s = window.Muscles ? Muscles.slotOf(nm) : null;
  return s != null ? s : 0;
};
/* The two groups a fresh TRAIN made until 1.0.58. Only rows keyed `legs` and
   `arms` are these; a group a FitNotes import named Legs is keyed `fn<id>`
   and is the person's own. */
TRAIN.RETIRED_CATS = ['Legs', 'Arms'];

/* A group's row key. Every name up to 2026-09-24 was one word, so this is the
   same string `nm.toLowerCase()` gave; "Lower Back" is the first that needed
   a hyphen rather than a space in a key. */
TRAIN.catId = function (nm) {
  return String(nm).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
};

/* ── the movements it opens with ──
   DOCTRINE law 1: ship it full. An empty log is not a clean slate, it is a
   chore standing between you and the first set, done standing at a rack.

   A standard set of gym movements written here — not a copy of anyone's data
   file. These are the common names of exercises, organised the way a gym is,
   and they are deliberately generic: DOCTRINE law 2 says a default is what a
   stranger would also want. Tom's own 270 come across from his FitNotes
   backup and simply merge alongside these.

   Every one is editable and deletable from the moment it appears. Nothing here
   is protected, because a list you cannot prune is worse than a short one.

   No EQUIPMENT BRANDS. An air bike is not an Assault Bike, and nothing here is
   named after Life Fitness, Hammer Strength, Cybex or anyone else who makes
   the frame — a gym that does not own that brand still has the movement, and
   a list full of one manufacturer's names is a list that fits one gym.

   Names that came from a person or a place stay. Pendlay Row, Arnold Press,
   Pallof Press, Bulgarian Split Squat, Russian Twist: these are the actual
   names of the movements, everyone in a gym uses them, and renaming them to
   something more literal would only make them harder to find.

   `kind` 0 is weight-and-reps, 1 is cardio (distance and time), 2 is
   bodyweight-and-reps. `inc` is the weight step the plus button uses. */
TRAIN.DEFAULT_EX = {
  Chest: [
    ['Barbell Bench Press', 0], ['Incline Barbell Bench Press', 0],
    ['Decline Barbell Bench Press', 0], ['Dumbbell Bench Press', 0],
    ['Incline Dumbbell Bench Press', 0], ['Dumbbell Fly', 0],
    ['Incline Dumbbell Fly', 0], ['Cable Fly', 0], ['Cable Crossover', 0],
    ['Chest Press Machine', 0], ['Pec Deck', 0], ['Push Up', 2],
    ['Incline Push Up', 2], ['Decline Push Up', 2], ['Dip (Chest)', 2],
  ],
  Back: [
    ['Deadlift', 0], ['Rack Pull', 0], ['Barbell Row', 0], ['Pendlay Row', 0],
    ['T-Bar Row', 0], ['Dumbbell Row', 0], ['Chest Supported Row', 0],
    ['Seated Cable Row', 0], ['Lat Pulldown', 0], ['Close Grip Lat Pulldown', 0],
    ['Straight Arm Pulldown', 0], ['Pull Up', 2], ['Chin Up', 2],
    ['Inverted Row', 2], ['Shrug', 0], ['Dumbbell Shrug', 0], ['Dumbbell Pullover', 0],
  ],
  Shoulders: [
    ['Overhead Press', 0], ['Seated Barbell Press', 0], ['Dumbbell Shoulder Press', 0],
    ['Arnold Press', 0], ['Push Press', 0], ['Lateral Raise', 0],
    ['Cable Lateral Raise', 0], ['Front Raise', 0], ['Rear Delt Fly', 0],
    ['Face Pull', 0], ['Upright Row', 0], ['Shoulder Press Machine', 0],
  ],
  Quads: [
    ['Barbell Squat', 0], ['Front Squat', 0], ['Box Squat', 0], ['Goblet Squat', 0],
    ['Hack Squat', 0], ['Leg Press', 0], ['Bulgarian Split Squat', 0],
    ['Walking Lunge', 0], ['Reverse Lunge', 0], ['Step Up', 0],
    ['Leg Extension', 0], ['Hip Adduction', 0],
  ],
  Biceps: [
    ['Barbell Curl', 0], ['EZ Bar Curl', 0], ['Dumbbell Curl', 0],
    ['Hammer Curl', 0], ['Incline Dumbbell Curl', 0], ['Preacher Curl', 0],
    ['Concentration Curl', 0], ['Cable Curl', 0],
  ],
  Triceps: [
    ['Close Grip Bench Press', 0], ['Skullcrusher', 0], ['Overhead Tricep Extension', 0],
    ['Tricep Pushdown', 0], ['Rope Pushdown', 0], ['Dumbbell Kickback', 0],
    ['Dip (Triceps)', 2],
  ],
  Core: [
    ['Plank', 2], ['Side Plank', 2], ['Crunch', 2], ['Sit Up', 2],
    ['Hanging Leg Raise', 2], ['Lying Leg Raise', 2], ['Cable Crunch', 0],
    ['Russian Twist', 0], ['Ab Wheel Rollout', 2], ['Mountain Climber', 2],
    ['Dead Bug', 2], ['Bird Dog', 2], ['Pallof Press', 0], ['Hollow Hold', 2],
  ],
  Cardio: [
    ['Running', 1], ['Treadmill', 1], ['Walking', 1], ['Incline Walk', 1],
    ['Cycling', 1], ['Stationary Bike', 1], ['Rowing Machine', 1],
    ['Elliptical', 1], ['Stair Climber', 1], ['Swimming', 1],
    ['Jump Rope', 1], ['Air Bike', 1],
  ],
  /* The five Tom asked for on 2026-09-24. Each one takes the movements that
     were already in the list under a coarser group, so nothing is duplicated:
     a starter exercise's id comes from its NAME, so moving one between groups
     here is the same exercise in a new place, not a second copy of it. */
  Forearms: [
    ['Wrist Curl', 0], ['Reverse Wrist Curl', 0], ['Reverse Curl', 0],
    ['Farmer’s Walk', 0], ['Dead Hang', 2], ['Plate Pinch', 0],
  ],
  Calves: [
    ['Calf Raise', 0], ['Seated Calf Raise', 0], ['Leg Press Calf Raise', 0],
    ['Donkey Calf Raise', 0],
  ],
  Hamstrings: [
    ['Romanian Deadlift', 0], ['Stiff Leg Deadlift', 0], ['Sumo Deadlift', 0],
    ['Leg Curl', 0], ['Nordic Curl', 2], ['Good Morning', 0],
  ],
  Glutes: [
    ['Hip Thrust', 0], ['Glute Bridge', 0], ['Single Leg Hip Thrust', 0],
    ['Cable Glute Kickback', 0], ['Hip Abduction', 0],
  ],
  'Lower Back': [
    ['Back Extension', 2], ['Reverse Hyperextension', 0], ['Superman', 2],
  ],
};

/* Made once, and only when there are none: an import brings its own and must
   not find these sitting in the way. */
TRAIN.seedCats = function () {
  if (Object.keys(TRAIN.cats()).length) return 0;
  var r = TRAIN.seedCatsOld();
  /* Tom, 2026-11-16: a new log starts in the muscle groups, not the old
     broad ones. The starters are seeded as before, then sorted with no
     sheet: nothing has been logged, so nothing of his is being moved. */
  if (r && !CLIENT) {
    TRAIN._catC = null; TRAIN._exC = null; TRAIN._musC = null;
    var p = TRAIN.sortProposals();
    if (p.length) TRAIN.applySort(p);
  }
  return r;
};
/* The same at open, when nobody asked for them: dated so they lose to what the
   person set on another device (Rec.seed). EXERCISE's own call is a press. */
TRAIN.seedStart = function () {
  return Rec.seed ? Rec.seed(TRAIN.seedCats) : TRAIN.seedCats();
};
TRAIN.seedCatsOld = function () {
  if (Object.keys(TRAIN.cats()).length) return 0;
  var made = 0, named = {};
  Rec.all('exercise').forEach(function (r) {
    if (r.payload && r.payload.name) named[String(r.payload.name).trim().toLowerCase()] = 1;
  });
  TRAIN.DEFAULT_CATS.forEach(function (nm, i) {
    var catId = TRAIN.catId(nm);
    Rec.set('excat', null, catId, { name: nm, slot: TRAIN.catSlot(nm), ord: i });
    (TRAIN.DEFAULT_EX[nm] || []).forEach(function (row, j) {
      var name = row[0], kind = row[1];
      /* A fixed id per starter exercise, never a random one. Every copy of
         TRAIN that starts empty seeds this list: Safari, the home-screen icon
         (which on an iPhone keeps its own storage) and a laptop. With random
         ids each copy made its own hundred, the sheet merged them, and a
         client saw every move three times. With a fixed id, seeding twice is
         the same rows twice, which the store already treats as one. */
      /* A client's file can carry its own copy of a starter; theirs stands,
         and so does a lift of theirs with the same NAME under another id
         (Known traps: match a standard row by its name) */
      if (Rec.has('exercise', null, TRAIN.seedId(name)) || named[name.trim().toLowerCase()]) return;
      Rec.set('exercise', null, TRAIN.seedId(name), {
        name: name, cat: catId, kind: kind,
        /* 2.5 on a bar, 1 on anything you hold or hang from */
        inc: kind === 0 ? 2.5 : 1,
        rest: 0, unit: 0, fav: 0, note: '', graph: 0, ord: j,
      });
      made++;
    });
  });
  TRAIN.reindex();
  return made;
};

/* ── the groups a store made before today has never seen ──
   `seedCats` runs only on a store with nothing in it, so adding a muscle
   group to the list above would never reach a log that already exists — which
   is every log that matters, Tom's included. This adds any standard group
   that is missing, and nothing else: no exercise is moved, because which
   group a movement belongs to is his call once he has one.

   A group he deleted on purpose stays deleted. `Rec.tombstone` is how that is
   known, rather than a setting remembering what this device has written:
   a setting is one row, so two devices each keep only the later one's list
   and a device opened before the synced rows arrive trusts an empty picture.
   Known traps, the setting that remembers. For the same reason this runs
   after `Rec.ready`, when the tombstones from every device are in.

   A group is looked for by its NAME, never by the key this list would give
   it. An imported log keys its own (`fn9` is his Forearms), and until
   1.0.27 this checked keys, so his log got a second, empty Forearms. Quads
   is already there when he has a Legs of his own, and Core when he has Abs.
   A copy this made beside one of his own is deleted while it holds no
   exercise; one he has put a movement in stays, because then it is his. */
TRAIN.CAT_ALSO = { quad: ['leg', 'quadricep'], core: ['ab', 'abdominal'] };
TRAIN.catWord = function (nm) {
  return String(nm || '').toLowerCase().replace(/[^a-z0-9]+/g, '').replace(/s$/, '');
};
TRAIN.fillCats = function () {
  var have = TRAIN.cats(), ord = 0, made = 0, used = {};
  Object.keys(have).forEach(function (k) { if ((have[k].ord | 0) > ord) ord = have[k].ord | 0; });
  var ex = TRAIN.exercises();
  Object.keys(ex).forEach(function (k) { if (ex[k].cat) used[ex[k].cat] = 1; });
  TRAIN.DEFAULT_CATS.forEach(function (nm, i) {
    var id = TRAIN.catId(nm), w = TRAIN.catWord(nm);
    var words = [w].concat(TRAIN.CAT_ALSO[w] || []);
    var his = Object.keys(have).some(function (k) {
      return k !== id && words.indexOf(TRAIN.catWord(have[k].name)) >= 0;
    });
    if (his) {
      if (have[id] && !used[id]) { Rec.del('excat', null, id); made++; }
      return;
    }
    if (have[id] || Rec.tombstone('excat', null, id)) return;
    Rec.set('excat', null, id, { name: nm, slot: TRAIN.catSlot(nm), ord: ++ord });
    made++;
  });
  return made;
};

/* ── Legs and Arms, taken apart ──
   Tom, 2026-10-08. A log TRAIN seeded before 1.0.58 has the groups `legs` and
   `arms`. Every movement in them moves by its name: in Legs to Hamstrings,
   Glutes, Calves or Lower Back when the name says so and Quads otherwise, in
   Arms to Triceps or Forearms when the name says so and Biceps otherwise.
   Then the emptied group is deleted. A target group the person deleted is
   not brought back; the movement takes the fallback instead, and if that is
   gone too it stays where it is and so does its group. Runs before
   `fillCats`, inside `Rec.ready`, so every device's rows are in. */
TRAIN.SPLIT = {
  legs: { to: ['Hamstrings', 'Glutes', 'Calves', 'Lower Back', 'Quads'], or: 'Quads' },
  /* a dip or a close grip press sitting in Arms was put there as triceps */
  arms: { to: ['Triceps', 'Forearms', 'Biceps'], or: 'Biceps', first: [['Triceps', /\bdips?\b|close[- ]?grip/i]] },
};
TRAIN.splitCoarse = function () {
  var cats = TRAIN.cats(), ex = TRAIN.exercises(), moved = 0, ord = 0;
  Object.keys(cats).forEach(function (k) { if ((cats[k].ord | 0) > ord) ord = cats[k].ord | 0; });
  var find = function (nm, not) {
    var k = TRAIN.catByWord(nm);
    if (k && k !== not) return k;
    var id = TRAIN.catId(nm);
    if (Rec.tombstone('excat', null, id)) return null;
    Rec.set('excat', null, id, { name: nm, slot: TRAIN.catSlot(nm), ord: ++ord });
    TRAIN._catC = null;
    return id;
  };
  Object.keys(TRAIN.SPLIT).forEach(function (from) {
    if (!cats[from]) return;
    var sp = TRAIN.SPLIT[from], left = 0;
    Object.keys(ex).forEach(function (id) {
      if (ex[id].cat !== from) return;
      var nm = String(ex[id].name || ''), g = null;
      (sp.first || []).some(function (f) { if (f[1].test(nm)) { g = f[0]; return true; } });
      g = g || TRAIN.noteCat(nm);
      if (sp.to.indexOf(g) < 0) g = sp.or;
      var to = find(g, from) || (g !== sp.or ? find(sp.or, from) : null);
      if (!to) { left++; return; }
      TRAIN.patchExercise(id, { cat: to });
      moved++;
    });
    if (!left) { Rec.del('excat', null, from); moved++; }
  });
  if (moved) { TRAIN._catC = null; TRAIN._exC = null; }
  return moved;
};

/* ── moving his movements into the finer groups ──
   Tom, 2026-09-25, yes to sorting his exercises into Calves, Glutes,
   Hamstrings and Lower Back, and never on its own: a sheet lists every move
   it would make, each one switched on, one SORT, and UNDO after. `fillCats`
   still moves nothing.

   Read off the name. Glutes is asked before Hamstrings, so a "Leg Curl
   Machine Hip Thrust" is a hip thrust. A movement already in one of the four
   is never offered again, so moving one back by hand sticks, and one he
   switched off in the sheet stays off next time (`train.sortSkip`). A group
   he deleted is never brought back for this; one that was never made is made
   on SORT, in its standard colour. */
TRAIN.SORT_RULES = [
  ['Calves', /calf|calves/i],
  ['Glutes', /hip thrust|glute bridge|glute isolator|glute swoop|abduct/i],
  ['Hamstrings', /leg curl|sldl|romanian|stiff[- ]?leg|glute[- ]?ham|good ?morning/i],
  ['Lower Back', /hyper ?extension|back extension/i],
];
/* `also` lets a name stand in for a standard group: his own Legs for Quads */
TRAIN.catByWord = function (nm, also) {
  var cats = TRAIN.cats(), w = TRAIN.catWord(nm);
  if (cats[TRAIN.catId(nm)]) return TRAIN.catId(nm);
  var hit = function (words) {
    return Object.keys(cats).filter(function (k) { return words.indexOf(TRAIN.catWord(cats[k].name)) >= 0; })[0] || null;
  };
  return hit([w]) || (also && TRAIN.CAT_ALSO[w] ? hit(TRAIN.CAT_ALSO[w]) : null);
};
/* Tom, 2026-11-16: split Back into its parts, no Core and no Legs groups,
   add Prehab. Every movement is offered a move to the group the suite's
   master list files it under (`TRAIN.musOf(id).group`): a muscle, or
   Prehab. Offered only when the name tells (a lift no rule knows stays),
   and never for a lift already in a muscle group that its own muscles
   include, so one he moved by hand from Lats to Upper Back stays put. A
   lift in a muscle group it does not train at all (a leg curl filed under
   Biceps) is offered. A group he deleted is made again here: he asked for
   these groups. Sorted in the master list's order. */
TRAIN.SORT_MASTER = function () { return (window.Muscles ? Muscles.GROUP_LIST || Muscles.LIST : []).concat(['Prehab', 'Cardio']); };
TRAIN.isMasterCat = function (nm) {
  var w = TRAIN.catWord(nm);
  if (/rehab/.test(w)) return 'Prehab';
  var hit = null;
  TRAIN.SORT_MASTER().forEach(function (m) { if (!hit && TRAIN.catWord(m) === w) hit = m; });
  return hit;
};
TRAIN.sortProposals = function () {
  if (!window.Muscles) return [];
  var ex = TRAIN.exercises(), cats = TRAIN.cats(), out = [], M = TRAIN.SORT_MASTER();
  Object.keys(ex).forEach(function (id) {
    var e = ex[id], cur = cats[e.cat], mu = TRAIN.musOf(id);
    if (mu.src === 'group' || !mu.group) return;
    var curM = cur ? TRAIN.isMasterCat(cur.name) : null;
    if (curM === mu.group) return;
    if (curM && (mu.share[curM] || curM === 'Prehab')) return;
    var k = mu.group === 'Prehab' ? TRAIN.catByWord('Prehab') || TRAIN.catByWord('P/Rehab') : TRAIN.catByWord(mu.group);
    out.push({ id: id, name: e.name, from: e.cat, group: mu.group, to: k || null, gi: M.indexOf(mu.group) });
  });
  return out.sort(function (a, b) { return a.gi - b.gi || String(a.name).localeCompare(b.name); });
};
/* The group a lift is filed under, from what it trains (1.0.104): the same
   rule Sort Into Groups and `Muscles.forLift` use, so Edit Exercise, the
   sort and FORGE agree. Adductors files in Glutes, a prehab name stays in
   P/Rehab, Cardio is Cardio. Null when it has no main muscle on the master
   list: then he picks the group by hand (`TRAIN.freeCats`). */
TRAIN.fileGroup = function (name, mus, group) {
  if (!window.Muscles || !mus) return null;
  var main = Muscles.mainOf(mus);
  if (!main || Muscles.LIST.indexOf(main) < 0) return null;
  return Muscles.forLift(name || '', mus, null, group || null).group || null;
};
/* The group's key, made in its standard colour if it is missing, the way
   `applySort` makes one. Prehab is found as Prehab or P/Rehab, made as P/Rehab. */
TRAIN.catForGroup = function (g) {
  var pre = /rehab/i.test(g);
  var k = pre ? TRAIN.catByWord('Prehab') || TRAIN.catByWord('P/Rehab') : TRAIN.catByWord(g);
  if (k) return k;
  var nm = pre ? 'P/Rehab' : g, cats = TRAIN.cats(), ord = 0;
  Object.keys(cats).forEach(function (c) { if ((cats[c].ord | 0) > ord) ord = cats[c].ord | 0; });
  k = TRAIN.catId(nm);
  Rec.set('excat', null, k, { name: nm, slot: TRAIN.catSlot(pre ? 'Prehab' : g), ord: ord + 1 });
  TRAIN._catC = null;
  return k;
};
/* The groups a lift with no main muscle may be filed in: every group that
   is not a muscle (P/Rehab, Cardio, any he made), in his order. P/Rehab and
   Cardio are offered even before they exist (`+name`, made on SAVE). */
TRAIN.freeCats = function () {
  var cats = TRAIN.cats(), out = [], has = {};
  TRAIN.catsSorted().forEach(function (id) {
    var m = TRAIN.isMasterCat(cats[id].name);
    if (m && m !== 'Prehab' && m !== 'Cardio') return;
    if (m) has[m] = 1;
    out.push({ id: id, name: cats[id].name });
  });
  if (!has.Prehab) out.push({ id: '+P/Rehab', name: 'P/Rehab' });
  if (!has.Cardio) out.push({ id: '+Cardio', name: 'Cardio' });
  return out;
};
TRAIN.sortSkip = function () {
  var s = Rec.setting(APP.id, 'sortSkip');
  return s && typeof s === 'object' ? s : {};
};
/* Moves the ones switched on, makes any group that is missing, and hands back
   what it did so UNDO can put every one back. UNDO leaves a group it made:
   `fillCats` would have made that same group on the next open, and deleting
   it would leave a tombstone that keeps it away for good. */
/* Moves the ones switched on, makes any group that is missing (Prehab is
   made as P/Rehab, the name TRAIN gives it), and then deletes any group
   left empty that is not a muscle, Prehab or Cardio: an emptied Back, Legs
   or Shoulders. Hands back what it did so UNDO puts every lift back and
   brings back every group it deleted. UNDO leaves a group it made. */
TRAIN.applySort = function (moves) {
  var cats = TRAIN.cats(), ord = 0, made = {}, done = [], gone = [];
  Object.keys(cats).forEach(function (k) { if ((cats[k].ord | 0) > ord) ord = cats[k].ord | 0; });
  moves.forEach(function (m) {
    var to = m.to;
    if (!to) {
      var nm = m.group === 'Prehab' ? 'P/Rehab' : m.group;
      to = TRAIN.catId(nm);
      if (!made[to] && !TRAIN.cats()[to]) {
        Rec.set('excat', null, to, { name: nm, slot: TRAIN.catSlot(m.group), ord: ++ord });
        made[to] = 1; TRAIN._catC = null;
      }
    }
    TRAIN.patchExercise(m.id, { cat: to });
    done.push({ id: m.id, from: m.from });
  });
  TRAIN._catC = null; TRAIN._exC = null; TRAIN._musC = null;
  var ex = TRAIN.exercises(), used = {};
  Object.keys(ex).forEach(function (id) { if (ex[id].cat) used[ex[id].cat] = 1; });
  var now = TRAIN.cats();
  if (done.length) Object.keys(now).forEach(function (k) {
    if (used[k] || made[k] || TRAIN.isMasterCat(now[k].name)) return;
    gone.push({ key: k, row: JSON.parse(JSON.stringify(now[k])) });
    Rec.del('excat', null, k);
  });
  TRAIN._catC = null;
  return { moved: done, made: Object.keys(made), gone: gone };
};
TRAIN.undoSort = function (did) {
  (did.gone || []).forEach(function (g) { Rec.set('excat', null, g.key, g.row); });
  did.moved.forEach(function (m) { TRAIN.patchExercise(m.id, { cat: m.from }); });
  TRAIN._catC = null; TRAIN._exC = null; TRAIN._musC = null;
};

TRAIN.seedId = function (name) {
  return 'seed-' + String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
};

/* A lift that still has sets is never left deleted (1.0.92). Deleting a lift
   here deletes its sets with it, so a live set under a dead lift only comes
   from two devices: the importer's clearSeed on one removed starters it saw
   no sets for, while the phone was logging into them (5 Oct 2026, a "seed
   hammer curl" showing by its id). The lift comes back: a starter with its
   starter name and group, anything else as "Unnamed lift" in no group, which
   Tidy Movements puts first. */
TRAIN.REVIVED = '2000-01-01T00:00:00.000Z';
TRAIN.reviveLifts = function () {
  var ex = TRAIN.exercises(), seen = {}, made = 0, starter = {};
  Object.keys(TRAIN.DEFAULT_EX).forEach(function (g) {
    TRAIN.DEFAULT_EX[g].forEach(function (row, j) { starter[TRAIN.seedId(row[0])] = { g: g, name: row[0], kind: row[1], ord: j }; });
  });
  Rec.all('set').forEach(function (r) {
    var id = r.payload && r.payload.ex;
    var q = r.payload;
    if (!id || ex[id] || seen[id]) return;
    if (!q.r && !q.kg && !q.dur && !q.dist && !String(q.note || '').trim()) return;   /* an empty set is no reason */
    seen[id] = 1;
    var s = starter[id];
    var pay = s
      ? { name: s.name, cat: TRAIN.catByWord(s.g) || null, kind: s.kind, inc: s.kind === 0 ? 2.5 : 1,
          rest: 0, unit: 0, fav: 0, note: '', graph: 0, ord: s.ord }
      : { name: 'Unnamed lift', cat: null, kind: 'wr', inc: 2.5, rest: 0, fav: 0, note: '', graph: 0 };
    /* Stamped long ago, never now (1.0.104, Tom 2026-12-04 on the iPad:
       "Some movements are unnamed entry"). On a device still filling from
       live sync the sets can land before the lift they belong to, since
       rows arrive oldest first. A stand-in stamped now was newer than the
       real lift, so the real one lost when it came, and live sync carried
       "Unnamed lift" over it everywhere. Stamped at REVIVED, any real copy
       wins, and the stand-in never passes a sync boundary to travel. */
    (Rec.mergeClient || Rec.merge)([{ id: Rec.idOf('exercise', null, id), user_id: Rec.USER, type: 'exercise',
      date: null, key: id, payload: pay, updated_at: TRAIN.REVIVED, deleted: 0 }]);
    made++;
  });
  if (made) { TRAIN._exC = null; TRAIN._musC = null; TRAIN.reindex(); }
  return made;
};

/* ── folding the copies back into one ──

   The repair for devices seeded before seedId existed. A starter exercise
   that exists more than once in the same category, under the same name, is
   one exercise, whatever its ids say. Only starter names are touched, never
   one somebody typed, so an imported or hand-made list is left exactly as it
   is.

   The keeper is the copy with the most sets, so whichever copy somebody has
   actually been training with keeps its history under its own id. Every set,
   routine entry, goal and superset pointing at a spare is moved onto the
   keeper by patching only that field, then the spare is deleted. A favourite
   or a note on a spare comes across if the keeper has none.

   Idempotent: once folded there is one copy of each, and a second run finds
   nothing. It runs again whenever rows arrive, because a device that was
   offline can still send a set logged against a spare, and that set has to
   land on the keeper too. */
/* Starters renamed or folded away after a list had already been seeded.
   Tom, 2026-09-25: "There is no barbell squat?" (it was Back Squat) and
   "merge leg curl and seated leg curl". Only a row still wearing its
   starter name is touched: one he renamed is his. A fold moves the spare's
   sets onto the keeper the same way a copy is folded below. */
TRAIN.SEED_RENAME = { 'seed-back-squat': ['Back Squat', 'Barbell Squat'] };
TRAIN.SEED_FOLD = { 'seed-seated-leg-curl': ['Seated Leg Curl', 'seed-leg-curl'] };

TRAIN.foldSeeds = function () {
  var renamed = 0;
  Object.keys(TRAIN.SEED_RENAME).forEach(function (id) {
    var r = TRAIN.SEED_RENAME[id], e = Rec.get('exercise', null, id);
    if (e && e.name === r[0]) { Rec.patch('exercise', null, id, { name: r[1] }); renamed++; }
  });
  if (renamed) TRAIN._exC = null;
  var starter = {};
  TRAIN.DEFAULT_CATS.forEach(function (nm) {
    (TRAIN.DEFAULT_EX[nm] || []).forEach(function (row) { starter[TRAIN.catId(nm) + '|' + row[0].toLowerCase()] = 1; });
  });
  var groups = {};
  Rec.all('exercise').forEach(function (r) {
    var p = r.payload || {};
    var k = String(p.cat || '') + '|' + String(p.name || '').trim().toLowerCase();
    if (!starter[k]) return;
    (groups[k] || (groups[k] = [])).push(r);
  });
  var spare = {}, keepOf = {}, n = 0;
  var sets = Rec.all('set'), count = {};
  sets.forEach(function (s) { var e = s.payload && s.payload.ex; if (e) count[e] = (count[e] || 0) + 1; });
  Object.keys(groups).forEach(function (k) {
    var g = groups[k];
    if (g.length < 2) return;
    g.sort(function (a, b) {
      return (count[b.key] || 0) - (count[a.key] || 0) ||
        (a.key.indexOf('seed-') === 0 ? -1 : b.key.indexOf('seed-') === 0 ? 1 : 0) ||
        (a.key < b.key ? -1 : 1);
    });
    var keep = g[0];
    g.slice(1).forEach(function (r) {
      spare[r.key] = keep.key;
      var kp = keep.payload || {}, rp = r.payload || {}, carry = {};
      if (rp.fav && !kp.fav) carry.fav = rp.fav;
      if (rp.note && !kp.note) carry.note = rp.note;
      if (Object.keys(carry).length) Rec.patch('exercise', null, keep.key, carry);
    });
    keepOf[keep.key] = 1;
  });
  Object.keys(TRAIN.SEED_FOLD).forEach(function (id) {
    var f = TRAIN.SEED_FOLD[id], e = Rec.get('exercise', null, id), to = spare[f[1]] || f[1];
    if (spare[id] || !Rec.get('exercise', null, to)) return;
    /* gone already, but a device that was offline can still send a set
       logged against it, and that set has to land on the keeper */
    if (e ? e.name !== f[0] : !count[id]) return;
    spare[id] = to;
    if (!e) return;
    var kp = Rec.get('exercise', null, to) || {}, carry = {};
    if (e.fav && !kp.fav) carry.fav = e.fav;
    if (e.note && !kp.note) carry.note = e.note;
    if (Object.keys(carry).length) Rec.patch('exercise', null, to, carry);
  });
  if (!Object.keys(spare).length) return renamed;
  sets.forEach(function (s) {
    var e = s.payload && s.payload.ex;
    if (spare[e]) { Rec.patch('set', s.date, s.key, { ex: spare[e] }); n++; }
  });
  ['progex', 'goal'].forEach(function (t) {
    Rec.all(t).forEach(function (r) {
      var e = r.payload && r.payload.ex;
      if (spare[e]) { Rec.patch(t, r.date, r.key, { ex: spare[e] }); n++; }
    });
  });
  Rec.all('sgroup').forEach(function (r) {
    var ex = r.payload && r.payload.ex;
    if (!Array.isArray(ex) || !ex.some(function (e) { return spare[e]; })) return;
    var seen = {}, out = [];
    ex.forEach(function (e) { var id = spare[e] || e; if (!seen[id]) { seen[id] = 1; out.push(id); } });
    Rec.patch('sgroup', r.date, r.key, { ex: out });
    n++;
  });
  Object.keys(spare).forEach(function (id) { if (Rec.get('exercise', null, id)) Rec.del('exercise', null, id); });
  TRAIN._exC = null;
  TRAIN.reindex();
  return Object.keys(spare).length + renamed;
};

/* Add one by name, for the "+ New category" route out of the exercise form. */
TRAIN.addCat = function (name) {
  var nm = String(name || '').trim();
  if (!nm) return null;
  var id = nm.toLowerCase().replace(/[^a-z0-9]+/g, '-') || TRAIN.newId();
  var all = TRAIN.cats(), ord = Object.keys(all).length;
  Rec.set('excat', null, id, { name: nm, slot: ord % TRAIN.SLOTS, ord: ord });
  TRAIN.reindex();
  return id;
};
TRAIN.exercises = function () { return TRAIN._exC || (TRAIN._exC = Rec.map('exercise')); };

/* A day's sets, grouped into the exercises they belong to, in the order the
   exercises were first touched that day. That order is the workout. */
TRAIN.dayGroups = function (date, sn) {
  var sets = TRAIN.setsOn(date), ex = TRAIN.exercises();
  if (sn) sets = sets.filter(function (s) { return TRAIN.snOf(s) === sn; });
  var byEx = {}, first = {};
  sets.forEach(function (s) {
    (byEx[s.ex] || (byEx[s.ex] = [])).push(s);
    var st = TRAIN.setStamp(s);
    if (first[s.ex] == null || st < first[s.ex]) first[s.ex] = st;
  });
  /* An order he set by moving exercises wins; anything he has not placed
     keeps the order it was first logged in, after the placed ones. */
  var order = ((Rec.get('session', date, TRAIN.snKey(sn)) || {}).order) || [];
  var ids = Object.keys(byEx).sort(function (a, b) {
    var ia = order.indexOf(a), ib = order.indexOf(b);
    if (ia > -1 && ib > -1) return ia - ib;
    if (ia > -1) return -1;
    if (ib > -1) return 1;
    return first[a] - first[b];
  });
  return ids.map(function (id) {
    var list = byEx[id].slice().sort(function (a, b) {
      return (a.ord || 0) - (b.ord || 0) || TRAIN.setStamp(a) - TRAIN.setStamp(b);
    });
    return { ex: id, def: ex[id] || { name: 'Exercise ' + id, cat: null }, sets: list };
  });
};

/* ═══════════════════ TWO SESSIONS IN ONE DAY ═══════════════════
   Tom, 2026-12-05: "a provision to be able to have 2 distinct training
   sessions within 1 day, each with their own label and context notes".
   Session 1 is the day's `session` row as it always was (key ''); session 2
   is a second `session` row on the same date, key '2', with the same
   fields (name, note, tags, ratings, order). A set in session 2 carries
   `sn: 2`; no `sn` is session 1, so every set ever logged stays where it
   was. Records, comparisons, the week and the session card stay per DAY:
   the split is what each session was called, what was said about it and
   which lifts went in which. */
TRAIN.snOf = function (s) { return s && +s.sn === 2 ? 2 : 1; };
TRAIN.snKey = function (sn) { return +sn === 2 ? '2' : ''; };
TRAIN.twoSess = function (date) {
  return Rec.has('session', date, '2') || TRAIN.setsOn(date).some(function (s) { return TRAIN.snOf(s) === 2; });
};
/* The session new sets go into on the day on screen: the one he last
   pressed, else the latest one the day has. Any other day is session 1. */
TRAIN.sn = 1; TRAIN.snDate = null;
TRAIN.activeSn = function (date) {
  date = date || TRAIN.date;
  if (date !== TRAIN.date || !TRAIN.twoSess(date)) return 1;
  if (TRAIN.snDate !== date) { TRAIN.snDate = date; TRAIN.sn = 2; }
  return TRAIN.sn === 2 ? 2 : 1;
};
TRAIN.pickSn = function (date, sn) { TRAIN.snDate = date; TRAIN.sn = +sn === 2 ? 2 : 1; };
/* A new set's payload gets `sn: 2` when it goes into session 2. */
TRAIN.stampSn = function (p, date) {
  if (TRAIN.activeSn(date) === 2) p.sn = 2; else delete p.sn;
  return p;
};
/* The sets of one lift in the session on screen. */
TRAIN.mineOn = function (date, exId) {
  var two = TRAIN.twoSess(date), sn = two ? TRAIN.activeSn(date) : 0;
  return TRAIN.setsOn(date).filter(function (s) { return s.ex === exId && (!sn || TRAIN.snOf(s) === sn); });
};

/* ═══════════════════ VOLUME ═══════════════════
   Volume is weight times reps, summed, and it is always computed in kg then
   displayed, so switching units never changes the number underneath. */
TRAIN.volume = function (sets) {
  var v = 0;
  for (var i = 0; i < sets.length; i++) v += TRAIN.volS(sets[i]);
  return v;
};

/* ═══════════════════ THE TICK ═══════════════════
   TRAIN re-asserts rather than argues. Any app may tick a training day; only
   TRAIN gets to say whether it is true, and it says so again every time the
   day's sets change and every time it looks at the day. Because the store
   merges on updated_at, TRAIN's write is always the newer one.
   See train/CLAUDE.md, "The tick". */
TRAIN.ACTIVITY = 'training';
TRAIN.assertTick = function (date) {
  if (!date) return;
  /* a day whose sets are not in yet would read as untrained */
  if (date < TRAIN.logFrom()) { TRAIN.whenLog(function () { TRAIN.assertTick(date); }); return; }
  /* a suggestion he has not taken is not training (1.0.78) */
  var n = TRAIN.setsOn(date).filter(TRAIN.counts).length;
  var had = Rec.has('tick', date, TRAIN.ACTIVITY);
  if (n > 0) {
    var cur = Rec.get('tick', date, TRAIN.ACTIVITY);
    if (!cur || cur.src !== APP.id || cur.qty !== n) {
      Rec.set('activity', null, TRAIN.ACTIVITY, { name: 'Training', cat: 'body' });
      Rec.set('tick', date, TRAIN.ACTIVITY, { src: APP.id, qty: n });
    }
  } else if (had) {
    Rec.del('tick', date, TRAIN.ACTIVITY);
  }
};

/* ═══════════════════ THE IMPORT PANEL ═══════════════════ */
/* ═════════════════ IMPORTING FROM ANYWHERE ELSE ═════════════════
   The FitNotes importer reads that app's SQLite file and nothing else. Every
   other training app exports a spreadsheet, and they all export very nearly
   the same one: a row per set, with the date, the movement, the weight and the
   reps. Only the column names differ.

   So rather than a parser per app, one parser and a table of what each app
   calls things. Strong says "Exercise Name", Hevy says "exercise_title",
   FitNotes says "Exercise". They all mean the same column.

   Anything it cannot match, it says so and imports what it could rather than
   refusing the file. A log that is 90% across beats a log that is 0% across
   with a tidy error message.                                                */

/* A real CSV reader: quoted fields, commas and newlines inside quotes, and ""
   as an escaped quote. Splitting on commas loses every exercise with a comma
   in its name, which is most cable variations. */
TRAIN.parseCsv = function (text) {
  var rows = [], row = [], cur = '', q = false, i = 0;
  text = String(text || '').replace(/\r\n?/g, '\n');
  for (; i < text.length; i++) {
    var c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; }
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cur); cur = ''; }
    else if (c === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
    else cur += c;
  }
  if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
  return rows.filter(function (r) { return r.some(function (x) { return String(x).trim() !== ''; }); });
};

/* What each app calls each column. Matched case- and punctuation-insensitively,
   longest alias first so "weight_kg" wins over "weight". */
TRAIN.CSV_ALIASES = {
  date: ['date', 'workoutdate', 'starttime', 'start', 'datetime', 'day'],
  ex:   ['exercisename', 'exercisetitle', 'exercise', 'movement', 'name'],
  cat:  ['category', 'musclegroup', 'bodypart', 'muscle'],
  kg:   ['weightkg', 'weightlbs', 'weightlb', 'weight'],
  reps: ['reps', 'repetitions', 'rep', 'quantity'],
  dist: ['distancekm', 'distancemiles', 'distance'],
  dur:  ['durationseconds', 'seconds', 'duration', 'time'],
  note: ['exercisenotes', 'setnotes', 'comment', 'notes', 'note'],
};
var csvKey = function (h) { return String(h || '').toLowerCase().replace(/[^a-z0-9]/g, ''); };

/** Work out which column is which, and which unit the weights are in. */
TRAIN.mapCsv = function (headers) {
  var keys = headers.map(csvKey), map = {}, used = {};
  Object.keys(TRAIN.CSV_ALIASES).forEach(function (field) {
    var best = -1, bestLen = -1;
    TRAIN.CSV_ALIASES[field].forEach(function (alias) {
      for (var i = 0; i < keys.length; i++) {
        if (used[i] || keys[i] !== alias) continue;
        if (alias.length > bestLen) { best = i; bestLen = alias.length; }
      }
    });
    if (best > -1) { map[field] = best; used[best] = 1; }
  });
  /* lbs unless the header says otherwise, which is what a bare "Weight" means
     in every export that does not say */
  var wh = map.kg != null ? keys[map.kg] : '';
  map.unit = /kg/.test(wh) ? 'kg' : 'lb';
  map.miles = map.dist != null && /mile/.test(keys[map.dist]);
  return map;
};

/* Dates arrive as 2024-01-15, 2024-01-15 09:30:00, 15/01/2024 and worse.
   Anything with a leading ISO date is taken at its word; the rest goes through
   Date.parse and comes back as the local calendar day. */
TRAIN.csvDate = function (v) {
  var t = String(v || '').trim();
  if (!t) return null;
  var iso = t.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return iso[0];
  var ms = Date.parse(t);
  if (!isFinite(ms)) return null;
  var d = new Date(ms);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
};

/** Bring a parsed spreadsheet in. Returns what it did, in plain counts. */
TRAIN.importCsv = function (grid) {
  var out = { sets: 0, exercises: 0, cats: 0, days: 0, skipped: 0, unit: 'lb' };
  if (!grid || grid.length < 2) { out.error = 'That file has no rows in it.'; return out; }
  var map = TRAIN.mapCsv(grid[0]);
  out.unit = map.unit;
  if (map.date == null || map.ex == null) {
    out.error = 'Could not find a date column and an exercise column. ' +
      'Found: ' + grid[0].filter(Boolean).join(', ');
    return out;
  }

  /* index what is already here by name, so a second import of the same file
     lands on the same rows instead of doubling everything */
  var cats = TRAIN.cats(), exs = TRAIN.exercises();
  var catByName = {}, exByName = {};
  Object.keys(cats).forEach(function (k) { catByName[String(cats[k].name).toLowerCase()] = k; });
  Object.keys(exs).forEach(function (k) { exByName[String(exs[k].name).toLowerCase()] = k; });

  var seen = {}, days = {};
  grid.slice(1).forEach(function (r) {
    var date = TRAIN.csvDate(r[map.date]);
    var name = String(r[map.ex] == null ? '' : r[map.ex]).trim();
    if (!date || !name) { out.skipped++; return; }

    var catName = map.cat != null ? String(r[map.cat] || '').trim() : '';
    var catId = null;
    if (catName) {
      catId = catByName[catName.toLowerCase()];
      if (!catId) {
        catId = catName.toLowerCase().replace(/[^a-z0-9]+/g, '-') || TRAIN.newId();
        Rec.set('excat', null, catId, { name: catName, slot: Object.keys(catByName).length % TRAIN.SLOTS, ord: Object.keys(catByName).length });
        catByName[catName.toLowerCase()] = catId; out.cats++;
      }
    }

    var exId = exByName[name.toLowerCase()];
    if (!exId) {
      exId = TRAIN.newId();
      Rec.set('exercise', null, exId, {
        name: name, cat: catId, kind: 0, inc: 2.5, rest: 0, unit: 0,
        fav: 0, note: '', graph: 0, ord: 0,
      });
      exByName[name.toLowerCase()] = exId; out.exercises++;
    }

    var w = map.kg != null ? parseFloat(r[map.kg]) : 0;
    var reps = map.reps != null ? TRAIN.readReps(r[map.reps]) : 0;
    var dist = map.dist != null ? parseFloat(r[map.dist]) : 0;
    var dur = map.dur != null ? parseFloat(r[map.dur]) : 0;
    if (!isFinite(w)) w = 0;
    if (!isFinite(reps)) reps = 0;
    if (!isFinite(dist)) dist = 0;
    if (!isFinite(dur)) dur = 0;
    if (!w && !reps && !dist && !dur) { out.skipped++; return; }

    /* Every set is stored in kilograms, whatever the file was written in. */
    var kg = map.unit === 'kg' ? w : TRAIN.toKg(w, 'lb');

    /* A stable id from the row's own contents: the same file imported twice
       writes the same rows, which is what makes this safe to repeat. */
    seen[date] = (seen[date] || 0) + 1;
    var key = 'csv-' + date + '-' + exId + '-' + seen[date];
    Rec.set('set', date, key, {
      ex: exId, kg: kg, r: reps, u: map.unit, done: 1, pr: 0, prf: 0,
      dist: map.miles ? dist * 1.609344 : dist, dur: Math.round(dur),
      note: map.note != null ? String(r[map.note] || '').trim() : '',
      ord: seen[date],
    });
    days[date] = 1; out.sets++;
  });

  TRAIN.reindex();
  Object.keys(days).forEach(function (d) { TRAIN.assertTick(d); });
  TRAIN.recomputePRs();
  out.days = Object.keys(days).length;
  return out;
};

/* ═══════════════════ FROM NOTES ═══════════════════
   Tom, 2026-09-25: "Allow the option for smart import - some people track
   on notes." A log typed into a phone's notes app, pasted in and read by
   shape. A date line starts a day, a name starts an exercise, and the
   numbers are sets, in whichever of the usual ways they were written:
   60x8, 60kg 8/8/7, 3x8 @ 60, 100 x 5 x 5, 8, 8, 7 (60kg), bw x 12, bw+10
   x 8, 45s, 20 min 2km, 40m. A line that gives only a weight ("Bench 60kg")
   hands it to the reps under it.

   Nothing is written until the preview has been read and IMPORT pressed,
   every line it could not read is listed rather than dropped (DOCTRINE,
   law 3), and the whole import is one UNDO. A day's sets are keyed by date
   and place (`nt-<date>-<n>`), so the same notes twice write the same
   rows, and a day imported again replaces what notes put there before. */
var NT_MON = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
var NT_MONRE = '(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sept|sep|oct|nov|dec)\\.?';
var NT_WDRE = '(?:mon|tues?|wed(?:nes)?|thu(?:rs?)?|fri|sat(?:ur)?|sun)(?:day)?\\.?';
var NT_HEAD = /^(week|wk|day|session|workout|block|phase)\s*\d+\b/i;
/* A machine or box setting written with a number: Height 5, Seat 3, Pin 7 */
var NT_SETUP = /\b(height|seat|pin|notch|hole|level|setting)\s*:?\s*\d+(?:\.\d+)?\b\s*,?/gi;

/* one line with its bullet, numbering, checkbox and superset label off */
var ntClean = function (s) {
  return String(s || '').replace(/[☐-☒✅✓✔❌]|\[[ x]?\]/gi, ' ')
    .replace(/^\s*(?:[-*•–—·>]+\s*)?(?:(?:\d{1,2}|[a-e]\d)[.)]\s+(?=[a-z]))?/i, '')
    .replace(/^\s*[a-e]\d[:.)]?\s+(?=[a-z])/i, '')
    .replace(/\s+/g, ' ').trim();
};

/* Does a numeric date read month first? Decided by any date in the notes
   that can only be one way; when none can, Tom's default, month first, and
   the preview offers the switch. */
/* A number date at the start of a line: 9/20, 9/20/26, 20.9.2026. Without
   a year only a slash counts, so 12.5 and 10-12 stay numbers. */
var ntNum = function (s) {
  var m = new RegExp('^(?:' + NT_WDRE + '[\\s,]*)?(\\d{1,2})([/.-])(\\d{1,2})\\2(\\d{4}|\\d{2})(?![\\d/.x])', 'i').exec(s);
  if (m) return { a: +m[1], b: +m[3], y: m[4], hit: m[0] };
  m = new RegExp('^(?:' + NT_WDRE + '[\\s,]*)?(\\d{1,2})/(\\d{1,2})(?![\\d/.])(?!\\s*(?:kg|lb|x\\b|x\\d|reps?\\b|@))', 'i').exec(s);
  return m ? { a: +m[1], b: +m[2], y: null, hit: m[0] } : null;
};
TRAIN.noteOrder = function (lines) {
  var md = 0, dm = 0, amb = 0;
  lines.forEach(function (l) {
    var m = ntNum(ntClean(l).toLowerCase());
    if (!m || m.a > 31 || m.b > 31) return;
    if (m.a > 12 && m.b <= 12) dm++; else if (m.b > 12 && m.a <= 12) md++; else amb++;
  });
  return { order: dm > md ? 'dm' : 'md', decided: !!(dm || md), ambiguous: amb > 0 };
};

/* A date line, or null. The rest of the line is the session's name. */
var ntDate = function (line, order, lead, today) {
  var s = line.toLowerCase(), m, y = null, mo, d, hit;
  var wd = new RegExp('\\b' + NT_WDRE + '(?![a-z])', 'i');
  if ((m = /\b(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})\b/.exec(s))) { y = +m[1]; mo = +m[2]; d = +m[3]; hit = m[0]; }
  else if ((m = new RegExp('\\b(\\d{1,2})(?:st|nd|rd|th)?\\s*(?:of\\s+)?' + NT_MONRE + '(?![a-z])(?:,?\\s*(\\d{4}|\'?\\d{2})(?![\\d/.x]))?', 'i').exec(s))) {
    d = +m[1]; mo = NT_MON.indexOf(m[2].slice(0, 3)) + 1; y = m[3]; hit = m[0];
  } else if ((m = new RegExp('\\b' + NT_MONRE + '(?![a-z])\\s*(\\d{1,2})(?:st|nd|rd|th)?(?!\\d)(?:,?\\s*(\\d{4}|\'\\d{2})(?![\\d/.x]))?', 'i').exec(s))) {
    mo = NT_MON.indexOf(m[1].slice(0, 3)) + 1; d = +m[2]; y = m[3]; hit = m[0];
  } else if ((m = ntNum(s))) {
    var after = s.slice(m.hit.length).trim();
    /* 10/8 under an exercise is reps. A number date needs a year, a
       weekday, words after it, or a line of its own after a gap. */
    if (!m.y && !wd.test(s) && !/^[-–:,\s]*(?!x\s*\d)[a-z]/.test(after) && !(lead && !after)) return null;
    mo = order === 'dm' ? m.b : m.a; d = order === 'dm' ? m.a : m.b; y = m.y; hit = m.hit;
  } else return null;
  var rest = (line.slice(0, s.indexOf(hit)) + ' ' + line.slice(s.indexOf(hit) + hit.length)).replace(wd, ' ');
  /* a line that also holds sets is not a date line */
  if (/\d\s*(x|×|kg|lb|@|reps?\b)|(^|\s)x\s*\d|@\s*\d/i.test(rest)) return null;
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  var ty = +today.slice(0, 4);
  if (y != null) { y = +String(y).replace("'", ''); if (y < 100) y += 2000; }
  var iso = function (yy) { return yy + '-' + String(mo).padStart(2, '0') + '-' + String(d).padStart(2, '0'); };
  var date = y != null ? iso(y) : iso(ty);
  /* no year: the most recent one that is not in the future */
  if (y == null && date > today) date = iso(ty - 1);
  var real = new Date(+date.slice(0, 4), mo - 1, d);
  if (real.getMonth() !== mo - 1) return null;
  return { date: date, name: rest.replace(/^[\s\-–—:,.|()]+|[\s\-–—:,.|()]+$/g, '').replace(/\s+/g, ' ') };
};

/* The numbers on one line, as tokens. A number keeps the unit written after
   it; minutes, hours and miles are turned into seconds and kilometres here. */
var NT_TOK = /(\d+):([0-5]\d)(?!\d)|\b(bw|bodyweight|body weight)\b(?:\s*\+\s*(\d+(?:\.\d+)?)\s*(kgs?|kilos?|lbs?|pounds?|#)?)?|(\d+(?:\.\d+)?)\s*(kgs?|kilos?|kilograms?|lbs?|pounds?|#|seconds?|secs?|sets?|s|minutes?|mins?|hours?|hrs?|h|kms?|miles?|mi|meters?|metres?|m|reps?|r)?(?![a-wyz])|(x(?![a-z])|@|\/|,|;|\+|-|–|—|\(|\)|:|\|)|([a-z’']+)/gi;
var ntUnit = function (n, u) {
  u = (u || '').toLowerCase();
  if (!u) return { n: n, u: null };
  if (/^k(g|ilo)/.test(u)) return { n: n, u: 'kg' };
  if (/^(lb|pound|#)/.test(u)) return { n: n, u: 'lb' };
  if (/^(s|sec)/.test(u) && u !== 'sets' && u !== 'set') return { n: n, u: 'sec' };
  if (/^min/.test(u)) return { n: n * 60, u: 'sec' };
  if (/^(h|hr|hour)/.test(u)) return { n: n * 3600, u: 'sec' };
  if (/^km/.test(u)) return { n: n, u: 'km' };
  if (/^mi/.test(u)) return { n: n * 1.609344, u: 'km' };
  /* m is metres: a carry's 40m. Minutes are written min. */
  if (u === 'm' || /^met/.test(u)) return { n: n / 1000, u: 'km' };
  if (/^set/.test(u)) return { n: n, u: 'set' };
  return { n: n, u: 'rep' };
};
var ntTokens = function (text) {
  var out = [], m, s = String(text).replace(/[×✕✖*]/g, 'x');
  NT_TOK.lastIndex = 0;
  while ((m = NT_TOK.exec(s))) {
    if (m[1]) out.push({ t: 'n', n: +m[1] * 60 + +m[2], u: 'sec', at: m.index });
    else if (m[3]) {
      var add = m[4] ? ntUnit(+m[4], m[5]) : null;
      out.push({ t: 'n', n: add ? add.n : 0, u: 'bw', wu: add && add.u, at: m.index });
    } else if (m[6]) { var v = ntUnit(+m[6], m[7]); out.push({ t: 'n', n: v.n, u: v.u, at: m.index }); }
    else if (m[8]) out.push({ t: 'op', v: m[8].toLowerCase(), at: m.index });
    else if (m[9]) out.push({ t: 'w', v: m[9].toLowerCase(), raw: m[9], at: m.index });
  }
  return out;
};
var ntIsW = function (t) { return t && (t.u === 'kg' || t.u === 'lb' || t.u === 'bw'); };

/* The sets one piece of text holds. Returns the sets, the weight the line
   named (handed on to the lines under it) and any words left over, which
   become the note on the line's last set. A set whose weight is not known
   yet carries w: null and is filled by whoever reads it next. */
var ntSets = function (text) {
  var toks = ntTokens(text), seq = [], words = [], warm = 0, rir = null, rpe = null;
  for (var i = 0; i < toks.length; i++) {
    var t = toks[i], nx = toks[i + 1];
    if (t.t !== 'w') { seq.push(t); continue; }
    if (t.v === 'rpe' && nx && nx.t === 'n') { rpe = nx.n; i++; continue; }
    if (t.v === 'rir') {
      if (nx && nx.t === 'n' && !nx.u) { rir = nx.n; i++; }
      else if (seq.length && seq[seq.length - 1].t === 'n' && !seq[seq.length - 1].u) rir = seq.pop().n;
      continue;
    }
    if (/^(warm|warmup|warmups|wu)$/.test(t.v)) { warm = 1; if (nx && nx.t === 'w' && nx.v === 'up') i++; continue; }
    if (/^(each|ea|per|side|sides|of|and|at|total|then)$/.test(t.v)) continue;
    if (t.v === 'x') continue;
    words.push(t.raw);
  }
  /* chains: numbers joined by x. `sep` is what stood before the chain */
  var chains = [], cur = null, sep = ' ', lx = false;
  seq.forEach(function (t) {
    if (t.t === 'n') {
      if (cur && cur.open) { cur.nums.push(t); cur.open = false; return; }
      cur = { nums: [t], sep: sep, lx: lx, open: false }; chains.push(cur); sep = ' '; lx = false;
      return;
    }
    if (t.v === 'x') { if (cur && !cur.open && sep === ' ') cur.open = true; else lx = true; return; }
    if (cur) cur.open = false;
    sep = t.v === '@' ? '@' : t.v === '/' ? '/' : sep === '@' ? '@' : ',';
  });
  var sets = [], pend = [], curW = null, lineW = null, times = [], dists = [], nSets = null;
  var lineHasW = chains.some(function (c) { return c.sep === '@' || (c.nums.length === 1 && ntIsW(c.nums[0])); });
  var multi = chains.filter(function (c) { return c.nums.length > 1; }).length;
  var add = function (w, r, n, x) {
    for (var k = 0; k < (n || 1); k++) {
      var s = Object.assign({ w: w, r: r }, x || {});
      sets.push(s);
      if (!w) pend.push(s);
    }
  };
  var setW = function (w) {
    curW = lineW = w;
    pend.forEach(function (s) { s.w = w; });
    pend = [];
  };
  /* 60 8 8 7: a first number far above the rest is the weight */
  if (chains.length >= 3 && chains.every(function (c) { return c.nums.length === 1 && !c.nums[0].u; })) {
    var first = chains[0].nums[0].n, most = Math.max.apply(null, chains.slice(1).map(function (c) { return c.nums[0].n; }));
    if (first >= 20 && first >= 2 * most) { setW(chains[0].nums[0]); chains.shift(); }
  }
  /* 100 5x5: a bare number before sets and reps is their weight */
  if (chains.length === 2 && chains[0].nums.length === 1 && !chains[0].nums[0].u && chains[1].nums.length > 1 &&
      chains[1].nums.every(function (t) { return !t.u; }) &&
      chains[0].nums[0].n >= 2 * Math.max.apply(null, chains[1].nums.map(function (t) { return t.n; }))) {
    curW = chains[0].nums[0]; chains.shift(); lineHasW = true;
  }
  /* one bare number and nothing else: reps, unless reps follow on the next
     lines, and then it was the weight ("Bench 60" / 8 / 8 / 7) */
  var lone = chains.length === 1 && chains[0].nums.length === 1 && !chains[0].nums[0].u && chains[0].sep === ' ' &&
    !chains[0].lx && chains[0].nums[0].n % 1 === 0;
  for (var c = 0; c < chains.length; c++) {
    var ch = chains[c], a = ch.nums[0], b = ch.nums[1], z = ch.nums[2];
    if (ch.sep === '@' && ch.nums.length === 1 && (!a.u || ntIsW(a))) {
      /* @8 beside a weight already named is effort, not load */
      if (!a.u && a.n <= 10 && (curW || lineW) && a.n % 1 === 0) { rpe = a.n; continue; }
      setW(a); continue;
    }
    if (ch.nums.length === 1) {
      if (ntIsW(a)) { setW(a); continue; }
      if (a.u === 'sec') { times.push(a.n); continue; }
      if (a.u === 'km') { dists.push(a.n); continue; }
      if (a.u === 'set') { nSets = a.n; continue; }
      if (ch.lx) { add(curW, a.n); continue; }
      /* 60/8: a weight over its reps, when the first is plainly a load */
      var nxc = chains[c + 1];
      if (!a.u && nxc && nxc.sep === '/' && nxc.nums.length === 1 && !nxc.nums[0].u &&
          !(chains[c + 2] && chains[c + 2].sep === '/') && ch.sep !== '/' &&
          a.n > 25 && a.n >= 2 * nxc.nums[0].n) { setW(a); add(a, nxc.nums[0].n); c++; continue; }
      /* a plain number with a decimal is a load, not reps */
      if (!a.u && a.n % 1) { setW(a); continue; }
      add(curW, a.n, nSets || 1); nSets = null;
      continue;
    }
    if (ch.nums.length === 2) {
      if (b.u === 'set' && ntIsW(a)) { curW = lineW = a; continue; }
      if (a.u === 'set') { add(curW, b.n, a.n); continue; }
      if (ntIsW(a)) {
        setW(a);
        if (b.u === 'sec') add(a, 0, 1, { dur: b.n }); else if (b.u === 'km') add(a, 0, 1, { dist: b.n }); else add(a, b.n);
        continue;
      }
      if (ntIsW(b)) { setW(b); add(b, a.n); continue; }
      if (b.u === 'sec') { add(curW, 0, a.n, { dur: b.n }); continue; }
      if (a.u === 'sec') { add(curW, 0, b.n, { dur: a.n }); continue; }
      if (b.u === 'km') { add(curW, 0, a.n, { dist: b.n }); continue; }
      /* plain a x b */
      if (a.n <= 20 && b.n > 50) { setW(b); add(b, a.n); continue; }
      if (a.n <= 10 && a.n % 1 === 0 && (lineHasW || curW)) { add(curW, b.n, a.n); continue; }
      if (a.n <= 6 && multi === 1 && !curW) { add(null, b.n, a.n); continue; }
      setW(a); add(a, b.n);
      continue;
    }
    /* three or more: the larger end is the weight */
    var last = ch.nums[ch.nums.length - 1];
    if (ch.nums.length === 3) {
      var wFirst = ntIsW(a) || a.u === 'set' ? ntIsW(a) : ntIsW(z) ? false : a.n >= z.n;
      if (a.u === 'set') { setW(z); add(z, b.n, a.n); continue; }
      if (wFirst) { setW(a); add(a, b.n, Math.min(z.n, 20)); }
      else { setW(z); add(z, b.n, Math.min(a.n, 20)); }
      continue;
    }
    setW(a); ch.nums.slice(1).forEach(function (t) { add(a, t.n); });
    void last;
  }
  /* time and distance: one of each is one set, otherwise one set apiece */
  if (times.length === 1 && dists.length === 1) add(lineW, 0, 1, { dur: times[0], dist: dists[0] });
  else {
    times.forEach(function (t) { add(lineW, 0, 1, { dur: t }); });
    dists.forEach(function (d) { add(lineW, 0, 1, { dist: d }); });
  }
  var note = words.join(' ').trim();
  if (rpe != null) note = (note ? note + ' ' : '') + 'RPE ' + rpe;
  sets.forEach(function (s) { if (warm) s.warm = 1; if (rir != null) s.rir = rir; });
  return { sets: sets, w: lineW || curW, note: note, words: words, lone: lone && sets.length === 1 };
};

/* Where the name stops and the sets start: the first number (or bw, or
   x8) that has a word in front of it. A line that starts with its numbers
   is sets for the exercise above, unless its words name one. */
var ntSplit = function (line) {
  var toks = ntTokens(line), seen = false;
  for (var i = 0; i < toks.length; i++) {
    var t = toks[i];
    if (t.t === 'w' && /[a-z]/i.test(t.v) && !(t.v === 'x' && toks[i + 1] && toks[i + 1].t === 'n')) { seen = true; continue; }
    var starts = t.t === 'n' || (t.t === 'op' && (t.v === 'x' || t.v === '@') && toks[i + 1] && toks[i + 1].t === 'n');
    if (!starts) continue;
    /* 1 arm row 20kg, 45 degree back extension: a bare number, then words,
       then more numbers, is part of the name */
    var nx = toks[i + 1];
    if (!seen && i === 0 && t.t === 'n' && !t.u && nx && nx.t === 'w' && !/^(then|and|x|at|of|each)$/.test(nx.v) &&
        toks.slice(i + 2).some(function (k) { return k.t === 'n'; })) continue;
    if (!seen) return { name: '', rest: line, lead: true };
    return { name: line.slice(0, t.at), rest: line.slice(t.at), lead: false };
  }
  return { name: line, rest: '', lead: false };
};
var ntName = function (s) {
  return String(s || '').replace(/^[\s\-–—:,.|(]+|[\s\-–—:,.|(=]+$/g, '').replace(/\s+/g, ' ');
};

/* Exercise names, compared as words: lower case, the usual shorthand
   spelled out, plurals off, and in any order. */
var NT_ALIAS = { db: 'dumbbell', dbs: 'dumbbell', bb: 'barbell', kb: 'kettlebell', ohp: 'overhead press',
  rdl: 'romanian deadlift', sldl: 'stiff leg deadlift', dl: 'deadlift', bp: 'bench press',
  tri: 'tricep', triceps: 'tricep', biceps: 'bicep', lats: 'lat', ext: 'extension', exts: 'extension',
  flye: 'fly', flies: 'fly', flyes: 'fly', ez: 'ez', incl: 'incline', decl: 'decline', dumbell: 'dumbbell' };
TRAIN.noteWords = function (name) {
  var s = String(name || '').toLowerCase().replace(/[’']/g, '')
    .replace(/pull[\s-]?downs?/g, 'pulldown').replace(/push[\s-]?downs?/g, 'pushdown')
    .replace(/(pull|chin|push|sit|step)[\s-]?ups?\b/g, '$1 up').replace(/skull[\s-]?crushers?/g, 'skullcrusher')
    .replace(/\bt[\s-]?bar\b/g, 'tbar').replace(/[^a-z0-9]+/g, ' ');
  var out = [];
  var put = function (x) { if (x && out.indexOf(x) < 0) out.push(x); };
  s.split(' ').forEach(function (w) {
    if (!w || /^(the|a|an|on|with|exercise)$/.test(w)) return;
    w = NT_ALIAS[w] || w;
    w.split(' ').forEach(function (x) {
      if (x.length > 3 && /sses$/.test(x)) x = x.slice(0, -2);
      else if (x.length > 4 && /(ch|sh|x)es$/.test(x)) x = x.slice(0, -2);
      else if (x.length > 3 && /ies$/.test(x)) x = x.slice(0, -3) + 'y';
      else if (x.length > 3 && /s$/.test(x) && !/ss$/.test(x)) x = x.slice(0, -1);
      (NT_ALIAS[x] || x).split(' ').forEach(put);
    });
  });
  /* "bench" on its own is the bench press */
  if (out.indexOf('bench') >= 0 && out.indexOf('press') < 0 && out.indexOf('dip') < 0) out.push('press');
  return out;
};
/* The exercise in this log a name means, or null for a new one. Same words
   in any order is a match. Fewer words is a match only when one exercise
   holds them with the fewest extra, or, for bench, squat and row, when the
   only extra is "barbell": said plainly in a gym, those mean the bar. */
TRAIN.noteMatch = function (name, list) {
  var nw = TRAIN.noteWords(name);
  if (!nw.length) return null;
  list = list || Object.keys(TRAIN.exercises()).map(function (id) {
    return { id: id, name: TRAIN.exercises()[id].name, words: TRAIN.noteWords(TRAIN.exercises()[id].name) };
  });
  var key = nw.slice().sort().join(' ');
  for (var i = 0; i < list.length; i++) if (list[i].words.slice().sort().join(' ') === key) return list[i].id;
  var cand = list.filter(function (e) { return nw.every(function (w) { return e.words.indexOf(w) >= 0; }); });
  if (!cand.length) return null;
  var least = Math.min.apply(null, cand.map(function (e) { return e.words.length; }));
  var top = cand.filter(function (e) { return e.words.length === least; });
  if (top.length === 1) return top[0].id;
  if (!nw.some(function (w) { return /^(bench|squat|row)$/.test(w); })) return null;
  var bar = top.filter(function (e) {
    return e.words.every(function (w) { return nw.indexOf(w) >= 0 || w === 'barbell'; });
  });
  return bar.length === 1 ? bar[0].id : null;
};
/* A new exercise's group, read off its name. Specific before general, so a
   hip thrust on a leg curl machine is glutes and a leg curl is hamstrings
   before a curl is biceps, and a close grip bench is
   triceps before "grip" is forearms. Also how `splitCoarse` sorts Legs and
   Arms apart. */
TRAIN.NOTE_CATS = [
  ['Calves', /calf|calves/],
  ['Glutes', /hip thrust|glute(?![- ]?ham)|bridge|abduct/],
  ['Hamstrings', /leg curl|hamstring|romanian|\brdl|stiff[- ]?leg|sldl|good ?morning|nordic|glute[- ]?ham|sumo dead/],
  ['Lower Back', /hyper ?extension|back extension|superman/],
  ['Triceps', /tricep|pushdown|push ?down|skull|kickback|dips?\b.*tri|close[- ]?grip (barbell |smith )?bench|french press|overhead extension|jm press/],
  ['Forearms', /wrist|forearm|farmer|gripper|hand grip|grip (trainer|strength)|dead ?hang|^hang$|plate pinch|reverse curl|finger curl/],
  ['Quads', /squat|lunge|leg press|leg ext|split|step ?up|hack|quad|adduct|wall sit/],
  ['Cardio', /\brun|jog|walk|treadmill|bike|cycl|spin|elliptical|stair|swim|rower|rowing machine|jump rope|skip|cardio|hiit|sprint/],
  ['Core', /plank|crunch|\babs?\b|sit ?up|leg raise|knee raise|hollow|dead ?bug|bird ?dog|pallof|russian twist|oblique|v ?up|mountain climber|core/],
  ['Biceps', /curl|bicep|preacher/],
  ['Shoulders', /shoulder|overhead press|\bohp|military|arnold|lateral|side raise|front raise|rear delt|reverse fly|delt|face pull|upright row|push press/],
  ['Chest', /bench|chest|\bpec|\bfly|flye|push ?up|\bdips?\b/],
  ['Back', /\brow|pull ?up|chin ?up|pulldown|pull ?down|\blats?\b|deadlift|shrug|pullover|\bback\b/],
  ['Quads', /\blegs?\b/],
];
TRAIN.noteCat = function (name) {
  var s = String(name || '').toLowerCase();
  for (var i = 0; i < TRAIN.NOTE_CATS.length; i++) if (TRAIN.NOTE_CATS[i][1].test(s)) return TRAIN.NOTE_CATS[i][0];
  return null;
};
/* Title case for a new exercise's name, keeping the shorthand in capitals */
TRAIN.noteTitle = function (name) {
  return ntName(name).replace(/[a-z0-9’']+/gi, function (w) {
    if (/^(db|bb|kb|ez|rdl|rdls|ohp|sldl|dl|bw|rpe)$/i.test(w)) return w.toUpperCase();
    return w === w.toLowerCase() ? w.charAt(0).toUpperCase() + w.slice(1) : w;
  });
};

/** Read pasted notes. Nothing is written. */
TRAIN.parseNotes = function (text, opt) {
  opt = opt || {};
  var today = opt.today || Day.today();
  var lines = String(text || '').replace(/\r\n?/g, '\n').split('\n');
  var ord = TRAIN.noteOrder(lines), order = opt.order || ord.order;
  var days = [], day = null, item = null, unread = [];
  var newDay = function (date, name) { day = { date: date, name: name || '', items: [], heads: [] }; days.push(day); item = null; };
  var list = Object.keys(TRAIN.exercises()).map(function (id) {
    return { id: id, name: TRAIN.exercises()[id].name, words: TRAIN.noteWords(TRAIN.exercises()[id].name) };
  });
  lines.forEach(function (raw, i) {
    var line = ntClean(raw);
    if (!line) return;
    var lead = i === 0 || !ntClean(lines[i - 1]);
    var dt = ntDate(line, order, lead, today);
    if (dt) { newDay(dt.date, dt.name); return; }
    if (!day) newDay(null, '');
    if (NT_HEAD.test(line)) { day.heads.push(ntName(line)); item = null; return; }
    /* "Height 5", "Seat 3": a machine setting, never a name and never reps.
       Taken out first and kept on the line's first set as a comment. */
    var setup = [], bare = line.replace(NT_SETUP, function (m) { setup.push(ntName(m)); return ' '; }).replace(/\s+/g, ' ').trim();
    if (setup.length && /[a-z0-9]/i.test(bare)) line = bare; else setup = [];
    var sp = ntSplit(line), got = sp.rest ? ntSets(sp.rest) : { sets: [], w: null, note: '', words: [] };
    var name = ntName(sp.name);
    /* 3x10 push ups: numbers first, then a name this log knows */
    if (sp.lead && got.words.length && got.sets.length &&
        (!item || TRAIN.noteMatch(got.words.join(' '), list))) { name = got.words.join(' '); got.note = ''; }
    if (name && /^(rest|note|notes|total|volume|bodyweight|bw|weight)$/i.test(name)) name = '';
    if (name) { item = { name: name, sets: [], w: null, line: i + 1 }; day.items.push(item); }
    if (setup.length && item) item.setup = (item.setup ? item.setup + ', ' : '') + setup.join(', ');
    if (!got.sets.length && !got.w) {
      if (!name) unread.push({ n: i + 1, text: raw.trim(), why: 'no sets in it' });
      return;
    }
    if (!item) { unread.push({ n: i + 1, text: raw.trim(), why: 'no exercise above it' }); return; }
    if (!name && item.lone && item.sets.length === 1) { item.w = { n: item.sets[0].r, u: null }; item.sets = []; }
    item.lone = !!(name && got.lone);
    got.sets.forEach(function (s) { if (!s.w) s.w = got.w || item.w; });
    if (got.w) item.w = got.w;
    if (got.note && got.sets.length) got.sets[got.sets.length - 1].note = got.note;
    if (item.setup && got.sets.length) {
      got.sets[0].note = (item.setup + ' ' + (got.sets[0].note || '')).trim();
      item.setup = '';
    }
    [].push.apply(item.sets, got.sets);
  });
  /* A name with no sets under it is a comment on the session (Tom,
     2026-10-09: "Those are more session comments"). The first one before
     any exercise names the day when its date line did not; every other one
     becomes the day's comment, never a line thrown away. */
  days.forEach(function (d) {
    var notes = [];
    d.heads.forEach(function (h) { if (!d.name) d.name = h; else if (h !== d.name) notes.push(h); });
    d.items = d.items.filter(function (it) {
      if (it.sets.length) return true;
      if (!d.name && !d.items.some(function (x) { return x.sets.length && x.line < it.line; })) d.name = it.name;
      else notes.push(it.name);
      return false;
    });
    d.note = notes.join('\n');
    d.items.forEach(function (it) {
      it.ex = TRAIN.noteMatch(it.name, list);
      it.cat = it.ex ? null : TRAIN.noteCat(it.name);
      it.sets.forEach(function (s) {
        var w = s.w, u = w && w.u === 'bw' ? (w.wu || opt.unit || 'kg') : (w && w.u) || opt.unit || 'kg';
        s.u = u === 'lb' ? 'lb' : 'kg';
        s.bw = !!(w && w.u === 'bw');
        s.wv = w ? w.n : 0;
        s.kg = TRAIN.toKg(s.wv, s.u);
      });
    });
  });
  days = days.filter(function (d) { return d.items.length; });
  unread.sort(function (a, b) { return a.n - b.n; });
  return { days: days, unread: unread, order: order, decided: ord.decided, ambiguous: ord.ambiguous && !ord.decided,
    undated: days.some(function (d) { return !d.date; }) };
};

/** Write what parseNotes read. `opt.date` takes the days with no date,
    `opt.redo` imports days that already hold sets logged some other way.
    Returns the counts and the list UNDO needs. */
TRAIN.importNotes = function (res, opt) {
  opt = opt || {};
  var today = Day.today(), undo = [], out = { sets: 0, exercises: 0, days: 0, future: 0, logged: [], undo: undo };
  var keep = function (type, date, key) { undo.push({ type: type, date: date, key: key, was: Rec.get(type, date, key) }); };
  var byDate = {};
  res.days.forEach(function (d) {
    var date = d.date || opt.date;
    if (!date) return;
    (byDate[date] || (byDate[date] = { items: [], name: '' })).items.push.apply(byDate[date].items, d.items);
    if (d.name && !byDate[date].name) byDate[date].name = d.name;
    if (d.note) byDate[date].note = byDate[date].note ? byDate[date].note + '\n' + d.note : d.note;
  });
  var made = {}, cats = TRAIN.cats();
  var maxOrd = 0;
  Object.keys(cats).forEach(function (k) { if ((cats[k].ord | 0) > maxOrd) maxOrd = cats[k].ord | 0; });
  var catFor = function (group) {
    var id = group && TRAIN.catByWord(group, true);
    if (id) return id;
    if (group && !Rec.tombstone('excat', null, TRAIN.catId(group))) {
      id = TRAIN.catId(group);
      keep('excat', null, id);
      Rec.set('excat', null, id, { name: group, slot: TRAIN.catSlot(group), ord: ++maxOrd });
      TRAIN._catC = null;
      return id;
    }
    id = TRAIN.catByWord('Other');
    if (id) return id;
    id = 'other'; keep('excat', null, id);
    Rec.set('excat', null, id, { name: 'Other', slot: (maxOrd + 1) % TRAIN.SLOTS, ord: ++maxOrd });
    TRAIN._catC = null;
    return id;
  };
  var exFor = function (it) {
    if (it.ex && TRAIN.exercises()[it.ex]) return it.ex;
    var k = TRAIN.noteWords(it.name).slice().sort().join(' ');
    if (made[k]) return made[k];
    var d = it.sets.some(function (s) { return s.dist; }), t = it.sets.some(function (s) { return s.dur; });
    var r = it.sets.some(function (s) { return s.r; }), w = it.sets.some(function (s) { return s.kg; }), group = it.cat;
    var kind = d && !r && w ? 'wd' : group === 'Cardio' || (d && !r) ? 'dt' : t && !r ? 'wt' : 'wr';
    var id = TRAIN.newId();
    keep('exercise', null, id);
    Rec.set('exercise', null, id, { name: TRAIN.noteTitle(it.name), cat: catFor(group), kind: kind,
      inc: kind === 'wr' ? 2.5 : 1, rest: 0, unit: 0, fav: 0, note: '', graph: 0, ord: 0 });
    TRAIN._exC = null;
    out.exercises++;
    return (made[k] = id);
  };
  Object.keys(byDate).sort().forEach(function (date) {
    if (date > today) { out.future++; return; }
    var there = TRAIN.setsOn(date), mine = there.filter(function (s) { return /^nt-/.test(s.key); });
    if (there.length > mine.length && !opt.redo) { out.logged.push(date); return; }
    var n = 0;
    byDate[date].items.forEach(function (it) {
      var ex = exFor(it);
      it.sets.forEach(function (s) {
        var key = 'nt-' + date + '-' + (++n);
        var p = { ex: ex, kg: Math.round(s.kg * 1000) / 1000, r: TRAIN.readReps(s.r) || 0, u: s.u, done: 1, pr: 0, prf: 0,
          dist: s.dist ? Math.round(s.dist * 1000) / 1000 : 0, dur: Math.round(s.dur || 0), note: s.note || '', ord: n };
        if (s.warm) p.warm = 1;
        if (s.rir != null) p.rir = s.rir;
        keep('set', date, key);
        Rec.set('set', date, key, p);
        out.sets++;
      });
    });
    /* fewer sets than last time: the ones past the end are gone from the notes */
    mine.forEach(function (s) {
      if (+s.key.split('-').pop() > n) { keep('set', date, s.key); Rec.del('set', date, s.key); }
    });
    var ses = Rec.get('session', date, '') || {}, ch = {};
    if (byDate[date].name && !ses.name) ch.name = byDate[date].name;
    var nt = byDate[date].note;
    if (nt && (ses.note || '').indexOf(nt) < 0) ch.note = ses.note ? ses.note + '\n' + nt : nt;
    if (Object.keys(ch).length) { keep('session', date, ''); Rec.patch('session', date, '', ch); }
    out.days++;
  });
  TRAIN.reindex();
  Object.keys(byDate).forEach(function (d) { TRAIN.assertTick(d); });
  TRAIN.recomputePRs();
  return out;
};
TRAIN.undoNotes = function (undo) {
  var dates = {};
  undo.slice().reverse().forEach(function (u) {
    if (u.was) Rec.set(u.type, u.date, u.key, u.was); else Rec.del(u.type, u.date, u.key);
    if (u.date) dates[u.date] = 1;
  });
  TRAIN._exC = null; TRAIN._catC = null;
  TRAIN.reindex();
  Object.keys(dates).forEach(function (d) { TRAIN.assertTick(d); });
  TRAIN.recomputePRs();
};

/* How a line of notes reads back: 60kg × 8, 8, 7 · 65kg × 6 */
var ntDur = function (s) {
  s = Math.round(s);
  return s >= 60 ? Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') : s + 's';
};
TRAIN.noteSetsText = function (sets) {
  var out = [], cur = null;
  sets.forEach(function (s) {
    var w = s.bw ? (s.wv ? 'BW+' + s.wv + s.u : 'BW') : s.wv ? s.wv + s.u : '';
    if (s.dur || s.dist) {
      out.push([w, s.dist ? (s.dist < 1 ? Math.round(s.dist * 1000) + 'm' : (Math.round(s.dist * 100) / 100) + 'km') : '',
        s.dur ? ntDur(s.dur) : ''].filter(Boolean).join(' '));
      cur = null; return;
    }
    if (cur && cur.w === w) { cur.r.push(s.r); return; }
    cur = { w: w, r: [s.r] }; out.push(cur);
  });
  return out.map(function (x) {
    return typeof x === 'string' ? x : x.w ? x.w + ' × ' + x.r.join(', ') : x.r.join(', ') + ' reps';
  }).join(' · ');
};
var NT_DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
var NT_MONS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
var ntDay = function (iso) {
  var d = new Date(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10));
  return NT_DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + NT_MONS[d.getMonth()] +
    (iso.slice(0, 4) !== Day.today().slice(0, 4) ? ' ' + iso.slice(0, 4) : '');
};

/* ═══════════════════ THE DAY ═══════════════════ */
TRAIN.date = Day.today();

/* ═══════════════════ THE SCREEN ROUTER ═══════════════════ */
TRAIN.tab = 'track';
TRAIN.sel = null;          /* the set currently loaded into the steppers */

/* The most recent day before this one that has any sets. */
TRAIN.previousWorkout = function (before) {
  var dates = Object.keys(TRAIN.idx.byDate).sort();
  for (var i = dates.length - 1; i >= 0; i--) if (dates[i] < before) return dates[i];
  return null;
};

function clockOf(iso) {
  var d = new Date(iso);
  if (isNaN(d)) return String(iso).slice(11, 16);
  return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
}
/* FitNotes writes a workout's length as "1h 12m", not as a stopwatch, and it
   drops the leftover seconds rather than rounding them. His 5 August workout
   ran 72m 56s and the app calls it 1h 12m; rounding would call it 1h 13m. */
function fmtLen(a, b) {
  var ms = Date.parse(b) - Date.parse(a);
  if (!(ms > 0)) return '';
  var mins = Math.floor(ms / 60000), h = Math.floor(mins / 60);
  return (h ? h + 'h ' : '') + (mins % 60) + 'm';
}
function fmtSecs(n) {
  n = n | 0;
  var h = Math.floor(n / 3600), m = Math.floor((n % 3600) / 60), s = n % 60;
  if (h) return h + ':' + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  return m + ':' + String(s).padStart(2, '0');
}

/* ═════════════════════════════════════════════════════════════════════════
   WRITING SETS
   Every one of these re-asserts the day's tick, because the tick is derived
   from whether the day has sets and TRAIN is the one that gets to say so.
   ═════════════════════════════════════════════════════════════════════════ */
TRAIN.nextOrd = function (exId, date) {
  var mine = TRAIN.mineOn(date, exId);
  var max = 0;
  mine.forEach(function (s) { if ((s.ord || 0) > max) max = s.ord; });
  return max + 1;
};

TRAIN.addSet = function (exId, date, fields) {
  var p = {
    ex: exId, kg: fields.kg || 0, r: fields.r || 0, u: TRAIN.unit(exId),
    /* Tom, 2026-09-24: "saved sets should not auto check", and FitNotes agrees
       — a set he just saved comes back unticked there too. The tick is his
       mark, not the app's claim. What makes a set count is `plan`: see
       TRAIN.counts. */
    done: 0,
    pr: 0, prf: 0, dist: fields.dist || 0, dur: fields.dur || 0,
    note: '', ord: TRAIN.nextOrd(exId, date),
  };
  if (fields.su) p.su = fields.su;
  TRAIN.stampSn(p, date);
  var key = TRAIN.newId();
  TRAIN.stampTime(p, date, key, 'in');
  Rec.set('set', date, key, p);
  TRAIN.reindex();
  TRAIN.assertTick(date);
  return key;
};

/* ── when each set was done (1.0.120) ──
   Tom, 2026-12-30: "start tracking what time we begin the workout and what
   time we enter each set. In case a set accidentally gets toggled or
   untoggled: untoggle to retoggle, just count the first time. Accidentally
   finishing a set, don't track if it happened within 2 minutes of the last
   set in the same movement".
   `at` is the first tick, `in` the first SAVE (or UPDATE of a planned set),
   both in ms, each written once and never moved. The tick is the better of
   the two, so `setTime` reads it first. A time inside the two minutes is not
   written, and a later tick of the same set may still write one. Only a day
   being trained now gets times: filling in an old day is not training it. */
TRAIN.NEAR = 2 * 60000;
TRAIN.setTime = function (s) { return +(s && (s.at || s['in'])) || 0; };
TRAIN.lastTime = function (date, sn) {
  return TRAIN.setsOn(date).reduce(function (m, s) {
    return TRAIN.counts(s) && (!sn || TRAIN.snOf(s) === +sn) ? Math.max(m, TRAIN.setTime(s)) : m;
  }, 0);
};
/* Today, or yesterday for a session that runs past midnight. */
TRAIN.liveDay = function (date) {
  if (date === Day.today()) return true;
  if (date !== Day.shift(Day.today(), -1)) return false;
  return Date.now() - TRAIN.lastTime(date) < 3 * 3600000;
};
TRAIN.stampTime = function (p, date, key, field) {
  if (p[field] || !TRAIN.liveDay(date)) return;
  var now = Date.now(), near = TRAIN.setsOn(date).some(function (s) {
    if (s.key === key || s.ex !== p.ex || !TRAIN.counts(s)) return false;
    var t = field === 'at' ? +s.at || 0 : TRAIN.setTime(s);
    return t && Math.abs(now - t) < TRAIN.NEAR;
  });
  if (!near) { p[field] = now; TRAIN.stamped = now; }
};

TRAIN.patchSet = function (key, date, patch) {
  var cur = Rec.get('set', date, key);
  if (!cur) return null;
  var next = {}, k;
  for (k in cur) next[k] = cur[k];
  for (k in patch) next[k] = patch[k];
  if (patch.done && !cur.done) TRAIN.stampTime(next, date, key, 'at');
  else if (patch.plan === 0 && cur.plan && !cur.done) TRAIN.stampTime(next, date, key, 'in');
  Rec.set('set', date, key, next);
  TRAIN.reindex();
  /* taking a suggestion (tick or UPDATE) makes it training */
  if ('done' in patch || 'plan' in patch) TRAIN.assertTick(date);
  return next;
};

/* ═══════════════ FINDING A MOVEMENT ═══════════════
   Tom, 2026-09-24: "Make the search function more flexible." It was a plain
   substring of the lowercased name, so "press bench" found nothing, "pull up"
   missed "Pull-Up" because of the hyphen, and "bp" missed "Bench Press".

   Five ways in now, each scored, so the closest match sorts to the top and
   the loosest sits at the bottom rather than being refused:

     100  the whole name
      90  the name starts with what he typed
      80  what he typed, in order, anywhere in the name
      70  every word he typed starts a word of the name, in any order
      60  the same, but his word can sit anywhere inside a name word
      50  his letters are the name's initials: bp, ohp, rdl
      20  his letters in order but not together: bnchprs

   Punctuation and accents come off both sides first, so a hyphen never costs
   a match. The loosest route needs three letters, or two would match nearly
   every movement in the list. -1 is no match. */
/* Written as an escape rather than the characters themselves: a combining
   accent is invisible in an editor and the next tool to touch this file would
   mangle it without anyone seeing. Known traps, backslashes in a patch. */
var MARKS = /[̀-ͯ]/g;
function fold(str) {
  var t = String(str == null ? '' : str).toLowerCase();
  try { t = t.normalize('NFD').replace(MARKS, ''); } catch (e) {}
  return t;
}
function words(str) {
  return fold(str).replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean);
}
/* Each query word is spent on one name word, so "press press" does not both
   land on the same one. */
function allWordsIn(nw, nq, startOnly) {
  var used = {}, ok = true;
  nq.forEach(function (t) {
    var hit = -1;
    for (var i = 0; i < nw.length; i++) {
      if (used[i]) continue;
      var at = nw[i].indexOf(t);
      if (startOnly ? at === 0 : at > -1) { hit = i; break; }
    }
    if (hit < 0) ok = false; else used[hit] = 1;
  });
  return ok;
}
TRAIN.nameMatch = function (name, q) {
  var nq = words(q);
  if (!nq.length) return 0;
  var nw = words(name);
  if (!nw.length) return -1;
  var flatN = nw.join(' '), flatQ = nq.join(' ');
  if (flatN === flatQ) return 100;
  var at = flatN.indexOf(flatQ);
  if (at === 0) return 90;
  if (at > 0) return 80;
  if (allWordsIn(nw, nq, true)) return 70;
  if (allWordsIn(nw, nq, false)) return 60;
  var tightQ = nq.join(''), tight = nw.join('');
  var ini = nw.map(function (w) { return w.charAt(0); }).join('');
  if (ini.indexOf(tightQ) > -1) return 50;
  if (tightQ.length < 3) return -1;
  /* The letters in order but not together. Every letter that lands on the
     start of a name word counts for one, so "rdl" puts Romanian Deadlift above
     a name that happens to hold r, d and l somewhere in the middle. */
  var starts = {}, n = 0;
  nw.forEach(function (w) { starts[n] = 1; n += w.length; });
  var i = 0, j = 0, bonus = 0;
  while (i < tight.length && j < tightQ.length) {
    if (tight.charAt(i) === tightQ.charAt(j)) { if (starts[i]) bonus++; j++; }
    i++;
  }
  return j === tightQ.length ? 20 + bonus : -1;
};
/* A movement picked by hand opens with last time's working sets already
   in, as suggestions (Tom, 2026-12-05: "When I manually put a movement, it
   should auto populate the last time I did that movement"). Only when it
   has nothing in this session yet; Settings, Fill From Last Time, turns it
   off. Ghosts, so nothing counts until taken. */
TRAIN.autoFill = function (exId, date) {
  if (Rec.setting(APP.id, 'autoFill') === 0 || date > Day.today()) return 0;
  if (TRAIN.mineOn(date, exId).length) return 0;
  var prev = TRAIN.fillSetsOf(exId, date);
  if (!prev.length) return 0;
  var n = writeFilled(exId, date, prev.map(function (x) { return { kg: x.kg, r: x.r, dist: x.dist, dur: x.dur, su: TRAIN.verSu(x) }; }));
  TRAIN.reindex();
  TRAIN.assertTick(date);
  return n;
};

/* Create or edit one exercise: name, category, and the two things that
   actually change how it behaves — its weight step and its rest time. */
/* The lifts already here that a new name reads as (1.0.107). Names go
   through the suite's master list's spelling (`Muscles.norm`: DB is
   dumbbell, Ext is extension, plurals off), then a few words that never
   make a different lift (flat, the, standing, seated...) come off. Two names
   are alike when their words are the same, or when one has every word of
   the other and one more (Seal Row and DB Seal Row). Only asks; never
   blocks. */
TRAIN.liftWords = function (name) {
  var n = window.Muscles && Muscles.norm ? Muscles.norm(name) : String(name || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  var FILL = { flat: 1, the: 1, a: 1, s: 1, exercise: 1, lift: 1 };
  n = n.replace(/\bover head\b/g, 'overhead').replace(/\boverext\b/g, 'overhead extension').replace(/\blat raise\b/g, 'lateral raise');
  var w = {};
  n.split(' ').forEach(function (t) {
    if (!t) return;
    if (t.length > 3 && /s$/.test(t) && !/ss$/.test(t)) t = t.slice(0, -1);
    if (t === 'legged') t = 'leg';
    if (!FILL[t]) w[t] = 1;
  });
  return Object.keys(w);
};
/* a word that makes a different lift of the same name: Incline Bench Press
   is not Bench Press */
TRAIN.VARIANT = { incline: 1, decline: 1, front: 1, back: 1, close: 1, wide: 1, single: 1, reverse: 1,
  romanian: 1, sumo: 1, pause: 1, paused: 1, deficit: 1, split: 1, bulgarian: 1, goblet: 1, hack: 1, high: 1, low: 1 };
TRAIN.likeLifts = function (name) {
  var mine = TRAIN.liftWords(name), all = TRAIN.exercises(), out = [];
  if (!mine.length) return out;
  Object.keys(all).forEach(function (k) {
    var e = all[k];
    if (!e || !e.name) return;
    var theirs = TRAIN.liftWords(e.name);
    if (!theirs.length) return;
    var a = mine.length <= theirs.length ? mine : theirs, b = a === mine ? theirs : mine;
    var inB = a.every(function (t) { return b.indexOf(t) >= 0; });
    if (!inB) return;
    var extra = b.filter(function (t) { return a.indexOf(t) < 0; });
    if (b.length === a.length || (extra.length === 1 && a.length >= 2 && !TRAIN.VARIANT[extra[0]])) out.push(k);
  });
  /* Or the master list reads both as one movement and they ask for no
     different kit: Bicep Curl and Dumbbell Curl, Dips and Dip (Chest), DB
     Incline and Incline Dumbbell Bench Press. Barbell Row and Dumbbell Row
     name different kit and are left alone. */
  var rule = window.Muscles && Muscles.of ? Muscles.of(name) : null;
  if (rule) {
    var KIT = /\b(dumbbell|barbell|cable|machine|smith|kettlebell|band|ez|bodyweight|plate|trap bar|landmine)\b/g;
    var kitOf = function (n) { return (Muscles.norm(n).match(KIT) || []).sort().join(' '); };
    var myKit = kitOf(name);
    Object.keys(all).forEach(function (k) {
      var e = all[k];
      if (!e || !e.name || out.indexOf(k) >= 0) return;
      var r2 = Muscles.of(e.name);
      if (!r2 || r2.rule !== rule.rule) return;
      var kit = kitOf(e.name);
      if (!myKit || !kit || myKit === kit) out.push(k);
    });
  }
  return out;
};

/* ═══════════════════ THE TRAINING SCREEN ═══════════════════ */

/* The step size: the exercise's own increment if somebody chose one, else
   the app setting, else 2.5. Expressed in whatever unit is on screen.
   Every starter and every exercise TRAIN made wrote its factory step (2.5,
   or 1 on a lift with no weight) onto the row, so the Default Weight
   Increment never reached them and a client's step could not be set per
   person (Tom, 2026-10-17: "I need to set weight intervals per person"). So
   a step equal to the factory one is not a choice unless Edit Exercise set
   it (`incOwn`); a FitNotes exercise's step is FitNotes' own and counts. */
TRAIN.ownInc = function (ex) {
  var v = ex && +ex.inc;
  if (!(v > 0)) return 0;
  return ex.incOwn || ex.fnKind != null || (v !== 2.5 && v !== 1) ? v : 0;
};
TRAIN.increment = function (ex) {
  var v = TRAIN.ownInc(ex) || Rec.setting(APP.id, 'increment') || 2.5;
  return Number(v) || 2.5;
};
/* ── last time's sets, as phantoms ──
   Tom, 2026-12-31: "a toggle to show the last 1 or 2 sets as phantoms in this
   empty space ... So we can see what happened last time, and we can see if we
   were below par last time". Set N of the last one or two sessions of this
   lift, the same pairing the green arrow uses. Last time's carries a red mark
   when it was below the session before it, by the arrow's own rule turned
   round: weaker by estimated 1RM and not more weight x reps. Read only, never
   stored. On for everyone until switched off (Tom, 2026-12-31: "have this be a
   toggle that's on by default"). */
TRAIN.lastShown = function () {
  var v = Rec.setting(APP.id, 'lastSets');
  return v == null ? 1 : +v || 0;
};
TRAIN.phantoms = function (was, kind) {
  var many = TRAIN.lastShown();
  if (!many || !was || !was.b || !TRAIN.counts(was.b)) return [];
  var a = was.before(), out = [{ s: was.b, date: was.vs.date }];
  if (a.b && TRAIN.counts(a.b)) {
    var d = TRAIN.setDelta(was.b, a.b, kind);
    out[0].below = d.dir < 0 && !TRAIN.volUp(was.b, a.b, kind, d);
    if (many > 1) out.push({ s: a.b, date: a.vs.date });
  }
  return out;
};

/* ═══════════════════ HISTORY ═══════════════════ */

function copyDayWord() {
  return TRAIN.date === Day.today() ? 'Today' : Day.label(TRAIN.date);
}

/* ═══════════════════ GRAPH ═══════════════════ */

/* A least-squares line through [date, value] points, by days between them,
   so a gap of a month weighs as a month. `pct` is the line's end against its
   start; null when the start is at or under zero, where a percentage lies. */
TRAIN.trendOf = function (pts) {
  var n = pts.length, sx = 0, sy = 0, sxx = 0, sxy = 0;
  if (n < 3) return null;
  pts.forEach(function (p) {
    var x = Day.diff(p[0], pts[0][0]);
    sx += x; sy += p[1]; sxx += x * x; sxy += x * p[1];
  });
  var den = n * sxx - sx * sx;
  if (!den) return null;
  var slope = (n * sxy - sx * sy) / den, icpt = (sy - slope * sx) / n;
  var to = icpt + slope * Day.diff(pts[n - 1][0], pts[0][0]);
  return { line: [[pts[0][0], icpt], [pts[n - 1][0], to]], from: icpt, to: to,
           up: to > icpt, pct: icpt > 0 ? (to / icpt - 1) * 100 : null };
};

/* ── set volume (Tom, 2026-10-05) ──
   "Graph it via weght * Reps, set by set and overall session volume", and
   "set 1s should all be on 1 line, set 2s on another / Those should show a
   trend overtime". Every set that counts, warmups too ("don't drop anything
   out anymore"), numbered in the order it was done that day. A lift done
   mostly with no weight on it (Pull Up) is measured in reps, since weight x
   reps of a bodyweight set is nothing. Weight in the lift's own unit. */
TRAIN.SV_LINES = 4;
TRAIN.setVolume = function (exId, range) {
  range = range || {};
  var f = TRAIN.fieldsOf(exId);
  if (f.indexOf('r') < 0) return null;
  var hist = TRAIN.histV(exId).filter(TRAIN.counts);
  if (!hist.length) return null;
  var loaded = hist.filter(function (s) { return (s.kg || 0) !== 0; }).length;
  /* an assisted lift is read in reps until a bodyweight says what it lifted */
  var reps = f.indexOf('w') < 0 || loaded * 2 < hist.length ||
    (TRAIN.isAssisted(exId) && !TRAIN.bwList().length), U = TRAIN.unit(exId);
  var byDay = {};
  hist.forEach(function (s) {
    if ((range.from && s.date < range.from) || (range.to && s.date > range.to)) return;
    (byDay[s.date] = byDay[s.date] || []).push(s);
  });
  var days = Object.keys(byDay).sort().map(function (d) {
    var v = byDay[d].sort(function (a, b) { return (a.ord || 0) - (b.ord || 0) || TRAIN.setStamp(a) - TRAIN.setStamp(b); })
      .map(function (s) { return reps ? (s.r || 0) : TRAIN.toUnit(TRAIN.volS(s), U); });
    /* the best sets are a strength measure, so a split set counts its
       effective reps there (1.0.70); the set lines and the total, every rep */
    var str = byDay[d].map(function (s) { return reps ? TRAIN.sr(s) : TRAIN.toUnit((TRAIN.load(s) || 0) * TRAIN.sr(s), U); });
    return { date: d, sets: v, str: str, total: v.reduce(function (a, x) { return a + x; }, 0) };
  }).filter(function (x) { return x.total > 0; });
  days.forEach(function (x) { x.top3 = TRAIN.top3(x.str); });
  return { reps: reps, u: reps ? 'reps' : U + 's', days: days };
};

/* ── what a lift's graphs measure ──
   Tom, 2026-10-06, after "when do I want to use either one?": TOP 3 SETS,
   AVERAGE leads, TOTAL WORK sits under it. Top 3 is how good his best sets
   were: the three biggest by weight x reps (reps on a bodyweight lift),
   averaged, or all of them on a day with fewer. Warmups, extra sets and a
   short session cannot move it, tagged or not, which is what he needed:
   "I don't always do the same warmups nor do I always tag them". Total
   work is the dose, every set added. The trend, the share rule and the
   story line read Top 3; every total and set count still adds every set.
   Replaces 1.0.54's "usual number of sets". */
TRAIN.top3 = function (vals) {
  var t = vals.slice().sort(function (a, b) { return b - a; }).slice(0, 3);
  return t.length ? t.reduce(function (a, x) { return a + x; }, 0) / t.length : 0;
};
/* "+9% over 14 sessions": the trend line's end against its start. His own
   view, so a minus is said; the share picture is offered only when Top 3
   is up (Tom: never share a lift he is weaker in). */
function trendWords(tr, n) {
  if (!tr || tr.pct == null) return '';
  var p = Math.round(tr.pct);
  return (p > 0 ? '+' : p < 0 ? '−' : '') + Math.abs(p) + '% over ' + n + ' sessions';
}

/* ── Volume By Set (Tom, 2026-11-16: "x axis set y axis volume"; 1.0.90) ──
   One line per session across its working sets: set 1, 2, 3 along the
   bottom, that set's weight x reps up the side, from zero. Only sets that
   count (TRAIN.counts), warmups out by TRAIN's rule (`warm` on the index),
   numbered in the order done that day. The weight is TRAIN.load, so an
   assisted or below-zero lift is what the body moved; a set with no load
   answer (no weigh-in) is left out and keeps its number. Every rep counts
   (`r`), as in every volume. The last TRAIN.VBS_MAX sessions in the period:
   the newest the accent, the one before it the second colour, the rest
   faded. A chip per session picks which line a tap or drag reads, because
   the drag finds the nearest set number and every session has a set 1. */
TRAIN.VBS_MAX = 8;
TRAIN.volBySet = function (exId, range) {
  range = range || {};
  var U = TRAIN.unit(exId), byDay = {};
  TRAIN.histV(exId).forEach(function (s) {
    if (!TRAIN.counts(s) || s.warm) return;
    if ((range.from && s.date < range.from) || (range.to && s.date > range.to)) return;
    (byDay[s.date] = byDay[s.date] || []).push(s);
  });
  var days = Object.keys(byDay).sort().map(function (d) {
    var sets = [];
    byDay[d].sort(function (a, b) { return (a.ord || 0) - (b.ord || 0) || TRAIN.setStamp(a) - TRAIN.setStamp(b); })
      .forEach(function (s, i) {
        var l = TRAIN.load(s);
        if (l == null) return;
        sets.push({ n: i + 1, s: s, kg: l, v: TRAIN.toUnit(l * (+s.r || 0), U) });
      });
    return { date: d, sets: sets, total: sets.reduce(function (a, x) { return a + x.v; }, 0),
             note: String((Rec.get('session', d, '') || {}).note || '').trim() };
  }).filter(function (x) { return x.total > 0; });
  return { u: U + 's', days: days.slice(-TRAIN.VBS_MAX) };
};

/* ═══════════════════ THE DAY'S EXERCISES DRAWER ═══════════════════ */

/* Write a list's order into `ord`, one row at a time and only where it
   changed, merging into each row rather than rebuilding it. */
TRAIN.writeOrd = function (type, date, keys) {
  keys.forEach(function (k, n) {
    var cur = Rec.get(type, date, k);
    if (cur && cur.ord !== n) TRAIN.patchRow(type, date, k, { ord: n });
  });
};

/* ═════════════════════════════════════════════════════════════════════════
   THE NUMBERS
   Estimated one-rep max, personal records, and totals over a period. All of
   it computed from the index, all of it in kilograms, converted only when it
   is printed.
   ═════════════════════════════════════════════════════════════════════════ */

/* Brzycki, which is what FitNotes uses, through the suite's one formula
   (shared/e1rm.js, decision D4, 2026-11-18): reps in reserve added when
   the set carries them, reps counted at most 12. The app's own cap
   (`e1rmMaxReps`, from a FitNotes import) still leaves out sets above it. */
/* Reps may carry a fraction: a half rep is 8.5 (Tom, 2026-09-25: "let it
   add fractions for reps"). Kept to two places, so stepping and adding up
   never print 9.499999. A comma is read as the point. */
TRAIN.readReps = function (v) {
  var n = parseFloat(String(v == null ? '' : v).replace(',', '.'));
  return isNaN(n) ? NaN : Math.round(n * 100) / 100;
};
TRAIN.showReps = function (n) { return String(Math.round((+n || 0) * 100) / 100); };
TRAIN.e1rm = function (kg, reps, rir) {
  if (!kg || !reps) return 0;
  var cap = Rec.setting(APP.id, 'e1rmMaxReps') || 0;
  if (cap && reps > cap) return 0;
  return E1RM.calc(kg, reps, rir);
};

/* ── assisted lifts, the right way up (1.0.83) ──
   Tom, 2026-11-16: "more weight there means more assist." On an assisted
   pull-up or dip machine the weight logged is the HELP, so less weight at
   the same reps is stronger. An exercise is assisted when its name says
   "assist" unless its own switch in Edit Exercise says otherwise
   (`exercise.assist`, 1 or 0; none reads the name).

   Three readings follow from it, and every reader of weight goes through
   one of them:
   - TRAIN.wk(s): the weight as a number where bigger is stronger, rounded
     the way records compare. The help, negated, on an assisted lift. Every
     record rule (still standing, the five kinds, the session's records,
     rep maxes, goals) compares this, so records need no bodyweight.
   - TRAIN.load(s): what the body moved. The weight, or on an assisted lift
     bodyweight minus help, when a bodyweight is known; else null.
   - TRAIN.e1rmS(s) and TRAIN.volS(s) read the load. An assisted lift with
     no bodyweight has no estimated 1RM (blank, never a guess) and adds
     nothing to volume.
   Bodyweight is STATUS's (`ev` weight, in its field's unit) for Tom and
   CHECK IN's (`cval` <pid>|weight, in the client's unit) on a client's
   profile: the weigh-in on or before the set's day, else the first after. */
TRAIN.isAssisted = function (ex) {
  if (ex && typeof ex !== 'object') ex = TRAIN.exercises()[ex];
  if (!ex) return false;
  if (ex.assist === 1 || ex.assist === 0) return ex.assist === 1;
  return /assist/i.test(ex.name || '');
};
TRAIN.bwList = function () {
  if (TRAIN._bw) return TRAIN._bw;
  var list = [];
  try {
    if (CLIENT) {
      var pu = (Rec.get('cperson', null, CLIENT) || {}).unit || 'lb', want = CLIENT + '|weight';
      Rec.all('cval').forEach(function (r) {
        var v = r && r.key === want && r.date && r.payload ? +r.payload.v : 0;
        if (v > 0) list.push([r.date, TRAIN.toKg(v, pu)]);
      });
    } else {
      var fu = (Rec.map('field').weight || {}).unit || 'lb';
      Rec.all('ev').forEach(function (r) {
        var e = r && r.key === 'weight' && r.date && r.payload ? r.payload.e : null;
        var v = e && e.length ? +e[e.length - 1].v : 0;
        if (v > 0) list.push([r.date, TRAIN.toKg(v, fu)]);
      });
    }
  } catch (err) { list = []; }
  list.sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0; });
  return (TRAIN._bw = list);
};
TRAIN.bwOn = function (date) {
  var L = TRAIN.bwList();
  if (!L.length) return null;
  var lo = 0, hi = L.length - 1, at = -1;
  while (lo <= hi) { var mid = (lo + hi) >> 1; if (L[mid][0] <= date) { at = mid; lo = mid + 1; } else hi = mid - 1; }
  return L[at < 0 ? 0 : at][1];
};
TRAIN.wk = function (s) {
  var w = Math.round((+s.kg || 0) * TRAIN.PR_SCALE) / TRAIN.PR_SCALE;
  return TRAIN.isAssisted(s.ex) ? -w : w;
};
/* ── weight below zero (1.0.85) ──
   Tom, 2026-11-16: "the option to put negative weight for something like
   pull ups or negative weight anywhere actually." -20 lb on a pull-up is
   20 lb of help, so the plain number already reads the right way up: -10
   beats -20, 0 beats -10, +10 beats 0, and TRAIN.wk needs nothing. A lift
   with any set below zero is read against bodyweight (TRAIN.goesBelow), so
   its 0 is a real weight (bodyweight alone, a record over -10) and its load
   is bodyweight plus the number, for every set of it, the way an assisted
   lift's is bodyweight minus help. The weight stepper goes below zero on
   every lift. */
TRAIN.goesBelow = function (exId) {
  return TRAIN.isAssisted(exId) || !!(TRAIN.idx && TRAIN.idx.neg && TRAIN.idx.neg[exId]);
};
/* A set that has a weight for the strength readings: anything but 0, and 0
   too on a lift that goes below zero. Every record rule asks this, never
   `kg > 0`. */
TRAIN.weighed = function (s) {
  var kg = +(s && s.kg) || 0;
  return kg !== 0 || (!!s && TRAIN.goesBelow(s.ex));
};
TRAIN.load = function (s) {
  var kg = +s.kg || 0, a = TRAIN.isAssisted(s.ex);
  if (!a && !(TRAIN.idx && TRAIN.idx.neg && TRAIN.idx.neg[s.ex])) return kg;
  var bw = TRAIN.bwOn(s.date || Day.today());
  return bw ? Math.max(0, a ? bw - kg : bw + kg) : null;
};
TRAIN.e1rmS = function (s) { var l = s ? TRAIN.load(s) : 0; return l ? TRAIN.e1rm(l, TRAIN.sr(s), s.rir) : 0; };
TRAIN.volS = function (s) { var l = s ? TRAIN.load(s) : 0; return l ? l * (+s.r || 0) : 0; };
/* "Heaviest" says the wrong thing about a lift where less is better */
TRAIN.heavyWord = function (exId) { return TRAIN.isAssisted(exId) ? 'Least help' : 'Heaviest'; };

/* ── personal records, as FitNotes decides them ──
   Read off his own file rather than guessed. A set is a record while nothing
   has ever been heavier at that many reps or more. Ties go to more reps, then
   to the earlier set. So a record can stop being one, which is why this walks
   the whole exercise rather than asking whether the newest set was heaviest:
   "heavier than anything before it" flagged 819 of his sets and agreed with
   FitNotes on 263.

   Weights are compared at 3 decimal places. Old FitNotes versions
   stored the same 500 lb as two floats a millionth apart, and at two places a
   22.05 lb set drifted into a tie with a 10 kg one that FitNotes had told
   apart. Checked 2026-09-14 against his 12,370 sets and FitNotes' own flags.

   A warmup is never a record, and neither is a suggestion still waiting
   (TRAIN.counts): until 1.0.82 a waiting plan set could be stored as one.

   A MOVEMENT'S FIRST SESSION EARNS NO RECORDS (Tom, 2026-11-09: "Don't
   count PRs for a new movements first session"). Its sets still set the
   bar: a later set has to beat them. TRAIN.firstDay is that day. */
TRAIN.PR_SCALE = 1000;
/* The first day this movement has a working set that counts. */
TRAIN.firstDay = function (exId, ver) {
  var c = TRAIN._first;
  if (!c || c.built !== TRAIN.idx.built) c = TRAIN._first = { built: TRAIN.idx.built, ex: {} };
  var ck = ver === undefined ? exId : exId + '\n' + ver;
  if (c.ex[ck] !== undefined) return c.ex[ck];
  var d = null;
  TRAIN.likeOf(exId).forEach(function (x) {
    if (!x.warm && TRAIN.counts(x) && (d === null || x.date < d) && (ver === undefined || TRAIN.verOf(x) === ver)) d = x.date;
  });
  return (c.ex[ck] = d);
};
TRAIN.recomputePRs = function (only) {
  /* a record is against every set he ever did: it waits for them */
  if (TRAIN.logFrom()) {
    var w = TRAIN._prWait;
    if (!w) { w = TRAIN._prWait = {}; TRAIN.whenLog(function () {
      TRAIN._prWait = null;
      if (TRAIN.recomputePRs(w['*'] ? null : Object.keys(w))) TRAIN.changed();
    }); }
    if (only && only.length) only.forEach(function (id) { w[id] = 1; }); else w['*'] = 1;
    return 0;
  }
  var exs = TRAIN.exercises(), changed = 0;
  var ids = only && only.length ? only.filter(function (id) { return exs[id]; }) : Object.keys(exs);
  /* a set whose comment names another lift is that lift's record, or not */
  if (only) ids.slice().forEach(function (id) {
    TRAIN.historyOf(id).forEach(function (s) { if (s.as && ids.indexOf(s.as) < 0) ids.push(s.as); });
  });
  ids.forEach(function (id) {
    var list = TRAIN.likeOf(id);
    var work = list.filter(function (x) { return !x.warm && TRAIN.weighed(x) && (x.r || 0) > 0 && TRAIN.counts(x); })
      .sort(function (a, b) {
        return TRAIN.wk(b) - TRAIN.wk(a) || TRAIN.sr(b) - TRAIN.sr(a) ||
          (a.date < b.date ? -1 : a.date > b.date ? 1 : TRAIN.setStamp(a) - TRAIN.setStamp(b));
      });
    /* Heaviest first: a set is beaten exactly when something ahead of it in
       this order has at least as many reps.

       A split set counts its effective reps (TRAIN.effReps, 1.0.70): "10+5"
       is a 10, "10 5" nearly a 14. From 2026-09-14 to 1.0.69 split sets kept
       a list of records of their own, because ten reps with a rest in them
       is not ten reps; Tom asked on 2026-10-18 for the rest to be weighed
       instead. This is where TRAIN stops agreeing with FitNotes' 537 flags. */
    /* each version of a lift keeps records of its own (1.0.115) */
    var isPr = {}, maxR = {};
    work.forEach(function (x) {
      var r = TRAIN.sr(x), v = TRAIN.verOf(x);
      if (r > (maxR[v] || 0)) { if (x.date !== TRAIN.firstDay(id, v)) isPr[x.key] = 1; maxR[v] = r; }
    });
    list.forEach(function (x) {
      var want = isPr[x.key] ? 1 : 0;
      if ((x.pr || 0) !== want) {
        /* patchRow, not patchSet: patchSet reindexes every set after each
           change, and a recalculation can change thousands. */
        TRAIN.patchRow('set', x.date, x.key, { pr: want });
        changed++;
      }
    });
  });
  if (changed) TRAIN.reindex();
  return changed;
};

/* Everything the Records screen shows for one exercise. */
TRAIN.recordsFor = function (exId, range) {
  range = range || {};
  var hist = TRAIN.everyOf(exId);
  /* Every set, warmups too, as everywhere else in TRAIN since 2026-10-05;
     the records themselves are working sets only.

     `range` is a training block's dates, whose records start again. A split
     set counts its effective reps in every record but Most volume, which is
     every rep (1.0.70). `split` still lists the split sets on their own. */
  var r = { maxWeight: null, maxReps: null, maxVolume: null, max1rm: null,
            byReps: {}, sets: 0, workouts: 0,
            split: { maxWeight: null, byReps: {}, sets: 0 } };
  var days = {};
  hist.forEach(function (s) {
    if ((range.from && s.date < range.from) || (range.to && s.date > range.to)) return;
    if (range.ver != null && TRAIN.verOf(s) !== range.ver) return;
    /* a warmup counts as a set, as it does everywhere in TRAIN since
       2026-10-05, and is never a record */
    /* a suggestion still waiting is not training (TRAIN.counts, 1.0.82) */
    if (!TRAIN.counts(s)) return;
    r.sets++;
    days[s.date] = 1;
    if (s.warm || s.as) return;
    var sr = TRAIN.sr(s), n = Math.floor(sr);
    if (s.split) {
      r.split.sets++;
      if (TRAIN.weighed(s) && (!r.split.maxWeight || TRAIN.wk(s) > TRAIN.wk(r.split.maxWeight))) r.split.maxWeight = s;
      if (TRAIN.weighed(s) && n >= 1 && (!r.split.byReps[n] || TRAIN.wk(s) > TRAIN.wk(r.split.byReps[n]))) r.split.byReps[n] = s;
    }
    var vol = TRAIN.volS(s), e = TRAIN.e1rmS(s);
    /* the heaviest at the most reps it was done for; on an assisted lift
       the least help (TRAIN.wk) */
    if (TRAIN.weighed(s) && (!r.maxWeight || TRAIN.wk(s) > TRAIN.wk(r.maxWeight) ||
        (TRAIN.wk(s) === TRAIN.wk(r.maxWeight) && sr > TRAIN.sr(r.maxWeight)))) r.maxWeight = s;
    if (sr > 0 && (!r.maxReps || sr > TRAIN.sr(r.maxReps))) r.maxReps = s;
    if (vol > 0 && (!r.maxVolume || vol > (TRAIN.volS(r.maxVolume)))) r.maxVolume = s;
    if (e > 0 && (!r.max1rm || e > TRAIN.e1rmS(r.max1rm))) r.max1rm = s;
    if (n >= 1 && TRAIN.weighed(s) && (!r.byReps[n] || TRAIN.wk(s) > TRAIN.wk(r.byReps[n]))) r.byReps[n] = s;
  });
  r.workouts = Object.keys(days).length;
  return r;
};

/* Totals over a window, grouped however the Analysis screen asks. */
/* ── the summary, and what counts toward it ──
   Two things changed here on 2026-09-05, both his.

   WARMUPS COUNT (Tom, 2026-10-05, "All of train"). They were left out from
   2026-09-05; a guess at which sets were warmups threw out the lighter sets
   he works up from, and he answered "don't drop anything out anymore".

   A MOVEMENT CAN WORK MORE THAN ONE GROUP. "One set of pull ups as 1/2 a set
   of biceps." So a set adds one to its own group and a fraction to each group
   the exercise says it also works. Volume follows the same fraction, because
   half a set of biceps did half the work.

   Sets can be fractional now. That is the honest shape: pretending a pull-up
   gives biceps a whole set or none of one is the thing that made the number
   not mean anything. */
/* What a lift trains, read by the suite's one rule (`shared/muscles.js`,
   Muscles.forLift): its own correction (`exercise.mus`), FORGE's tag for
   the name, the master list, else the group it is filed in. FORGE and COACH
   ask the same function with the same rows, so none of the three can
   disagree (Tom, 2026-11-16). Cached per exercise until the rows change. */
TRAIN.musOf = function (exId) {
  var exs = TRAIN.exercises(), ex = exs[exId];
  var c = TRAIN._musC;
  if (!c || c.ex !== exs) c = TRAIN._musC = { ex: exs, m: {} };
  if (c.m[exId]) return c.m[exId];
  var cats = TRAIN.cats(), gname = ex && ex.cat && cats[ex.cat] ? cats[ex.cat].name : null, also = null;
  if (ex && ex.also) { also = {}; Object.keys(ex.also).forEach(function (k) { if (cats[k]) also[cats[k].name] = ex.also[k]; }); }
  var tag = null;
  if (ex && ex.name && !CLIENT) { var t = Rec.get('ftag', null, String(ex.name).trim().toLowerCase()); tag = t && t.mus; }
  var r = window.Muscles ? Muscles.forLift(ex ? ex.name : '', ex && ex.mus, tag, gname, also)
    : { share: gname ? (function () { var o = {}; o[gname] = 1; return o; })() : {}, main: gname, group: gname, src: 'group' };
  return (c.m[exId] = r);
};
TRAIN.musSlot = function (m) {
  var s = window.Muscles ? Muscles.slotOf(m) : null;
  if (s != null) return s;
  var k = TRAIN.catByWord(m); return k && TRAIN.cats()[k] ? TRAIN.cats()[k].slot : 0;
};
/* The two muscle views (Tom, 2026-11-16). DIRECT counts each real set once,
   toward the lift's main muscle: whole numbers. VOLUME counts every muscle a
   set trains by its share, so a chin up is 1 set of biceps and 0.8 of lats:
   that is where the decimals live. */
TRAIN.musView = function () { return Rec.setting(APP.id, 'musView') === 'volume' ? 'volume' : 'direct'; };
TRAIN.breakdown = function (from, to, by, off) {
  var exs = TRAIN.exercises(), cats = TRAIN.cats(), out = {}, days = {};
  Object.keys(TRAIN.idx.byDate).forEach(function (d) {
    if (d < from || d > to) return;
    TRAIN.idx.byDate[d].forEach(function (s) {
      if (!TRAIN.counts(s) || (off && off[s.ex])) return;
      var ex = exs[s.ex];
      var vol = TRAIN.volS(s);
      var put = function (key, share) {
        var o = out[key] || (out[key] = { sets: 0, reps: 0, vol: 0, days: {} });
        o.sets += share; o.reps += (s.r || 0) * share; o.vol += vol * share;
        o.days[d] = 1;
      };
      if (by === 'direct' || by === 'volume') {
        var mu = TRAIN.musOf(s.ex);
        if (by === 'direct') put(mu.main || '?', 1);
        else Object.keys(mu.share).forEach(function (m) { put(m, mu.share[m]); });
      } else if (by === 'category') {
        put(ex && ex.cat ? ex.cat : '?', 1);
        var also = (ex && ex.also) || null;
        if (also) Object.keys(also).forEach(function (c) {
          if (cats[c] && c !== (ex && ex.cat)) put(c, +also[c] || 0);
        });
      } else {
        put(s.ex, 1);
      }
      days[d] = 1;
    });
  });
  var rows = Object.keys(out).map(function (k) {
    var o = out[k];
    var musc = by === 'direct' || by === 'volume';
    var name = musc ? (k === '?' ? 'No muscle yet' : k) : by === 'category'
      ? (cats[k] ? cats[k].name : 'Uncategorised')
      : (exs[k] ? exs[k].name : k);
    /* A whole number stays whole; a half set shows as a half. */
    return { key: k, name: name, sets: Math.round(o.sets * 10) / 10,
             reps: Math.round(o.reps), vol: o.vol,
             workouts: Object.keys(o.days).length,
             slot: musc ? TRAIN.musSlot(k) : by === 'category' && cats[k] ? cats[k].slot : null };
  });
  rows.sort(function (a, b) { return b.vol - a.vol || b.sets - a.sets; });
  return { rows: rows, workouts: Object.keys(days).length };
};

TRAIN.weekStartDow = function () {
  var v = Rec.setting(APP.id, 'weekStart');
  return v === 2 ? 1 : v === 7 ? 6 : 0;
};

TRAIN.PERIODS = [
  { id: '1m', name: '1 MONTH', days: 30 },
  { id: '3m', name: '3 MONTHS', days: 91 },
  { id: '6m', name: '6 MONTHS', days: 182 },
  { id: '1y', name: '1 YEAR', days: 365 },
  { id: 'all', name: 'ALL', days: 0 },
];
TRAIN.periodRange = function (id) {
  var p = TRAIN.PERIODS.filter(function (x) { return x.id === id; })[0] || TRAIN.PERIODS[1];
  var to = Day.today();
  if (!p.days) {
    var all = Object.keys(TRAIN.idx.byDate).sort();
    return { from: all[0] || to, to: to };
  }
  return { from: Day.shift(to, -(p.days - 1)), to: to };
};

/* ═══════════════════ THE CALENDAR ═══════════════════ */
function monthsBetween(a, b) {
  return (+b.slice(0, 4) - +a.slice(0, 4)) * 12 + (+b.slice(5, 7) - +a.slice(5, 7));
}
function shiftMonth(ym, n) {
  var d = new Date(ym + '-01T12:00:00');
  d.setMonth(d.getMonth() + n);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
}

/* ═════════════════════════════════════════════════════════════════════════
   THE REST TIMER

   This is the one place TRAIN is worse than FitNotes and it cannot be fixed
   from a page in a browser: a backgrounded tab is suspended, so the timer
   will not buzz in his pocket.

   It therefore recovers rather than pretends. The moment it started is
   written down, and the elapsed time is always recomputed from the clock. If
   he comes back after two minutes away it says he is forty seconds over,
   instead of resuming from wherever it froze. A timer that silently stopped
   counting is worse than no timer.
   ═════════════════════════════════════════════════════════════════════════ */
TRAIN.rest = { until: 0, len: 0, tick: null, fired: false };

/* ═════════════════ THE WORKOUT TIMER ═════════════════
   The start and end of the session, stored on the day's `session` row. */
/* The session begins at its first set, however that set went in: a tick, a
   SAVE or an UPDATE. A set done after END SESSION opens it again, so the end
   is always after the last set. */
TRAIN.sessionGoing = function (date) {
  if (!TRAIN.liveDay(date)) return;
  var sn = TRAIN.activeSn(date), s = Rec.get('session', date, TRAIN.snKey(sn)) || {};
  if (!s.start && Rec.setting(APP.id, 'workoutTimerAuto') !== 0) {
    var first = TRAIN.firstTime(date, sn);
    if (first) TRAIN.patchSession(date, { start: new Date(first).toISOString(), end: null }, sn);
  } else if (s.end && TRAIN.stamped > Date.parse(s.end)) TRAIN.patchSession(date, { end: null }, sn);
};
/* When its first set was done; 0 when a set with no time could be earlier. */
TRAIN.firstTime = function (date, sn) {
  var list = TRAIN.setsOn(date).filter(function (s) { return TRAIN.counts(s) && TRAIN.snOf(s) === (+sn || 1); });
  var ts = list.map(TRAIN.setTime).filter(Boolean), first = ts.length ? Math.min.apply(null, ts) : 0;
  return first && !list.some(function (s) { return !TRAIN.setTime(s) && TRAIN.setStamp(s) < first - TRAIN.NEAR && s.plan == null; }) ? first : 0;
};
/* Forgotten this long after the last set, a session ends at that set. */
TRAIN.FORGOT = 90 * 60000;
/* The last week's sessions nobody ended: each ends at its last set. Reads
   only days whose sets carry times, so nothing from before 1.0.120 moves. */
TRAIN.closeForgotten = function () {
  if (CLIENT) return 0;
  var n = 0;
  for (var i = 0; i < 7; i++) ['', '2'].forEach(function (k) {
    var d = Day.shift(Day.today(), -i), s = Rec.get('session', d, k);
    if (!s || !s.start) return;
    var last = TRAIN.lastTime(d, k ? 2 : 1);
    if (!last || Date.now() - last < TRAIN.FORGOT || last <= (s.end ? Date.parse(s.end) : 0)) return;
    if (last < Date.parse(s.start)) return;
    TRAIN.patchSession(d, { end: new Date(last).toISOString() }, k ? 2 : 1); n++;
  });
  return n;
};

/* ═══════════════════ COMMENT, COPY, MOVE, SHARE ═══════════════════ */

/* Whether a repeated session was stronger is answered set by set now, in
   "how much stronger, set by set" further down. The old answer here compared
   only the top set of each exercise, and only on a copied day. */

/* A signed weight in the unit on screen. The delta is a difference between two
   kilogram figures, so it converts as a quantity — never by running each side
   through showWeight and subtracting the printed strings. */
TRAIN.showDelta = function (kg, ex) {
  var v = TRAIN.toUnit(Math.abs(kg), TRAIN.unit(ex));
  var t = (Math.round(v * 10) / 10).toFixed(1);
  return (kg >= 0 ? '+' : '−') + t;
};

/* ═════════════════ ROUTINES ═════════════════
   FitNotes calls them routines; the type is `program` because BLOCK already
   owns `routine`. A routine holds days, a day holds exercises, and an
   exercise can carry predefined sets. */
TRAIN.programs = function () { return Rec.map('program'); };
TRAIN.daysOf = function (progId) {
  var all = Rec.map('progday'), out = [];
  Object.keys(all).forEach(function (k) { if (all[k].program === progId) out.push({ key: k, d: all[k] }); });
  return out.sort(function (a, b) { return (a.d.ord || 0) - (b.d.ord || 0); });
};
TRAIN.exercisesOf = function (dayKey) {
  var all = Rec.map('progex'), out = [];
  Object.keys(all).forEach(function (k) { if (all[k].day === dayKey) out.push({ key: k, x: all[k] }); });
  return out.sort(function (a, b) { return (a.x.ord || 0) - (b.x.ord || 0); });
};

/* ── named sessions ──
   Tom, 2026-09-25: "I should see named days in Training Routines." His
   FitNotes never held a routine; the days he repeats are the sessions he
   names, and a name is already how TRAIN knows a repeat. So every name he has
   given a day with sets in it is listed here with the last time it was done,
   most recent first. The day on screen is left out of "last time", so the
   day he is filling can offer the one before it. */
TRAIN.namedSessions = function (except) {
  var by = {};
  Rec.all('session').forEach(function (r) {
    var nm = r.payload && String(r.payload.name || '').trim();
    if (!nm || r.date === except || !TRAIN.setsOn(r.date).length) return;
    var k = TRAIN.nameKey(nm), x = by[k] || (by[k] = { name: nm, last: '', times: 0 });
    x.times++;
    if (r.date > x.last) { x.last = r.date; x.name = nm; }
  });
  /* and the days he repeats without a name (Tom, 2026-10-05: "All our
     functions need to work even if we don't name sessions"): newest first,
     each day joins the first group whose latest day it is the same session
     as, and a group done twice or more is listed under its first two
     exercises */
  var groups = [];
  Object.keys(TRAIN.idx.byDate).sort().reverse().forEach(function (d) {
    var nm = String((Rec.get('session', d, '') || {}).name || '').trim();
    if (nm || d === except) return;
    if (!Object.keys(TRAIN.dayExs(d)).length) return;
    for (var i = 0; i < groups.length; i++) {
      if (TRAIN.sameSession(d, groups[i].last)) { groups[i].times++; return; }
    }
    groups.push({ last: d, times: 1, auto: true });
  });
  groups.filter(function (g) { return g.times > 1; }).slice(0, 6).forEach(function (g) {
    var names = TRAIN.dayGroups(g.last).map(function (x) { return x.def.name; });
    g.name = names.slice(0, 2).join(', ') + (names.length > 2 ? ' +' + (names.length - 2) : '');
    by['\u0000' + g.last] = g;
  });
  return Object.keys(by).map(function (k) { return by[k]; })
    .sort(function (a, b) { return a.last < b.last ? 1 : a.last > b.last ? -1 : 0; });
};

/* Put every exercise of a routine day into today, ready to be filled in. */
/* The coach's target for what is being logged today, remembered when it is
   started from a routine, so the training screen can show it beside last
   time. One setting, today's only, and a client profile opened from COACH
   keeps its own so it never shows on Tom's. */
TRAIN.planKey = function () { return CLIENT ? 'coachPlan.' + CLIENT : 'coachPlan'; };
TRAIN.rememberPlan = function (date, items) {
  var cur = Rec.setting(APP.id, TRAIN.planKey());
  var ex = cur && cur.date === date ? cur.ex || {} : {}, any = false;
  items.forEach(function (px) {
    if (!px || !px.plan) return;
    ex[px.ex] = TRAIN.planText(px.plan, (px.sets || [])[0]);
    any = true;
  });
  if (any) Rec.setting(APP.id, TRAIN.planKey(), { date: date, ex: ex });
};
TRAIN.planFor = function (date, exId) {
  var cur = Rec.setting(APP.id, TRAIN.planKey());
  return cur && cur.date === date && cur.ex ? cur.ex[exId] || '' : '';
};
/* ── a coach's supersets (1.0.118) ──
   FORGE sends a letter on each exercise it supersets (`ss`), and logging any
   of the day makes TRAIN's own superset of them, once. The row carries every
   member and `liveGroups` shows the ones in the day, so logging them one at a
   time works too. Its key is the routine day's, so one the client splits
   leaves a tombstone and is never made again that day, and a lift already in
   a superset of theirs is left where it is. Rest waits for the full round. */
TRAIN.planSupersets = function (date, dayKey) {
  var by = {};
  TRAIN.exercisesOf(dayKey).forEach(function (it) {
    if (!it.x.ss || !it.x.ex) return;
    var g = by[it.x.ss] || (by[it.x.ss] = []);
    if (g.indexOf(it.x.ex) < 0) g.push(it.x.ex);
  });
  Object.keys(by).sort().forEach(function (l) {
    var key = 'ss-' + dayKey + '-' + l, gs = TRAIN.groupsOn(date);
    if (by[l].length < 2 || Rec.has('sgroup', date, key) || Rec.tombstone('sgroup', date, key)) return;
    if (gs.some(function (x) { return (x.g.ex || []).some(function (id) { return by[l].indexOf(id) > -1; }); })) return;
    Rec.set('sgroup', date, key, { name: 'Superset ' + (gs.length + 1), slot: gs.length % TRAIN.SLOTS, ex: by[l], jump: 1, resthold: 1 });
  });
};
/* A1, A2 for a routine day's exercises that are supersets, by row key */
TRAIN.ssLabels = function (items) {
  var by = {}, out = {};
  items.forEach(function (it) { if (it.x.ss) (by[it.x.ss] || (by[it.x.ss] = [])).push(it.key); });
  Object.keys(by).forEach(function (l) { if (by[l].length > 1) by[l].forEach(function (k, i) { out[k] = l + (i + 1); }); });
  return out;
};

/* ═════════════════ SUPERSETS ═════════════════ */
TRAIN.groupsOn = function (date) {
  var all = Rec.all('sgroup', { date: date });
  return all.map(function (r) { return { key: r.key, g: r.payload }; });
};
/* The ones that are still supersets: two or more of their lifts in the day.
   Removing a lift from the day leaves its id in the row, and SAVE then jumped
   to a lift that was not there (1.0.110). `live` is the members left. */
TRAIN.liveGroups = function (date) {
  var here = {};
  TRAIN.setsOn(date).forEach(function (s) { here[s.ex] = 1; });
  return TRAIN.groupsOn(date).map(function (x) {
    x.live = (x.g.ex || []).filter(function (id) { return here[id]; });
    return x;
  }).filter(function (x) { return x.live.length > 1; });
};

/* ═════════════════ PLATE CALCULATOR ═════════════════
   Which plates go on each side to make a number. Greedy from the heaviest
   down, which is what anyone does at the rack. */
TRAIN.plateSolve = function (targetKg, barKg, barUnit, unit) {
  var perSide = (targetKg - barKg) / 2;
  if (perSide <= 0) return { ok: Math.abs(perSide) < 0.01, used: [], left: perSide, perSide: perSide };
  var enabled = TRAIN.gymPlates().filter(function (p) { return p.on !== 0; });
  var greedy = function (plates) {
    var used = [], rem = perSide;
    plates.slice().sort(function (a, b) { return b.kg - a.kg; }).forEach(function (p) {
      var cap = p.n ? Math.floor(p.n / 2) : 20;
      var n = Math.min(cap, Math.floor((rem + 1e-6) / p.kg));
      if (n > 0) { used.push({ kg: p.kg, w: p.w, u: p.u, n: n }); rem -= n * p.kg; }
    });
    return { ok: Math.abs(rem) < 0.01, used: used, left: rem };
  };
  /* A gym with both kilogram and pound plates switched on made 100 kg out of
     a 45 lb, a 35 lb and change, 0.08 kg short, when 20 + 20 kg is exact. So
     the bar's own unit is tried alone first, then the unit on screen, then
     everything together, and the first exact answer wins. */
  var tries = [];
  [barUnit, unit || TRAIN.unit()].forEach(function (u) { if (u && tries.indexOf(u) < 0) tries.push(u); });
  var sets = tries.map(function (u) { return enabled.filter(function (p) { return p.u === u; }); }).concat([enabled]);
  var best = null;
  sets.forEach(function (set) {
    if (!set.length || (best && best.ok)) return;
    var r = greedy(set);
    if (!best || r.ok || Math.abs(r.left) < Math.abs(best.left)) best = r;
  });
  best = best || { ok: false, used: [], left: perSide };
  best.perSide = perSide;
  return best;
};

/* ── is this lift loaded on a barbell ──
   Tom, 2026-09-25, yes to plates each side on TRACK. Only a lift that takes
   plates on both ends of a bar gets the line, so it is read off the name:
   "barbell" or "BB" in it, or the bare name of a barbell lift (his "Press"
   is the overhead press). Never a dumbbell, machine, Smith, cable, EZ bar,
   trap bar, lever or a machine's brand. `exercise.bar`, set in Edit
   Exercise, beats the name either way. */
TRAIN.BAR_NOT = /dumbbell|\bdb\b|machine|smith|cable|\bez\b|kettlebell|\bkb\b|lever|trap ?bar|landmine|t[- ]?bar\b|band|rope|pull ?down|push ?down|plate loaded|hammer strength|life fitness|precor|nautilus|technogym|lgndry|ksyn|iron tech|body ?strong|\bmtg\b|century|padel|assisted/i;
TRAIN.BAR_LIFTS = ['deadlift', 'sumo deadlift', 'romanian deadlift', 'stiff legged deadlift',
  'stiff leg deadlift', 'rdl', 'sldl', 'deadlift row', 'rack pull', 'good morning', 'press',
  'overhead press', 'military press', 'push press', 'behind the neck press', 'pendlay row',
  'bent over row', 'wide bent over row', 'jm press', 'squat', 'squats', 'back squat',
  'front squat', 'box squat', 'zercher squat', 'bench press', 'flat bench press',
  'incline bench press', 'decline bench press', 'close grip bench press', 'floor press',
  'power clean', 'clean', 'hang clean', 'snatch', 'clean and jerk'];
TRAIN.isBarbell = function (ex) {
  if (!ex) return false;
  if (ex.bar === 1 || ex.bar === 0) return !!ex.bar;
  var nm = String(ex.name || '');
  if (TRAIN.BAR_NOT.test(nm)) return false;
  if (/barbell|\bbb\b/i.test(nm)) return true;
  return TRAIN.BAR_LIFTS.indexOf(words(nm).join(' ')) >= 0;
};
/* The bar in the unit on screen, or the gym's first. */
TRAIN.barKg = function (unit) {
  var bars = TRAIN.gymBars();
  unit = unit || TRAIN.unit();
  var bar = bars.filter(function (b) { return b.u === unit; })[0] || bars[0];
  return { kg: bar.u === 'lb' ? bar.w / LB_PER_KG : bar.w, u: bar.u };
};
/* What goes on each side, as the WEIGHT label says it: "20×2 · 5 each side".
   Heaviest first, the order they go on. A plate in the other unit says its
   unit; a total the plates cannot make says ~ (the display font has no
   ≈, and the fallback glyph made the line taller). Nothing for no weight
   or less than the bar. */
TRAIN.platesText = function (kg, unit) {
  if (!(kg > 0)) return '';
  unit = unit || TRAIN.unit();
  var bar = TRAIN.barKg(unit), sol = TRAIN.plateSolve(kg, bar.kg, bar.u, unit);
  if (sol.perSide < -0.01) return '';
  if (!sol.used.length) return sol.ok ? 'bar only' : '';
  return (sol.ok ? '' : '~ ') + sol.used.map(function (p) {
    var n = p.w != null ? p.w : Math.round(TRAIN.toUnit(p.kg, unit) * 100) / 100;
    return n + (p.u && p.u !== unit ? p.u : '') + (p.n > 1 ? '×' + p.n : '');
  }).join(' · ') + ' each side';
};

/* ═══════════════════ PARITY ═══════════════════ */

function copyObj(o) { return o == null ? o : JSON.parse(JSON.stringify(o)); }
function fmt1(v) { return (Math.round(v * 10) / 10).toFixed(1); }

/* ═══════════════ CHANGING A ROW WITHOUT LOSING WHAT YOU DID NOT TOUCH ═══════════════
   Rec.set replaces the whole payload. A writer that rebuilds a row from its
   own list of fields drops every field it does not know about, with nothing
   said — commentWorkout wrote {start, end, note} and so wiped the `from` that
   makes a copied day compare itself. Every edit reads the row, changes its
   own fields, and writes the rest back as it found them. `undefined` clears. */
TRAIN.patchRow = function (type, date, key, changes) {
  var cur = Rec.get(type, date, key) || {};
  var next = {}, k;
  for (k in cur) next[k] = cur[k];
  for (k in changes) {
    if (changes[k] === undefined) delete next[k]; else next[k] = changes[k];
  }
  Rec.set(type, date, key, next);
  return next;
};
TRAIN.patchSession = function (date, changes, sn) { return TRAIN.patchRow('session', date, TRAIN.snKey(sn), changes); };
TRAIN.patchExercise = function (id, changes) { return TRAIN.patchRow('exercise', null, id, changes); };

/* ═══════════════ EXERCISE TYPES ═══════════════
   FitNotes has six: weight and reps, distance and time, weight and distance,
   weight and time, reps and distance, reps and time. A type is stored as the
   two fields it logs.

   Older rows carry what came before this: 0 and 2 from the seeded list, 1 for
   cardio, 'weight_reps' and 'distance_time' from the importer, and null for
   the four FitNotes types whose numbers could not be pinned down from his
   file. Those last ones are read off what was actually logged against them,
   which is the only evidence there is. */
/* Time only (`t`, 1.0.81), Tom 2026-10-28: planks, holds, hangs, wall sits,
   mobility and cardio minutes. The one kind with a single field, so every
   reader of `fieldsOf` copes with `f[1]` missing. */
var KIND_FIELDS = { wr: ['w', 'r'], dt: ['d', 't'], wd: ['w', 'd'], wt: ['w', 't'], rd: ['r', 'd'], rt: ['r', 't'], t: ['t'] };
var KIND_NAMES = { wr: 'Weight and reps', dt: 'Distance and time', wd: 'Weight and distance',
                   wt: 'Weight and time', rd: 'Reps and distance', rt: 'Reps and time', t: 'Time' };

TRAIN.kindOf = function (exOrId) {
  var id = typeof exOrId === 'string' ? exOrId : null;
  var ex = id ? TRAIN.exercises()[id] : exOrId;
  var k = ex && ex.kind;
  if (KIND_FIELDS[k]) return k;
  if (k === 1 || k === 'distance_time') return 'dt';
  if (k === 0 || k === 2 || k === 'weight_reps') return 'wr';
  if (!id) return 'wr';
  var f = { w: 0, r: 0, d: 0, t: 0 };
  TRAIN.historyOf(id).forEach(function (s) {
    if (s.kg) f.w++; if (s.r) f.r++; if (s.dist) f.d++; if (s.dur) f.t++;
  });
  var used = ['w', 'r', 'd', 't'].filter(function (x) { return f[x]; })
    .sort(function (a, b) { return f[b] - f[a]; }).slice(0, 2);
  if (used.length === 2) {
    var code = ['w', 'r', 'd', 't'].filter(function (x) { return used.indexOf(x) > -1; }).join('');
    if (KIND_FIELDS[code]) return code;
  }
  if (used.length === 1) return { w: 'wr', r: 'wr', d: 'dt', t: 'wt' }[used[0]];
  return 'wr';
};
TRAIN.fieldsOf = function (exOrId) { return KIND_FIELDS[TRAIN.kindOf(exOrId)]; };

/* Distance is stored in kilometres and shown in the unit chosen. */
var KM_PER_MI = 1.609344;
TRAIN.distUnit = function () { return Rec.setting(APP.id, 'distUnit') || 'km'; };
TRAIN.showDist = function (km) {
  var v = TRAIN.distUnit() === 'mi' ? km / KM_PER_MI : km;
  return (Math.round(v * 100) / 100).toFixed(2);
};
TRAIN.toKm = function (v) { return TRAIN.distUnit() === 'mi' ? v * KM_PER_MI : v; };

/* "1:30" is ninety seconds, "1:02:00" is an hour and two minutes, and a bare
   number is seconds. */
TRAIN.parseTime = function (txt) {
  var t = String(txt == null ? '' : txt).trim();
  if (!t) return NaN;
  var parts = t.split(':');
  var total = 0;
  for (var i = 0; i < parts.length; i++) {
    var n = parseFloat(parts[i]);
    if (isNaN(n)) return NaN;
    total = total * 60 + n;
  }
  return Math.round(total);
};

/* ═══════════════ ORDER ═══════════════ */

/* When a set was made, as far as its key can say. FitNotes ids count up in
   the order sets were entered, and TRAIN's own keys lead with the clock, so
   the earliest set of each exercise says where that exercise sat in the day. */
TRAIN.setStamp = function (s) {
  var k = String(s.key || '');
  if (/^fn\d+$/.test(k)) return +k.slice(2);
  if (/^(csv|nt)-/.test(k)) return 1e14 + (+k.split('-').pop() || 0);
  var m = k.match(/^[^-]+-([0-9a-z]+)-/);
  if (m) { var n = parseInt(m[1], 36); if (isFinite(n)) return n; }
  return 1e15 + (s.ord || 0);
};

/* Swap one exercise with its neighbour in a day. The order lives on the day's
   own session row, so it is one fact on one row. */
TRAIN.moveInDay = function (date, exId, dir, sn) {
  sn = TRAIN.twoSess(date) ? (sn || 1) : 0;
  var ids = TRAIN.dayGroups(date, sn).map(function (g) { return g.ex; });
  var i = ids.indexOf(exId), j = i + dir;
  if (i < 0 || j < 0 || j >= ids.length) return false;
  ids[i] = ids[j]; ids[j] = exId;
  TRAIN.patchSession(date, { order: ids }, sn);
  return true;
};

/* Swap a keyed row with its neighbour, then write every `ord` in the list so
   the order is whole again even if it was never set. */
TRAIN.moveOrd = function (type, date, keys, key, dir) {
  var i = keys.indexOf(key), j = i + dir;
  if (i < 0 || j < 0 || j >= keys.length) return false;
  var list = keys.slice();
  list[i] = list[j]; list[j] = key;
  list.forEach(function (k, n) {
    var cur = Rec.get(type, date, k);
    if (cur && cur.ord !== n) TRAIN.patchRow(type, date, k, { ord: n });
  });
  return true;
};

/* ═══════════════════ EXERCISES ═══════════════════ */

/* Two names for one movement become one. Tom, 2026-09-25: "merge leg curl
   and seated leg curl". Every set, routine entry, goal, superset and day
   order that pointed at `fromId` points at `toId`, then `fromId` is deleted.
   The kept one keeps its own name, group, type, unit and step; a favourite,
   a note or setup fields it lacks come across. One undo puts every row back
   exactly as it was. */
TRAIN.mergeExercise = function (fromId, toId, mark) {
  var exs = TRAIN.exercises(), from = exs[fromId], to = exs[toId];
  if (!from || !to || fromId === toId) return null;
  var was = [], sets = 0, days = {};
  var move = function (type, date, key, changes) {
    was.push({ type: type, date: date, key: key, p: copyObj(Rec.get(type, date, key)) });
    Rec.patch(type, date, key, changes);
  };
  var swap = function (list) {
    var seen = {}, out = [];
    list.forEach(function (e) { var id = e === fromId ? toId : e; if (!seen[id]) { seen[id] = 1; out.push(id); } });
    return out;
  };
  Rec.all('set').forEach(function (r) {
    if (!r.payload || r.payload.ex !== fromId) return;
    /* `mark` (1.0.115): the moved sets keep saying what the old name said,
       {field id: 'Seated'}; and a version the old lift only implied is
       written down, since its default does not come across */
    var ch = { ex: toId }, own = r.payload.su || {}, add = {};
    (from.setup || []).forEach(function (f) { if (f.def && !own[f.id]) add[f.id] = f.def; });
    Object.keys(mark || {}).forEach(function (k) { add[k] = mark[k]; });
    if (Object.keys(add).length) ch.su = Object.assign(add, own);
    move('set', r.date, r.key, ch); sets++; days[r.date] = 1;
  });
  Rec.all('progex').forEach(function (r) {
    if (r.payload && r.payload.ex === fromId) move('progex', r.date, r.key, { ex: toId });
  });
  Rec.all('goal').forEach(function (r) {
    var g = r.payload || {};
    if (g.ex !== fromId) return;
    var ch = { ex: toId };
    if (g.title === from.name) ch.title = to.name;
    move('goal', r.date, r.key, ch);
  });
  Rec.all('sgroup').forEach(function (r) {
    var ex = r.payload && r.payload.ex;
    if (Array.isArray(ex) && ex.indexOf(fromId) > -1) move('sgroup', r.date, r.key, { ex: swap(ex) });
  });
  Rec.all('session').forEach(function (r) {
    var o = r.payload && r.payload.order;
    if (Array.isArray(o) && o.indexOf(fromId) > -1) move('session', r.date, r.key, { order: swap(o) });
  });
  var carry = {};
  if (from.fav && !to.fav) carry.fav = from.fav;
  if (from.note && !to.note) carry.note = from.note;
  var su = (to.setup || []).slice(), have = {};
  su.forEach(function (f) { have[f.id] = 1; });
  (from.setup || []).concat(Object.keys(mark || {}).map(TRAIN.verField)).forEach(function (f) {
    if (!f || have[f.id]) return;
    have[f.id] = 1;
    f = copyObj(f); delete f.def;      /* said about the old lift, not this one */
    su.push(f); carry.setup = su;
  });
  if (Object.keys(carry).length) move('exercise', null, toId, carry);
  var gone = copyObj(Rec.get('exercise', null, fromId));
  Rec.del('exercise', null, fromId);
  TRAIN._exC = null;
  TRAIN.reindex();
  TRAIN.recomputePRs([toId]);
  return {
    sets: sets,
    undo: function () {
      Rec.set('exercise', null, fromId, gone);
      was.forEach(function (w) { if (w.p) Rec.set(w.type, w.date, w.key, w.p); });
      TRAIN._exC = null;
      TRAIN.reindex();
      TRAIN.recomputePRs([fromId, toId]);
    },
  };
};

/* ═══════════════ CATEGORIES ═══════════════ */

TRAIN.catsSorted = function () {
  var cats = TRAIN.cats(), custom = Rec.setting(APP.id, 'catSort') === 'custom';
  return Object.keys(cats).sort(function (a, b) {
    if (custom) return (cats[a].ord || 0) - (cats[b].ord || 0) || cats[a].name.localeCompare(cats[b].name);
    return cats[a].name.localeCompare(cats[b].name);
  });
};
/* Reordering a list that was alphabetical makes it a custom list from then on. */
TRAIN.moveCat = function (id, dir) {
  var keys = TRAIN.catsSorted();
  if (Rec.setting(APP.id, 'catSort') !== 'custom') Rec.setting(APP.id, 'catSort', 'custom');
  return TRAIN.moveOrd('excat', null, keys, id, dir);
};

/* ═══════════════ TIDY MOVEMENTS ═══════════════
   Tom, 2026-10-28, on the mockup: "Build. Include ALL the things we might
   want to clean and tidy up." Four years of imports leave a list with
   movements in no group, two spellings of one lift, notes typed where a
   name goes and types read off the logs. This walks it one movement at a
   time, needs-you first: the group (with the finer groups a log may not
   have yet offered as + chips, made only when picked), the names that may
   be the same movement, the type, and CHECKED, NEXT, which stamps `tidy`
   on the row. Nothing moves until he presses something, and every merge,
   delete and "not a movement" has an UNDO.

   Generic on purpose: clients get this app, so nothing here knows Tom's
   names. Rules read the name; a brand machine is never offered as the same
   as another brand or as an unbranded one, since a kilo on one is not a
   kilo on another. */
TRAIN.TIDY_PLUS = ['Front Delts', 'Side Delts', 'Rear Delts', 'Quads', 'Hamstrings', 'Glutes', 'Calves',
  'P/Rehab', 'Cardio', 'Traps', 'Lower Back', 'Neck', 'Mobility', 'Plyo'];
/* every muscle on the master list may be offered too (2026-11-16) */
if (window.Muscles) (Muscles.GROUP_LIST || Muscles.LIST).forEach(function (m) { if (TRAIN.TIDY_PLUS.indexOf(m) < 0) TRAIN.TIDY_PLUS.push(m); });
/* other names a group goes by, as `catWord` reads them */
TRAIN.TIDY_ALSO = { 'P/Rehab': ['prehab', 'rehab'], Core: ['core', 'ab', 'abdominal'], Calves: ['calf'],
  Hamstrings: ['hamstring', 'ham'], Quads: ['quadricep'], Traps: ['trapezius'], Plyo: ['plyometric'],
  'Front Delts': ['frontshoulder'], 'Rear Delts': ['rearshoulder'],
  'Side Delts': ['lateraldelt', 'sideshoulder'] };
/* a group too wide to say much: its movements are asked about */
TRAIN.TIDY_COARSE = ['shoulder', 'leg', 'arm', 'other', 'misc', 'general', 'uncategorized', 'uncategorised'];
/* Specific before general: a hip thrust on a leg curl machine is glutes, a
   rear lateral raise is rear delts, an upright row to press is side delts.
   What none of these catch falls to `noteCat`. */
TRAIN.TIDY_RULES = [
  ['P/Rehab', /\b(external|internal) rotat|rotator cuff/],
  ['Calves', /\bcalf|calves/],
  ['Glutes', /hip thrust|glute(?![- ]?ham)|abduct|adduct|\bbridge/],
  ['Hamstrings', /\bsldl?s?\b|stiff[- ]?leg|romanian|\brdls?\b|leg curl|hamstring|good ?morning|nordic|glute[- ]?ham|sumo dead/],
  ['Lower Back', /hyper ?extension|back extension|superman/],
  ['Quads', /squat|leg press|leg ext|lunge|step[- ]?ups?\b|wall sit|pendulum|sissy/],
  ['Cardio', /\b(run|running|jog|jogging|treadmill|bike|biking|cycling|elliptical|stairs?|stairmaster|swim|swimming|rower|rowing machine|row machine|jump rope|sprints?|walk|walking|cardio)\b/],
  ['Plyo', /plyo|\bbounds?\b|box jump|\bjumps?\b|\bthrows?\b|ball slam|\bhops?\b/],
  ['Traps', /shrug|kelso/],
  ['Neck', /^(?!.*behind the neck).*\bneck\b/],
  ['Mobility', /mobility|stretch|\bcars\b|foam roll/],
  ['Forearms', /reverse\b.*\bcurl|wrist|forearm/],
  ['Rear Delts', /\brear\b|face ?pull|pull ?aparts?|reverse (pec |cable |machine )?fl(y|ye|yes|ies)\b/],
  ['Side Delts', /lateral raise|\blat raise|side raise|upright row|\blaterals?\b/],
  ['Front Delts', /front (dumbbell |db |plate |cable |rope |barbell )?raise|landmine press|arnold|^(?!.*(bench|chest|leg|\bjm\b|french|floor|incline|decline|tricep|pallof|close[- ]?grip|\bdips?\b|calf|svend|\bpec)).*\bpress\b/],
];
TRAIN.tidyCatKey = function (nm) {
  var cats = TRAIN.cats(), ks = Object.keys(cats), want = [TRAIN.catWord(nm)].concat(TRAIN.TIDY_ALSO[nm] || []);
  for (var i = 0; i < want.length; i++) {
    for (var j = 0; j < ks.length; j++) if (TRAIN.catWord(cats[ks[j]].name) === want[i]) return ks[j];
  }
  return null;
};
/* The group a name reads as: `{name, key}`, key null when it is a + group
   this log does not have yet. Null when it reads as nothing, or as a group
   the log lacks and is not offered (Chest, Core). */
TRAIN.tidySuggest = function (name) {
  /* The suite's master list first (2026-11-16), so Tidy suggests the same
     group the sort sheet moves to; its own rules only for what the list
     does not know. */
  var mm = window.Muscles ? Muscles.of(name) : null;
  if (mm && mm.group) {
    var gk = mm.group === 'Prehab' ? (TRAIN.catByWord('Prehab') || TRAIN.catByWord('P/Rehab')) : TRAIN.catByWord(mm.group);
    return { name: mm.group === 'Prehab' ? 'P/Rehab' : mm.group, key: gk || null };
  }
  var s = fold(name), g = null;
  for (var i = 0; i < TRAIN.TIDY_RULES.length; i++) if (TRAIN.TIDY_RULES[i][1].test(s)) { g = TRAIN.TIDY_RULES[i][0]; break; }
  if (!g) g = TRAIN.noteCat(s);
  if (!g) return null;
  var key = TRAIN.tidyCatKey(g);
  if (!key && TRAIN.TIDY_PLUS.indexOf(g) < 0) return null;
  return { name: g, key: key };
};
/* a dip or a close grip press is chest or triceps, and either is right */
TRAIN.tidyFits = function (name, cat) {
  var s = fold(name), w = TRAIN.catWord(cat && cat.name);
  if (/\bdips?\b|close[- ]?grip/.test(s) && (w === 'chest' || w === 'tricep')) return true;
  if (/front|side|rear|delt/.test(w) && /shoulder/.test(TRAIN.catWord((TRAIN.tidySuggest(name) || {}).name))) return true;
  return false;
};
/* A name that reads like something typed in the wrong box: a number with a
   colon, slash or equals sign, one generic word, or no movement word at all. */
var TIDY_MOVE = /press|curl|\brows?\b|raise|\bfl(y|ye|yes|ies)\b|pull|push|squat|lunge|\bdips?\b|extension|deadlift|thrust|crunch|plank|bench|machine|cable|dumbbell|barbell|kettlebell|\bbands?\b|carry|\bwalk|\bholds?\b|\bhangs?\b|swing|clean|snatch|\bjerk|chin|pulldown|pushdown|kickback|shrug|\bsteps?\b|jump|sit ?ups?|rotation|abduct|adduct|bridge|vacuum|twist|rollout|wheel|sled|prowler|climb|skull|pullover|\blift|\bdrag|\bfly/;
TRAIN.tidyNoteLike = function (name) {
  var s = fold(name).replace(/\s+/g, ' ').trim();
  if (!s) return true;
  if (/\d\s*[:\/]\s*\d|=/.test(s)) return true;
  if (/^(db|bb|kb|ez|flat|incline|decline|flies|flys|flyes|fly|cable|machine|bands?|iso|super ?set|sets?)$/.test(s)) return true;
  if (TIDY_MOVE.test(s) || TRAIN.noteCat(s)) return false;
  for (var i = 0; i < TRAIN.TIDY_RULES.length; i++) if (TRAIN.TIDY_RULES[i][1].test(s)) return false;
  return true;
};
/* the type a name says, where it says one */
TRAIN.tidyKind = function (name) {
  var s = fold(name);
  if (/plank|wall sit|\bholds?\b|dead ?hangs?|^hangs?\b|bar hang|\bl[- ]?sit|hollow|isometric|stretch|mobility/.test(s)) return 't';
  if ((TRAIN.tidySuggest(name) || {}).name === 'Cardio') return 'dt';
  return null;
};
/* a kind that says what it is, whatever spelling it was stored in */
TRAIN.tidyKindKnown = function (k) {
  return !!KIND_FIELDS[k] || k === 0 || k === 1 || k === 2 || k === 'weight_reps' || k === 'distance_time';
};

/* ── same movement? ──
   Both names as words, with the usual shorthands spelled out (DB, BB, SLDL,
   RDL, neutral for parallel, a plural s), the brand taken off once both
   carry the same one. A word like rear, front, incline or reverse on one
   side only means a different movement, and so does a different piece of
   kit (dumbbell against barbell); words like seated or cable alone never
   make two names the same. */
var TIDY_BRAND = /\b(lgndry|precor|hammer ?strength|life ?fitness|ksyn|technogym|mtg|iron ?tech|nautilus|body ?strong|padel ?club)\b/;
var TIDY_BRAND_G = new RegExp(TIDY_BRAND.source, 'g');
var TIDY_SAME = [
  [/\bdb\b/g, 'dumbbell'], [/\bbb\b/g, 'barbell'], [/\bkb\b/g, 'kettlebell'],
  [/\bstiff legg?(ed)? deadlifts?\b|\bstiff legg?(ed)?\b|\bstiffleg\b|\bsldls?\b|\bslds?\b/g, 'sldl'],
  [/\bromanian deadlifts?\b|\brdls?\b/g, 'rdl'],
  [/\bneutral\b/g, 'parallel'],
  [/\bchinups?\b/g, 'chin up'], [/\bpullups?\b/g, 'pull up'], [/\bpushups?\b/g, 'push up'],
  [/\bstepups?\b/g, 'step up'], [/\bsitups?\b/g, 'sit up'],
  [/\bfl(y|ye|yes|ies)\b/g, 'fly'], [/\b(\d+)s\b/g, '$1'], [/\brotators?\b|\brotations?\b/g, 'rotation'],
];
var TIDY_HARD = ['rear', 'front', 'incline', 'decline', 'reverse', 'internal', 'external', 'close', 'wide',
  'narrow', 'calf', 'hip', 'high', 'sumo', 'assisted', 'weighted'];
var TIDY_KIT = ['dumbbell', 'barbell', 'cable', 'smith', 'kettlebell', 'band', 'machine', 'landmine', 'ring', 'ez'];
var TIDY_MOD = {};
['seated', 'standing', 'lying', 'incline', 'decline', 'flat', 'cable', 'machine', 'dumbbell', 'barbell', 'kettlebell',
  'smith', 'lever', 'band', 'single', 'one', 'two', 'arm', 'leg', 'grip', 'bar', 'wide', 'narrow', 'close', 'parallel',
  'high', 'low', 'assisted', 'weighted', 'bodyweight', 'ez', 'straight', 'with', 'and', 'the', 'on', 'to', 'of', 'a']
  .forEach(function (w) { TIDY_MOD[w] = 1; });
TRAIN.tidyBrand = function (name) {
  var m = words(name).join(' ').match(TIDY_BRAND);
  return m ? m[1].replace(/ /g, '') : '';
};
TRAIN.tidyWords = function (name) {
  var t = words(name).join(' ').replace(TIDY_BRAND_G, ' ');
  TIDY_SAME.forEach(function (r) { t = t.replace(r[0], r[1]); });
  var seen = {}, out = [];
  t.split(' ').forEach(function (w) {
    if (!w) return;
    if (w.length > 3 && /s$/.test(w) && !/ss$/.test(w)) w = w.slice(0, -1);
    if (!seen[w]) { seen[w] = 1; out.push(w); }
  });
  return out;
};
TRAIN.tidyScore = function (a, b) {
  if (!a.length || !b.length) return a.length || b.length ? 0.6 : 1;   /* a brand and nothing else */
  for (var i = 0; i < TIDY_HARD.length; i++) if ((a.indexOf(TIDY_HARD[i]) < 0) !== (b.indexOf(TIDY_HARD[i]) < 0)) return 0;
  var ka = a.filter(function (w) { return TIDY_KIT.indexOf(w) > -1; }), kb = b.filter(function (w) { return TIDY_KIT.indexOf(w) > -1; });
  if (ka.length && kb.length && !ka.some(function (w) { return kb.indexOf(w) > -1; })) return 0;
  var inter = a.filter(function (w) { return b.indexOf(w) > -1; });
  if (!inter.some(function (w) { return !TIDY_MOD[w]; })) return 0;
  /* one name inside the other counts a quarter more; two names merely
     sharing a word like curl count for nothing under 0.6 */
  var sc = inter.length / Math.max(a.length, b.length);
  if (inter.length === Math.min(a.length, b.length)) sc += 0.25;
  else if (sc < 0.6) sc = 0;
  return sc;
};
TRAIN.tidyN = function (id) { return TRAIN.historyOf(id).filter(TRAIN.counts).length; };
TRAIN.tidySame = function (id) {
  var exs = TRAIN.exercises(), me = exs[id];
  if (!me) return [];
  var bm = TRAIN.tidyBrand(me.name), wm = TRAIN.tidyWords(me.name), out = [];
  Object.keys(exs).forEach(function (k) {
    if (k === id || TRAIN.tidyBrand(exs[k].name) !== bm) return;
    var sc = TRAIN.tidyScore(wm, TRAIN.tidyWords(exs[k].name));
    if (sc >= 0.5) out.push({ id: k, sc: sc, n: TRAIN.tidyN(k) });
  });
  return out.sort(function (a, b) {
    return b.sc - a.sc || b.n - a.n || String(exs[a.id].name).localeCompare(exs[b.id].name);
  }).slice(0, 5);
};

/* ── the queue ──
   No group first, then names that read like a note, then movements in a
   group too wide to say much or one the name says is wrong, then the rest
   by group. A checked one is settled: it leaves the first three unless it
   has lost its group. */
TRAIN.TIDY_SEC = { 1: 'No group', 2: 'Reads like a note', 3: 'Check the group' };
TRAIN.tidyQueue = function () {
  var exs = TRAIN.exercises(), cats = TRAIN.cats(), out = [];
  Object.keys(exs).forEach(function (id) {
    var e = exs[id], c = cats[e.cat] || null, sug = TRAIN.tidySuggest(e.name), rank = 4, why = '';
    var coarse = c && TRAIN.TIDY_COARSE.indexOf(TRAIN.catWord(c.name)) > -1;
    if (!c) { rank = 1; why = e.cat ? 'Its group no longer exists' : 'In no group'; }
    else if (!e.tidy && TRAIN.tidyNoteLike(e.name)) { rank = 2; why = 'Reads like a note'; }
    else if (!e.tidy && coarse) { rank = 3; why = 'In ' + c.name; }
    else if (!e.tidy && sug && sug.key !== e.cat && !TRAIN.tidyFits(e.name, c)) { rank = 3; why = 'Name fits ' + sug.name; }
    out.push({ id: id, e: e, c: c, sug: sug, rank: rank, why: why, done: !!e.tidy, n: TRAIN.tidyN(id),
      sec: rank < 4 ? TRAIN.TIDY_SEC[rank] : c.name });
  });
  return out.sort(function (a, b) {
    return a.rank - b.rank || (a.rank < 4 ? 0 : a.sec.localeCompare(b.sec)) ||
      String(a.c ? a.c.name : '').localeCompare(b.c ? b.c.name : '') || String(a.e.name).localeCompare(b.e.name);
  });
};

/* Sets pointing at a movement that no longer exists. A starter's id says
   its name (`seed-dumbbell-curl`), so the movement of that name is offered. */
TRAIN.tidyLost = function () {
  var exs = TRAIN.exercises(), out = [];
  Object.keys(TRAIN.idx.byEx).forEach(function (k) {
    if (exs[k]) return;
    var sets = TRAIN.idx.byEx[k];
    if (!sets.length) return;
    var bare = /^(undefined|null|)$/.test(k), seed = /^seed-/.test(k);
    var nm = seed ? k.slice(5).replace(/-/g, ' ') : '', match = null;
    if (nm) {
      var best = -1;
      Object.keys(exs).forEach(function (id) {
        var sc = TRAIN.nameMatch(exs[id].name, nm);
        if (sc >= 90 && sc > best) { best = sc; match = id; }
      });
    }
    out.push({ ex: k, sets: sets.slice(), n: sets.length, match: match,
      label: bare ? 'no movement' : seed ? nm.charAt(0).toUpperCase() + nm.slice(1) + ', deleted' : 'a deleted movement' });
  });
  return out.sort(function (a, b) { return b.n - a.n; });
};

/* A + group picked: made in a colour no group is using, its standard one if free. */
TRAIN.tidyMakeCat = function (nm) {
  var have = TRAIN.tidyCatKey(nm);
  if (have) return have;
  var cats = TRAIN.cats(), used = {}, ord = 0, slot = null, pref = TRAIN.CAT_SLOT[nm];
  Object.keys(cats).forEach(function (k) {
    used[(cats[k].slot | 0) % TRAIN.SLOTS] = 1;
    if ((cats[k].ord | 0) > ord) ord = cats[k].ord | 0;
  });
  if (pref != null && !used[pref]) slot = pref;
  for (var s = 0; slot == null && s < TRAIN.SLOTS; s++) if (!used[s]) slot = s;
  if (slot == null) slot = pref != null ? pref : (ord + 1) % TRAIN.SLOTS;
  var id = TRAIN.catId(nm) || TRAIN.newId();
  Rec.set('excat', null, id, { name: nm, slot: slot, ord: ord + 1 });
  TRAIN._catC = null;
  return id;
};
/* the next one still to check after `at` in an order, round the end, then any */
function tidyAfter(order, at) {
  var exs = TRAIN.exercises(), i;
  for (i = at + 1; i < order.length; i++) if (exs[order[i]] && !exs[order[i]].tidy) return order[i];
  for (i = 0; i < at && i < order.length; i++) if (exs[order[i]] && !exs[order[i]].tidy) return order[i];
  for (i = at + 1; i < order.length; i++) if (exs[order[i]]) return order[i];
  for (i = 0; i < order.length; i++) if (exs[order[i]]) return order[i];
  return null;
}
/* Not a movement: each day's sets become one line of that day's session
   comment, its name then each set and its comment, and the movement goes. */
TRAIN.tidyNoteLine = function (id, ex, sets) {
  var f = TRAIN.fieldsOf(id);
  var parts = sets.map(function (s) {
    var nums = f.map(function (k) {
      if (k === 'w') return s.kg ? TRAIN.showWeight(s.kg, s.u, id) + ' ' + TRAIN.unitLabel(id) : '';
      if (k === 'r') return s.r ? TRAIN.showReps(s.r) + ' reps' : '';
      if (k === 'd') return s.dist ? TRAIN.showDist(s.dist) + ' ' + TRAIN.distUnit() : '';
      return s.dur ? fmtSecs(s.dur) : '';
    }).filter(Boolean).join(' x ');
    var note = String(s.note || '').trim();
    return nums + (note ? (nums ? ' (' + note + ')' : note) : '');
  }).filter(Boolean);
  return ex.name + (parts.length ? ': ' + parts.join(', ') : '');
};

/* ═══════════════════ ONE EXERCISE WITHIN A DAY ═══════════════════ */

/* Replace one exercise with another for a day: every set moves across, and
   the day's order and any superset follow it. Records are worked out again
   for both, because a set just changed which movement it belongs to. */
TRAIN.replaceInDay = function (date, fromId, toId) {
  if (!fromId || !toId || fromId === toId) return 0;
  var n = 0;
  TRAIN.setsOn(date).filter(function (s) { return s.ex === fromId; }).forEach(function (s) {
    TRAIN.patchRow('set', date, s.key, { ex: toId }); n++;
  });
  var sess = Rec.get('session', date, '');
  if (sess && sess.order) {
    TRAIN.patchSession(date, { order: sess.order.map(function (x) { return x === fromId ? toId : x; }) });
  }
  TRAIN.groupsOn(date).forEach(function (g) {
    if ((g.g.ex || []).indexOf(fromId) > -1) {
      TRAIN.patchRow('sgroup', date, g.key, { ex: g.g.ex.map(function (x) { return x === fromId ? toId : x; }) });
    }
  });
  TRAIN.reindex();
  TRAIN.recomputePRs([fromId, toId]);
  return n;
};

/* ═══════════════ RECORDS FOR ONE EXERCISE ═══════════════ */

TRAIN.repCounts = function () {
  var v = Rec.setting(APP.id, 'repCounts');
  return Array.isArray(v) && v.length ? v : [1, 2, 3, 4, 5, 6, 8, 10, 12];
};

/* The heaviest set at exactly this many reps, or the weight the best estimated
   one-rep max says you could move for this many. FitNotes shows the two as
   Actual and Estimated Personal Records. */
TRAIN.repMax = function (rec, reps, est) {
  if (!est) return rec.byReps[reps] ? rec.byReps[reps].kg : 0;
  var best = rec.max1rm ? TRAIN.e1rmS(rec.max1rm) : 0;
  if (!best || reps >= 37) return 0;
  var load = best * (37 - reps) / 36;
  /* an assisted lift's rep max is the help it would take: bodyweight less
     the load; none when no help would be needed */
  if (rec.max1rm && TRAIN.isAssisted(rec.max1rm.ex)) {
    var bw = TRAIN.bwOn(rec.max1rm.date || Day.today());
    return bw && bw - load > 0 ? bw - load : 0;
  }
  return load;
};

function distTimeRecords(exId) {
  var out = { dist: null, dur: null, pace: null };
  TRAIN.likeOf(exId).forEach(function (s) {
    if (s.warm) return;
    if (s.dist > 0 && (!out.dist || s.dist > out.dist.dist)) out.dist = s;
    if (s.dur > 0 && (!out.dur || s.dur > out.dur.dur)) out.dur = s;
    if (s.dist > 0 && s.dur > 0) {
      var p = s.dur / s.dist;
      if (!out.pace || p < out.pace.dur / out.pace.dist) out.pace = s;
    }
  });
  return out;
}

/* ═══════════════ COPY AND MOVE ═══════════════ */

/* Put the clock times of one day's ISO timestamp onto another day. */
function shiftIso(iso, toDate) {
  var d = new Date(iso);
  if (isNaN(d)) return iso;
  var t = new Date(toDate + 'T00:00:00');
  t.setHours(d.getHours(), d.getMinutes(), d.getSeconds(), d.getMilliseconds());
  return t.toISOString();
}

/* Copy one day onto another. The sets arrive unticked, because a copy is a
   plan and not a claim that it happened. A warmup stays a warmup. */
TRAIN.copyDay = function (from, to, opts) {
  opts = opts || {};
  if (!from || !to || from === to) return 0;
  var n = TRAIN.setsOn(to).length, made = 0;
  /* A day of two sessions copies as two; a day of one lands in whichever
     session is lit on the day it goes to. */
  var srcTwo = TRAIN.twoSess(from);
  TRAIN.dayGroups(from).forEach(function (g) {
    (opts.latest ? TRAIN.latestSetsOf(g.ex, to) : g.sets).forEach(function (s) {
      var p = {
        ex: s.ex, kg: s.kg || 0, r: s.r || 0, u: s.u, done: 0, plan: 1, pr: 0, prf: 0,
        dist: s.dist || 0, dur: s.dur || 0, note: opts.comments ? (s.note || '') : '',
        ord: ++n, warm: s.warm ? 1 : 0, su: s.su ? copyObj(s.su) : undefined,
      };
      if (srcTwo) { if (TRAIN.snOf(s) === 2) p.sn = 2; } else TRAIN.stampSn(p, to);
      Rec.set('set', to, TRAIN.newId(), p);
      made++;
    });
  });
  if (srcTwo) {
    var src2 = Rec.get('session', from, '2') || {}, ch2 = { from: from };
    if (src2.name && !(Rec.get('session', to, '2') || {}).name) ch2.name = TRAIN.seriesName(src2.name, to);
    if (opts.note && src2.note) ch2.note = src2.note;
    TRAIN.patchSession(to, ch2, 2);
  }
  if (opts.supersets) {
    TRAIN.groupsOn(from).forEach(function (g) { Rec.set('sgroup', to, TRAIN.newId(), copyObj(g.g)); });
  }
  var src = Rec.get('session', from, '') || {};
  var changes = { from: from };
  /* A copy is the same session again, so it carries the name, which is what
     it is compared by. A name already on the day stays. */
  if (src.name && !(Rec.get('session', to, '') || {}).name) changes.name = TRAIN.seriesName(src.name, to);
  if (opts.note && src.note) changes.note = src.note;
  if (opts.time && src.start) {
    changes.start = shiftIso(src.start, to);
    changes.end = src.end ? shiftIso(src.end, to) : null;
  }
  TRAIN.patchSession(to, changes);
  TRAIN.reindex();
  TRAIN.assertTick(to);
  return made;
};

/* A copied name gets its place in the series (Tom, 2026-11-30: "Always put
   a number in sequence for the copied movements"): Legs copied is Legs N,
   where N counts the days of that name in this training block up to and
   including this one, so a new block starts again at 1. With no block it
   counts every day of that name. nameKey drops the number when matching. */
TRAIN.seriesName = function (nm, date) {
  nm = String(nm || '').trim();
  var base = nm.replace(/[\s#._-]*\d+$/, '').trim();
  if (!base) return nm;
  var key = TRAIN.nameKey(nm), sp = TRAIN.phaseOn(date), n = 1;
  Rec.all('session').forEach(function (r) {
    if (!r.date || r.date >= date || (sp && r.date < sp.from)) return;
    if (TRAIN.nameKey(r.payload && r.payload.name) !== key || !TRAIN.setsOn(r.date).length) return;
    n++;
  });
  return base + ' ' + n;
};

/* Every set of an exercise's most recent day before `before`, warmups and
   all, in the order they were done. */
TRAIN.latestSetsOf = function (exId, before) {
  var last = '';
  TRAIN.historyOf(exId).forEach(function (s) { if (s.date < before && s.date > last) last = s.date; });
  if (!last) return [];
  return TRAIN.setsOn(last).filter(function (s) { return s.ex === exId; })
    .sort(function (a, b) { return (a.ord || 0) - (b.ord || 0) || TRAIN.setStamp(a) - TRAIN.setStamp(b); });
};

/* Move a whole day. Each set keeps its own key and only its date changes,
   which in this store is a new row on the new date and a tombstone on the old
   one, so the move travels to another device like any other edit. */
TRAIN.moveDay = function (from, to, opts) {
  opts = opts || {};
  if (!from || !to || from === to) return 0;
  var n = 0, existing = TRAIN.setsOn(to).length;
  TRAIN.setsOn(from).slice().forEach(function (s) {
    var p = Rec.get('set', from, s.key);
    if (!p) return;
    p.ord = (p.ord || 0) + existing;
    Rec.set('set', to, s.key, p);
    Rec.del('set', from, s.key);
    n++;
  });
  TRAIN.groupsOn(from).forEach(function (g) {
    Rec.set('sgroup', to, g.key, copyObj(g.g));
    Rec.del('sgroup', from, g.key);
  });
  var src = Rec.get('session', from, '') || {};
  var dst = {}, left = { order: undefined, from: undefined };
  if (src.order) dst.order = src.order;
  if (src.name) { dst.name = src.name; left.name = undefined; }
  if (opts.note && src.note) { dst.note = src.note; left.note = undefined; }
  if (opts.time && src.start) {
    dst.start = shiftIso(src.start, to);
    dst.end = src.end ? shiftIso(src.end, to) : null;
    left.start = undefined; left.end = undefined;
  }
  if (Object.keys(dst).length) TRAIN.patchSession(to, dst);
  if (Rec.has('session', from, '')) TRAIN.patchSession(from, left);
  /* a second session goes with its day, whole */
  var s2 = Rec.get('session', from, '2');
  if (s2) {
    var d2 = Rec.get('session', to, '2') || {};
    Object.keys(s2).forEach(function (k) { if (d2[k] == null) d2[k] = s2[k]; });
    Rec.set('session', to, '2', d2);
    Rec.del('session', from, '2');
  }
  TRAIN.reindex();
  TRAIN.assertTick(from);
  TRAIN.assertTick(to);
  return n;
};

/* ═══════════════ PLATES AND BARS ═══════════════
   FitNotes' Plate Settings and Barbell Settings. Configuration rather than
   records, so they stay in `setting` as the brief says. */
TRAIN.DEFAULT_PLATES = [
  { w: 25, u: 'kg' }, { w: 20, u: 'kg' }, { w: 15, u: 'kg' }, { w: 10, u: 'kg' },
  { w: 5, u: 'kg' }, { w: 2.5, u: 'kg' }, { w: 1.25, u: 'kg' },
  { w: 45, u: 'lb' }, { w: 35, u: 'lb' }, { w: 25, u: 'lb' }, { w: 10, u: 'lb' },
  { w: 5, u: 'lb' }, { w: 2.5, u: 'lb' },
];
function plateRow(w, u, n, on) {
  return { kg: u === 'lb' ? w / LB_PER_KG : w, w: w, u: u, n: n == null ? 20 : n, on: on == null ? 1 : on };
}
TRAIN.gymPlates = function () {
  var p = Rec.setting(APP.id, 'plates');
  if (Array.isArray(p) && p.length) return p;
  return TRAIN.DEFAULT_PLATES.map(function (x) { return plateRow(x.w, x.u, 20, x.u === TRAIN.unit() ? 1 : 0); });
};
TRAIN.gymBars = function () {
  var b = Rec.setting(APP.id, 'bars');
  if (Array.isArray(b) && b.length) return b;
  return [{ w: 20, u: 'kg', ex: 0 }, { w: 45, u: 'lb', ex: 0 }];
};

/* ═══════════════ ROUTINES: PREDEFINED SETS ═══════════════
   `fill` is what a routine exercise puts into a workout. FitNotes' three:
     0  Don't populate any sets
     1  Copy previous sets       what you did last time, whichever routine
     2  Use predefined sets      these, with a blank field copied from last time
   The number FitNotes stores for each could not be checked against his file,
   which has no routines; an imported routine's mode is its populate_sets_type
   taken as it is. */
var FILL_NAMES = ["Don't populate any sets", 'Copy previous sets', 'Use predefined sets'];

TRAIN.lastSetsOf = function (exId, before, ver) {
  /* what he did, never a suggestion left untouched, or the next one would
     be built on it */
  var hist = TRAIN.likeOf(exId).filter(function (s) {
    return s.date < before && !s.warm && TRAIN.counts(s) && (ver === undefined || TRAIN.verOf(s) === ver);
  });
  if (!hist.length) return [];
  var d = hist[hist.length - 1].date;
  return hist.filter(function (s) { return s.date === d; });
};

/* Last time's sets to fill a new session with: as many as he did, all in the
   version that carries (TRAIN.lastSetup). Three standing and a last one
   seated comes back as four seated, on the numbers he did seated, the last
   of them repeated where there are fewer (1.0.130). */
TRAIN.fillSetsOf = function (exId, date) {
  var all = TRAIN.lastSetsOf(exId, date), su = TRAIN.lastSetup(exId, date), ver = TRAIN.verKey(exId, su);
  if (all.every(function (s) { return TRAIN.verOf(s) === ver; })) return all;
  var own = TRAIN.lastSetsOf(exId, date, ver);
  return all.map(function (s, i) {
    return Object.assign({}, own[i] || own[own.length - 1] || s, { ex: exId, su: su });
  });
};

TRAIN.fillFor = function (px, date, forLogAll) {
  var prev = TRAIN.fillSetsOf(px.ex, date);
  if ((px.fill | 0) === 1) {
    if (prev.length) return prev.map(function (s) { return { kg: s.kg, r: s.r, dist: s.dist, dur: s.dur, su: TRAIN.verSu(s) }; });
  } else if ((px.fill | 0) === 3 && px.sets && px.sets.length) {
    /* Programmed by a coach. Tom, 2026-09-22: "First set only but they
       should still see their other sets from last session." So set one is
       the coach's, and every set after it is what was done last time. */
    var c = px.sets[0];
    var first = { kg: c.kg == null ? ((prev[0] || {}).kg || 0) : c.kg, r: c.r == null ? ((prev[0] || {}).r || 0) : c.r,
                  dist: c.dist || 0, dur: c.dur || 0, su: prev[0] ? TRAIN.verSu(prev[0]) : undefined };
    return [first].concat(prev.slice(1).map(function (s) { return { kg: s.kg, r: s.r, dist: s.dist, dur: s.dur, su: TRAIN.verSu(s) }; }));
  } else if ((px.fill | 0) === 2 && px.sets && px.sets.length) {
    return px.sets.map(function (s, i) {
      var p = prev[i] || prev[prev.length - 1] || {};
      return {
        kg: s.kg == null ? (p.kg || 0) : s.kg, r: s.r == null ? (p.r || 0) : s.r,
        dist: s.dist || 0, dur: s.dur || 0,
      };
    });
  }
  /* LOG ALL still makes one placeholder set for an exercise with nothing to
     fill it, which is what FitNotes does, so the exercise is in the day. */
  return forLogAll ? [{ kg: 0, r: 0 }] : [];
};

function writeFilled(exId, date, list) {
  var n = TRAIN.setsOn(date).length;
  list.forEach(function (s) {
    var p = {
      ex: exId, kg: s.kg || 0, r: s.r || 0, u: TRAIN.unit(exId), done: 0, plan: 1, pr: 0, prf: 0,
      dist: s.dist || 0, dur: s.dur || 0, note: '', ord: ++n,
    };
    /* which version it was done as comes with the numbers (1.0.115) */
    if (s.su) p.su = copyObj(s.su);
    Rec.set('set', date, TRAIN.newId(), TRAIN.stampSn(p, date));
  });
  return list.length;
}

/* ═══════════════════ COACH ═══════════════════
   One thing each way. Since cloud.js 0.2.0 (2026-09-30) both travel through
   the database's trays when this phone is signed in, and as files when it is
   a folder copy or Firebase is blocked.

   Out: SEND TO COACH. Every training row on this phone, for the coach to
   take in COACH. Sent again, it carries everything again, and COACH merges
   on updated_at like any sync, so a second send only adds what is new.

   In: OPEN A PROGRAM. A file the coach made in COACH, or one he sold. It
   becomes an ordinary routine here. Its keys come from the program's own id,
   so opening an updated version replaces the old one rather than adding a
   second, and an exercise is matched by name so a client's own history
   carries on under it.

   Who the client is comes from CHECK IN, which already asks: its id, name
   and creature. So a client is the same person, and the same Pokemon, in
   both of the coach's apps. */
var COACH_TYPES = ['set', 'session', 'exercise', 'excat', 'phase', 'goal', 'sgroup'];

TRAIN.whoAmI = function () {
  var pid = Rec.setting('checkin', 'pid');
  if (!pid) { pid = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); Rec.setting('checkin', 'pid', pid); }
  return { pid: pid, name: Rec.setting('checkin', 'name') || '', animal: Rec.setting('checkin', 'animal') || '' };
};
TRAIN.coachFile = function (name) {
  var me = TRAIN.whoAmI();
  return { kind: 'motherbase-train', v: 1, pid: me.pid, name: name, animal: me.animal,
    unit: TRAIN.unit(), at: new Date().toISOString(), rows: Rec.export(COACH_TYPES) };
};
/* Rows split so no parcel passes about 1.9 million characters, the database's
   ceiling being two. Each part is a whole bag, so it merges on its own. */
TRAIN.coachParts = function (bag, cap) {
  cap = cap || 1900000;
  var head = Object.assign({}, bag, { rows: [] }), base = JSON.stringify(head).length;
  var parts = [], cur = [], size = base;
  bag.rows.forEach(function (r) {
    var n = JSON.stringify(r).length + 1;
    if (cur.length && size + n > cap) { parts.push(cur); cur = []; size = base; }
    cur.push(r); size += n;
  });
  parts.push(cur);
  return parts.map(function (rows) { return Object.assign({}, head, { rows: rows }); });
};
/* A program that is in tells the coach so (1.0.117, 2026-12-30): one small
   parcel, `got@<program>`, through the outbox like any send, so COACH says
   Arrived for what is really in this TRAIN and not for what was only sent.
   `sent` is the send it answers. Nothing of the log goes with it. */
TRAIN.sayGot = function (p) {
  if (!Cloud.post || String(p.body.id || '').indexOf('c-') !== 0) return;
  Cloud.post([{ to: 'coach', id: 'got@' + p.body.id, kind: 'got',
    bag: { kind: 'motherbase-got', v: 1, id: p.body.id, sent: p.at, at: new Date().toISOString() } }]).catch(function () {});
};
/* A program built in FORGE has weeks: each day in the file says which week
   it is in (`wk`) and its plain name (`day`). Each week becomes a routine of
   its own, "Hypertrophy · Week 2", so a client opens the week they are in
   and sees three or four days rather than sixteen. A file with no weeks, or
   one week, is one routine exactly as before.

   Beside each exercise may ride the coach's target: `n` sets, `rir`, `rest`
   in seconds and a `note`. It is kept on the routine entry as `plan` and
   shown, never logged: still only the FIRST set is filled in (Tom,
   2026-09-22, kept 2026-09-24). A new exercise takes the rest as its rest
   timer; one the client already has keeps their own. */
/* The rep range and its bands are Tom's Algrowrithm: reps travel down the
   range across the sets (8-15 over three is 13-15, 10-13, 8-10) and the
   load goes up from how the set before went, so only a range is ever sent,
   never a count for set two onwards. */
TRAIN.planText = function (plan, first) {
  if (!plan) return '';
  var b = [], r = plan.reps != null ? plan.reps : first && first.r != null ? first.r : null;
  /* a coach may leave the sets, the reps or both out: what is not there is
     skipped, never drawn as a gap (Tom, 2026-12-28) */
  var n = plan.nr || plan.n;
  if (n != null && r != null) b.push(n + ' × ' + r);
  else if (n != null) b.push(n + (String(n) === '1' ? ' set' : ' sets'));
  else if (r != null) b.push(r + (String(r) === '1' ? ' rep' : ' reps'));
  if (plan.bands) b.push(plan.bands);
  if (plan.rir != null) b.push('RIR ' + plan.rir);
  if (plan.rest != null) b.push(Math.floor(plan.rest / 60) + ':' + ('0' + (plan.rest % 60)).slice(-2) + ' rest');
  if (plan.note) b.push(plan.note);
  return b.join(' · ');
};
TRAIN.takeProgram = function (bag) {
  if (!bag || bag.kind !== 'motherbase-program' || !bag.id || !Array.isArray(bag.days)) {
    throw new Error('That is not a program file from COACH');
  }
  var src = String(bag.id).replace(/[^a-z0-9-]/gi, '');
  var exs = TRAIN.exercises(), byName = {};
  Object.keys(exs).forEach(function (k) { byName[String(exs[k].name || '').trim().toLowerCase()] = k; });
  var keepDays = {}, keepEx = {}, keepProg = {}, count = 0;
  var weeks = 1;
  bag.days.forEach(function (d) { if ((d.wk | 0) > weeks) weeks = d.wk | 0; });
  var progOf = function (w) { return weeks > 1 ? 'prog-' + src + '-w' + w : 'prog-' + src; };
  for (var w = 1; w <= weeks; w++) {
    keepProg[progOf(w)] = 1;
    Rec.set('program', null, progOf(w), { name: (bag.name || 'Program') + (weeks > 1 ? ' · Week ' + w : ''),
      ord: weeks > 1 ? -1 + w / 1000 : -1, from: bag.from || '' });
  }
  /* what the client already picked for each open slot, by the slot's own
     id from FORGE, which is the same in every week of the program */
  var picked = {};
  Rec.all('progex').forEach(function (r) {
    var v = r.payload || {};
    if (r.key.indexOf('pex-' + src + '-') === 0 && v.slot && v.slot.fk && v.ex) picked[v.slot.fk] = v.ex;
  });
  var nth = {};
  bag.days.forEach(function (d, i) {
    var dk = 'pday-' + src + '-' + i, w = Math.max(1, d.wk | 0);
    keepDays[dk] = 1;
    nth[w] = (nth[w] || 0) + 1;
    Rec.set('progday', null, dk, { program: progOf(w), name: (weeks > 1 ? d.day : d.name) || d.name || ('Day ' + nth[w]), ord: i });
    (d.ex || []).forEach(function (x, j) {
      var nm = String(x.name || '').trim();
      var xk = 'pex-' + src + '-' + i + '-' + j;
      var plan = {};
      if (x.n != null) plan.n = +x.n;
      if (x.nr) plan.nr = String(x.nr);
      if (x.reps != null) plan.reps = String(x.reps);
      if (x.bands) plan.bands = String(x.bands);
      if (x.rir != null) plan.rir = String(x.rir);
      if (x.rest != null) plan.rest = +x.rest;
      if (x.note) plan.note = String(x.note);
      /* An open slot: the coach asked for a movement pattern or a muscle
         group, "any Horizontal Push", and left the exercise to the client.
         It is kept with no exercise and picked here, from the routine; a
         pick survives the coach sending the program again, as long as the
         slot still asks for the same thing. */
      if (!nm) {
        if (!x.slot || !x.slot.label) return;
        var prev = Rec.get('progex', null, xk);
        var keep = (x.fk && picked[x.fk]) || (prev && prev.slot && prev.slot.label === x.slot.label && prev.ex ? prev.ex : null);
        keepEx[xk] = 1;
        var sp = { day: dk, ex: keep, ord: j, fill: x.sets && x.sets.length ? 3 : 1,
          slot: { label: String(x.slot.label), pat: x.slot.pat || null, mus: x.slot.mus || null, fk: x.fk || null },
          sets: (x.sets || []).slice(0, 1).map(function (s) {
            return { kg: s.kg == null ? null : +s.kg, r: s.r == null ? null : +s.r, u: TRAIN.unit() };
          }) };
        if (Object.keys(plan).length) sp.plan = plan;
        if (x.ss) sp.ss = String(x.ss);
        Rec.set('progex', null, xk, sp);
        count++;
        return;
      }
      var id = byName[nm.toLowerCase()];
      if (!id) {
        id = TRAIN.seedId(nm);
        var cats = TRAIN.cats(), cat = String(x.cat || '').toLowerCase();
        /* a muscle group this phone already has is used as it is: addCat
           would write it again and move its colour and its place */
        if (!cats[cat] && x.catName) {
          Object.keys(cats).forEach(function (k) {
            if (String(cats[k].name || '').toLowerCase() === String(x.catName).toLowerCase()) cat = k;
          });
        }
        if (!cats[cat]) cat = TRAIN.addCat(x.catName || 'Other') || Object.keys(cats)[0];
        Rec.set('exercise', null, id, { name: nm, cat: cat, kind: x.kind | 0, inc: 2.5, rest: x.rest > 0 ? x.rest | 0 : 0, unit: 0,
          fav: 0, note: '', graph: 0, ord: 999 });
        byName[nm.toLowerCase()] = id;
      }
      keepEx[xk] = 1;
      var px = { day: dk, ex: id, ord: j, fill: x.sets && x.sets.length ? 3 : 1,
        sets: (x.sets || []).slice(0, 1).map(function (s) {
          return { kg: s.kg == null ? null : +s.kg, r: s.r == null ? null : +s.r, u: TRAIN.unit() };
        }) };
      if (Object.keys(plan).length) px.plan = plan;
      if (x.ss) px.ss = String(x.ss);
      Rec.set('progex', null, xk, px);
      count++;
    });
  });
  /* the same program sent before with more weeks, or before it had weeks */
  Rec.all('program').forEach(function (r) {
    var k = r.key, base = 'prog-' + src;
    if ((k === base || k.indexOf(base + '-w') === 0) && !keepProg[k]) Rec.del('program', null, k);
  });
  /* an updated program that dropped a day or an exercise drops it here too */
  Rec.all('progday').forEach(function (r) { if (r.key.indexOf('pday-' + src + '-') === 0 && !keepDays[r.key]) Rec.del('progday', null, r.key); });
  Rec.all('progex').forEach(function (r) { if (r.key.indexOf('pex-' + src + '-') === 0 && !keepEx[r.key]) Rec.del('progex', null, r.key); });
  TRAIN._exC = null;
  TRAIN.reindex();
  return { name: bag.name || 'Program', ex: count, weeks: weeks };
};

/* ═══════════════ SUPERSETS IN USE ═══════════════ */
TRAIN.groupOf = function (date, exId) {
  var gs = TRAIN.liveGroups(date);
  for (var i = 0; i < gs.length; i++) if (gs[i].live.indexOf(exId) > -1) return gs[i];
  return null;
};

/* ═══════════════ AUTO-SELECT NEXT SET ═══════════════
   FitNotes' setting of that name. On a day that was copied or filled from a
   routine, the next set still to be done loads into the steppers, so logging
   it is change-the-number and press UPDATE.
   A set the app wrote and he has not done (`TRAIN.pending`) loads as GHOSTS,
   never values (Tom, 2026-10-23: "guided suggestions more than numbers that
   need to be overwritten"): typing replaces a ghost with nothing to delete,
   UPDATE or the set's tick takes it. A set he logged loads as values, his
   own numbers to correct. */
var DRAFTS = { w: 'draftW', r: 'draftR', d: 'draftD', t: 'draftT' };
var GHOSTS = { w: 'ghostW', r: 'ghostR', d: 'ghostD', t: 'ghostT' };
function clearGhosts() { TRAIN.ghostW = TRAIN.ghostR = TRAIN.ghostD = TRAIN.ghostT = null; }
/* what a stepper box shows: typed, else its ghost */
TRAIN.shownW = function () { return TRAIN.draftW || TRAIN.ghostW || ''; };
TRAIN.shownR = function () { return TRAIN.draftR || TRAIN.ghostR || ''; };
/* asGhost: load a set he did as ghosts, not values. Last time's sets on
   TRACK use it (1.0.82); a set waiting is always ghosts. */
function loadDraft(s, asGhost) {
  var v = {
    w: s.kg ? TRAIN.showWeight(s.kg, s.u, s.ex) : '',
    r: s.r ? String(s.r) : '',
    d: s.dist ? TRAIN.showDist(s.dist) : '',
    t: s.dur ? fmtSecs(s.dur) : '',
  }, ghost = asGhost || TRAIN.pending(s);
  Object.keys(v).forEach(function (k) {
    TRAIN[DRAFTS[k]] = ghost ? '' : v[k];
    TRAIN[GHOSTS[k]] = ghost ? v[k] : null;
  });
  /* A set he did loads exactly the setup it was done with, none included,
     so UPDATE can never stamp the setup line onto a set that had none
     (1.0.84). A planned set not done yet keeps what carries, and last
     time's setup is never loaded: today's carries on. drawTrack puts the
     carried setup back once nothing is selected. */
  if (!asGhost && (s.su || !TRAIN.pending(s))) {
    TRAIN.draftSU = TRAIN.pending(s) ? TRAIN.overlaySu(s.ex, TRAIN.lastSetup(s.ex, s.date), s.su) : copyObj(s.su || {});
    TRAIN.suFor = s.ex;
    TRAIN.suFromSel = true;
  }
}

/* ═══════════════════ WORKOUT GRAPHS ═══════════════════ */
function bucketOf(date, by) {
  if (by === 'session') return date;
  if (by === 'year') return date.slice(0, 4) + '-01-01';
  if (by === 'month') return date.slice(0, 7) + '-01';
  var ws = TRAIN.weekStartDow();
  var back = (Day.dow(date) - ws + 7) % 7;
  return Day.shift(date, -back);
}
function nextBucket(b, by) {
  if (by === 'week') return Day.shift(b, 7);
  var d = new Date(b + 'T12:00:00');
  if (by === 'month') d.setMonth(d.getMonth() + 1); else d.setFullYear(d.getFullYear() + 1);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-01';
}

TRAIN.workoutSeries = function (metric, by) {
  var sums = {}, dates = Object.keys(TRAIN.idx.byDate).sort();
  if (!dates.length) return [];
  dates.forEach(function (d) {
    var b = bucketOf(d, by);
    var work = TRAIN.idx.byDate[d].filter(TRAIN.counts);
    if (!work.length) return;
    var v = 0;
    if (metric === 'workouts') v = 1;
    else if (metric === 'sets') v = work.length;
    else if (metric === 'reps') work.forEach(function (s) { v += s.r || 0; });
    else if (metric === 'volume') v = TRAIN.toUnit(TRAIN.volume(work), TRAIN.unit());
    else if (metric === 'time') {
      var sess = Rec.get('session', d, '') || {};
      v = sess.start && sess.end ? Math.max(0, (Date.parse(sess.end) - Date.parse(sess.start)) / 60000) : 0;
    }
    sums[b] = (sums[b] || 0) + v;
  });
  /* every session on its own, the last 40, with no empty days between */
  if (by === 'session') return Object.keys(sums).sort().slice(-40).map(function (d) { return [d, sums[d]]; });
  var span = { week: 26, month: 24, year: 50 }[by];
  var last = bucketOf(Day.today(), by);
  var first = bucketOf(dates[0], by);
  var list = [], b2 = last;
  for (var i = 0; i < span; i++) {
    list.unshift([b2, sums[b2] || 0]);
    if (b2 <= first) break;
    b2 = by === 'week' ? Day.shift(b2, -7) : prevBucket(b2, by);
  }
  return list;
};
function prevBucket(b, by) {
  var d = new Date(b + 'T12:00:00');
  if (by === 'month') d.setMonth(d.getMonth() - 1); else d.setFullYear(d.getFullYear() - 1);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-01';
}

/* ═════════════════════════════════════════════════════════════════════════
   TRAINING, NOT WORKING OUT

   Tom, 2026-09-14: "I don't workout, I train." A workout is a selection of
   exercises, maybe random, maybe copied. A training session is designed,
   personal, and meant to move him towards something. So on top of FitNotes:

     a session can have a name, and belongs to a training block
     a repeated session says, set by set, how much stronger each set was
     the end of a session adds itself up, in a card made to be shared
     a week counts the sets each muscle got and how often it was hit
     records start again with each block; the all-time ones stay

   No targets and no verdicts on plateaus, at his request. It states what
   happened and lets him join it up.
   ═════════════════════════════════════════════════════════════════════════ */

/* ── what a comment says ──
   Two things are read out of a set's comment, and ONLY out of the comment
   (Tom: "make it happen automatically due to comments and ONLY due to
   comments"). Nothing is written back: the comment stays the truth, so
   editing it changes what the set is.

   A WARMUP: "warmup", "warm up" or "wu" anywhere in it. 161 of his 2,240 set
   comments. A mark made by hand wins over the comment either way, so "Not a
   warmup" on "start having a dedicated warmup set" sticks.

   A SPLIT SET, in his notation: numbers joined by the rest between them.
     "10 5"   a short rest, about three breaths
     "10,5"   under thirty seconds
     "10+5"   a long rest, still the same set
   Only when the numbers add up to the set's reps. That is what tells a rep
   split from everything else in his comments with two numbers in it: "5 5 4
   4" on a 9-rep curl is per side, "2 10s" is plates, "Seat at 5, 1 yoga pad"
   is a seat. A partial rep rounds down, so "5 1.5" is 6. Read off his file
   2026-09-14: 528 comments are only numbers that add up to the reps, 98 are
   numbers that do not. */
TRAIN.noteWarm = function (note) {
  return !!note && /\bwarm[ -]?ups?\b|\bwu\b/i.test(note);
};
TRAIN.noteSplit = function (note, reps) {
  if (!note || !(reps > 1) || !/\d/.test(note)) return null;
  var rx = /\d+(?:\.\d+)?|\.\d+/g, nums = [], m;
  while ((m = rx.exec(note))) {
    var a = m.index, b = a + m[0].length;
    /* "10s" and "8th" are not rep counts */
    nums.push({ v: parseFloat(m[0]), a: a, b: b,
      ok: !/[A-Za-z0-9_]/.test(note.charAt(a - 1)) && !/[A-Za-z0-9_]/.test(note.charAt(b)) });
  }
  var runs = [], cur = [];
  nums.forEach(function (n) {
    if (!n.ok) { if (cur.length) runs.push(cur); cur = []; return; }
    if (cur.length) {
      var gap = note.slice(cur[cur.length - 1].b, n.a);
      if (/^[ \t]*[,+][ \t]*$/.test(gap) || /^[ \t]+$/.test(gap)) {
        n.rest = gap.indexOf('+') > -1 ? 3 : gap.indexOf(',') > -1 ? 2 : 1;
        cur.push(n);
        return;
      }
      runs.push(cur);
    }
    n.rest = 0;
    cur = [n];
  });
  if (cur.length) runs.push(cur);
  /* Any stretch of a run can be the split: "Height 11, 10 5" is 10 and 5. */
  for (var r = 0; r < runs.length; r++) {
    var run = runs[r];
    for (var i = 0; i < run.length - 1; i++) {
      if (!(run[i].v > 0)) continue;
      var sum = run[i].v, rest = 0;
      for (var j = i + 1; j < run.length; j++) {
        if (!(run[j].v > 0)) break;
        sum += run[j].v;
        rest = Math.max(rest, run[j].rest);
        if (Math.floor(sum + 1e-9) === reps || Math.abs(sum - reps) < 1e-6) {
          return { text: note.slice(run[i].a, run[j].b), rest: rest,
                   parts: run.slice(i, j + 1).map(function (x) { return x.v; }),
                   /* the rest before each part, 0 before the first */
                   rests: run.slice(i, j + 1).map(function (x, k) { return k ? x.rest : 0; }) };
        }
        if (sum > reps + 1) break;
      }
    }
  }
  return null;
};

/* ── how much a split set counts toward strength (1.0.70) ──
   Tom, 2026-10-18: "10 can have 10 2 or 6,4 or 4+6 and they would all mean
   different things", and he picked rest-weighted. The first part counts
   whole; each part after it counts by the rest before it, times what the
   part before it counted, so "10 5 5" is 10 + 4 + 3.2 and a long rest ends
   the count. Volume never uses this: every rep is work. The three weights
   are GUESSES, as percentages, and Settings changes them:
     short rest ("10 5", about three breaths)   80
     under thirty seconds ("10,5")             50
     long rest ("10+5")                          0
   Capped at the set's reps, so "5 1.5" on 6 reps is never more than 6. */
TRAIN.SPLIT_W = { splitShort: 80, splitMid: 50, splitLong: 0 };
TRAIN.splitWeights = function () {
  var w = {};
  Object.keys(TRAIN.SPLIT_W).forEach(function (k) {
    var v = Rec.setting(APP.id, k);
    v = typeof v === 'number' && isFinite(v) ? v : TRAIN.SPLIT_W[k];
    w[k] = Math.max(0, Math.min(100, v)) / 100;
  });
  return { 1: w.splitShort, 2: w.splitMid, 3: w.splitLong };
};
TRAIN.effReps = function (split, reps, w) {
  if (!split || !split.parts) return reps;
  w = w || TRAIN.splitWeights();
  var e = 0, m = 1;
  split.parts.forEach(function (p, k) {
    if (k) m *= (w[(split.rests || [])[k] || split.rest] || 0);
    e += m * p;
  });
  return Math.round(Math.min(e, reps || e) * 100) / 100;
};
/* The reps a set counts for in strength: a straight set's reps, a split
   set's effective reps. Every estimated 1RM, rep max, record, best set and
   the set arrow's strength half read this; every total reads `r`. */
TRAIN.sr = function (s) { return s ? (s.er != null ? s.er : (+s.r || 0)) : 0; };
/* A split set's reps as words wherever its strength is stated:
   "10 5 (counts as 14)". A straight set is its reps. `word` goes after
   the reps and before the count: "10 5 reps (counts as 14)". */
TRAIN.repsText = function (s, esc, word) {
  esc = esc || (window.UI ? window.UI.esc : String);
  word = word ? ' ' + word : '';
  if (!s.split) return TRAIN.showReps(s.r || 0) + word;
  var er = TRAIN.sr(s);
  return esc(s.split.text) + word + (Math.abs(er - (s.r || 0)) > 1e-6 ? ' (counts as ' + TRAIN.showReps(er) + ')' : '');
};

/* A date, with its year when it is not the year of the day it is shown on.
   A comparison can reach back a year, and "Sat, Jun 28" alone reads as last
   month. */
function dayY(d, from) {
  return String(d).slice(0, 4) === String(from || Day.today()).slice(0, 4)
    ? Day.label(d) : Day.label(d, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
}

/* A set counts unless it is a plan waiting to be done. 1,099 of his FitNotes
   sets were never ticked and they count: they carry no `plan`. A copied or
   routine-filled set is not work until it is ticked or UPDATEd, on any day.
   Until 1.0.78 a past day's untouched plan counted too, so a suggestion
   left alone became logged training at midnight; Tom, 2026-10-23, wants
   suggestions to be guides, and a guide is never saved as logged. His own
   log held no such set; one 1:1 client held 15, a copied day never done.

   Until 2026-09-24 saving a set wrote done:1 and this asked about `done`
   alone. Tom asked for saved sets to stop ticking themselves, so the two facts
   had to come apart: `plan` says the app wrote this set on his behalf, `done`
   is the box he ticks. A set he typed and saved is work the moment it is
   saved, box or no box. */
TRAIN.counts = function (s) { return !s.plan || !!s.done; };

/* A plan still waiting: what auto-select next set goes looking for, and what
   stops the session timer from ending the moment the first set lands. */
TRAIN.pending = function (s) { return !!s.plan && !s.done; };

/* LOG ALL's placeholder for an exercise with nothing to fill it: it holds
   the exercise in the day and has no numbers. Never drawn as a "0 reps" row
   (Tom, 2026-12-28: "don't show an empty field, just skip over it"); the
   first SAVE on the exercise fills it. */
TRAIN.blankSet = function (s) {
  return TRAIN.pending(s) && !s.kg && !s.r && !s.dist && !s.dur && !s.warm && !String(s.note || '').trim();
};
/* a routine entry that came in a coach's program (takeProgram's key).
   Called fromCoach until 1.0.116, which replaced the tray look above it of
   the same name, so from 1.0.109 no program a coach sent ever arrived */
TRAIN.coachRow = function (key) { return String(key || '').indexOf('pex-') === 0; };

/* One exercise's working sets on a day, in the order they were done. */
function workOn(date, exId, ver) {
  return TRAIN.likeOn(date, exId).filter(function (s) { return !s.warm && (ver === undefined || TRAIN.verOf(s) === ver); })
    .sort(function (a, b) { return (a.ord || 0) - (b.ord || 0) || TRAIN.setStamp(a) - TRAIN.setStamp(b); });
}

/* ── training blocks ──
   A block runs from its start until the next block starts, or to its own end
   if it has one. The type is `phase`, not `block`: BLOCK is another app in
   this suite and has nothing to do with training beyond a tick (Tom,
   2026-09-14). On screen it is a training block. */
TRAIN._phC = null;
Rec.on(function () { TRAIN._phC = null; });
TRAIN.phases = function () {
  if (TRAIN._phC) return TRAIN._phC;
  var all = Rec.map('phase');
  return (TRAIN._phC = Object.keys(all).map(function (k) { return { key: k, p: all[k] }; })
    .filter(function (x) { return x.p && x.p.start; })
    .sort(function (a, b) { return a.p.start < b.p.start ? -1 : a.p.start > b.p.start ? 1 : 0; }));
};
TRAIN.phaseSpan = function (list, i) {
  var x = list[i], next = list[i + 1], to = x.p.end || null;
  if (next) {
    var stop = Day.shift(next.p.start, -1);
    if (!to || stop < to) to = stop;
  }
  return { key: x.key, p: x.p, from: x.p.start, to: to };
};
TRAIN.phaseOn = function (date) {
  var list = TRAIN.phases();
  for (var i = list.length - 1; i >= 0; i--) {
    if (list[i].p.start > date) continue;
    var sp = TRAIN.phaseSpan(list, i);
    return !sp.to || date <= sp.to ? sp : null;
  }
  return null;
};
TRAIN.phaseByKey = function (key) {
  var list = TRAIN.phases();
  for (var i = 0; i < list.length; i++) if (list[i].key === key) return TRAIN.phaseSpan(list, i);
  return null;
};
TRAIN.phaseWeek = function (sp, date) { return Math.floor(Day.diff(date, sp.from) / 7) + 1; };
TRAIN.phaseLine = function (sp, date) { return sp.p.name + ' · Week ' + TRAIN.phaseWeek(sp, date); };

/* ── a block's days, in rotation ──
   Tom, 2026-10-18: "When I create a block I want to be able to program all
   the days for that block then give me the option to auto repopulate from
   the cycle. So if I have a 4 day split, it asks me if I want to do the next
   scheduled, then intelligent weight suggestion based on last session and
   algrowrithm." He picked: next in the rotation (the day after the last one
   done in the block, whatever the date), and programmed in TRAIN or FORGE.
   `phase.program` is a routine id; a FORGE program of several weeks is
   kept by its base id and the block's week picks `-wN`. */
TRAIN.blockPrograms = function () {
  var progs = TRAIN.programs(), out = [];
  Object.keys(progs).forEach(function (id) {
    var m = /^(.*)-w(\d+)$/.exec(id);
    if (m && m[2] !== '1') return;
    out.push({ id: m ? m[1] : id, name: String(progs[id].name || 'Routine').replace(/ · Week 1$/, ''), ord: progs[id].ord || 0 });
  });
  out.sort(function (a, b) { return a.ord - b.ord; });
  /* FORGE's programs, Tom's own; never on a client's profile */
  if (!CLIENT) Rec.all('cprog').forEach(function (r) {
    var v = r.payload || {};
    if (r.deleted || v.src !== 'forge' || String(r.key).indexOf('f-') !== 0) return;
    /* always offered as FORGE's, so saving the block again brings in
       whatever FORGE changed since */
    var made = 'prog-' + r.key;
    out = out.filter(function (x) { return x.id !== made; });
    out.push({ id: 'forge:' + r.key, name: 'FORGE · ' + (v.name || 'Program') });
  });
  /* On a client's profile, their own program (2026-10-21): the one COACH's
     Use For or FORGE's Send gave them, `cprog c-<pid>`, brought in the same
     way, so a 1:1's block can run it in rotation. Offered again on every
     save, so a program changed since comes in. */
  if (CLIENT) {
    var cp = Rec.get('cprog', null, 'c-' + CLIENT);
    if (cp && (cp.days || []).some(function (d) { return (d.ex || []).some(function (x) { return x.name || x.slot; }); })) {
      var mine = 'prog-' + ('c-' + CLIENT).replace(/[^a-z0-9-]/gi, '');
      out = out.filter(function (x) { return x.id !== mine; });
      out.push({ id: 'forge:c-' + CLIENT, name: 'Their program · ' + (cp.name || 'Program') });
    }
  }
  return out;
};
/* A FORGE program into TRAIN's routines, the way a coach's file arrives. */
TRAIN.useForgeProgram = function (key) {
  var p = Rec.get('cprog', null, key);
  if (!p) return '';
  var PLAN = ['catName', 'n', 'nr', 'reps', 'bands', 'rir', 'rest', 'note', 'slot', 'ss'];
  var bag = { kind: 'motherbase-program', v: 2, id: key, name: p.name || 'Program', weeks: p.weeks, from: 'FORGE',
    days: (p.days || []).map(function (d) {
      var o = { name: d.name, ex: (d.ex || []).filter(function (x) { return x.name || x.slot; }).map(function (x) {
        var e = { name: x.name, sets: (x.sets || []).slice(0, 1).filter(function (q) { return q.kg != null || q.r != null; })
          .map(function (q) { return { kg: q.kg, r: q.r }; }) };
        PLAN.forEach(function (f) { if (x[f] != null && x[f] !== '') e[f] = x[f]; });
        return e;
      }) };
      if (d.wk) { o.wk = d.wk; o.day = d.day || d.name; }
      return o;
    }) };
  TRAIN.takeProgram(bag);
  return 'prog-' + String(key).replace(/[^a-z0-9-]/gi, '');
};
/* The routine a block runs on a day: its own, or that week of a FORGE one. */
TRAIN.blockProgram = function (sp, date) {
  var id = sp && sp.p && sp.p.program;
  if (!id) return '';
  var progs = TRAIN.programs();
  if (progs[id]) return id;
  var wk = TRAIN.phaseWeek(sp, date), best = '';
  for (var w = 1; w <= wk; w++) if (progs[id + '-w' + w]) best = id + '-w' + w;
  return best || (progs[id + '-w1'] ? id + '-w1' : '');
};
/* The days of the routine this date's block runs, in the routine's order. */
TRAIN.blockDays = function (date) {
  var sp = TRAIN.phaseOn(date), prog = TRAIN.blockProgram(sp, date);
  var days = prog ? TRAIN.daysOf(prog) : [];
  return days.length ? { days: days, sp: sp } : null;
};
/* Set one's load from last time and the Algrowrithm (forge/CLAUDE.md):
   effort is constant, reps travel down a range, load rises from what was
   done. Last time's first working set against set one's band (the top of
   the range, 13-15 of 8-15 over three sets, which is the file's own "a
   weight we think we can do 13-15 times"):
     past the top of the band       two steps heavier
     anywhere in it, the top too    one step heavier
     under the bottom of it         one step lighter
   Tom, 2026-10-22: "Most sets is always a step higher, since we're meant to
   travel down the range." Reps and the sets after it are last time's. No
   range, no rule: last time as it was.

   ONE rule for every routine. The range is the coach's (`plan.reps`, from
   FORGE or COACH) or the one Tom gave a routine built here (`progex.range`,
   blank copies last time); the bands are worked out the way FORGE's
   `bands()` does, `hi - i*(hi-lo)/n` rounded, so set one's band is the same
   number in both apps. */
TRAIN.repRange = function (px) {
  if (!px) return '';
  var t = px.plan && px.plan.reps != null && px.plan.reps !== '' ? px.plan.reps : px.range;
  var m = /^\s*(\d+)\s*[-–—]\s*(\d+)\s*$/.exec(String(t == null ? '' : t));
  if (!m) return '';
  return Math.min(+m[1], +m[2]) + '-' + Math.max(+m[1], +m[2]);
};
TRAIN.readRange = function (t) {
  var s = String(t == null ? '' : t).trim();
  if (!s) return '';
  var m = /^(\d{1,3})\s*(?:-|–|—|to)\s*(\d{1,3})$/i.exec(s);
  if (!m || +m[1] === +m[2]) return null;
  return Math.min(+m[1], +m[2]) + '-' + Math.max(+m[1], +m[2]);
};
TRAIN.topBand = function (px, nSets) {
  if (!px) return null;
  var plan = px.plan || {};
  var b = /(\d+)\s*-\s*(\d+)/.exec(String(plan.bands || '').split(/[·,|]/)[0]);
  if (b) return { lo: Math.min(+b[1], +b[2]), hi: Math.max(+b[1], +b[2]) };
  var r = /(\d+)-(\d+)/.exec(TRAIN.repRange(px));
  if (!r) return null;
  var lo = +r[1], hi = +r[2];
  var n = Math.max(1, Math.min(8, +plan.n || ((px.fill | 0) === 2 && px.sets && px.sets.length) || nSets || 3));
  return { lo: Math.round(hi - (hi - lo) / n), hi: hi };
};
/* how many steps: two past the band, one in it, one lighter under it */
TRAIN.nextSteps = function (reps, band) {
  if (!band || !(reps > 0)) return 0;
  return reps > band.hi ? 2 : reps >= band.lo ? 1 : -1;
};
TRAIN.suggestFill = function (px, date) {
  var prev = TRAIN.fillSetsOf(px.ex, date);
  if (!prev.length) return TRAIN.fillFor(px, date, true);
  var list = prev.map(function (q) { return { kg: q.kg, r: q.r, dist: q.dist, dur: q.dur, su: TRAIN.verSu(q) }; });
  var band = TRAIN.topBand(px, prev.length), first = list[0];
  if (band && ((+first.kg || 0) !== 0 || TRAIN.goesBelow(px.ex))) {
    var ex = TRAIN.exercises()[px.ex], step = TRAIN.toKg(TRAIN.increment(ex), TRAIN.unit(px.ex));
    /* beating the band on an assisted lift takes help away */
    var dir = TRAIN.isAssisted(px.ex) ? -1 : 1;
    var nk = (+first.kg || 0) + dir * TRAIN.nextSteps(+prev[0].r || 0, band) * step;
    /* help never goes below none, and a loaded lift never steps below zero;
       a lift already below zero steps freely (1.0.85) */
    first.kg = dir < 0 || (first.kg > 0 && !TRAIN.goesBelow(px.ex)) ? Math.max(0, nk) : nk;
  }
  return list;
};

/* ── the session: its name, and what it is compared with ──
   A name is how "the same session" is recognised, and nothing else hangs on
   it. Tom: two back days in one block can be semi unrecognisable, a
   different gym or a broken machine, so a name never locks the exercises. */
TRAIN.sessionNames = function (except) {
  var skip = String(except || '').trim().toLowerCase(), seen = {}, out = [];
  Rec.all('session').filter(function (r) { return r.payload && r.payload.name; })
    .sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; })
    .forEach(function (r) {
      var nm = String(r.payload.name).trim(), k = nm.toLowerCase();
      if (!nm || seen[k] || k === skip) return;
      seen[k] = 1;
      out.push(nm);
    });
  return out;
};

/* ── how the session went: context tags and three ratings ──
   Tom, 2026-10-18: "like 'fasted' or 'feeling strong'. Just something to
   describe the overall context of that day", and "rating fields for energy
   and pump and session quality". Sleep is STATUS's, so it is not asked here.
   `tags` is a list of words; `energy`, `pump` and `quality` are 1 to 5, kept
   as three fields so two devices rating different ones both keep theirs.
   Every tap saves at once, like a tick. */
TRAIN.RATINGS = [
  { id: 'energy', name: 'Energy' },
  { id: 'pump', name: 'Pump' },
  { id: 'quality', name: 'Session quality', short: 'Quality' },
];
TRAIN.TAG_STARTERS = ['Fasted', 'Feeling strong', 'Feeling flat', 'Tired', 'Sore', 'Short on time', 'Pre-workout', 'New gym'];
TRAIN.describeLine = function (s) {
  s = s || {};
  var bits = (Array.isArray(s.tags) ? s.tags : []).slice();
  TRAIN.RATINGS.forEach(function (r) { if (s[r.id]) bits.push((r.short || r.name) + ' ' + s[r.id]); });
  return bits.join(' · ');
};
/* Every tag he has used, most recent first, then the starters he has not. */
TRAIN.sessionTags = function () {
  var seen = {}, out = [];
  var add = function (t) {
    t = String(t || '').trim(); var k = t.toLowerCase();
    if (!t || seen[k]) return; seen[k] = 1; out.push(t);
  };
  Rec.all('session').filter(function (r) { return r.payload && Array.isArray(r.payload.tags); })
    .sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; })
    .forEach(function (r) { r.payload.tags.forEach(add); });
  TRAIN.TAG_STARTERS.forEach(add);
  return out;
};

/* ═══════════════════ HOW MUCH STRONGER, SET BY SET ═══════════════════
   Tom: "Compare session 1 working set 1 to session 2 working set 1, I don't
   want a change in warmup set quantity to affect comparison."

   What each exercise is measured against, first match wins:
     1. a day he picked for this session
     2. the last session with the same name, inside this block first
     3. the day this one was copied from
     4. the last time this exercise was done
   Per exercise, because a named session can be semi unrecognisable from its
   last time: an exercise the last Back day did not have is measured against
   the last Back day that did, then against its own last time.

   Working set N against working set N, warmups left out of both sides. */
/* ── the same session, with no name ──
   Tom, 2026-10-05: "All our functions need to work even if we don't name
   sessions specfically." He named 0 of 41 days since June. A day with no
   name is the same session as an earlier day that shares at least half of
   all the exercises on either (2 of 4 here and 2 of 4 there is not; 4 of 6
   and 4 of 5 is), or that holds every exercise done so far, so a session
   half logged finds its last time. On his log since March, 57 of 86 days
   have such a day. */
TRAIN.dayExs = function (d) {
  /* kept on the index, which is rebuilt whenever a set changes */
  var c = TRAIN.idx._exs || (TRAIN.idx._exs = {});
  if (c[d]) return c[d];
  var o = {};
  TRAIN.setsOn(d).forEach(function (s) { if (TRAIN.counts(s)) o[s.ex] = 1; });
  return (c[d] = o);
};
TRAIN.likeDays = function (a, b, partial) {
  var ka = Object.keys(a), both = 0, n = ka.length;
  if (!n) return false;
  ka.forEach(function (k) { if (b[k]) both++; });
  var union = n + Object.keys(b).length - both;
  return both / union >= 0.5 || (partial && both === n);
};
/* Or the same muscle groups in close to the same amounts (Tom, 2026-10-05:
   "sessions that share a close enough movement pattern/muscle group
   combination"): sets per group, alike when what the two days share is 60%
   of what either did. Back 14 + Triceps 9 is like Back 16 + Triceps 4. On
   his log since March it takes days with a like day from 57 of 86 to 73.
   Muscle groups, because every exercise has one; movement patterns are
   FORGE's and none of his lifts carry one. */
TRAIN.dayMix = function (d) {
  var c = TRAIN.idx._mix || (TRAIN.idx._mix = {});
  if (c[d]) return c[d];
  var exs = TRAIN.exercises(), o = {};
  TRAIN.setsOn(d).forEach(function (s) {
    if (!TRAIN.counts(s)) return;
    var k = (exs[s.ex] || {}).cat || '?';
    o[k] = (o[k] || 0) + 1;
  });
  return (c[d] = o);
};
TRAIN.sameSession = function (a, b, partial) {
  if (TRAIN.likeDays(TRAIN.dayExs(a), TRAIN.dayExs(b), partial)) return true;
  var x = TRAIN.dayMix(a), y = TRAIN.dayMix(b), lo = 0, hi = 0, k;
  for (k in x) { lo += Math.min(x[k], y[k] || 0); hi += Math.max(x[k], y[k] || 0); }
  for (k in y) if (!(k in x)) hi += y[k];
  return hi > 0 && lo / hi >= 0.6;
};
/* What makes two names one session. Tom, 2026-10-18: "Back 1, Back 2 ...
   more or less intended to be the same program", "Back 2 as in it's the 2nd
   time to hit back". So a number on the end is dropped: Back 1, Back 2 and
   Back are one session, and each is measured against whichever was last. */
TRAIN.nameKey = function (nm) {
  var k = String(nm || '').trim().toLowerCase();
  return k.replace(/[\s#._-]*\d+$/, '').trim() || k;
};
TRAIN.compareCtx = function (date) {
  var sess = Rec.get('session', date, '') || {}, named = [];
  var key = TRAIN.nameKey(sess.name);
  var ph = TRAIN.phaseOn(date), inside = [], outside = [];
  if (!key) {
    var today = date === Day.today();
    Object.keys(TRAIN.idx.byDate).forEach(function (d) {
      if (d >= date || !TRAIN.sameSession(date, d, today)) return;
      (ph && d >= ph.from ? inside : outside).push(d);
    });
  }
  if (key) {
    Rec.all('session').forEach(function (r) {
      if (!r.payload || r.date >= date || TRAIN.nameKey(r.payload.name) !== key) return;
      (ph && r.date >= ph.from ? inside : outside).push(r.date);
    });
  }
  if (inside.length || outside.length) {
    var desc = function (a, b) { return a < b ? 1 : a > b ? -1 : 0; };
    named = inside.sort(desc).concat(outside.sort(desc));
  }
  return { sess: sess, named: named };
};
/* `ver` (1.0.115): only days with this version of the lift, so seated is
   set against seated. Undefined asks about the whole lift. */
TRAIN.vsFor = function (date, exId, ctx, ver) {
  var same = function (s) { return ver === undefined || TRAIN.verOf(s) === ver; };
  var has = function (d) { return TRAIN.likeOn(d, exId).some(function (s) { return !s.warm && TRAIN.counts(s) && same(s); }); };
  var s = ctx.move ? {} : ctx.sess;
  if (!ctx.move && s.vs && s.vs < date && has(s.vs)) return { date: s.vs, why: 'picked' };
  /* Most recent wins. Tom, 2026-10-24: Lat Pulldown in a session named Quick
     Back was set against the last Quick Back, Sep 29, and every Lat Pulldown
     since under another name was never looked at. So the day is always the
     last time the lift was done, and the name or the copy only says why. */
  var h = TRAIN.likeOf(exId), last = null;
  for (var j = h.length - 1; j >= 0; j--) if (h[j].date < date && !h[j].warm && TRAIN.counts(h[j]) && same(h[j])) { last = h[j].date; break; }
  if (!last) return null;
  if (!ctx.move && ctx.named.indexOf(last) > -1) return { date: last, why: 'name' };
  if (!ctx.move && s.from === last) return { date: last, why: 'copy' };
  return { date: last, why: 'last' };
};

/* Hands back, for each working set of a day in turn, the set it is measured
   against: set N of a version against set N of that version last time. */
TRAIN.againstSet = function (date, exId, ctx) {
  var book = {}, now, other = {};
  return function (s) {
    /* measured against the lift its comment names */
    if (s.as) return (other[s.as] || (other[s.as] = TRAIN.againstSet(date, s.as, ctx)))(TRAIN.viewOf(s));
    var v = TRAIN.pending(s) && !s.su ? (now === undefined ? (now = TRAIN.verNow(exId, date)) : now) : TRAIN.verOf(s);
    var k = book[v];
    if (!k) {
      var vs = TRAIN.vsFor(date, exId, ctx, v);
      k = book[v] = { vs: vs, then: vs ? workOn(vs.date, exId, v) : [], n: 0 };
    }
    var i = k.n++;
    /* `before` is the same set the session before that one, looked up only
       when asked (TRAIN.phantoms) */
    return { vs: k.vs, b: k.then[i], before: function () {
      if (!k.old) {
        var o = k.vs && TRAIN.vsFor(k.vs.date, exId, { move: 1, named: [] }, v);
        k.old = { vs: o, then: o ? workOn(o.date, exId, v) : [] };
      }
      return { vs: k.old.vs, b: k.old.then[i] };
    } };
  };
};

/* One set against the same set last time. Tom, 2026-09-15: "I want to see how
   much more reps AND % increases." So the change names every part that moved:
   the weight if it moved, the reps if they moved, and how much stronger the set
   was as a percentage of its estimated 1RM. The 1RM is what lets the same bar
   for two more reps count, and a percentage reads the same in pounds and
   kilograms. A set with no weight has no 1RM, so its percentage is of its reps.
   A split set is measured by its effective reps (TRAIN.effReps), so it can be
   set against a straight one since 1.0.70; the reps it names are every rep.

   The numbers come back too, so a card can add them up: `dr` the change in
   reps, `pct` the change in strength, `e1` when that is a 1RM percentage. */
/* Did this set move more than that one, or was it stronger? Weight times
   reps where there is a weight, reps where there is not; and since 1.0.61 a
   set whose estimated 1RM went up counts too (Tom, 2026-10-13: 120 x 8
   after 100 x 10 is progress and drew nothing). For any other kind
   (distance, time) the direction setDelta already worked out. */
TRAIN.volUp = function (a, b, kind, d) {
  if (!a || !b) return false;
  var f = KIND_FIELDS[kind] || KIND_FIELDS.wr;
  /* the same weight broken up better: 17 3 after 16 4 (Tom, 2026-12-31: "im
     not seeing arrows when the set segmentation is better"). The 1RM cannot
     tell, since it counts 12 reps at most, but the effective reps can, and
     `dir` already goes by them. */
  if ((a.split || b.split) && d && d.dir > 0 && Math.abs((+a.kg || 0) - (+b.kg || 0)) < 0.005) return true;
  if (f.indexOf('r') > -1) {
    var r1 = +a.r || 0, r0 = +b.r || 0, k1 = +a.kg || 0, k0 = +b.kg || 0;
    /* an assisted lift: what the body moved when a bodyweight is known;
       without one, less or the same help for more reps, or less help for
       the same reps */
    if (TRAIN.isAssisted(a.ex)) {
      var l1 = TRAIN.load(a), l0 = TRAIN.load(b);
      if (l1 != null && l0 != null) return l1 * r1 > l0 * r0 + 1e-9 || !!(d && d.e1 && d.pct > 0);
      return k1 <= k0 + 1e-9 && r1 >= r0 && (k1 < k0 - 1e-9 || r1 > r0);
    }
    var v1 = k1 > 0 || k0 > 0 ? k1 * r1 : r1, v0 = k1 > 0 || k0 > 0 ? k0 * r0 : r0;
    return v1 > v0 + 1e-9 || !!(d && d.e1 && d.pct > 0);
  }
  return !!(d && d.dir > 0);
};
TRAIN.setDelta = function (a, b, kind) {
  if (!b) return { dir: 0, text: 'new' };
  var f = KIND_FIELDS[kind] || KIND_FIELDS.wr;
  var val = function (s, k) { return +({ w: s.kg, r: s.r, d: s.dist, t: s.dur }[k]) || 0; };
  var same = function (x, y, k) { return k === 'w' ? Math.abs(x - y) < 0.005 : k === 'd' ? Math.abs(x - y) < 0.0005 : x === y; };
  var sign = function (v) { return v > 0 ? '+' : '−'; };
  var repWord = function (n) { return sign(n) + TRAIN.showReps(Math.abs(n)) + (Math.abs(n) === 1 ? ' rep' : ' reps'); };
  var out = { dir: 0, dr: f.indexOf('r') > -1 ? val(a, 'r') - val(b, 'r') : null, pct: null, e1: false };
  var parts = [];
  if (f[0] === 'w' && f[1] === 'r') {
    /* on an assisted lift the weight is help: more of it is weaker, and the
       change says "help" so +20 lb is not read as stronger */
    var asst = TRAIN.isAssisted(a.ex);
    var dk = val(a, 'w') - val(b, 'w'), moved = !same(val(a, 'w'), val(b, 'w'), 'w');
    if (moved) parts.push(sign(dk) + fmt1(TRAIN.toUnit(Math.abs(dk), TRAIN.unit(a.ex))) + ' ' + TRAIN.unit(a.ex) + (asst ? ' help' : ''));
    if (asst) dk = -dk;
    if (out.dr) parts.push(repWord(out.dr));
    var ea = TRAIN.e1rmS(a), eb = TRAIN.e1rmS(b);
    if (ea > 0 && eb > 0) { out.pct = (ea / eb - 1) * 100; out.e1 = true; }
    else if (!moved && !a.kg && TRAIN.sr(b) > 0) out.pct = (TRAIN.sr(a) / TRAIN.sr(b) - 1) * 100;
    if (out.pct != null && Math.abs(out.pct) < 0.05) out.pct = 0;
    if (out.pct) parts.push(sign(out.pct) + Math.abs(out.pct).toFixed(1) + '%');
    /* stronger or weaker goes by effective reps: 10+5 after a straight 10
       is more work and the same strength */
    var ds = TRAIN.sr(a) - TRAIN.sr(b);
    if (Math.abs(ds) < 1e-6) ds = 0;
    /* nothing moved but how the reps were broken up: say that */
    if (!parts.length && ds) parts.push((a.split ? a.split.text : 'straight') + ' after ' + (b.split ? b.split.text : 'straight'));
    out.dir = out.pct ? (out.pct > 0 ? 1 : -1) : moved ? (dk > 0 ? 1 : -1) : out.e1 || a.split || b.split ? (ds > 0 ? 1 : ds < 0 ? -1 : 0) : out.dr ? (out.dr > 0 ? 1 : -1) : 0;
  } else {
    for (var i = 0; i < f.length; i++) {
      var k = f[i], x = val(a, k), y = val(b, k);
      if (same(x, y, k)) continue;
      var dv = Math.abs(x - y);
      parts.push(k === 'w' ? sign(x - y) + fmt1(TRAIN.toUnit(dv, TRAIN.unit(a.ex))) + ' ' + TRAIN.unit(a.ex)
        : k === 'r' ? repWord(x - y)
        : k === 'd' ? sign(x - y) + TRAIN.showDist(dv) + ' ' + TRAIN.distUnit()
        : sign(x - y) + fmtSecs(dv));
      /* over a distance, less time is the better run */
      if (!out.dir) out.dir = (kind === 'dt' && k === 't' ? x < y : x > y) ? 1 : -1;
    }
    var y0 = val(b, f[0]);
    if (y0 > 0 && !same(val(a, f[0]), y0, f[0])) {
      out.pct = (val(a, f[0]) / y0 - 1) * 100;
      if (Math.abs(out.pct) >= 0.05) parts.push(sign(out.pct) + Math.abs(out.pct).toFixed(1) + '%');
    }
  }
  out.text = parts.length ? parts.join(' · ') : 'same';
  return out;
};
/* What a run of sets added up to: reps gained, and the average percentage of
   the sets that have a 1RM on both sides. */
function gainText(reps, pctSum, pctN) {
  var parts = [];
  if (reps) parts.push((reps > 0 ? '+' : '−') + TRAIN.showReps(Math.abs(reps)) + (Math.abs(reps) === 1 ? ' rep' : ' reps'));
  if (pctN) {
    var p = pctSum / pctN;
    if (Math.abs(p) >= 0.05) parts.push((p > 0 ? '+' : '−') + Math.abs(p).toFixed(1) + '% average');
  }
  return parts.join(' · ');
}

/* `mode` 'move' skips 1 to 3 above: every lift against its own last time.
   Tom, 2026-10-02, for the shared frame: "compare it to either last session
   or per movement". Anything else is the usual order, last session first. */
TRAIN.dayCompare = function (date, off, mode) {
  var groups = TRAIN.dayGroups(date);
  if (!groups.length) return null;
  var ctx = TRAIN.compareCtx(date), from = TRAIN.logFrom();
  /* a lift last done, or a day he picked, before the days that are in: no
     comparison at all until the older ones land, never one of part of them */
  var old = !!(from && ctx.sess.vs && ctx.sess.vs < from);
  ctx.move = mode === 'move';
  var out = { byEx: {}, up: 0, down: 0, same: 0, fresh: 0, marks: [], vs: null, vsDays: {}, whyOf: {},
              reps: 0, pctSum: 0, pctN: 0 };
  groups.forEach(function (g) {
    if (off && off[g.ex]) return;
    var against = TRAIN.againstSet(date, g.ex, ctx);
    var row = { vs: null, bySet: {}, up: 0, down: 0, same: 0, reps: 0, pctSum: 0, pctN: 0 }, alt = false;
    out.byEx[g.ex] = row;
    var kind = TRAIN.kindOf(g.ex);
    g.sets.forEach(function (s) {
      if (s.warm) return;
      var was = against(s), b = was.b;
      /* the day named is this lift's own, before another lift's */
      if (was.vs && (!row.vs || (alt && !s.as))) { row.vs = was.vs; alt = !!s.as; }
      if (from && !was.vs && TRAIN.counts(s)) old = true;
      if (!was.vs || !TRAIN.counts(s)) return;
      var d = row.bySet[s.key] = TRAIN.setDelta(s, b, kind);
      d.volUp = TRAIN.volUp(s, b, kind, d);
      var mk = !b ? 'new' : d.dir > 0 ? 'up' : d.dir < 0 ? 'down' : 'same';
      if (mk === 'new') out.fresh++; else { row[mk]++; out[mk]++; }
      out.marks.push(mk);
      if (b && d.dr != null) { row.reps += d.dr; out.reps += d.dr; }
      if (b && d.e1 && d.pct != null) { row.pctSum += d.pct; row.pctN++; out.pctSum += d.pct; out.pctN++; }
    });
    if (row.up + row.down + row.same) {
      out.vsDays[row.vs.date] = (out.vsDays[row.vs.date] || 0) + 1;
      if (out.whyOf[row.vs.date] !== 'name') out.whyOf[row.vs.date] = row.vs.why;
    }
  });
  Object.keys(out.vsDays).forEach(function (d) {
    if (!out.vs || out.vsDays[d] > out.vsDays[out.vs]) out.vs = d;
  });
  if (old) {
    groups.forEach(function (g) { if (out.byEx[g.ex]) out.byEx[g.ex] = { vs: null, bySet: {}, up: 0, down: 0, same: 0, reps: 0, pctSum: 0, pctN: 0 }; });
    out.up = out.down = out.same = out.fresh = out.reps = out.pctSum = out.pctN = 0;
    out.marks = []; out.vs = null; out.vsDays = {}; out.whyOf = {};
  }
  return out;
};

/* ═══════════════════ RECORDS, AS THEY HAPPENED ═══════════════════
   The stored `pr` flag is FitNotes' rule: a record while it still stands. A
   session's records are different: what was a record on the day it was
   lifted, against everything before it, and against everything before it
   in this block. The first time an exercise is done, or done in a block, is
   not a record of anything, and nothing in a movement's first session is
   (Tom, 2026-11-09). A record the same session then beat is dropped. */
TRAIN.recordHits = function (exId, date) {
  if (TRAIN.logFrom()) return [];
  var out = hitsOf(exId, date);
  TRAIN.setsOn(date).forEach(function (s) {
    if (s.ex === exId && s.as) out = out.concat(hitsOf(s.as, date).filter(function (h) { return h.s.key === s.key; }));
  });
  return out;
};
function hitsOf(exId, date) {
  var f = TRAIN.fieldsOf(exId);
  if (f[0] !== 'w' || f[1] !== 'r') return [];
  var rd = function (kg) { return Math.round((kg || 0) * TRAIN.PR_SCALE) / TRAIN.PR_SCALE; };
  var ph = TRAIN.phaseOn(date);
  var hist = TRAIN.likeOf(exId).filter(function (x) {
    return !x.warm && TRAIN.weighed(x) && x.r > 0 && x.date <= date && TRAIN.counts(x);
  });
  var before = function (x, s) {
    return x.date < s.date || (x.date === s.date && x.key !== s.key &&
      ((x.ord || 0) - (s.ord || 0) || TRAIN.setStamp(x) - TRAIN.setStamp(s)) < 0);
  };
  var hits = [];
  hist.forEach(function (s) {
    if (s.date !== date) return;
    var v = TRAIN.verOf(s);
    if (date === TRAIN.firstDay(exId, v)) return;
    var prior = hist.filter(function (x) { return before(x, s) && TRAIN.verOf(x) === v; });
    var stands = function (list) {
      return list.length > 0 && !list.some(function (x) { return TRAIN.wk(x) >= TRAIN.wk(s) && TRAIN.sr(x) >= TRAIN.sr(s); });
    };
    var all = stands(prior), blk = !!ph && stands(prior.filter(function (x) { return x.date >= ph.from; }));
    if (all || blk) hits.push({ s: s, all: all, block: blk });
  });
  return hits.filter(function (h) {
    return !hits.some(function (o) {
      return o !== h && TRAIN.verOf(o.s) === TRAIN.verOf(h.s) && TRAIN.wk(o.s) >= TRAIN.wk(h.s) && TRAIN.sr(o.s) >= TRAIN.sr(h.s) &&
        (TRAIN.wk(o.s) > TRAIN.wk(h.s) || TRAIN.sr(o.s) > TRAIN.sr(h.s));
    });
  });
}
TRAIN.sessionRecords = function (date, off) {
  var out = [], had = {}, exs = TRAIN.exercises();
  TRAIN.dayGroups(date).forEach(function (g) {
    if (off && off[g.ex]) return;
    TRAIN.recordHits(g.ex, date).forEach(function (h) {
      if (had[h.s.key]) return;          /* in two lifts, said once */
      had[h.s.key] = 1;
      out.push({ ex: h.s.ex, name: (exs[h.s.ex] || g.def).name, s: h.s, all: h.all, block: h.block });
    });
  });
  return out;
};

/* ═══════════════════ FIVE KINDS OF RECORD (1.0.73) ═══════════════════
   Tom, 2026-10-18, each with its own symbol on a set row (his picks from
   a page of 40 ideas, 2026-10-19):
     Lifetime PR        the stored `pr` flag: all-time, still standing     trophy
     Block PR           the same rule inside the set's own training block  medal
     Weight PR          the heaviest ever at that many reps or more       barbell
     Reps at weight PR  the most reps ever at that weight or heavier      crown
     Volume PR          the most weight x reps in one set                 rising bars
   Weight, reps and volume are what the set was ON THE DAY it was lifted,
   against everything before it, and it keeps its symbol after a later set
   beats it (his pick A). It needs an earlier set to have beaten, and a
   movement's first session is none of them (2026-11-09). Reps are effective reps
   (TRAIN.effReps) everywhere but volume, which is every rep. Working sets
   that count only. A set shows every kind it is (his pick B), small. */
TRAIN.PR_KINDS = [
  { id: 'life', name: 'Lifetime PR', say: 'Nothing heavier at these reps or more, ever' },
  { id: 'block', name: 'Block PR', say: 'The same, inside this training block' },
  { id: 'weight', name: 'Weight PR', say: 'Heaviest ever at these reps or more, when lifted (least help, on an assisted lift)' },
  { id: 'reps', name: 'Reps at weight PR', say: 'Most reps ever at this weight or heavier, when lifted (this much help or less, on an assisted lift)' },
  { id: 'vol', name: 'Volume PR', say: 'Most weight x reps in one set, when lifted' }
];
TRAIN.prKinds = function (exId) {
  var c = TRAIN._prK;
  if (!c || c.built !== TRAIN.idx.built) c = TRAIN._prK = { built: TRAIN.idx.built, ex: {} };
  if (c.ex[exId]) return c.ex[exId];
  var out = c.ex[exId] = {}, f = TRAIN.fieldsOf(exId);
  /* before the whole log is in, only the mark the set itself carries */
  if (TRAIN.logFrom()) { TRAIN.likeOf(exId).forEach(function (s) { if (s.pr) out[s.key] = { life: 1 }; }); return out; }
  if (f[0] !== 'w' || f[1] !== 'r') return out;
  var rd = function (kg) { return Math.round((kg || 0) * TRAIN.PR_SCALE) / TRAIN.PR_SCALE; };
  var work = TRAIN.likeOf(exId).filter(function (x) {
    return !x.warm && TRAIN.weighed(x) && (x.r || 0) > 0 && TRAIN.counts(x);
  });
  var when = function (a, b) {
    return a.date < b.date ? -1 : a.date > b.date ? 1 : ((a.ord || 0) - (b.ord || 0)) || TRAIN.setStamp(a) - TRAIN.setStamp(b);
  };
  /* The movement's first session earns nothing (Tom, 2026-11-09), and its
     sets still set the bar for every set after it. */
  /* Weight and reps are against EVERYTHING before the set, not one rep
     count or one weight (2026-11-09): until 1.0.82 the barbell asked only
     sets at exactly these reps and the crown only sets at exactly this
     weight, so 70 x 7 got a barbell after something heavier for more reps
     had been done. Weight: some earlier set had at least these reps, and
     this is heavier than the heaviest of them. Reps: some earlier set was
     at least this heavy, and these reps beat the most of them. */
  var seen = {};
  work.slice().sort(when).forEach(function (s) {
    var ver = TRAIN.verOf(s), was = seen[ver] || (seen[ver] = { prior: [], vol: 0, first: TRAIN.firstDay(exId, ver) });
    var prior = was.prior, vol = was.vol, first = was.first;
    var k = {}, sr = TRAIN.sr(s), w = TRAIN.wk(s), v = TRAIN.volS(s);
    var topW = null, topR = null;
    prior.forEach(function (p) {
      if (p.r >= sr - 1e-6 && (topW === null || p.w > topW)) topW = p.w;
      if (p.w >= w && (topR === null || p.r > topR)) topR = p.r;
    });
    if (s.date !== first) {
      if (s.pr) k.life = 1;
      if (topW !== null && w > topW) k.weight = 1;
      if (topR !== null && sr > topR + 1e-6) k.reps = 1;
      if (prior.length && v > vol + 1e-6) k.vol = 1;
    }
    prior.push({ w: w, r: sr });
    was.vol = Math.max(vol, v);
    out[s.key] = k;
  });
  /* the still-standing rule, one block at a time */
  var blocks = {};
  work.forEach(function (s) {
    var ph = TRAIN.phaseOn(s.date);
    if (ph) (blocks[ph.from] = blocks[ph.from] || []).push(s);
  });
  Object.keys(blocks).forEach(function (b) {
    var maxR = {};
    blocks[b].sort(function (a, c) { return TRAIN.wk(c) - TRAIN.wk(a) || TRAIN.sr(c) - TRAIN.sr(a) || when(a, c); })
      .forEach(function (s) {
        var r = TRAIN.sr(s), v = TRAIN.verOf(s);
        if (r > (maxR[v] || 0)) { if (s.date !== seen[v].first) out[s.key].block = 1; maxR[v] = r; }
      });
  });
  return out;
};

/* ═══════════════════ THE CARDS ═══════════════════ */
function fmtMins(n) { var h = Math.floor(n / 60); return (h ? h + 'h ' : '') + (n % 60) + 'm'; }
function compact(n) {
  n = Math.round(n);
  if (n >= 1e6) return (Math.round(n / 1e5) / 10) + 'M';
  if (n >= 1e5) return Math.round(n / 1e3) + 'k';
  return n.toLocaleString();
}
function spanWords(a, b) {
  var months = monthsBetween(a.slice(0, 7), b.slice(0, 7)) - (+b.slice(8) < +a.slice(8) ? 1 : 0);
  if (months < 1) { var d = Day.diff(b, a) + 1; return d + (d === 1 ? ' day' : ' days'); }
  var y = Math.floor(months / 12), mo = months % 12, out = [];
  if (y) out.push(y + (y === 1 ? ' year' : ' years'));
  if (mo) out.push(mo + (mo === 1 ? ' month' : ' months'));
  return out.join(', ');
}
/* Sets that count, warmups too, over a stretch of days, or every day. */
function spanStats(from, to) {
  var o = { sessions: 0, sets: 0, reps: 0, vol: 0 };
  Object.keys(TRAIN.idx.byDate).forEach(function (d) {
    if ((from && d < from) || (to && d > to)) return;
    var w = TRAIN.idx.byDate[d].filter(TRAIN.counts);
    if (!w.length) return;
    o.sessions++;
    o.sets += w.length;
    w.forEach(function (s) { o.reps += s.r || 0; o.vol += TRAIN.volS(s); });
  });
  return o;
}
function musHead() { return TRAIN.musView() === 'volume' ? 'VOLUME PER MUSCLE' : 'SETS PER MUSCLE'; }
function muscleRows(from, to, off) {
  return TRAIN.breakdown(from, to, TRAIN.musView(), off).rows
    .filter(function (r) { return r.sets > 0; })
    .sort(function (a, b) { return b.sets - a.sets || b.workouts - a.workouts; });
}
TRAIN.sessionStats = function (date, off) {
  var sets = TRAIN.setsOn(date).filter(function (s) { return TRAIN.counts(s) && !(off && off[s.ex]); });
  var reps = 0, ex = {};
  sets.forEach(function (s) { reps += s.r || 0; ex[s.ex] = 1; });
  var sess = Rec.get('session', date, '') || {};
  var mins = sess.start && sess.end
    ? Math.max(0, Math.floor((Date.parse(sess.end) - Date.parse(sess.start)) / 60000)) : 0;
  return { sets: sets.length, reps: reps, vol: TRAIN.volume(sets), mins: mins,
           exercises: Object.keys(ex).length, name: sess.name || '' };
};
/* Which of a day's lifts are named when it is shared. Tom, 2026-09-29: "I
   don't want to share lifts im weaker in." One switch per lift on the Share
   panel, on until he turns it off, kept per lift as `share.<exercise id>`, so
   a lift left out once stays out of every later picture and text until he
   turns it back on. Off takes the lift's name and numbers out and leaves the
   session's totals whole (recapCard). Only a lift with a working set that
   counts gets a switch. */
TRAIN.shareLifts = function (date) {
  return TRAIN.dayGroups(date).filter(function (g) {
    return g.sets.some(function (s) { return !s.warm && TRAIN.counts(s); });
  });
};
TRAIN.sharedOut = function (exId) {
  var v = Rec.setting(APP.id, 'share.' + exId);
  return v != null && v !== true && +v !== 1;
};
/* Which of a day's lifts went down since the day each is measured against.
   Tom, 2026-09-30: "I never want to share a lift im weaker in, no one does."
   So a lift that went down is never named in a picture or text shared from a
   session, for everyone, with no switch and no question; its sets still
   count in the totals. Down is the test
   that colours a lift's gain line: its sets' average change in estimated 1RM
   at -0.05% or under. A lift with no 1RM on either side is down when it lost
   reps, and one with no reps either (a run, a hold) when more of its sets
   went down than up. A lift with nothing to compare with never went down. */
TRAIN.wentDown = function (date, mode) {
  var cmp = TRAIN.dayCompare(date, undefined, mode), out = {};
  if (!cmp) return out;
  Object.keys(cmp.byEx).forEach(function (ex) {
    var r = cmp.byEx[ex];
    if (!r.vs || !(r.up + r.down + r.same)) return;
    if (r.pctN ? r.pctSum / r.pctN <= -0.05 : r.reps ? r.reps < 0 : r.down > r.up) out[ex] = 1;
  });
  return out;
};
/* The block as sets per week (Tom, 2026-10-05: "I like 6, have it track set
   volumes"): every set, warmups too, in each week of the training block the day is in,
   its weeks counted from the block's first day as "Week N" is, week 1 up to
   the week of `date`, which counts only to `date`. Without a block, the last
   eight calendar weeks, from the first one with a set. A week still running
   is left off while it has fewer sets than the one before: an unfinished
   week is not a drop. A gain since the first week is said only when it is
   one, so nothing shared carries a minus. '' when there are not two weeks. */
TRAIN.blockWeeks = function (date) {
  var sp = TRAIN.phaseOn(date), from = sp ? sp.from : Day.shift(TRAIN.weekOf(date), -49), out = [];
  for (var s = from; s <= date; s = Day.shift(s, 7)) {
    var e = Day.shift(s, 6);
    out.push({ start: s, sets: spanStats(s, e < date ? e : date).sets, full: e <= date });
  }
  if (!sp) while (out.length && !out[0].sets) out.shift();
  var n = out.length;
  if (n > 1 && !out[n - 1].full && out[n - 1].sets < out[n - 2].sets) out.pop();
  return { sp: sp, weeks: out };
};
/* The session's whole volume against the sessions before it (Tom,
   2026-10-05: "1 line? Overall session volume?", and on the story too).
   Sessions like this one by exercises or muscle groups, never by name: he
   names none (0 of 41 days since June). The last FRAME_VOL_N up to this day, with the trend through
   them; shown only while the trend is up, the rule for anything shared, and
   drawn from zero, so a gain is drawn its true size. */
var FRAME_VOL_N = 12;
TRAIN.volSessions = function (date) {
  /* only sessions like this one (TRAIN.sameSession): a leg day's volume
     beside an arm day's says nothing about either */
  var days = Object.keys(TRAIN.idx.byDate).filter(function (d) { return d === date || (d < date && TRAIN.sameSession(date, d)); })
    .sort().slice(-FRAME_VOL_N);
  /* Each lift against its own level, then averaged, so every lift counts
     the same (Tom, 2026-10-08, "A"): added up in kg, a heavy lift's sets
     outweighed a light one's three to one and the line mostly reported the
     heavy lifts. A lift's level is its mean Top 3 over these sessions; a
     session's point is the mean of its lifts' Top 3 over their level, as a
     percentage, so a lift missing from one session moves nothing. */
  var per = days.map(function (d) {
    var by = {};
    TRAIN.setsOn(d).forEach(function (s) {
      if (TRAIN.counts(s)) (by[s.ex] = by[s.ex] || []).push(TRAIN.volS(s) || (s.r || 0));
    });
    var o = {};
    Object.keys(by).forEach(function (ex) { var t = TRAIN.top3(by[ex]); if (t > 0) o[ex] = t; });
    return o;
  });
  var lvl = {};
  per.forEach(function (o) { for (var ex in o) (lvl[ex] = lvl[ex] || []).push(o[ex]); });
  for (var ex in lvl) lvl[ex] = lvl[ex].reduce(function (a, x) { return a + x; }, 0) / lvl[ex].length;
  return days.map(function (d, i) {
    var ks = Object.keys(per[i]);
    if (!ks.length) return null;
    return [d, ks.reduce(function (a, ex) { return a + per[i][ex] / lvl[ex]; }, 0) / ks.length * 100];
  }).filter(Boolean);
};

/* ── the week ──
   Tom: "I don't want to set targets, I'd rather be told how many times I hit
   a muscle, I'll know if I need to hit more." Sets per muscle, counting half
   a set for a muscle an exercise also works, and how many sessions hit it. */
TRAIN.weekOf = function (date) {
  return Day.shift(date, -((Day.dow(date) - TRAIN.weekStartDow() + 7) % 7));
};

/* ── which records the Records screen shows ── */
TRAIN.recRange = function () {
  var sc = TRAIN.recScope || 'all';
  var sp = sc === 'all' ? null : sc === 'block' ? TRAIN.phaseOn(Day.today()) : TRAIN.phaseByKey(sc);
  return sp ? { from: sp.from, to: sp.to || Day.today(), name: sp.p.name } : {};
};

/* ═══════════════════ SETUP ═══════════════════
   Tom: "a strapped toggle or a set height setting. Manually set if it's a
   toggle or a setting... some machines have settings for ankle and back pads
   as well." So an exercise carries the setup it needs, named by him, each
   either a toggle or a setting, and each SET records its own, because straps
   go on after a couple of working sets.

   A new set takes the setup of the set before it, today or the last time
   the lift was done, until he changes it (Tom, 2027-01-01: "Only my last set
   was seated but unless I update set up then treat all sets after as the
   same"). Until 1.0.130 a session started on last session's FIRST set.

   "The set before" is the last set DONE, with or without setup: a set with
   everything off says everything is off. Until 1.0.84 sets with no setup
   were skipped, so straps taken off on the last set came back on the next
   open. A planned set not yet done says nothing either way. */
TRAIN.lastDid = function (exId, date) {
  return (TRAIN.setsOn(date).filter(function (s) { return s.ex === exId && !TRAIN.pending(s); }).pop() || {}).key;
};
TRAIN.lastSetup = function (exId, date) {
  var did = function (s) { return s.ex === exId && !TRAIN.pending(s); };
  var today = TRAIN.setsOn(date).filter(did);
  if (today.length) return copyObj(today[today.length - 1].su || {});
  var h = TRAIN.historyOf(exId), last = null;
  for (var i = h.length - 1; i >= 0; i--) if (h[i].date < date && did(h[i])) { last = h[i].date; break; }
  if (!last) return {};
  return copyObj(h.filter(function (s) { return s.date === last && did(s); }).pop().su || {});
};
function cleanSetup(exId) {
  var defs = ((TRAIN.exercises()[exId] || {}).setup) || [];
  var su = TRAIN.suFor === exId ? TRAIN.draftSU || {} : {}, out = {}, any = false;
  defs.forEach(function (d) {
    var v = su[d.id];
    if (v == null || v === '' || v === 0) return;
    out[d.id] = d.kind === 'toggle' ? 1 : String(v);
    any = true;
  });
  return any ? out : null;
}
/* What changed between two sets' setup, in words: "Straps" put on, "Straps
   off", "Seat 5", "Seat off" for a setting emptied. With no set before
   (`prev` undefined) it is the whole setup. Nothing that held is said. */
function setupDiff(prev, su, exId) {
  if (prev === undefined) return setupText(su, exId);
  var defs = ((TRAIN.exercises()[exId] || {}).setup) || [];
  var val = function (o, id) { var v = (o || {})[id]; return v == null || v === '' || v === 0 ? '' : String(v); };
  return defs.map(function (d) {
    var a = val(prev, d.id), b = val(su, d.id);
    if (a === b) return '';
    if (d.kind === 'toggle') return b ? d.name : d.name + ' off';
    if (TRAIN.isVer(d)) return b || d.name + ' not marked';
    return b ? d.name + ' ' + b : d.name + ' off';
  }).filter(Boolean).join(' · ');
}
/* A suggestion ticked done is a set done with the setup that carried, so it
   records it, exactly as UPDATE on it would (1.0.87). Until then a ticked
   suggestion stored none, which reads as everything off: the next set lost
   its straps and the row would have said "Straps off". */
TRAIN.carriedSetup = function (exId, date) {
  if (TRAIN.suFor === exId && !TRAIN.suFromSel) return cleanSetup(exId);
  var keep = TRAIN.draftSU, keepFor = TRAIN.suFor;
  TRAIN.suFor = exId; TRAIN.draftSU = TRAIN.lastSetup(exId, date);
  var out = cleanSetup(exId);
  TRAIN.draftSU = keep; TRAIN.suFor = keepFor;
  return out;
};
function setupText(su, exId) {
  if (!su) return '';
  var defs = ((TRAIN.exercises()[exId] || {}).setup) || [];
  return defs.filter(function (d) { return su[d.id] != null && su[d.id] !== '' && su[d.id] !== 0; })
    .map(function (d) { return d.kind === 'toggle' ? d.name : TRAIN.isVer(d) ? String(su[d.id]) : d.name + ' ' + su[d.id]; }).join(' · ');
}
/* How the set felt, one tap, inside its comment box. Tom, 2026-09-22: "Set
   comments should have either an RIR or set quality options". Which one is a
   setting, RIR by default. Both are stored on the set as their own field
   (`rir`, reps in reserve with 5 meaning five or more, and `q`, 1 to 4), so
   switching the setting hides one and loses neither. Tapping the lit one
   again clears it. */
var QUALITY = ['Poor', 'OK', 'Good', 'Great'];

/* ═══════════════════ VERSIONS (1.0.115) ═══════════════════
   Tom, 2026-12-29: "we do need a way to go about when to delineate different
   grips, seated or standing ... We want to know when we're stronger and of
   course, changing context does add noise to the data, but we also want
   things to be organized on the input end", and of Setup, "people are
   confused also by it".

   A VERSION is how a lift is done: grip, width, position, one side or both,
   the cable attachment. Picked from a ready list, no field to make first. It
   lives where setup always did, one field on `exercise.setup` (`kind`
   'pick', `v` 1) and one word on `set.su`. Records, last time and fills
   compare a version with itself only (TRAIN.verOf). Different equipment is a
   different exercise, since the numbers do not compare.
   SETUP is the rest (straps, belt, seat): noted, never compared.

   A set with nothing marked reads as the field's `def`, which he answers
   once ("Count them as"), else what the lift's name says (Seated Cable Row),
   else it stays "Not marked", a version of its own. Nothing is guessed and
   no old set is rewritten. */
TRAIN.VERS = [
  { id: 'v-pos', name: 'Position', opts: [['Standing', /\bstanding\b/i], ['Seated', /\bseated\b/i], ['Lying', /\blying\b/i],
    ['Kneeling', /\bkneeling\b/i], ['Chest supported', /\bchest[ -]supported\b/i]], legacy: /^(stance|position|seated|standing|lying|kneeling)\b/i },
  { id: 'v-grip', name: 'Grip', opts: [['Overhand', /\b(overhand|pronated)\b/i], ['Neutral', /\b(neutral|parallel[ -]grip)\b/i],
    ['Underhand', /\b(underhand|supinated)\b/i], ['Mixed', /\bmixed[ -]grip\b/i]], legacy: /^(grip|overhand|underhand|neutral)\b/i },
  { id: 'v-width', name: 'Width', opts: [['Close', /\b(close|narrow)\b/i], ['Medium', null], ['Wide', /\bwide\b/i]], legacy: /^(width|wide|close|narrow)\b/i },
  { id: 'v-side', name: 'Sides', opts: [['Both sides', null], ['One side', /\b(one|single|1)[ -](arm|leg|side)(ed)?\b|\bunilateral\b/i]],
    legacy: /^(sides?|arms?|isolateral|iso|unilateral|(one|single|1)[ -](arm|leg|side))\b/i },
  { id: 'v-hand', name: 'Attachment', opts: [['Straight bar', /\bstraight[ -]bar\b/i], ['Rope', /\brope\b/i], ['V-bar', /\bv[ -]?bar\b/i],
    ['EZ bar', null], ['Handle', null], ['Cuff', /\bcuff(ed)?\b/i]], legacy: /^(attachment|handle)\b/i,
    only: /\b(cable|rope|v[ -]?bar|pull ?-?downs?|push ?-?downs?|face ?pulls?|cuffed)\b/i },
  /* another machine, bench or bar he chose to keep in one lift (his clean-up
     picks, 2026-12-30). Shown only on a lift that has it, with its own words */
  { id: 'v-kind', name: 'Type', opts: [], legacy: /(?!)/, only: /(?!)/ },
];
TRAIN.GEAR = [['g-straps', 'Straps', 'toggle'], ['g-belt', 'Belt', 'toggle'], ['g-wraps', 'Wraps', 'toggle'], ['g-seat', 'Seat', 'value']];
TRAIN.verGroup = function (d) {
  return TRAIN.VERS.filter(function (g) { return g.id === d.id || (d.v == null && g.legacy.test(d.name || '')); })[0] || null;
};
/* Fields he made by hand before 1.0.115 (Stance, Seated, Isolateral) were all
   versions; his names say so. */
TRAIN.isVer = function (d) { return d.v === 1 || !!TRAIN.verGroup(d); };
TRAIN.verField = function (id) {
  var g = TRAIN.VERS.filter(function (x) { return x.id === id; })[0];
  return g ? { id: g.id, name: g.name, kind: 'pick', v: 1 } : null;
};
/* What a name says about how it is done: {'v-pos': 'Seated'} */
TRAIN.readVer = function (name) {
  var out = {};
  TRAIN.VERS.forEach(function (g) {
    g.opts.some(function (o) { if (o[1] && o[1].test(name || '')) { out[g.id] = o[0]; return true; } return false; });
  });
  return out;
};
/* The version fields of a lift with what an unmarked set reads as. Held
   until the exercise rows change: verOf runs on every set of a redraw. */
TRAIN.verFields = function (exId) {
  var exs = TRAIN.exercises(), c = TRAIN._verC;
  if (!c || c.exs !== exs) c = TRAIN._verC = { exs: exs, f: {} };
  if (c.f[exId]) return c.f[exId];
  var ex = exs[exId] || {}, said = null;
  return (c.f[exId] = (ex.setup || []).filter(TRAIN.isVer).map(function (d) {
    if (d.def == null && d.kind !== 'toggle' && !said) said = TRAIN.readVer(ex.name);
    var g = TRAIN.verGroup(d);
    return { id: d.id, name: d.name, kind: d.kind, def: d.def || (d.kind !== 'toggle' && g && said && said[g.id]) || '' };
  }));
};
TRAIN.verKey = function (exId, su) {
  var f = TRAIN.verFields(exId), out = '';
  for (var i = 0; i < f.length; i++) {
    var v = su && su[f[i].id];
    v = v == null || v === '' || v === 0 ? f[i].def : f[i].kind === 'toggle' ? f[i].name : String(v).trim();
    if (v) out += (out ? '|' : '') + f[i].id + '=' + v.toLowerCase();
  }
  return out;
};
TRAIN.verOf = function (s) { return TRAIN.verKey(s.ex, s.su); };
/* only the version part of a set's setup, for a suggestion built on it */
TRAIN.verSu = function (s) {
  var out = {}, any = false;
  TRAIN.verFields(s.ex).forEach(function (f) { var v = s.su && s.su[f.id]; if (v) { out[f.id] = v; any = true; } });
  return any ? out : undefined;
};
TRAIN.verText = function (exId, su) {
  if (!su) return '';
  return TRAIN.verFields(exId).filter(function (f) { return su[f.id]; })
    .map(function (f) { return f.kind === 'toggle' ? f.name : String(su[f.id]); }).join(' · ');
};
/* What the next SAVE records: the line he set, else what carries. */
TRAIN.suNow = function (exId, date) {
  return TRAIN.suFor === exId && (TRAIN.sel || !TRAIN.suFromSel) ? TRAIN.draftSU || {} : TRAIN.lastSetup(exId, date);
};
TRAIN.verNow = function (exId, date) { return TRAIN.verKey(exId, TRAIN.suNow(exId, date)); };
/* A suggestion says its own version; straps and seat carry from the last
   set done. */
TRAIN.overlaySu = function (exId, carry, su) {
  var out = copyObj(carry || {});
  if (!su || !Object.keys(su).length) return out;
  TRAIN.verFields(exId).forEach(function (f) { delete out[f.id]; });
  Object.keys(su).forEach(function (k) { out[k] = su[k]; });
  return out;
};
/* Every version with sets in it, most sets first. */
TRAIN.verList = function (exId) {
  if (!TRAIN.verFields(exId).length) return [];
  var by = {}, out = [];
  TRAIN.likeOf(exId).forEach(function (s) {
    if (!TRAIN.counts(s)) return;
    var k = TRAIN.verOf(s), o = by[k];
    if (!o) {
      o = by[k] = { key: k, n: 0, name: '' };
      o.name = TRAIN.verFields(exId).map(function (f) {
        var v = s.su && s.su[f.id];
        return !v ? f.def : f.kind === 'toggle' ? f.name : String(v);
      }).filter(Boolean).join(' · ') || 'Not marked';
      out.push(o);
    }
    o.n++;
  });
  return out.sort(function (a, b) { return b.n - a.n; });
};
/* The version HISTORY, GRAPH and the records panel are showing; null is all. */
TRAIN.verPicked = function (exId) {
  var p = TRAIN.verPick;
  return p && p.ex === exId && TRAIN.verList(exId).some(function (v) { return v.key === p.key; }) ? p.key : null;
};
/* `every`: HISTORY's, the sets that name another lift too */
TRAIN.histV = function (exId, every) {
  var k = TRAIN.screen === 'training' && TRAIN.tab !== 'track' ? TRAIN.verPicked(exId) : null, h = every ? TRAIN.everyOf(exId) : TRAIN.likeOf(exId);
  return k == null ? h : h.filter(function (s) { return TRAIN.verOf(s) === k; });
};
/* Lifts here that a new name is only a version of: the same words once the
   grip, position and the rest come off. */
TRAIN.verLifts = function (name) {
  var said = TRAIN.readVer(name), all = TRAIN.exercises();
  if (!Object.keys(said).length) return [];
  var bare = function (nm) {
    TRAIN.VERS.forEach(function (g) { g.opts.forEach(function (o) { if (o[1]) nm = nm.replace(o[1], ' '); }); });
    return TRAIN.liftWords(nm.replace(/\bgrip\b/i, ' ')).sort().join(' ');
  };
  var mine = bare(name);
  if (!mine) return [];
  return Object.keys(all).filter(function (k) { return all[k] && all[k].name && bare(all[k].name) === mine; }).map(function (k) {
    var has = TRAIN.readVer(all[k].name), su = {};
    /* a lift named Seated is not where Standing goes */
    if (Object.keys(said).some(function (g) { return has[g] && has[g] !== said[g]; })) return { words: '' };
    Object.keys(said).forEach(function (g) { if (said[g] !== has[g]) su[g] = said[g]; });
    return { id: k, su: su, words: Object.keys(su).map(function (g) { return su[g]; }).join(' · ') };
  }).filter(function (v) { return v.words; });
};
/* Make sure the lift has a field before a set says something in it. */
TRAIN.needField = function (exId, f) {
  var defs = copyObj((TRAIN.exercises()[exId] || {}).setup || []);
  if (defs.some(function (d) { return d.id === f.id; })) return;
  defs.push(f);
  TRAIN.patchExercise(exId, { setup: defs });
  TRAIN._exC = null;
};
/* He switched version: the suggestions still waiting become that version's
   own last sets, so standing never opens on seated numbers. A version never
   done keeps the numbers there. Nothing he did is touched. `from` {key, su}:
   the change was made on that one set, so only what waits after it follows. */
TRAIN.versionChanged = function (exId, date, from) {
  var mine = TRAIN.mineOn(date, exId), su = from ? from.su : TRAIN.draftSU, ver = TRAIN.verKey(exId, su);
  var picked = TRAIN.sel ? mine.filter(function (s) { return s.key === TRAIN.sel; })[0] : null;
  var did = picked && !TRAIN.pending(picked);
  if (did && !from) return;      /* a set he did: UPDATE decides */
  var at = from ? mine.map(function (s) { return s.key; }).indexOf(from.key) : -1, own = at > -1 && TRAIN.pending(mine[at]);
  var waits = mine.filter(function (s, i) { return TRAIN.pending(s) && (!own || i > at); });
  var prev = TRAIN.lastSetsOf(exId, date, ver);
  var k = mine.filter(function (s) { return (!TRAIN.pending(s) || (own && s.key === from.key)) && !s.warm && TRAIN.verOf(s) === ver; }).length;
  var say = TRAIN.verSu({ ex: exId, su: su });
  waits.forEach(function (s) {
    var ch = { su: say }, p = s.warm ? null : prev[k++];
    if (p) { ch.kg = p.kg || 0; ch.r = p.r || 0; ch.dist = p.dist || 0; ch.dur = p.dur || 0; }
    TRAIN.patchRow('set', date, s.key, ch);
  });
  TRAIN.reindex();
  /* the steppers hold a set he did, or one the change did not reach */
  if (did || (own && waits.every(function (s) { return s.key !== TRAIN.sel; }))) return;
  var keep = TRAIN.draftSU, next = TRAIN.sel ? TRAIN.mineOn(date, exId).filter(function (s) { return s.key === TRAIN.sel; })[0] : prev[k];
  if (next) { loadDraft(next, true); TRAIN.draftSU = keep; }
};
/* One set's setup was changed, in its box, by its comment or by UPDATE. What
   the next SAVE records, and every suggestion waiting after it, follow when
   it is the last set he did or a suggestion itself; a set he did earlier
   moves nothing, and a set he did is never touched (1.0.130). */
TRAIN.setupFollows = function (exId, date, key, su, ver) {
  var on = TRAIN.mineOn(date, exId), at = on.map(function (x) { return x.key; }).indexOf(key), s = on[at];
  if (!s) return;
  var last = TRAIN.lastDid(exId, date) === key, wait = TRAIN.pending(s);
  var sel = on.map(function (x) { return x.key; }).indexOf(TRAIN.sel), selWaits = sel > -1 && TRAIN.pending(on[sel]);
  if (TRAIN.suFor === exId && (sel === at || (last && (sel < 0 || selWaits)) || (wait && selWaits && sel > at))) TRAIN.draftSU = copyObj(su);
  if (ver && (last || wait)) TRAIN.versionChanged(exId, date, { key: key, su: su });
};

/* ── a comment that names a setup is the setup (1.0.130) ──
   Tom, 2027-01-01: "A manual comment must change the setup", on a row that
   read "Seated · Standing": one was his comment, the other the setup that
   carried. So "Seated" typed on a set makes it seated. Hands back the set's
   whole new setup, or null when the comment names none.
   A word counts when the lift already keeps that kind of setup, or when the
   whole comment is setup words; "wide awake" on a lift with no Width says
   nothing. Two of a kind ("seated then standing") say nothing either, and
   nor do "not seated" and "close to failure". */
TRAIN.noteSu = function (exId, note, su) {
  var raw = String(note || '').toLowerCase().trim();
  if (!raw) return null;
  var ex = TRAIN.exercises()[exId] || {}, defs = ex.setup || [], out = copyObj(su || {}), hits = [];
  var esc = function (t) { return String(t).toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/[\s-]+/g, '[ -]?'); };
  var t = raw.replace(/\b(no|not|than|vs|like|as|without)\s+(the\s+|a\s+)?[a-z]+/g, ' ! ').replace(/\bclose\s+to\b/g, ' ! '), rest = t;
  TRAIN.VERS.forEach(function (g) {
    var own = defs.filter(function (d) { return TRAIN.verGroup(d) === g; });
    var f = own.filter(function (d) { return out[d.id]; })[0] || own[0];
    if (!f && g.only && !g.only.test(ex.name || '')) return;
    var opts = g.opts.slice(), low = {};
    opts.forEach(function (o) { low[o[0].toLowerCase()] = 1; });
    /* his own words for this field, off the sets that used them */
    if (f && f.kind !== 'toggle') TRAIN.historyOf(exId).forEach(function (s) {
      var v = s.su && String(s.su[f.id] || '').trim();
      if (v && !low[v.toLowerCase()]) { low[v.toLowerCase()] = 1; opts.push([v, null]); }
    });
    var got = opts.map(function (o) { return { o: o, rx: new RegExp(o[1] ? o[1].source : '\\b' + esc(o[0]) + '\\b', 'i') }; })
      .filter(function (x) { return x.rx.test(t); });
    got.forEach(function (x) { rest = rest.replace(new RegExp(x.rx.source, 'ig'), ' '); });
    if (got.length === 1) hits.push({ g: g, f: f, v: got[0].o[0], plain: !got[0].o[1] });
  });
  var whole = !rest.replace(/\b(grip|bar|arm|stance|position|with|and)\b/g, ' ').replace(/[^a-z!]+/g, '');
  var said = false, before = JSON.stringify(out);
  hits.forEach(function (h) {
    if (!whole && (!h.f || h.plain)) return;
    var f = h.f || TRAIN.verField(h.g.id);
    said = true;
    if (!h.f) TRAIN.needField(exId, f);
    if (f.kind !== 'toggle') out[f.id] = h.v;
    else if (h.g.id === 'v-side' ? h.v === 'One side' : String(f.name).toLowerCase().indexOf(h.v.toLowerCase()) > -1) out[f.id] = 1;
    else delete out[f.id];
  });
  /* straps, a belt, a seat number: only the ones this lift keeps */
  defs.forEach(function (d) {
    if (TRAIN.isVer(d) || !d.name) return;
    var nm = esc(d.name), m;
    if (d.kind === 'toggle') {
      if (!new RegExp('\\b' + nm + '\\b').test(raw)) return;
      said = true;
      if (new RegExp('\\b(no|without|not)\\s+' + nm + '\\b|\\b' + nm + '\\s+off\\b').test(raw)) delete out[d.id];
      else out[d.id] = 1;
    } else if ((m = new RegExp('\\b' + nm + '\\s*:?\\s*(\\d+(?:\\.\\d+)?)\\b').exec(raw))) { said = true; out[d.id] = m[1]; }
  });
  return said && JSON.stringify(out) !== before ? out : null;
};
/* The comment and the setup words beside it, never the same word twice. */
TRAIN.sayOnce = function (note, words) {
  note = String(note || '').trim();
  var has = ' ' + note.toLowerCase().replace(/[^a-z0-9.]+/g, ' ') + ' ';
  return [note, String(words || '').split(' · ').filter(function (w) {
    return w && has.indexOf(' ' + w.toLowerCase().replace(/[^a-z0-9.]+/g, ' ') + ' ') < 0;
  }).join(' · ')];
};

/* ═══════════════════ NAVIGATION ═══════════════════ */

/* ── three warmups in one press ──
   Tom, 2026-09-25, yes, and "warm ups are about 6-12". 40, 60 and 80 percent
   of the working weight for 12, 8 and 6 reps: lighter takes more. The working
   weight is what is typed in the steppers, else today's heaviest working set,
   else the heaviest from last time. Each is rounded down to the exercise's
   step, never below the empty bar on a barbell lift, and one that lands on
   the same weight as the step before is dropped. They go in as warmups the
   app wrote (`warm: 1, plan: 1`), in front of the working sets, so they count
   for nothing until ticked and never count toward volume or records. */
TRAIN.WARMUPS = [[0.4, 12], [0.6, 8], [0.8, 6]];

/* ═════════════════ THE SPREADSHEET EXPORT ═════════════════
   Readable, not restorable, exactly as the master brief requires. One row per
   set is the shape a pivot table wants. */
function exportSheets() {
  var exs = TRAIN.exercises(), cats = TRAIN.cats(), unit = TRAIN.unit();
  var log = [['Date', 'Day', 'Category', 'Exercise', 'Set', 'Weight (' + unit + ')',
              'Weight (kg)', 'Reps', 'Volume (' + unit + ')', 'Distance', 'Seconds',
              'Complete', 'PR', 'Warmup', 'Split', 'Setup', 'Comment', 'Time']];
  var dates = Object.keys(TRAIN.idx.byDate).sort();
  dates.forEach(function (d) {
    var groups = TRAIN.dayGroups(d);
    groups.forEach(function (g) {
      var cat = g.def.cat ? cats[g.def.cat] : null;
      g.sets.forEach(function (s, i) {
        log.push([d, new Date(d + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'short' }),
          cat ? cat.name : '', g.def.name, i + 1,
          Math.round(TRAIN.toUnit(s.kg || 0, unit) * 100) / 100,
          Math.round((s.kg || 0) * 1000) / 1000,
          s.r || 0,
          Math.round(TRAIN.toUnit(TRAIN.volS(s), unit) * 10) / 10,
          s.dist || '', s.dur || '', s.done ? 'yes' : '', s.pr ? 'PR' : '',
          s.warm ? 'yes' : '', s.split ? s.split.text : '', setupText(s.su, s.ex), s.note || '',
          TRAIN.setTime(s) ? clockOf(TRAIN.setTime(s)) : '']);
      });
    });
  });

  var days = [['Date', 'Day', 'Session', 'Training block', 'Exercises', 'Sets', 'Reps', 'Volume (' + unit + ')',
               'Start', 'End', 'Minutes', 'Comment']];
  dates.forEach(function (d) {
    var sets = TRAIN.setsOn(d), sess = Rec.get('session', d, '') || {};
    var reps = 0, vol = 0, ex = {};
    sets.forEach(function (s) { reps += s.r || 0; vol += TRAIN.volS(s); ex[s.ex] = 1; });
    var mins = sess.start && sess.end
      ? Math.floor((Date.parse(sess.end) - Date.parse(sess.start)) / 60000) : '';
    var inBlock = TRAIN.phaseOn(d);
    days.push([d, new Date(d + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'short' }),
      sess.name || '', inBlock ? inBlock.p.name : '',
      Object.keys(ex).length, sets.length, reps,
      Math.round(TRAIN.toUnit(vol, unit)), sess.start ? clockOf(sess.start) : '',
      sess.end ? clockOf(sess.end) : '', mins, sess.note || '']);
  });

  var records = [['Exercise', 'Category', 'Sessions', 'Sets', 'Max weight (' + unit + ')',
                  'On', 'Max reps', 'Est 1RM (' + unit + ')']];
  Object.keys(exs).forEach(function (id) {
    var r = TRAIN.recordsFor(id);
    if (!r.sets) return;
    var cat = exs[id].cat ? cats[exs[id].cat] : null;
    records.push([exs[id].name, cat ? cat.name : '', r.workouts, r.sets,
      r.maxWeight ? Math.round(TRAIN.toUnit(r.maxWeight.kg, unit) * 10) / 10 : '',
      r.maxWeight ? r.maxWeight.date : '',
      r.maxReps ? r.maxReps.r : '',
      r.max1rm ? Math.round(TRAIN.toUnit(TRAIN.e1rmS(r.max1rm), unit) * 10) / 10 : '']);
  });

  return [
    { name: 'Log', rows: log, widths: [11, 5, 12, 26, 5, 11, 11, 6, 11, 8, 8, 9, 5, 8, 10, 20, 30] },
    { name: 'Sessions', rows: days, widths: [11, 5, 16, 18, 10, 6, 6, 12, 7, 7, 8, 30] },
    { name: 'Records', rows: records, widths: [26, 12, 9, 6, 14, 11, 9, 14] },
  ];
}

/* ═══════════════════ FIRST RUN ═══════════════════ */

/* ── the whole store, then live sync's first answer ──
   Rec.ready fires on localStorage alone when IndexedDB is slow, and on an
   iPad's Safari the quick half is full, so rows written since then (a
   client's lifts and groups among them) are in IndexedDB only. Anything that
   decides "this client has none" and writes waits for Rec.whole, and, when
   signed in, for the first answer of live sync (the top document's: a frame
   in COACH has no connection of its own). IndexedDB failing outright means
   this page may never see every row, so nothing is written on its say. */
TRAIN.whole = false;

/* ── one name, one lift, on a client (1.0.105) ──
   Tom, 2026-12-11: "redundant names that dirty up my records with Jay and
   Marc". Two live lifts on one client with the same name (case and spaces
   aside) are one movement: the copy with the most sets keeps its id, name,
   group and step, and every set, routine entry, goal, superset and day order
   of the other moves onto it through Merge Into (TRAIN.mergeExercise), which
   carries a favourite, a note and setup fields across. Nothing is deleted
   but the emptied name. Ties keep the lift that is not a starter copy.
   "Unnamed lift" is left alone: it is not a name. Only on a client's
   profile, and only once the whole store is in. */
TRAIN.foldNames = function () {
  var ex = TRAIN.exercises(), by = {}, n = 0;
  var sets = {};
  Rec.all('set').forEach(function (r) {
    var e = r.payload && r.payload.ex;
    if (e && !r.deleted) sets[e] = (sets[e] || 0) + 1;
  });
  Object.keys(ex).forEach(function (id) {
    var nm = String(ex[id].name || '').trim().toLowerCase().replace(/\s+/g, ' ');
    if (!nm || nm === 'unnamed lift') return;
    (by[nm] || (by[nm] = [])).push(id);
  });
  Object.keys(by).forEach(function (nm) {
    var g = by[nm];
    if (g.length < 2) return;
    g.sort(function (a, b) {
      return (sets[b] || 0) - (sets[a] || 0) ||
        ((a.indexOf('seed-') === 0) - (b.indexOf('seed-') === 0)) ||
        (a < b ? -1 : 1);
    });
    g.slice(1).forEach(function (id) {
      if (TRAIN.mergeExercise(id, g[0])) n++;
    });
  });
  if (n) console.warn('[train] joined ' + n + ' lift(s) that had the same name as another');
  return n;
};

/* ── starters nobody uses, off a client's list (1.0.105) ──
   The seeding above ran on half a store on the iPad and wrote the hundred
   starters onto Marc's list in one second (2026-12-09, 120 rows, 87 never
   used), beside his own lifts under his own names. On a client with a list
   of their own (10 lifts or more not from the starters), a starter copy with
   no set, no routine entry, no goal, no superset and no place in a day's
   order, untouched for a day, is taken off. It is a tombstone, and the
   starter comes back by name from + whenever it is wanted. A client still
   on the starter list keeps it all. */
TRAIN.pruneSeeds = function () {
  if (!CLIENT) return 0;
  var ex = TRAIN.exercises(), ids = Object.keys(ex);
  var own = ids.filter(function (id) { return id.indexOf('seed-') !== 0; }).length;
  if (own < 10) return 0;
  var used = {};
  Rec.all('set').forEach(function (r) { if (r.payload && r.payload.ex) used[r.payload.ex] = 1; });
  ['progex', 'goal'].forEach(function (t) {
    Rec.all(t).forEach(function (r) { if (r.payload && r.payload.ex) used[r.payload.ex] = 1; });
  });
  Rec.all('sgroup').forEach(function (r) {
    if (r.payload && Array.isArray(r.payload.ex)) r.payload.ex.forEach(function (e) { used[e] = 1; });
  });
  Rec.all('session').forEach(function (r) {
    if (r.payload && Array.isArray(r.payload.order)) r.payload.order.forEach(function (e) { used[e] = 1; });
  });
  var day = new Date(Date.now() - 864e5).toISOString(), n = 0;
  ids.forEach(function (id) {
    if (id.indexOf('seed-') !== 0 || used[id]) return;
    var row = Rec.row('exercise', null, id);
    if (!row || String(row.updated_at) > day) return;
    Rec.del('exercise', null, id);
    n++;
  });
  if (n) { TRAIN._exC = null; TRAIN._musC = null; TRAIN.reindex(); console.warn('[train] took ' + n + ' unused starter lift(s) off this client'); }
  return n;
};

/* ═════════════════════════════════════════════════════════════════════════
   WRITING THE LOG (moved off the page 2027-01-02)

   Every press that writes the log is one call here: it writes the rows, puts
   the index and the day's tick right, and hands back what happened. The
   screen does the rest: what to say, draw, buzz or undo. What can be undone
   hands back `undo`, which puts every row back as it was and draws nothing.
   ═════════════════════════════════════════════════════════════════════════ */
TRAIN.exactW = null;
/* A set as its boxes say it: `txt` holds the words in each box he can see
   (w, r, d, t). Null when nothing he could log is there. */
TRAIN.readSet = function (exId, txt) {
  var f = TRAIN.fieldsOf(exId);
  var val = function (k) {
    var v = txt[k] == null ? '' : txt[k];
    if (v === '') return null;
    var n = k === 't' ? TRAIN.parseTime(v) : k === 'r' ? TRAIN.readReps(v) : parseFloat(v);
    return isNaN(n) ? null : n;
  };
  if (f.every(function (k) { return !val(k); })) return null;
  var w = val('w'), x = TRAIN.exactW, unit = TRAIN.unit(exId);
  return {
    kg: w ? (x && x.ex === exId && x.u === unit && x.shown === txt.w ? x.kg : TRAIN.toKg(w, unit)) : 0,
    r: val('r') || 0, dist: val('d') ? TRAIN.toKm(val('d')) : 0, dur: val('t') || 0,
    su: cleanSetup(exId),
  };
};
/* The numbers stay in the steppers after SAVE, as in FitNotes, so the same
   set again is one more tap. They stay as ghosts (2026-10-23), so a
   different number is typed straight over them. */
TRAIN.keepTyped = function (txt) {
  ['w', 'r', 'd', 't'].forEach(function (k) {
    TRAIN[GHOSTS[k]] = txt[k] == null ? null : txt[k];
    TRAIN[DRAFTS[k]] = txt[k] == null ? null : '';
  });
};
/* The record this set holds, all-time or in its training block; else null. */
TRAIN.recordHit = function (exId, date, key) {
  if (Rec.setting(APP.id, 'trackPRs') === 0) return null;
  return TRAIN.recordHits(exId, date).filter(function (h) { return h.s.key === key; })[0] || null;
};
/* SAVE, and UPDATE when a set is picked (`TRAIN.sel`). `fields` is from
   readSet. `fresh` is a new set, `filled` a placeholder filled, `did` that it
   is a set done now, so afterSet follows. */
TRAIN.saveSet = function (exId, date, fields) {
  /* a placeholder waiting is what this SAVE fills, picked or not */
  if (!TRAIN.sel) {
    var hole = TRAIN.mineOn(date, exId).filter(TRAIN.blankSet)[0];
    if (hole) TRAIN.sel = hole.key;
  }
  if (TRAIN.sel) {
    var selKey = TRAIN.sel, was = Rec.get('set', date, selKey);
    /* Pressing UPDATE on a planned set is doing it, so the plan comes off.
       The tick box is not touched: it is his mark. */
    var upd = { kg: fields.kg, r: fields.r, dist: fields.dist, dur: fields.dur, u: TRAIN.unit(exId), plan: 0 };
    if (((TRAIN.exercises()[exId] || {}).setup || []).length) upd.su = fields.su || undefined;
    TRAIN.patchSet(TRAIN.sel, date, upd);
    TRAIN.sel = null;
    /* the last set he did, changed: what waits follows */
    if (was && !TRAIN.pending(was)) TRAIN.setupFollows(exId, date, selKey, fields.su || {}, TRAIN.verKey(exId, was.su) !== TRAIN.verKey(exId, fields.su));
    TRAIN.recomputePRs([exId]);
    /* Updating a planned set that was not done yet is doing it. */
    return { key: selKey, fresh: false, filled: !!(was && TRAIN.blankSet(was)),
      hit: TRAIN.recordHit(exId, date, selKey), did: !!(was && was.plan && !was.done) };
  }
  var key = TRAIN.addSet(exId, date, fields);
  if (Rec.setting(APP.id, 'trackPRs') !== 0 && (fields.kg !== 0 || TRAIN.goesBelow(exId)) && fields.r > 0) TRAIN.recomputePRs([exId]);
  return { key: key, fresh: true, filled: false, hit: TRAIN.recordHit(exId, date, key), did: true };
};
/* The tick box on a set. A suggestion ticked takes the setup he is on. */
TRAIN.tickSet = function (s, date) {
  var tick = { done: s.done ? 0 : 1 };
  if (tick.done && TRAIN.pending(s) && ((TRAIN.exercises()[s.ex] || {}).setup || []).length) {
    var csu = TRAIN.overlaySu(s.ex, TRAIN.carriedSetup(s.ex, date), s.su);
    if (Object.keys(csu).length) tick.su = csu;
  }
  return TRAIN.patchSet(s.key, date, tick);
};
/* After a set is done: `rest` the seconds to rest, `end` that the session is
   over, `next` the superset's next exercise. A superset set to hold the rest
   timer starts it only after its last exercise, which is FitNotes' "until a
   full round". The rest timer starts from the tick box only (`byTick`),
   never from SAVE or UPDATE. Tom, 2026-09-25: "saving a set should NOT start
   the timer, only marking it as done". */
TRAIN.afterSet = function (exId, date, byTick) {
  var grp = TRAIN.groupOf(date, exId), members = grp ? grp.live : [], out = { rest: null, end: false, next: null };
  var lastOfRound = !grp || members[members.length - 1] === exId;
  if (byTick && Rec.setting(APP.id, 'restAuto') !== 0 && (!grp || !grp.g.resthold || lastOfRound)) {
    out.rest = (TRAIN.exercises()[exId] || {}).rest || 0;
  }
  TRAIN.sessionGoing(date);
  out.end = Rec.setting(APP.id, 'workoutTimerStop') === 1 && TRAIN.liveDay(date) && !TRAIN.setsOn(date).some(TRAIN.pending);
  if (grp && grp.g.jump && members.length > 1) {
    var next = members[(members.indexOf(exId) + 1) % members.length];
    if (next && next !== exId) out.next = next;
  }
  return out;
};
/* END SESSION: `{start, end}`, or null for one already ended. */
TRAIN.closeSession = function (date, sn) {
  sn = +sn || TRAIN.activeSn(date);
  var s = Rec.get('session', date, TRAIN.snKey(sn)) || {}, last = TRAIN.lastTime(date, sn), now = Date.now();
  if (s.end) return null;
  var end = last && now - last > TRAIN.FORGOT ? last : now, ch = { end: new Date(end).toISOString() };
  if (!s.start) { var f = TRAIN.firstTime(date, sn); if (f) ch.start = new Date(f).toISOString(); }
  TRAIN.patchSession(date, ch, sn);
  return { start: ch.start || s.start, end: ch.end };
};

/* ── sets put in ── */
/* The same set again, under it, as a suggestion: its comment comes too (Tom,
   2026-12-05: "copy set ... with that sets comment as well"). */
TRAIN.copySet = function (key, date) {
  var p = Rec.get('set', date, key);
  if (!p) return null;
  p.done = 0; p.plan = 1; p.pr = 0; p.prf = 0; p.ord = (p.ord || 0) + 0.5;
  delete p.at; delete p['in'];
  var id = TRAIN.newId();
  Rec.set('set', date, id, p);
  TRAIN.reindex();
  return id;
};
/* Past sets onto a day as suggestions: numbers, comment, warmup mark and
   setup, after that lift's sets in the session on screen. */
TRAIN.putSets = function (list, date) {
  if (!list || !list.length) return 0;
  var ord = TRAIN.nextOrd(list[0].ex, date);
  list.forEach(function (s, i) {
    var p = {
      ex: s.ex, kg: s.kg || 0, r: s.r || 0, u: s.u, done: 0, plan: 1, pr: 0, prf: 0,
      dist: s.dist || 0, dur: s.dur || 0, note: String(s.note || ''), ord: ord + i,
    };
    /* the warmup mark as stored; a comment that says "wu" still says it */
    var raw = Rec.get('set', s.date, s.key) || {};
    if (raw.warm != null) p.warm = raw.warm ? 1 : 0;
    if (raw.also === 0) p.also = 0;
    if (raw.su || s.su) p.su = copyObj(raw.su || s.su);
    Rec.set('set', date, TRAIN.newId(), TRAIN.stampSn(p, date));
  });
  TRAIN.reindex();
  TRAIN.assertTick(date);
  return list.length;
};
/* Last time's working sets, asked for: how many went in. */
TRAIN.putPrevious = function (exId, date) {
  var prev = TRAIN.fillSetsOf(exId, date);
  if (!prev.length) return 0;
  var n = writeFilled(exId, date, prev.map(function (x) { return { kg: x.kg, r: x.r, dist: x.dist, dur: x.dur, su: TRAIN.verSu(x) }; }));
  TRAIN.reindex();
  TRAIN.assertTick(date);
  return n;
};
/* Warmups before the first set, up to `typed` (the weight in the box), else
   the day's heaviest, else last time's. `{n}`, or `{no, bad}` with why not. */
TRAIN.putWarmups = function (exId, date, typed) {
  var ex = TRAIN.exercises()[exId] || {};
  var mine = TRAIN.mineOn(date, exId);
  if (mine.some(function (s) { return s.warm && s.plan; })) return { no: 'Warmups are already in', bad: false };
  var heaviest = function (list) {
    return list.reduce(function (m, s) { return !s.warm && s.kg > m ? s.kg : m; }, 0);
  };
  var work = typed > 0 ? TRAIN.toKg(typed, TRAIN.unit(exId)) : heaviest(mine) || heaviest(TRAIN.lastSetsOf(exId, date));
  if (!(work > 0)) return { no: 'Type the working weight first', bad: true };
  var unit = TRAIN.unit(exId), inc = TRAIN.increment(ex), workU = TRAIN.toUnit(work, unit);
  var bar = TRAIN.isBarbell(ex) ? TRAIN.toUnit(TRAIN.barKg(unit).kg, unit) : 0;
  var list = [], last = -1;
  TRAIN.WARMUPS.forEach(function (w) {
    var v = Math.floor(workU * w[0] / inc + 1e-6) * inc;
    if (v < bar) v = bar;
    v = Math.round(v * 100) / 100;
    if (!(v > 0) || v >= workU || v === last) return;
    last = v;
    list.push({ v: v, r: w[1] });
  });
  if (!list.length) return { no: 'Too light for warmups', bad: true };
  var first = mine.length ? Math.min.apply(null, mine.map(function (s) { return s.ord || 0; }))
    : TRAIN.setsOn(date).length + 1;
  list.forEach(function (w, i) {
    Rec.set('set', date, TRAIN.newId(), TRAIN.stampSn({
      ex: exId, kg: TRAIN.toKg(w.v, unit), r: w.r, u: unit, done: 0, plan: 1, warm: 1, pr: 0, prf: 0,
      dist: 0, dur: 0, note: '', ord: mine.length ? first - (list.length - i) / (list.length + 1) : first + i,
    }, date));
  });
  TRAIN.reindex();
  TRAIN.assertTick(date);
  return { n: list.length };
};
/* LOG ALL: a routine day onto a date. Returns how many exercises it has. */
TRAIN.putProgramDay = function (dayKey, date, o) {
  o = o || {};
  /* an open slot with nothing picked is left out: there is no exercise to
     fill in yet, and it stays on the routine to be picked */
  var items = TRAIN.exercisesOf(dayKey).filter(function (it) { return !!it.x.ex; }), order = [];
  TRAIN.rememberPlan(date, items.map(function (it) { return it.x; }));
  var have = {};
  TRAIN.setsOn(date).forEach(function (s) { have[s.ex] = 1; });
  items.forEach(function (it) {
    if (order.indexOf(it.x.ex) < 0) order.push(it.x.ex);
    if (have[it.x.ex]) return;
    writeFilled(it.x.ex, date, o.suggest ? TRAIN.suggestFill(it.x, date) : TRAIN.fillFor(it.x, date, true));
    have[it.x.ex] = 1;
  });
  var prior = TRAIN.dayGroups(date).map(function (g) { return g.ex; })
    .filter(function (x) { return order.indexOf(x) < 0; });
  /* A routine day is a named session: it is compared with the last time that
     day was done. A name already on the day stays. */
  var day = Rec.get('progday', null, dayKey) || {}, ch = { order: prior.concat(order), pday: dayKey };
  if (day.name && !(Rec.get('session', date, '') || {}).name) ch.name = day.name;
  TRAIN.patchSession(date, ch);
  TRAIN.planSupersets(date, dayKey);
  TRAIN.reindex();
  TRAIN.assertTick(date);
  return items.length;
};
/* One exercise of a routine onto a date: its exercise and how many sets went
   in, 0 when it was there already. */
TRAIN.putProgramLift = function (key, date) {
  var px = Rec.get('progex', null, key);
  if (!px) return null;
  TRAIN.rememberPlan(date, [px]);
  var have = TRAIN.mineOn(date, px.ex).length > 0;
  var made = have ? 0 : writeFilled(px.ex, date, TRAIN.fillFor(px, date, false));
  if (made) { TRAIN.reindex(); TRAIN.assertTick(date); }
  TRAIN.planSupersets(date, px.day);
  var day = Rec.get('progday', null, px.day) || {};
  if (day.name && !(Rec.get('session', date, '') || {}).name) TRAIN.patchSession(date, { name: day.name });
  return { ex: px.ex, made: made };
};

/* ── sets taken off ── */
/* Takes these sets (`{date, key}`) off the log and hands back every payload,
   for the undo. */
function takeSets(list) {
  return list.map(function (v) {
    var h = { date: v.date, key: v.key, p: Rec.get('set', v.date, v.key) };
    Rec.del('set', v.date, v.key);
    return h;
  });
}
function putBack(held) { held.forEach(function (h) { if (h.p) Rec.set('set', h.date, h.key, h.p); }); }
function settle(days) { TRAIN.reindex(); days.forEach(TRAIN.assertTick); }
function daysIn(list) { var d = {}; list.forEach(function (v) { d[v.date] = 1; }); return Object.keys(d); }

TRAIN.dropSet = function (key, date) {
  var held = takeSets([{ date: date, key: key }]);
  settle([date]);
  return { undo: function () { putBack(held); settle([date]); } };
};
/* A lift out of the session on screen; null when it has no sets there. */
TRAIN.dropFromDay = function (date, exId) {
  var gone = TRAIN.mineOn(date, exId).map(function (s) { return { date: date, key: s.key }; });
  if (!gone.length) return null;
  var held = takeSets(gone);
  settle([date]);
  return { n: held.length, undo: function () { putBack(held); settle([date]); } };
};
/* A lift and every set of it. */
TRAIN.dropLift = function (id) {
  var ex = TRAIN.exercises()[id], held = takeSets(TRAIN.historyOf(id).slice()), days = daysIn(held);
  Rec.del('exercise', null, id);
  settle(days);
  return { ex: ex, n: held.length, undo: function () { Rec.set('exercise', null, id, ex); putBack(held); settle(days); } };
};
/* A lift that is not a movement: its sets become a line in each day's
   session comment, and it goes. */
TRAIN.liftToComments = function (id) {
  var ex = TRAIN.exercises()[id], hist = TRAIN.historyOf(id).slice(), byDay = {}, lines = {}, sess = {};
  hist.forEach(function (s) { (byDay[s.date] || (byDay[s.date] = [])).push(s); });
  var days = Object.keys(byDay).sort();
  days.forEach(function (d) { lines[d] = TRAIN.tidyNoteLine(id, ex, byDay[d]); });
  days.forEach(function (d) {
    var cur = Rec.get('session', d, '');
    sess[d] = cur ? copyObj(cur) : null;
    var note = cur && cur.note ? String(cur.note) : '';
    TRAIN.patchSession(d, { note: note ? note + '\n' + lines[d] : lines[d] });
  });
  var held = takeSets(hist), gone = copyObj(Rec.get('exercise', null, id));
  Rec.del('exercise', null, id);
  TRAIN._exC = null;
  settle(days);
  return { ex: ex, undo: function () {
    Rec.set('exercise', null, id, gone);
    putBack(held);
    days.forEach(function (d) { if (sess[d]) Rec.set('session', d, '', sess[d]); else Rec.del('session', d, ''); });
    TRAIN._exC = null;
    settle(days);
  } };
};
/* Delete Training History: the sets between two dates, of one lift or all. */
TRAIN.setsBetween = function (from, to, only) {
  var out = [];
  Object.keys(TRAIN.idx.byDate).forEach(function (d) {
    if (d < from || d > to) return;
    TRAIN.idx.byDate[d].forEach(function (s) { if (!only || s.ex === only) out.push({ date: d, key: s.key }); });
  });
  return out;
};
/* `whole` takes each day's session row with its sets. */
TRAIN.dropHistory = function (list, whole) {
  var days = daysIn(list), held = takeSets(list), sessions = [];
  if (whole) days.forEach(function (d) {
    ['', '2'].forEach(function (k) {
      var s = Rec.get('session', d, k);
      if (s) { sessions.push({ date: d, key: k, p: s }); Rec.del('session', d, k); }
    });
  });
  settle(days);
  return { undo: function () {
    putBack(held);
    sessions.forEach(function (s) { Rec.set('session', s.date, s.key || '', s.p); });
    settle(days);
  } };
};

/* ── two sessions in one day ── */
TRAIN.openSecond = function (date) {
  if (!Rec.has('session', date, '2')) Rec.set('session', date, '2', { made: Date.now() });
  TRAIN.pickSn(date, 2);
};
/* Taking the second session away moves its lifts into session 1 and keeps
   its words in session 1's comment, so nothing he wrote is lost. */
TRAIN.joinSessions = function (date) {
  var two = Rec.get('session', date, '2'), moved = [];
  TRAIN.setsOn(date).forEach(function (s) {
    if (TRAIN.snOf(s) !== 2) return;
    moved.push(s.key);
    TRAIN.patchRow('set', date, s.key, { sn: undefined });
  });
  var one = copyObj(Rec.get('session', date, '') || null);
  if (two && (two.name || two.note)) {
    var add = [two.name, two.note].filter(Boolean).join(': ');
    var was = String((one || {}).note || '').trim();
    TRAIN.patchSession(date, { note: was ? was + '\n' + add : add });
  }
  Rec.del('session', date, '2');
  TRAIN.pickSn(date, 1);
  TRAIN.reindex();
  return { undo: function () {
    if (two) Rec.set('session', date, '2', two);
    if (one) Rec.set('session', date, '', one); else Rec.del('session', date, '');
    moved.forEach(function (k) { TRAIN.patchRow('set', date, k, { sn: 2 }); });
    TRAIN.pickSn(date, 2);
    TRAIN.reindex();
  } };
};
/* One lift's sets in one session to the other; returns which it went to. */
TRAIN.switchSession = function (date, exId, from) {
  var to = from === 2 ? 1 : 2;
  TRAIN.setsOn(date).forEach(function (s) {
    if (s.ex !== exId || TRAIN.snOf(s) !== from) return;
    TRAIN.patchRow('set', date, s.key, { sn: to === 2 ? 2 : undefined });
  });
  if (to === 2 && !Rec.has('session', date, '2')) Rec.set('session', date, '2', { made: Date.now() });
  TRAIN.reindex();
  return to;
};
TRAIN.makeSuperset = function (date, ids) {
  var n = TRAIN.liveGroups(date).length, key = TRAIN.newId();
  /* a leftover whose lifts have gone lets go of these, so none is in two */
  TRAIN.groupsOn(date).forEach(function (x) {
    var had = x.g.ex || [], left = had.filter(function (id) { return ids.indexOf(id) < 0; });
    if (left.length === had.length) return;
    if (left.length > 1) TRAIN.patchRow('sgroup', date, x.key, { ex: left });
    else Rec.del('sgroup', date, x.key);
  });
  Rec.set('sgroup', date, key, { name: 'Superset ' + (n + 1), slot: n % TRAIN.SLOTS, ex: ids, jump: 1, resthold: 0 });
  return key;
};

/* ── routines built here ── */
TRAIN.newProgram = function (name) {
  var id = TRAIN.newId();
  Rec.set('program', null, id, { name: name, ord: Object.keys(TRAIN.programs()).length });
  return id;
};
TRAIN.newProgDay = function (progId, name) {
  var id = TRAIN.newId();
  Rec.set('progday', null, id, { program: progId, name: name, ord: TRAIN.daysOf(progId).length });
  return id;
};
TRAIN.addToProgDay = function (dayKey, exId) {
  var id = TRAIN.newId();
  Rec.set('progex', null, id, { day: dayKey, ex: exId, ord: TRAIN.exercisesOf(dayKey).length, fill: 1, sets: [] });
  return id;
};
/* One pick fills the slot in every week of the program: FORGE gives a slot
   the same id in each week, and the client chose it once. */
TRAIN.fillSlot = function (key, exId) {
  var me = Rec.get('progex', null, key) || {}, fk = me.slot && me.slot.fk, src = String(key).replace(/-\d+-\d+$/, '-');
  Rec.patch('progex', null, key, { ex: exId });
  if (fk) Rec.all('progex').forEach(function (r) {
    var v = r.payload || {};
    if (r.key !== key && r.key.indexOf(src) === 0 && v.slot && v.slot.fk === fk && !v.ex) Rec.patch('progex', null, r.key, { ex: exId });
  });
};
TRAIN.twinProgram = function (progId) {
  var prog = TRAIN.programs()[progId];
  if (!prog) return null;
  var newId = TRAIN.newId();
  Rec.set('program', null, newId, { name: prog.name + ' (copy)', ord: Object.keys(TRAIN.programs()).length });
  TRAIN.daysOf(progId).forEach(function (d) {
    var dayId = TRAIN.newId();
    Rec.set('progday', null, dayId, { program: newId, name: d.d.name, ord: d.d.ord || 0 });
    TRAIN.exercisesOf(d.key).forEach(function (it) {
      var x = copyObj(it.x);
      x.day = dayId;
      Rec.set('progex', null, TRAIN.newId(), x);
    });
  });
  return newId;
};
TRAIN.dropProgram = function (progId) {
  TRAIN.daysOf(progId).forEach(function (d) {
    TRAIN.exercisesOf(d.key).forEach(function (it) { Rec.del('progex', null, it.key); });
    Rec.del('progday', null, d.key);
  });
  Rec.del('program', null, progId);
};
TRAIN.dropProgDay = function (dayKey) {
  var d = Rec.get('progday', null, dayKey), items = TRAIN.exercisesOf(dayKey);
  items.forEach(function (it) { Rec.del('progex', null, it.key); });
  Rec.del('progday', null, dayKey);
  return { undo: function () {
    Rec.set('progday', null, dayKey, d);
    items.forEach(function (it) { Rec.set('progex', null, it.key, it.x); });
  } };
};
TRAIN.dropProgLift = function (key) {
  var px = Rec.get('progex', null, key);
  Rec.del('progex', null, key);
  return { undo: function () { Rec.set('progex', null, key, px); } };
};
