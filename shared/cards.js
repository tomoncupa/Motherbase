/* What HOME's cards say: the reading halves of the cards on his 1920 board,
   and what a press on them writes.

   Moved out of index.html on 2026-12-30, when the Main Menu was built a
   second time as a Windows program (desktop/native). HOME and that program
   both ask this file, so the two cannot disagree. No drawing in here and no
   document: it runs in a page and in a C# program alike.

   A card answers with plain data: `none` when there is nothing to show,
   else its parts in the order they are read. What a press does is `act`, a
   list handed back to `Cards.act`, which writes it and answers with what to
   say and how to take it back. What was unfolded is kept in `Cards.open` until the program closes, never saved.

   Needs records.js, day.js, journal.js, today.js, tasks.js, quests.js, goals.js,
   measure.js, dose.js, muscles.js and element.js. */
(function (g) {
'use strict';
if (g.Cards) return;

const R = () => g.Rec, D = () => g.Day, J = () => g.Journal;
const today = () => D().today(), shift = (d, n) => D().shift(d, n);
const notes = () => R().all('note');
const measure = (d, id) => (typeof Measure !== 'undefined' ? Measure : g.Measure).value(d, id);

/* ── small things every card says the same way ── */
const MIN2 = m => { m = ((Math.round(m) % 1440) + 1440) % 1440; const h = Math.floor(m / 60), x = m % 60; return (h % 12 === 0 ? 12 : h % 12) + ':' + String(x).padStart(2, '0') + (h < 12 ? 'am' : 'pm'); };
const MONTHS = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];
const whole = v => Math.round(Math.abs(v)).toLocaleString();
/* a piece he turned off on the card's menu is named in `cfg.off` */
const partOn = (cfg, id) => !(cfg && cfg.off && cfg.off.indexOf(id) > -1);
const open = {};

/* A block's own link first, then one written into its note, plain or as
   [label](address). Only http and https, and the suite's own addresses: a
   note is text a person typed. */
const LINK_OK = /^https?:\/\//i;
const LINK_RE = /\[[^\]]{1,120}\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<>"']+)/i;
function linkIn(x) {
  if (x && x.link && (LINK_OK.test(x.link) || (typeof UI !== 'undefined' && UI.spot ? UI.spot(x.link) : /^mb:/.test(x.link)))) return x.link;
  const m = LINK_RE.exec(String((x && x.note) || ''));
  return m ? (m[1] || m[2]) : null;
}

/* ── what a card is called, and its drawing ──
   Tom, 2026-12-31: "We need to distuiguish better between widgets,
   especially ones from the same module". Two cards both said TODAY, and
   every card of one app wore that app's icon. So a name says what is on the
   card, no two are the same, and each has a drawing of its own (a role in
   icons.js) in its app's colour. These are the cards Main Menu.exe draws
   too; the rest have theirs in index.html (`nm` and WIC). */
const FACE = {
  today: ['TODAY\u2019S SCHEDULE', 'timer'], next: ['NEXT 3 TASKS', 'done'], thisweek: ['GOALS THIS WEEK', 'goal'],
  logcal: ['CAL', 'calendar'], logweek: ['LOG WEEK', 'log'], workdone: ['WORK DONE', 'chart'], eat: ['WHAT TO EAT', 'eat'],
  toweigh: ['ELEMENT DOSES', 'water'], flow: ['FLOW', 'map'], lockedin: ['CONSISTENCY', 'energy'], bodyheat: ['BODY HEATMAP', 'body'], weight: ['WEIGHT', 'weight'],
};
/** the name on the card as it is set, since two copies can show two things */
function nameOf(cfg) {
  const t = cfg.t;
  if (t === 'today' && cfg.q) return 'TODAY IN SHORT';
  if (t === 'next' && cfg.n === 1) return 'NEXT TASK';
  if (t === 'logweek' && cfg.days === 3) return 'LOG 3 DAYS';
  if (t === 'weight' && cfg.v === 'avg') return 'AVG WEIGHT \u00b7 ' + String(zoomDaysName(WEIGHT_DAYS, cfg.days || 7)).toUpperCase();
  if (t === 'weight') return weightName(zoomDays(cfg, cfg.days || 90));
  return FACE[t] ? FACE[t][0] : '';
}

/* ══════════════ widgets taken off ══════════════
   A board that still carries one gets the widget that shows the same, in the
   same spot. In memory only: the board is saved when he next changes it, never
   on open. `to` is that widget, none when nothing takes the spot; `set` is how
   it has to be set to show what the old card showed; `many` is for a card that
   can stand beside another of its kind. Two that become one add up: a board
   with MONEY IN and MONEY OUT gets one MONEY with both.
   2026-10-01 took off the first three (Tom: "make sure we don't lose any actual
   function"), 2026-12-31 the rest. The native Main Menu asks this too. */
const without = (c, keep, all) => all.filter(k => keep.indexOf(k) < 0).concat((c.off || []).filter(k => all.indexOf(k) < 0));
const MONEY = ['in', 'out', 'net'];
const RETIRED = {
  protein: { to: 'macros' }, calories: { to: 'macros' }, arcw: { to: 'todo' },
  calendar: { to: 'logcal' }, log: { to: 'today' }, projects: { to: 'projtasks' }, year: {}, apps: {},
  next1: { to: 'next', set: () => ({ n: 1 }) },
  drinks: { to: 'toweigh', set: c => ({ off: (c.off || []).filter(k => k === 'sub') }) },
  streaks: { to: 'ticks', set: () => ({ onrun: 1 }) },
  moneyin: { to: 'money', set: c => ({ off: without(c, ['in'], MONEY) }) },
  moneyout: { to: 'money', set: c => ({ off: without(c, ['out'], MONEY) }) },
  moneynet: { to: 'money', set: c => ({ off: without(c, ['net'], MONEY) }) },
  nextbill: { to: 'bills', set: c => ({ off: (c.off || []).map(k => k === 'more' ? 'list' : k) }) },
  avgweight: { to: 'weight', many: 1, set: c => ({ v: 'avg', days: c.days || 7 }) },
  ideas: { to: 'written', set: c => ({ off: without(c, ['idea'], ['idea', 'event']) }) },
  events: { to: 'written', set: c => ({ off: without(c, ['event'], ['idea', 'event']) }) },
  'add-todo': { to: 'add', set: () => ({ k: 'todo' }) }, 'add-entry': { to: 'add', set: () => ({ k: 'entry' }) },
  'add-event': { to: 'add', set: () => ({ k: 'event' }) }, 'add-idea': { to: 'add', set: () => ({ k: 'idea' }) },
};
function retire(list) {
  const has = {}, gone = c => c && Object.prototype.hasOwnProperty.call(RETIRED, c.t) && RETIRED[c.t];
  list.forEach(c => { if (c && !gone(c) && !has[c.t]) has[c.t] = c; });
  return list.map(c => {
    const R0 = gone(c);
    if (!R0) return c;
    if (!R0.to) return null;
    const n = Object.assign({}, c, { t: R0.to }, R0.set ? R0.set(c) : {}), was = R0.many ? null : has[R0.to];
    if (n.off && !n.off.length) delete n.off;
    if (was) {
      /* what either one showed, the one card shows */
      if (was.off) { was.off = was.off.filter(k => (n.off || []).indexOf(k) > -1); if (!was.off.length) delete was.off; }
      return null;
    }
    if (!R0.many) has[R0.to] = n;
    return n;
  }).filter(Boolean);
}

/* ══════════════ TODAY, kept short ══════════════
   What is on now (or next), big, and the next six. What was missed and the
   rest of the day are a line each; pressing one shows those instead. A
   missed row never takes the top from what is still ahead. `list` is
   Today.items, or the page's copy of it with its own ticks on. */
/* a todo opens whole in QUESTS (Tom, 2026-12-31), and what its notes say it is */
/* A press on a line opens it to be changed (Tom, 2026-12-31: "I should be able
   to click this bullet entry to modify it"): a task whole in QUESTS, a block
   in BLOCK, an entry, event or idea in HOME's own small sheet (`edit`). */
const noteGo = r => ['edit', 'note', r.date, r.key];
const goOf = x => x.key ? (x.kind === 'todo' ? ['quest', 'task:' + x.date + '|' + x.key] : noteGo(x)) : x.kind === 'block' ? ['block'] : null;
const gistOn = x => { const p = x.key && x.kind === 'todo' && g.Quests && R().get('note', x.date, x.key); return p ? g.Quests.gistOf(p) : ''; };
function todayCard(cfg, list) {
  const T = g.Today, now = T.clock(), end = x => x.at + (x.dur || 0);
  const items = (list || T.items()).filter(x => partOn(cfg, x.kind === 'block' ? 'blocks' : x.kind === 'todo' ? 'todos' : 'notes'));
  const left = items.filter(x => !x.done && (x.canTick || (x.at != null && x.at > now)));
  const missed = left.filter(x => x.canTick && x.at != null && x.at <= now && end(x) <= now);
  const ahead = left.filter(x => missed.indexOf(x) < 0);
  const run = ahead.filter(x => x.canTick && x.at != null && x.at <= now)[0];
  const top = run || ahead.filter(x => x.at != null)[0] || ahead[0];
  /* six, or as many as a taller card has room for: it said '41 more' over an empty half (2026-12-31) */
  const most = cfg && cfg.h ? Math.max(6, Math.floor((cfg.h * 36 / (cfg.zoom || 1) - 230) / 44)) : 6;
  const rest = ahead.filter(x => x !== top), view = open.today;
  const part = view === 'missed' && missed.length ? missed : view === 'later' && rest.length > most ? rest.slice(most) : rest.slice(0, most);
  const Q = g.Quests, said = x => x.kind === 'todo' && Q ? Q.sayOf({ text: x.name }) : x.name;
  const row = x => ({ x: x, name: said(x), go: goOf(x), link: linkIn(x), kind: x.kind, at: x.at == null ? '' : MIN2(x.at),
    act: x.canTick ? ['tick', { kind: x.kind, act: x.act, date: x.date, key: x.key, done: x.done, canTick: 1, name: x.name }] : null,
    /* its time has gone and it is not ticked: drawn in red */
    late: missed.indexOf(x) > -1 ? 1 : 0 });
  const foot = [];
  if (rest.length > most) foot.push({ text: (rest.length - most) + ' more', open: view === 'later', act: ['fold', 'today', 'later'] });
  if (missed.length) foot.push({ text: missed.length + ' missed', open: view === 'missed', late: 1, act: ['fold', 'today', 'missed'] });
  return {
    top: top ? Object.assign(row(top), { gist: gistOn(top), say: run ? 'Now, ' + T.inWords(end(top) - now) + ' left' : top.at != null ? 'Next, in ' + T.inWords(top.at - now) : 'Next' }) : null,
    none: top ? '' : !items.length ? 'Nothing on today' : missed.length ? 'Nothing more ahead today' : 'Everything on today is ticked',
    rows: part.map(row), times: part.some(x => x.at != null), foot: foot,
  };
}

/* ══════════════ NEXT 3 TASKS ══════════════ */
/* a daily todo is due today, not the day it was last ticked; Claude's for SPEAK are on no list (journal.js) */
const dueOfRow = r => J().dueNow(r.payload, r.date);
const openTodo = r => r.payload.kind === 'todo' && !r.payload.done && !r.payload.cancelled && !J().fed(r.payload);
const atMins = r => r.payload.at ? +r.payload.at.slice(0, 2) * 60 + +r.payload.at.slice(3, 5) : 9999;
/* QUESTS's Today order on rows: its sortQ (priority, time, when written) for
   late ones, its sortDay (the clock first) for today's */
const nextQ = (a, b) => ((+a.payload.pri || 4) - (+b.payload.pri || 4)) || (atMins(a) - atMins(b)) ||
  ((a.payload.t || 0) - (b.payload.t || 0));
const filterFor = cfg => partOn(cfg, 'qf') ? J().todayFilter() : {};
/* The next three tasks, and nothing to pick. Tom, 2026-12-31: "what it's
   actually supposed to do is to show just literally the next 3 to do items".
   QUESTS's Today from the top: his three for the day if he picked them in
   BLOCK, today's by the clock, then what is late, the newest first, then what
   comes after today. `late` is a day or a time that has gone. */
function nextTasks(cfg) {
  const t = today(), F = filterFor(cfg), now = g.Today.clock();
  const all = notes().filter(r => openTodo(r) && dueOfRow(r)), shown = all.filter(r => J().filterShows(r.payload, F));
  const place = r => { const d = dueOfRow(r); return d === t ? (r.payload.pick === t ? 0 : 1) : d < t ? 2 : 3; };
  const by = (a, b) => dueOfRow(a) < dueOfRow(b) ? -1 : dueOfRow(a) > dueOfRow(b) ? 1 : 0;
  const L = shown.map(r => ({ r, p: place(r) })).sort((a, b) => a.p - b.p ||
    (a.p === 2 ? by(b.r, a.r) : a.p === 3 ? by(a.r, b.r) : atMins(a.r) - atMins(b.r) || g.Tasks.handDay(a.r.payload, b.r.payload)) || nextQ(a.r, b.r)).map(x => x.r);
  const isDue = r => dueOfRow(r) <= t;
  return { list: L, due: L.filter(isDue).length, hidden: all.filter(isDue).length - shown.filter(isDue).length,
    late: r => dueOfRow(r) < t || (dueOfRow(r) === t && atMins(r) < now) };
}
function next(cfg) {
  const N = nextTasks(cfg), t = today();
  const sub = (N.due ? N.due + ' due' : 'none due') + (N.hidden ? ', ' + N.hidden + ' hidden by the filter' : '');
  return { none: N.list.length ? '' : N.hidden ? 'Every task today is hidden by the QUESTS filter.' : 'No tasks due.', sub: sub,
    rows: N.list.slice(0, (cfg || {}).n === 1 ? 1 : 3).map(r => {
      const d = dueOfRow(r), Q = g.Quests;
      return { k: 'bullet', r: { date: r.date, key: r.key, payload: r.payload }, late: N.late(r) ? 1 : 0,
        when: d === t ? '' : D().short(d), gist: Q ? Q.gistOf(r.payload) : '', say: Q ? Q.sayOf(r.payload) : r.payload.text || '',
        act: ['todo', r.date, r.key], go: ['quest', 'task:' + r.date + '|' + r.key] };
    }) };
}

/* The day's one main quest step (Tasks.step, the one QUESTS leads Today with),
   on top of GOALS THIS WEEK: drawn like a line of NEXT 3 TASKS, `swap` when
   there is another to give. Null when no quest has one. */
function step() {
  const s = R().setting('quest', 'showAim') === 0 ? null : g.Tasks.step();
  if (!s) return null;
  const p = Object.assign({}, s.x, { text: s.say });
  delete p.key; delete p.date;
  return { r: { date: s.x.date, key: s.x.key, payload: p }, late: 0, when: '', say: s.say, quest: s.quest, done: s.done,
    act: ['todo', s.x.date, s.x.key], go: ['quest', 'task:' + s.x.date + '|' + s.x.key], swap: s.more && !s.done ? ['step'] : null };
}

/* ══════════════ THIS WEEK, kept short ══════════════
   What needs work first, a line for each goal and where it stands. The day's
   one step leads, so the goals name no next step of their own; with none they
   do. */
function thisweek() {
  const G = g.Goals, A = G.aims(), L = G.todos(), one = step(), rank = { off: 0, adj: 1, on: 3 };
  return { none: A.length ? '' : 'No goals', step: one, cut: 'more', rows: A.map(a => ({ a: a, h: G.health(a, L), nx: G.next(a, L) }))
    .sort((x, y) => (x.h.v ? rank[x.h.v] : 2) - (y.h.v ? rank[y.h.v] : 2))
    .map(x => ({ k: 'goal', text: x.a.text, grp: x.a.text,
      small: [x.h.line, one && x.h.line ? '' : x.nx.kind === 'next' || x.nx.kind === 'sched' ? 'Next: ' + x.nx.x.text : x.h.line ? '' : 'No task yet'].filter(Boolean),
      tint: x.h.v ? G.MK[x.h.v] : 'var(--dim2)', call: x.h.v ? G.NAME[x.h.v] : 'New', go: ['quest', 'goals'] })) };
}

/* ══════════════ EAT ══════════════ */
/* STATUS's targets, read by STATUS's own rule (status/index.html, TARGETS
   and calTarget): its defaults when nothing is set, and calories from the
   macros switched on when its calorie mode says so. Calories from the
   measured TDEE need STATUS's estimate, which lives only in STATUS, so in
   that mode the calories line has no target rather than a wrong one. */
function targets() {
  const S = k => R().setting('status', k), t = Object.assign({}, S('targets') || { p: 175, c: 200, f: 80, kcal: 2220 });
  const mode = S('calMode') || 'fixed';
  if (mode === 'macros') {
    const on = S('macroOn') || { p: 1, c: 1, f: 1 };
    let k = 0;
    [['p', 4], ['c', 4], ['f', 9]].forEach(x => { if (on[x[0]]) k += (Number(t[x[0]]) || 0) * x[1]; });
    if (k > 0) t.kcal = Math.round(k);
  } else if (mode === 'tdee') t.kcal = 0;
  return t;
}
/** what one macro adds up to today, out of the meals STATUS logged. A meal
    with no figure for it adds nothing and is counted apart in `o`, so a
    blank is never read as zero. */
function macroToday(key, o) {
  let n = 0, known = 0, all = 0;
  R().all('meal', { date: today() }).forEach(r => {
    all++;
    const v = r.payload[key];
    if (v == null || v === '' || !isFinite(Number(v))) return;
    known++; n += Number(v);
  });
  if (o) { o.known = known; o.all = all; }
  return n;
}
/* ── a food, logged ──
   STATUS's logMeal, copied: every figure frozen in for the serving, the row
   keyed with a counter so two taps in one millisecond are two meals, and the
   food's use count up by one. A patch, not a rebuilt row, so a figure
   FOODDEX added and STATUS never showed survives it. */
const MEAL_NUTS = ['p', 'c', 'f', 'kcal', 'na', 'k', 'ca', 'caff'];
let mealSeq = 0;
function foodServe(fd) {
  const b = fd.base || {}, out = [];
  const amt = parseFloat(b.amt);
  out.push({ label: '1 serving (' + (isFinite(amt) ? Math.round(amt * 10) / 10 : 1) + ' ' + (b.unit || '') + ')', mult: 1 });
  const u = String(b.unit || '').toLowerCase();
  if ((u === 'g' || u === 'ml') && amt > 0) out.push({ label: '100 ' + u, mult: 100 / amt });
  (fd.serves || []).forEach(s => out.push(s));
  const i = Math.min(fd.lastServe != null ? fd.lastServe : (fd.dflt || 0), out.length - 1);
  return out[Math.max(0, i)];
}
function logFood(fd) {
  const day = today(), s = foodServe(fd), mult = parseFloat(s.mult) || 1, b = fd.base || {};
  const n = k => (parseFloat(b[k]) || 0) * mult;
  const row = { fid: fd.id, name: fd.name, serve: String(s.label || ''), unit: b.unit, t: Date.now() };
  MEAL_NUTS.forEach(k => { row[k] = n(k); });
  row.price = n('price'); row.amt = n('amt'); row.mult = mult;
  row.err = 0; row.acct = '';
  const key = R().USER + '-' + Date.now().toString(36) + '-' + (mealSeq++).toString(36) + Math.random().toString(36).slice(2, 5);
  R().set('meal', day, key, row);
  const uses = fd.uses || 0, last = fd.last;
  R().patch('food', null, fd.id, { uses: uses + 1, last: day });
  return () => { R().del('meal', day, key); R().patch('food', null, fd.id, { uses: uses, last: last }); };
}
/* His foods, most logged first. The order is taken once per open and kept: a
   tap raises the food's count, and re-sorting then slid a different food
   under the finger, so a second quick tap logged something else. A food
   saved since goes to the end; the next open sorts afresh. */
let rank = null;
function foods() {
  const m = R().map('food') || {};
  const all = Object.keys(m).map(id => Object.assign({}, m[id], { id: id }))
    .filter(fd => fd.name && fd.base)
    .sort((a, b) => (b.uses || 0) - (a.uses || 0) || String(a.name).localeCompare(String(b.name)));
  if (!rank) { rank = {}; all.forEach((fd, i) => { rank[fd.id] = i; }); }
  const at = fd => (fd.id in rank ? rank[fd.id] : 1e6);
  return all.map((fd, i) => [fd, i]).sort((x, y) => at(x[0]) - at(y[0]) || x[1] - y[1]).map(x => x[0]);
}
function eatLeft() {
  const t = targets(), o = {}, of = Number(t.kcal) || 0, ofP = Number(t.p) || 0;
  const kcal = macroToday('kcal', o), p = macroToday('p');
  return { of: of, kcal: of - kcal, ate: kcal, ofP: ofP, p: ofP - p, miss: o.all - o.known };
}
function eatPlan() {
  const day = today(), F = R().map('food') || {};
  return R().all('kplan', { date: day }).filter(r => r.payload && F[r.payload.food] && !R().has('meal', day, 'kitchen-' + r.key))
    .sort((a, b) => 'blds'.indexOf(a.payload.slot) - 'blds'.indexOf(b.payload.slot) || (a.payload.ord || 0) - (b.payload.ord || 0))
    .map(r => { const f = F[r.payload.food], m = parseFloat(r.payload.mult) || 1, b = f.base || {};
      return { name: f.name, slot: r.payload.slot, kcal: (parseFloat(b.kcal) || 0) * m, p: (parseFloat(b.p) || 0) * m }; });
}
/* one serving of a food he has logged, with the protein to be worth
   offering; a food with no calories on it cannot be said to fit, and a
   serving past half the day's calories is a pack, not a meal */
function eatFits() {
  const L = eatLeft();
  return foods().filter(f => f.uses).map(f => {
    const s = foodServe(f), m = parseFloat(s.mult) || 1, b = f.base || {};
    return { f: f, s: s, kcal: (parseFloat(b.kcal) || 0) * m, p: (parseFloat(b.p) || 0) * m };
  }).filter(x => x.kcal > 0 && x.p >= 10 && (!L.of || x.kcal <= Math.min(L.kcal, L.of / 2))).sort((a, b) => b.p / b.kcal - a.p / a.kcal);
}
function eat(cfg, short) {
  const L = eatLeft(), NM = { b: 'Breakfast', l: 'Lunch', d: 'Dinner', s: 'Snack' };
  const fig = x => whole(x.kcal) + ' kcal' + (short ? '' : ' \u00b7 ' + whole(x.p) + 'g P');
  const P = partOn(cfg, 'plan') ? eatPlan() : [];
  const F = partOn(cfg, 'fits') ? eatFits().slice(0, short ? Math.max(0, 6 - P.length) : 12) : [];
  return {
    value: whole(L.of ? L.kcal : L.ate), unit: L.of ? (L.kcal < 0 ? 'kcal over' : 'kcal left') : 'kcal eaten',
    sub: [L.ofP ? (L.p > 0 ? whole(L.p) + 'g protein left' : 'protein done') : '', L.miss ? L.miss + ' logged with no calories' : ''].filter(Boolean).join(', '),
    planned: (short ? P.slice(0, 6) : P).map(x => ({ k: 'pick', text: x.name, tail: [NM[x.slot] || '', fig(x)], go: ['kitchen'] })),
    fits: F.map(x => ({ k: 'pick', text: x.f.name, tail: [fig(x)], say: 'Log ' + x.s.label, act: ['food', x.f.id] })),
    none: P.length || F.length ? '' : L.of && L.kcal <= 0 ? 'Calories are used up' : 'No logged food fits',
    fitsNm: L.of ? 'FITS WHAT IS LEFT' : 'MOST PROTEIN',
  };
}

/* ══════════════ ELEMENT DOSES ══════════════ */
/* The grams are ELEMENT's (element.js); this card does no sums. */
const drinks = () => {
  const d = g.ElementPlan.plan().drinks, took = dosesTaken();
  return d.length ? d.map(x => Object.assign({}, x, { done: x.doses.every(y => took[y.id]) })) : null;
};
function dosesTaken() {
  const t = {};
  R().all('dose', { date: today() }).forEach(r => { if (r.payload) t[r.key] = r.payload; });
  return t;
}
/* mg in a gram of each powder, ELEMENT's default strengths, for a dose the
   plan gives no mg for */
const PER = { na: 393, k: 362, zn: 280, mg: 110 };
const mgPer = x => x.g > 0 && x.mg > 0 ? x.mg / x.g : PER[x.nut] || 0;
function doseWrite(slot, x, grams, on) {
  const d = today();
  if (on) R().set('dose', d, x.id, { nut: x.nut, mg: Math.round(grams * mgPer(x)), g: +grams.toFixed(3), slot: slot, t: Date.now() });
  else R().del('dose', d, x.id);
  g.ElementPlan.toStatus();
}
/* a drink's short name and its time; `say` spells out what the time is */
function drinkName(s, cfg, say) {
  const m = /^pitcher(\d+)$/.exec(s.id);
  const nm = m ? 'PITCHER ' + m[1] : ({ pre: 'PRE-WORKOUT', bottle: 'BOTTLE', meal: 'WITH FOOD', night: 'NIGHT' })[s.id] || s.nm;
  const at = /(\d{1,2}:\d{2} [AP]M)/.exec(s.sub || '');
  const pre = / PRE-WORKOUT/.test(s.nm);
  if (say && partOn(cfg, 'sub') && (pre || s.id === 'bottle')) return { nm: nm, when: (pre ? 'before' : 'during') + ' training' + (at ? ', ' + at[1] : '') };
  return { nm: nm, when: !partOn(cfg, 'sub') ? '' : / PRE-WORKOUT/.test(s.nm) ? 'PRE ' + (at ? at[1] : '')
    : s.id === 'pre' || s.id === 'night' || s.id === 'bottle' ? (at ? at[1] : '') : '' };
}
/* one dose as it is drawn: its mineral, the powder's name, the grams in its box */
function dose(s, x, took) {
  const t = took[x.id], EL = { na: 'Na', k: 'K', zn: 'Zn', mg: 'Mg' }[x.nut];
  return { k: 'dose', x: x, slot: s.id, grp: s.nm, text: EL || x.name, name: x.name, full: ({ na: 'sodium', k: 'potassium', zn: 'zinc', mg: 'magnesium' })[x.nut] || '',
    g: t ? (+t.g || 0) : x.g, per: EL ? mgPer(x) : 0, on: !!t };
}
/* The short DOSES: the first drink with something left, its doses one under
   the other; every other drink is a line saying what is still to go in it
   (`holds`), which opens it, and the ones already taken step out of the way.
   Tom, 2026-12-30, of "K 453 mg" over a column of "2 left": "This is unclear
   to me". A closed drink is a little table since 2026-12-31 (`lines`, a name
   and its grams), the same words as `holds`, which a card too short for the
   table shows on one line instead. `typed(x)` is the grams in a box he has not ticked yet, if any. */
const POWDER = { na: 'Salt', k: 'Potassium', zn: 'Zinc', mg: 'Magnesium' };
function doses(cfg, typed) {
  const p = drinks(), took = dosesTaken(), left = s => s.doses.filter(x => !took[x.id]).length;
  if (!p) return { none: 'No plan for today yet.', rows: [] };
  const todo = p.filter(left);
  if (!todo.length) return { none: 'All taken today.', rows: [] };
  const now = p.filter(s => s.id === open.dose && (left(s) || open.doseGone))[0] || todo[0];
  const gone = p.filter(s => !left(s) && s !== now), rows = [];
  p.forEach(s => {
    if (gone.indexOf(s) > -1 && !open.doseGone) return;
    const n = left(s), nm = drinkName(s, cfg, true);
    const lines = s.doses.filter(x => !took[x.id]).map(x => { const v = typed && typed(x); return { text: POWDER[x.nut] || x.name, g: v != null ? v : x.g }; })
      .filter(a => a.g > 0).map(a => ({ text: a.text, g: a.g.toFixed(3) }));
    const holds = lines.map(a => a.text + ' ' + a.g + ' g');
    if (s !== now) { rows.push({ k: 'fold', text: nm.nm, when: nm.when, holds: holds, lines: lines, tail: n ? n + ' left' : 'taken', grp: s.nm, open: false, act: ['show', 'dose', s.id] }); return; }
    rows.push({ k: 'drink', text: nm.nm, when: nm.when });
    s.doses.forEach(x => rows.push(dose(s, x, took)));
  });
  if (gone.length) rows.push({ k: 'fold', text: gone.length + ' taken', open: !!open.doseGone, act: ['fold', 'doseGone', true] });
  return { none: '', rows: rows, cut: 'name' };
}

/* ══════════════ WORK DONE ══════════════ */
const PERIODS = [
  ['d3', 'Last 3 days', '3D'], ['d7', 'Last 7 days', '7D'], ['d14', 'Last 14 days', '14D'], ['d30', 'Last 30 days', '30D'],
  ['d90', 'Last 90 days', '90D'], ['d180', 'Last 180 days', '180D'], ['d365', 'Last 365 days', '365D'],
  ['wk', 'This week', 'WEEK'], ['lwk', 'Last week', 'LAST WK'], ['mo', 'This month', 'MONTH'],
  ['lmo', 'Last month', 'LAST MO'], ['yr', 'This year', 'YEAR'], ['all', 'All time', 'ALL'],
];
/* the first day anything was recorded, read off the rows themselves. A
   program that holds only some of the rows says it instead: `Cards.first`. */
function firstDay() {
  if (g.Cards.first) return g.Cards.first;
  let first = null;
  ['ev', 'meal', 'note', 'set'].forEach(t => R().all(t).forEach(r => { if (r.date && (!first || r.date < first)) first = r.date; }));
  return first;
}
/* a period as {id, label, head, from, to, n}; weeks start on Monday. A
   stretch still running ends today. */
function periodOf(id, day) {
  day = day || today();
  const P = PERIODS.filter(p => p[0] === id)[0]; if (!P) return null;
  const dt = new Date(day + 'T12:00:00'), dow = (dt.getDay() + 6) % 7;
  const ym = day.slice(0, 7), y = day.slice(0, 4);
  let from = day, to = day;
  if (id[0] === 'd' && id !== 'd') from = shift(day, -(+id.slice(1) - 1));
  else if (id === 'wk') from = shift(day, -dow);
  else if (id === 'lwk') { to = shift(day, -dow - 1); from = shift(to, -6); }
  else if (id === 'mo') from = ym + '-01';
  else if (id === 'lmo') { to = shift(ym + '-01', -1); from = to.slice(0, 7) + '-01'; }
  else if (id === 'yr') from = y + '-01-01';
  else if (id === 'all') from = firstDay() || day;
  const n = Math.round((new Date(to + 'T12:00:00') - new Date(from + 'T12:00:00')) / 864e5) + 1;
  return { id: id, label: P[1], head: P[2], from: from, to: to, n: n };
}
/* its columns: the ones he ticked, else 7 and 30 days, and 90 and 180 once
   the records reach back that far */
function periodsDef() {
  const first = firstDay(), t = today();
  const back = first ? Math.round((new Date(t + 'T12:00:00') - new Date(first + 'T12:00:00')) / 864e5) + 1 : 0;
  return [7, 30, 90, 180].filter(n => n <= 30 || back >= n).map(n => 'd' + n);
}
const workCols = cfg => ((cfg && cfg.cols) || periodsDef()).map(id => periodOf(id)).filter(Boolean);
/* an open can pair this file with a kept, older dose.js: then no estimates */
const wFill = v => g.Dose && g.Dose.fill ? g.Dose.fill(v) : v;
/* ── weight for an average ──
   Tom, 2026-12-29: "Any weigh-in that is not entered, just average it
   between". The n days ending on `to`, oldest first, as {d, v, est}: `est`
   marks a day on the straight line between the weigh-ins either side
   (Dose.fill, shared/dose.js, has the limits). It looks past both ends of the
   stretch for the weigh-in it needs. Never saved, and never drawn as a
   weigh-in: a card says how many were real. */
function weightDays(n, to) {
  const t = today(), days = [], vals = [], MAX = (g.Dose && g.Dose.FILL_MAX) || 0;
  const read = d => { const v = measure(d, 'weight'); return v != null && isFinite(v) && Number(v) > 0 ? Number(v) : null; };
  for (let i = n - 1; i >= 0; i--) { const d = shift(to, -i); days.push(d); vals.push(read(d)); }
  let pre = 0;
  if (vals[0] == null) for (let k = 1; k < MAX; k++) { const v = read(shift(days[0], -k)); vals.unshift(v); pre++; if (v != null) break; }
  if (vals[vals.length - 1] == null) for (let k = 1; k < MAX; k++) { const d = shift(to, k); if (d > t) break; const v = read(d); vals.push(v); if (v != null) break; }
  const f = wFill(vals), out = [];
  days.forEach((d, i) => { if (f[i + pre] != null) out.push({ d: d, v: f[i + pre], est: vals[i + pre] == null }); });
  return out;
}
/* the same test as TRAIN.noteWarm in train/index.html: change both */
const setIsWarm = p => p.warm === 1 || p.warm === true ||
  (p.warm !== 0 && p.warm !== false && !!p.note && /\bwarm[ -]?ups?\b|\bwu\b/i.test(p.note));
/* TRAIN.counts since TRAIN 1.0.78, change both: a set counts unless it is a
   plan still waiting, and a plan counts once ticked or updated, never by its
   day passing */
const setCounts = p => !p.plan || !!p.done;
/* The weight widget's line: a reading, when, and how far it has moved since
   the first reading on the chart. The widget's head shows it for today, and
   dragging across the chart shows it for any day. */
function weightSaid(pts, v, d) {
  const n = D().diff(d, pts[0].d), m = v - pts[0].v;
  const move = !n ? '' : ', ' + (Math.abs(m) < 0.05 ? 'no change' : (m < 0 ? 'down ' : 'up ') + Math.abs(m).toFixed(1)) + ' in ' + n + ' days';
  const u = ((R().map('field') || {}).weight || {}).unit || '';
  return v.toFixed(1) + (u ? ' ' + u : '') + ' ' + (d === today() ? 'today' : D().label(d)) + move;
}
/* The seven-day average at each weigh-in: the mean of the readings in the
   seven days ending that day. Tom, 2026-10-06, asked for it as a switch on
   WEIGHT ("an average weight right click option"); off, the chart is the
   weigh-ins alone, as he asked on 2026-09-14. */
function weightAvg7(pts) {
  if (!pts.length) return [];
  const at = {}, days = D().range(pts[0].d, pts[pts.length - 1].d);
  pts.forEach(p => { at[p.d] = p.v; });
  const w = wFill(days.map(d => at[d] == null ? null : at[d])), out = [];
  days.forEach((d, i) => {
    if (at[d] == null) return;
    const got = w.slice(Math.max(0, i - 6), i + 1).filter(v => v != null);
    out.push([d, got.reduce((a, v) => a + v, 0) / got.length]);
  });
  return out;
}
/* ── the cut's plan ──
   {from, to, goal, start} in the setting lifeos.weightPlan. A blank start is
   the weigh-in nearest the start day, within a fortnight either side, read
   at draw time and never saved as though it had been typed (DOCTRINE, law 4). */
function weightPlan() {
  const p = R().setting('lifeos', 'weightPlan');
  if (!p || !p.from || !p.to || !(Number(p.goal) > 0) || p.to <= p.from) return null;
  let start = Number(p.start) > 0 ? Number(p.start) : null;
  for (let i = 0; i <= 14 && start == null; i++) {
    const before = measure(shift(p.from, -i), 'weight');
    start = before != null ? before : (i ? measure(shift(p.from, i), 'weight') : null);
  }
  return start == null ? null : { from: p.from, to: p.to, goal: Number(p.goal), start: start };
}
const planAt = (p, d) => d <= p.from ? p.start : d >= p.to ? p.goal
  : p.start + (p.goal - p.start) * D().diff(d, p.from) / D().diff(p.to, p.from);
function planSaid(p) {
  const t = today();
  if (t < p.from) return ' · plan starts ' + D().short(p.from);
  if (t > p.to) return ' · plan ended ' + D().short(p.to) + ' at ' + p.goal.toFixed(1);
  return ' · plan ' + planAt(p, t).toFixed(1) + ' today, ' + p.goal.toFixed(1) + ' by ' + D().short(p.to);
}
/** every weight reading in the window, oldest first */
function weightSeries(days) {
  const out = [];
  for (let i = days; i >= 0; i--) {
    const d = shift(today(), -i);
    const v = measure(d, 'weight');
    if (v != null) out.push({ d: d, v: v });
  }
  return out;
}

/* A chart that reads its zoom as fewer days: zoomed in, it covers less.
   Never under a week, unless the pick itself is under one (HALF-LIFE's 3
   days): zooming in must never show more. */
function zoomDays(cfg, n) {
  if (cfg && cfg.dlock) return n;
  const z = (cfg && cfg.zoom) || 1;
  return n >= 3650 || z === 1 ? n : Math.max(Math.min(n, 7), Math.round(n / z));
}
function zoomDaysName(list, d) {
  const hit = list.filter(x => x[0] === d)[0];
  if (hit) return hit[1];
  return d % 365 === 0 ? (d / 365) + ' years' : d + ' days';
}
/* WEIGHT, `days` of it: its points, the line at its top, the plan when it is
   shown, and what is said under the chart. `none` when there is nothing. */
function weight(cfg, days) {
  cfg = cfg || {};
  const t = today(), has = weightPlan(), plan = partOn(cfg, 'plan') ? has : null;
  const near = weightSeries(days), pts = plan ? weightSeries(Math.max(days, D().diff(t, plan.from))) : near;
  const last = pts[pts.length - 1], end = last ? last.d : t, l = near[near.length - 1];
  const say = has ? planSaid(has).replace(/^ \u00b7 /, '') : (R().setting('lifeos', 'weightPlan') ? 'plan needs a starting weight' : '');
  return { pts: pts, plan: plan, none: pts.length || plan ? '' : 'No weigh-ins in the last ' + days + ' days',
    sub: l ? weightSaid(near, l.v, l.d) + (cfg.avg ? ' \u00b7 7-day avg ' + weightAvg7(near).pop()[1].toFixed(1) : '') : 'no weigh-ins',
    from: plan ? (pts.length && pts[0].d < plan.from ? pts[0].d : plan.from) : pts.length ? pts[0].d : t, to: plan && plan.to > end ? plan.to : end,
    avg: cfg.avg && pts.length > 1 ? weightAvg7(pts) : null, note: say && partOn(cfg, 'note') ? say.charAt(0).toUpperCase() + say.slice(1) : '' };
}
const WEIGHT_DAYS = [[7, '7 days'], [14, '14 days'], [30, '30 days'], [90, '90 days'], [180, '180 days'], [365, 'a year'], [3650, 'all of it']];
const weightName = days => 'WEIGHT \u00b7 ' + String(zoomDaysName(WEIGHT_DAYS, days)).toUpperCase();
/* what its top line says while a point `[day, kg]` is pointed at */
const weightSub = (M, p) => weightSaid(M.pts, p[1], p[0]) + (M.plan && p[0] >= M.plan.from && p[0] <= M.plan.to ? ' \u00b7 plan ' + planAt(M.plan, p[0]).toFixed(1) : '');
/* the drawing, handed to Chart.make (shared/chart.js) */
function weightDraw(c, M) {
  const pts = M.pts, plan = M.plan, line = pts.map(p => [p.d, p.v]), last = line[line.length - 1];
  c.xTime(M.from, M.to);
  /* half a kilo under the goal, so the goal's label is never on the floor line */
  c.yFit(pts.map(p => p.v).concat(plan ? [plan.start, plan.goal] : []), plan ? { include: plan.goal - 0.5 } : undefined);
  c.grid();
  c.timeAxis();
  /* a card too low for both numbers keeps the one he weighed */
  const low = plan && last && c.Y(c.lo) - c.Y(last[1]) < 44;
  if (plan) {
    c.line([[plan.from, plan.start], [plan.to, plan.goal]], 'mb-rule');
    const gl = low ? { } : c.add('text', { x: c.X(plan.to) - 4, y: Math.min(c.Y(plan.goal) + 16, c.Y(c.lo) - 4), 'text-anchor': 'end' }, 'mb-lab');
    gl.textContent = plan.goal.toFixed(1);
  }
  if (line.length > 1) { c.area(line); c.line(line); } else if (last) c.dots(line);
  if (M.avg) c.line(M.avg, 'mb-line w-avg');
  if (last) c.end(last, last[1].toFixed(1));
  return line;
}
/* ── the 3440 board's start ── */
/* The 1920 board opened out to the 3440 screen: every edge moves by the same
   share, so cards that touched still touch and nothing overlaps, and what is
   in a card grows with it (its zoom), or each was half empty. A card with no
   spot yet is left for the grid. `extra` is up to three cards for a column
   down the right, their heights sharing the whole of it. */
const UW_SIDE = 13, UW_UNITS = { w: 43, h: 30 };
function spread(list, extra) {
  /* spots that overlap are pushed down first, as the grid draws them */
  const put = [];
  const cards = list.map((c, i) => ({ c: Object.assign({}, c), i }));
  cards.filter(k => k.c.x).sort((a, b) => a.c.y - b.c.y || a.c.x - b.c.x).forEach(({ c }) => {
    const hits = () => put.find(o => c.x < o.x + o.w && o.x < c.x + c.w && c.y < o.y + o.h && o.y < c.y + c.h);
    for (let o = hits(); o; o = hits()) c.y = o.y + o.h;
    put.push(c);
  });
  if (!put.length) return cards.map(k => k.c);
  extra = extra || [];
  const wide = UW_UNITS.w - (extra.length ? UW_SIDE : 0);
  const fx = Math.max(1, wide / Math.max(...put.map(c => c.x + c.w - 1))), fy = Math.max(1, UW_UNITS.h / Math.max(...put.map(c => c.y + c.h - 1)));
  const at = (v, f) => Math.round((v - 1) * f) + 1, z = Math.floor(Math.min(fx, fy) * 20) / 20;
  put.forEach(c => {
    const x = at(c.x, fx), y = at(c.y, fy);
    c.w = at(c.x + c.w, fx) - x; c.h = at(c.y + c.h, fy) - y; c.x = x; c.y = y;
    /* a chart that reads its zoom as fewer days, and the body, fill the card */
    if (z > 1 && ['weight', 'measure', 'sleep', 'trainvol', 'halflife', 'bodyheat'].indexOf(c.t) < 0) c.zoom = Math.min(3, Math.round((c.zoom || 1) * z * 100) / 100);
  });
  /* columns that ended a little apart end together */
  put.forEach(c => {
    const end = c.y + c.h, under = put.some(o => o.y >= end && o.x < c.x + c.w && c.x < o.x + o.w);
    if (!under && end + 3 > UW_UNITS.h) c.h = Math.max(c.h, UW_UNITS.h + 1 - c.y);
  });
  const all = extra.reduce((a, c) => a + c.h, 0), left = Math.max(...put.map(c => c.x + c.w));
  let sum = 0;
  return cards.map(k => k.c).concat(extra.map(c => {
    const y = Math.round(sum / all * UW_UNITS.h) + 1; sum += c.h;
    return Object.assign({}, c, { x: left, y, w: UW_SIDE, h: Math.round(sum / all * UW_UNITS.h) + 1 - y });
  }));
}
/* The 3440 board before he arranges it: the 1920 board's cards, and beside
   them the first three widgets of a Wide board of his own that the 1920 one
   does not have. Apps drawn as cards are left out; they are a screen each.
   Tom, 2026-12-30: it is for "everyone", so somebody with no Wide board of
   their own gets CAL and WORK DONE there: three columns alone came
   out 1100px wide each, mostly empty. */
const UW_ADD = [{ t: 'logcal', x: 1, y: 1, w: 13, h: 17 }, { t: 'workdone', x: 1, y: 18, w: 13, h: 13 }];
function startUw(std, wide, known) {
  const has = {};
  std.forEach(c => { has[c.t] = 1; });
  const extra = (wide || UW_ADD).filter(c => c && known(c) && c.x && !has[c.t] && c.t.indexOf('app-') !== 0)
    .sort((a, b) => a.y - b.y || a.x - b.x).slice(0, 3);
  return spread(std, extra);
}
/* CONSISTENCY's and WORK DONE's sums over the n days ending on `to` */
function sums(n, to) {
  const from = shift(to, -(n - 1)), inP = d => d && d >= from && d <= to;
  const trained = {};
  R().all('set').forEach(r => { if (inP(r.date) && !setIsWarm(r.payload || {}) && setCounts(r.payload || {})) trained[r.date] = 1; });
  /* a meal is a sitting, not a food: STATUS logs each food as its own row, so
     foods logged within 45 minutes of the one before are one meal. A food
     with no time is a meal of its own. */
  const kcal = {}, at = {}; let meals = 0;
  R().all('meal').forEach(r => { if (!inP(r.date)) return; kcal[r.date] = (kcal[r.date] || 0) + (Number(r.payload.kcal) || 0);
    if (r.payload.t) (at[r.date] = at[r.date] || []).push(+r.payload.t); else meals++; });
  Object.keys(at).forEach(d => at[d].sort((x, z) => x - z).forEach((t, i, A) => { if (!i || t - A[i - 1] > 45 * 60000) meals++; }));
  /* Tom, 2026-11-09: "tracked Vs untracked meals". Meals eaten and not
     logged are STATUS's count on the day row (`unmeals`, its Food tab);
     a day flagged not fully tracked before the count existed is 1. */
  let unmeals = 0;
  R().all('day').forEach(r => { if (!inP(r.date) || r.deleted) return; const p = r.payload || {};
    unmeals += p.unmeals != null ? Math.max(0, Math.round(Number(p.unmeals) || 0)) : (p.untracked ? 1 : 0); });
  const st = R().setting('status', 'tdeeState'), tdee = st && Number(st.v) > 0 ? Number(st.v) : 0;
  const tgt = Number(targets().kcal) || 0, base = tdee || tgt;
  const fd = Object.keys(kcal);
  const steps = [];
  const sday = {};
  for (let i = 0; i < n; i++) { const dd = shift(to, -i), v = measure(dd, 'steps'); if (v != null && isFinite(v)) { steps.push(Number(v)); sday[dd] = Number(v); } }
  return {
    n: n, sessions: Object.keys(trained).length, meals: meals, unmeals: unmeals, foodDays: fd.length,
    base: base, vs: tdee ? 'maintenance' : 'target',
    diff: base && fd.length ? fd.reduce((a, d) => a + kcal[d] - base, 0) / fd.length : null,
    eat: fd.length ? fd.reduce((a, d) => a + kcal[d], 0) / fd.length : null, tgt: tgt, tdee: tdee,
    stepGoal: Number((((R().map('field') || {}).steps) || {}).target) || 0,
    from: from, tday: trained, kday: kcal, sday: sday,
    stepDays: steps.length, steps: steps.length ? steps.reduce((a, v) => a + v, 0) / steps.length : null,
  };
}
/* CONSISTENCY's tiles: the four averages over the days picked, each beside
   the stretch before. `tone` 1 colours a change by which way it went (more
   training, meals, steps); 0 keeps it neutral, since a smaller deficit is not
   better or worse on its own. `ch` is null, or {same}, or {up, n, tone}, any
   of them with `lead`, the words in front. */
function consistency(cfg) {
  const n = (cfg && cfg.days) || 7, y = shift(today(), -1), a = sums(n, y), b = sums(n, shift(y, -n)), out = [];
  const num = (v, dp) => { const p = Math.abs(v).toFixed(dp).split('.'); return (v < 0 && +Math.abs(v).toFixed(dp) ? '-' : '') + p[0].replace(/\B(?=(\d{3})+$)/g, ',') + (p[1] ? '.' + p[1] : ''); };
  const signed = v => (v > 0 ? '+' : v < 0 ? '\u2212' : '') + num(Math.abs(Math.round(v)), 0);
  const perWk = s => s.sessions / s.n * 7, perDay = s => s.meals / s.n;
  const tile = (id, label, val, unit, now, was, dp, tone, wasSaid, lead) => {
    if (!partOn(cfg, id)) return;
    let ch = null;
    if (partOn(cfg, 'change') && now != null && was != null) {
      const dd = Math.round((now - was) * Math.pow(10, dp)) / Math.pow(10, dp);
      ch = !dd ? { same: 1 } : { up: dd > 0 ? 1 : 0, tone: tone, n: num(Math.abs(dd), dp) + (lead ? '%' : '') };
      if (lead) ch.lead = lead;
    } else if (lead) ch = { lead: lead };
    out.push({ id: id, label: label, val: val, unit: unit, ch: ch, was: wasSaid ? 'The ' + n + ' days before: ' + wasSaid : '' });
  };
  /* a week shows the sessions themselves; longer, the average a week */
  if (!R().all('set').length) tile('train', 'TRAINED', '\u2014', 'nothing in TRAIN', null, null, 0, 1);
  else if (n === 7) tile('train', 'TRAINED', num(a.sessions, 0), a.sessions === 1 ? 'session' : 'sessions', a.sessions, b.sessions, 0, 1, b.sessions + ' sessions');
  else tile('train', 'TRAINED', num(perWk(a), 1), 'a week', perWk(a), perWk(b), 1, 1, num(perWk(b), 1) + ' a week');
  /* tracked of all eaten, a day; the change is the share tracked */
  const allDay = s => (s.meals + s.unmeals) / s.n, share = s => s.meals + s.unmeals ? Math.round(s.meals / (s.meals + s.unmeals) * 100) : null;
  if (!a.foodDays && !a.unmeals) tile('meals', 'MEALS TRACKED', '\u2014', 'no food logged', null, null, 1, 1);
  else {
    const was = share(b);
    tile('meals', 'MEALS TRACKED', num(perDay(a), 1), 'of ' + num(allDay(a), 1) + ' a day', share(a), was, 0, 1,
      was == null ? '' : num(perDay(b), 1) + ' of ' + num(allDay(b), 1) + ' a day, ' + was + '% tracked', share(a) + '% tracked');
  }
  /* calories as the gap a day to maintenance, else to the target */
  if (a.eat == null) tile('kcal', 'CALORIES', '\u2014', 'no food logged', null, null, 0, 0);
  else if (a.diff == null) tile('kcal', 'CALORIES', num(Math.round(a.eat), 0), 'a day', a.eat, b.eat, 0, 0, b.eat == null ? '' : num(Math.round(b.eat), 0) + ' a day');
  else tile('kcal', 'CALORIES', signed(a.diff), 'a day vs ' + a.vs, a.diff, b.diff, 0, 0, b.diff == null ? '' : signed(b.diff) + ' a day');
  if (a.steps == null) tile('steps', 'STEPS', '\u2014', 'no steps logged', null, null, 0, 1);
  else tile('steps', 'STEPS', num(Math.round(a.steps), 0), 'a day', Math.round(a.steps), b.steps == null ? null : Math.round(b.steps), 0, 1, b.steps == null ? '' : num(Math.round(b.steps), 0) + ' a day');
  return { tiles: out };
}
/* The table: a row of counts, then averages over the days that HAVE a
   reading, each cell saying how many that was. */
function workdone(cfg) {
  const t = today(), cols = workCols(cfg);
  const from = cols.reduce((a, p) => p.from < a ? p.from : a, t);
  const inSpan = (d, P) => d && d >= P.from && d <= P.to;
  const days = [];
  for (let d = t; d >= from; d = shift(d, -1)) days.push(d);
  /* times trained and meals counted the way CONSISTENCY counts them: a day
     TRAIN counts, and a sitting rather than each food in it. A line an app
     wrote for him (a bill, a review, the brief) is not one he wrote. */
  const logged = {}, mealsBy = {}, bullets = [], S = {};
  cols.forEach(P => { S[P.id] = sums(P.n, P.to); });
  R().all('set').forEach(r => { if (r.date >= from) logged[r.date] = 1; });
  R().all('meal').forEach(r => { if (r.date >= from) { (mealsBy[r.date] = mealsBy[r.date] || []).push(r.payload); logged[r.date] = 1; } });
  notes().forEach(r => { const s = r.payload && r.payload.src; if (r.date >= from && s !== 'wealth' && s !== 'arc' && s !== 'brief') { bullets.push(r.date); logged[r.date] = 1; } });
  R().all('ev').forEach(r => { if (r.date >= from) logged[r.date] = 1; });
  const counts = [
    ['trained', 'Times trained', P => S[P.id].sessions],
    ['meals', 'Meals tracked', P => S[P.id].meals],
    ['logged', 'Days logged', P => Object.keys(logged).filter(d => inSpan(d, P)).length],
    ['bullets', 'Bullets written', P => bullets.filter(d => inSpan(d, P)).length],
  ].filter(w => partOn(cfg, w[0])).map(w => ({ label: w[1], cells: cols.map(P => w[2](P).toLocaleString()) }));

  /* one number per day, then the mean of the days that have one */
  const per = [], fields = R().map('field') || {};
  const add = (id, label, dp) => {
    if (!fields[id] || !partOn(cfg, id)) return;
    const v = {}, est = {};
    /* a day with no weigh-in is estimated between the ones either side */
    if (id === 'weight') weightDays(days.length, t).forEach(x => { v[x.d] = x.v; if (x.est) est[x.d] = 1; });
    else days.forEach(d => { const x = measure(d, id); if (x != null && isFinite(x)) v[d] = Number(x); });
    per.push({ label: label, v: v, est: est, dp: dp });
  };
  add('sleep', 'Sleep, hrs', 1);
  add('weight', 'Weight, ' + ((fields.weight && fields.weight.unit) || 'kg'), 1);
  add('mood', 'Mood', 1);
  add('energy', 'Energy', 1);
  ['kcal', 'p'].forEach(k => {
    if (!partOn(cfg, k)) return;
    const v = {};
    /* today is half eaten, so it is left out of the averages */
    Object.keys(mealsBy).forEach(d => { if (d >= t) return; v[d] = mealsBy[d].reduce((a, m) => a + (Number(m[k]) || 0), 0); });
    per.push({ label: k === 'kcal' ? 'Calories' : 'Protein, g', v: v, dp: 0 });
  });
  add('steps', 'Steps', 0);
  const means = per.map(f => ({ label: f.label, cells: cols.map(P => {
    const got = Object.keys(f.v).filter(d => inSpan(d, P));
    if (!got.length) return null;
    const m = got.reduce((a, d) => a + f.v[d], 0) / got.length;
    const est = f.est ? got.filter(d => f.est[d]).length : 0, real = got.length - est;
    return { v: m.toLocaleString(undefined, { maximumFractionDigits: f.dp, minimumFractionDigits: f.dp }), real: real, n: P.n,
      say: real + ' of ' + P.n + ' days had a reading' + (est ? ', ' + est + ' estimated between weigh-ins' : ''),
      /* a figure resting on under half its days */
      few: real * 2 < P.n };
  }) })).filter(r => r.cells.some(Boolean));
  return { heads: cols.map(P => ({ text: P.head, say: P.from + ' to ' + P.to })), counts: counts, means: means };
}

/* ══════════════ LOG WEEK and LOG 3 DAYS ══════════════ */
const STARTS = [1, 8, 15, 22, 29];
const weekOf = d => { const n = +d.slice(8); return d.slice(0, 8) + String(STARTS.filter(s => s <= n).pop()).padStart(2, '0'); };
function weekName(from) {
  const s = +from.slice(8), i = STARTS.indexOf(s);
  const last = new Date(+from.slice(0, 4), +from.slice(5, 7), 0).getDate();
  const e = i < STARTS.length - 1 ? Math.min(STARTS[i + 1] - 1, last) : last;
  return 'Week ' + (i + 1) + ' \u00b7 ' + s + (e === s ? '' : '\u2013' + e) + ' ' + D().label(from, { month: 'short' });
}
const lastDays = n => [0, 1, 2, 3, 4, 5, 6].slice(0, n || 7).map(i => shift(today(), -i));
/* minutes into its day: the time typed, else when it was written if that was
   the same day; -1 when neither says */
function lineAt(r) {
  const m = String(r.payload.at || '').match(/^(\d+):(\d+)/);
  if (m) return +m[1] * 60 + +m[2];
  const t = r.payload.t ? new Date(r.payload.t) : null;
  return t && D().calendar(t) === r.date ? t.getHours() * 60 + t.getMinutes() : -1;
}
/* a day's entries and events, by the clock */
const dayLines = d => R().all('note', { date: d }).filter(r => { const p = r.payload || {}; return (p.kind === 'entry' || p.kind === 'event') && !p.cancelled && !p.src && String(p.text || '').trim(); })
  .map(r => ({ text: r.payload.text, at: lineAt(r), go: noteGo(r) })).sort((a, b) => a.at - b.at);
const dayNote = d => D().line ? ((R().get('day', d, '') || {}).note || '').trim() : '';
const weekNote = from => J().weekText(R().get('recap', from, 'week')).trim();
/* LOG's saveSummary and its week dialog's save, letter for letter */
function saveNote(kind, d, raw) {
  const v = String(raw || '').trim();
  if (kind === 'day') {
    const cur = R().get('day', d, '') || {};
    if ((cur.note || '') === v) return;
    const nx = Object.assign({}, cur, { note: v });
    if (!v) delete nx.note;
    if (Object.keys(nx).length) R().set('day', d, '', nx);
    else R().del('day', d, '');
  } else {
    const cur = R().get('recap', d, 'week');
    if (J().weekText(cur).trim() === v) return;
    if (v || (cur && cur.look)) R().set('recap', d, 'week', Object.assign({}, cur || {}, { text: v }));
    else if (cur) R().del('recap', d, 'week');
  }
}
function logweek(cfg) {
  const t = today(), few = !!cfg && cfg.days === 3, days = lastDays(cfg && cfg.days);
  return {
    line: !!D().line,
    weeks: few ? [] : days.map(weekOf).filter((w, i, a) => a.indexOf(w) === i).map(w => ({ d: w, lab: weekName(w), text: weekNote(w) })),
    days: days.map(d => ({ d: d, today: d === t, lab: d === t ? 'Today' : D().label(d, { weekday: 'short' }) + ' ' + +d.slice(8), text: dayNote(d),
      lines: few || !D().line ? dayLines(d).map(x => ({ at: x.at < 0 ? '' : MIN2(x.at), text: x.text, go: x.go })) : [] })),
  };
}

/* ══════════════ CAL ══════════════
   The month card. What stands on it is CalBook's layers (shared/cal.js): what
   he turned on or off for this card (`cfg.show`), else summaries, events and
   contexts. Google Calendar is read by the CAL app alone. */
const calIs = cfg => id => id !== 'gcal' && g.CalBook.on(cfg && cfg.show, id, cfg && cfg.off);
const calLayers = () => g.CalBook.LAYERS.filter(l => l.id !== 'gcal');
/* which day each line sits on: LOG's indexJournal, copied (change both).
   Only the lines the card can show are looked at, so a redraw stays cheap
   however long the journal is. */
function calDays(from, to, cfg) {
  const out = {}, is = cfg ? calIs(cfg) : id => id === 'ev' || id === 'p1';
  const put = (d, x) => { if (d >= from && d <= to) (out[d] = out[d] || []).push(x); };
  notes().forEach(r => {
    const p = r.payload;
    if (!p) return;
    const kind = p.kind === 'para' ? 'entry' : p.kind;
    if (!g.CalBook.shows(kind, p, is)) return;
    const left = kind === 'todo' && !p.done && !p.cancelled;
    if (left && (p.due === '' || J().fed(p))) return;
    const day = kind === 'todo' && p.done ? (p.doneOn || r.date) : left && p.due ? J().dueNow(p, r.date) : r.date;
    if (!day) return;
    put(day, { r, p, kind, open: left, day });
  });
  /* a time last and by the clock; before it what is open, P1s first */
  const rk = x => +x.p.pri === 1 ? 0 : { event: 1, todo: 2, entry: 3, idea: 4 }[x.kind];
  Object.keys(out).forEach(d => out[d].sort((a, b) => (a.p.at ? 1 : 0) - (b.p.at ? 1 : 0) ||
    (a.p.at ? (a.p.at < b.p.at ? -1 : a.p.at > b.p.at ? 1 : 0) : (a.p.done ? 1 : 0) - (b.p.done ? 1 : 0) || rk(a) - rk(b)) || (a.p.t || 0) - (b.p.t || 0)));
  return out;
}
/* one line as CAL draws it (chipHTML) */
function calLine(x) {
  const p = x.p, pr = +p.pri, p1 = pr === 1 && !p.done;
  return { r: { date: x.r.date, key: x.r.key }, go: goOf({ key: x.r.key, date: x.r.date, kind: x.kind }), kind: x.kind, look: p1 ? 'p1' : x.kind, flat: !p.at, solid: p1 || x.kind === 'event', done: !!p.done, cancelled: !!p.cancelled,
    at: p.at ? J().clockLabel(p.at).replace(':00', '') : '', pr: pr === 2 || pr === 3 ? 'P' + pr : '', text: p.text || '',
    act: x.kind === 'todo' ? ['cal', x.r.date, x.r.key] : null };
}
/* LOG's contexts, as {name, from, to, slot}; one still going ends today */
const spans = () => g.CalBook.stretches(id => id === 'spn');
/* the month `off` from this one, as weeks of days. `trn` is what was trained
   by day (Muscles.trained), kept by whoever draws, since reading every set
   is the dear part. `ribs` is each day's strip of BLOCK's routines. */
function month(off, cfg, trn) {
  const t = today(), p2 = n => String(n).padStart(2, '0'), is = calIs(cfg);
  const first = new Date(+t.slice(0, 4), +t.slice(5, 7) - 1 + off, 1, 12), m0 = first.getFullYear() + '-' + p2(first.getMonth() + 1) + '-01';
  const len = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const mon = R().setting('log', 'calFrom') === 'mon' ? 1 : 0, lead = (first.getDay() - mon + 7) % 7;
  const n = Math.ceil((lead + len) / 7) * 7, a = shift(m0, -lead), z = shift(a, n - 1), by = calDays(a, z, cfg || {});
  const S = g.CalBook.stretches(is), T = is('trn') ? trn || {} : {}, W = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], weeks = [];
  const rib = is('plan') ? g.CalBook.ribbons(D().range(a, z)).by : {};
  for (let w = 0; w < n; w += 7) {
    const from = shift(a, w), B = g.CalBook.bars(from, shift(from, 6), is, S), days = [];
    for (let i = 0; i < 7; i++) {
      const d = shift(from, i), tr = T[d];
      days.push({ d: d, n: +d.slice(8), out: d.slice(0, 7) !== m0.slice(0, 7), now: d === t, ahead: d > t, deep: B.lanes[i] || 0, note: is('sum') ? dayNote(d) : '',
        lines: by[d] || [], extras: g.CalBook.extras(d, is), rib: rib[d] || [],
        trained: tr ? { text: tr.parts.map(x => x.name).join(', '), say: 'Trained: ' + tr.lifts.map(x => x.name + ' ' + x.n).join(', ') } : null });
    }
    weeks.push({ days: days, bars: B.bars.map(b => ({ p: b.p, a: b.i, n: b.n, l: b.l, more: [b.cl, b.cr] })) });
  }
  return { off: off, from: a, to: z, title: MONTHS[first.getMonth()] + ' ' + first.getFullYear(),
    heads: W.map((x, i) => W[(i + mon) % 7]), weeks: weeks };
}

/* ══════════════ the board ══════════════
   Nothing overlaps: a card that would is pushed down until it does not.
   Nothing is ever pulled UP, which is what lets a gap stay a gap. `list` is
   the cards, each with x, y, w and h, changed where they stand; `first` the
   one just moved, which wins a collision; `tall` the rows a card really
   takes where that differs from its h. */
function settle(list, cols, first, tall) {
  const h = i => (tall && tall[i]) || list[i].h, done = [];
  const ord = list.map((c, i) => i).filter(i => list[i].x)
    .sort((a, b) => list[a].y - list[b].y || list[a].x - list[b].x || a - b);
  if (first != null && ord.indexOf(first) > -1) { ord.splice(ord.indexOf(first), 1); ord.unshift(first); }
  ord.forEach(i => {
    const c = list[i];
    c.w = Math.min(c.w, cols);
    c.x = Math.max(1, Math.min(c.x, cols - c.w + 1));
    c.y = Math.max(1, c.y);
    const hit = o => c.x < o.x + o.w && o.x < c.x + c.w && c.y < o.y + o.h && o.y < c.y + h(i);
    for (let n = 0; n < 500; n++) {
      const o = done.find(hit);
      if (!o) break;
      c.y = o.y + o.h;
    }
    done.push({ x: c.x, y: c.y, w: c.w, h: h(i) });
  });
}

/* ══════════════ WHAT A PRESS DOES ══════════════
   Writes it, and answers {say: [before, his words, after], undo} when there
   is something to say, else null. */
/* ── a right click on something a card shows ──
   Tom, 2026-12-31: "Right click functionality should also not just be limited
   to how they exist as widgets". `menuOf` says what can be done to it, from
   where a press on it goes (`x.go`) and what its tick writes (`x.act`), and
   `menuDo` does it. The web cards and Main Menu's own both draw this list, and
   a task's lines are QUESTS' (Quests.menu, Quests.act), so nothing here is a
   second set. A line is {id, label, rt, bad, sep, items, go}: `go` is only a
   place to open, and an item with `pick` needs a day picked by whoever draws. */
const IN = { quest: 'QUESTS', block: 'BLOCK', log: 'LOG', status: 'STATUS', cal: 'CAL', mix: 'ELEMENT', train: 'TRAIN', wealth: 'WEALTH', kitchen: 'KITCHEN' };
function menuAt(x) {
  const to = x.go || [], m = to[0] === 'quest' && String(to[1] || '').match(/^task:([^|]*)\|(.+)$/);
  return m ? { is: 'note', d: m[1], k: m[2] } : to[0] === 'edit' && to[1] === 'note' ? { is: 'note', d: to[2], k: to[3] }
    : to[0] === 'edit' ? { is: to[1], d: to[2], k: to[3] } : { is: x.act ? 'tick' : '' };
}
function menuOf(x) {
  const at = menuAt(x), t = today(), out = [], put = (id, label, o) => out.push(Object.assign({ id: id, label: label }, o));
  const p = at.is === 'note' ? R().get('note', at.d, at.k) : at.is === 'period' ? R().get('period', null, at.k) : null;
  const log = d => put('log', 'Open in LOG', { go: ['log', d > t ? t : d] });
  if ((at.is === 'note' || at.is === 'period') && !p) return { title: '', l: [] };
  if (p && p.kind === 'todo') {
    const Q = g.Quests, row = Object.assign({}, p, { date: at.d, key: at.k }), due = Q.dueOf(row) || '', open = ['quest', 'task:' + at.d + '|' + at.k];
    Q.menu(at.d, at.k).forEach(l => {
      if (l.id === 'open') { put('open', 'Open', { go: open }); put('edit', 'Edit', { go: ['edit', 'note', at.d, at.k] }); return; }
      if (l.id === 'tags' || l.id === 'kid') return put(l.id, l.label, { rt: l.rt, go: open });
      if (l.id === 'date') {
        const days = [], day = (label, v) => { if (!days.some(o => o.arg.due === v)) days.push({ label: label, on: due === v, arg: { due: v } }); };
        day('Today', t); day('Tomorrow', shift(t, 1)); day('Saturday', Q.nextDow(t, 6, false)); day('Next Monday', Q.nextDow(t, 1, false)); day('No date', '');
        l = Object.assign({}, l, { items: days.concat({ label: 'Pick a day', pick: 1, arg: { due: due } }) });
      }
      out.push(l);
    });
    out.forEach(l => { l.sep = l.id === 'cancel'; });
    return { title: p.text || '', l: out };
  }
  if (at.is === 'note') {
    put('edit', 'Edit', { go: x.go });
    put('pri', 'Priority', { rt: p.pri ? 'P' + p.pri : '', items: [1, 2, 3, 0].map(v => ({ label: v ? 'Priority ' + v : 'No priority', on: (+p.pri || 0) === v, arg: v })) });
    put('cal', p.cal ? 'Take off the calendar' : 'Put on the calendar', { arg: p.cal ? 0 : 1 });
    log(at.d);
    put('del', 'Delete', { bad: true, sep: true });
    return { title: p.text || '', l: out };
  }
  if (at.is === 'period') {
    put('edit', 'Edit', { go: x.go });
    if (!p.to && p.from <= t) put('end', 'Ended today');
    log(p.from);
    put('del', 'Delete', { bad: true, sep: true });
    return { title: p.name || '', l: out };
  }
  if (at.is === 'tick') put('tick', x.act[1] && x.act[1].done ? 'Mark not done' : 'Tick off');
  else if (at.is) { put('edit', 'Edit', { go: x.go }); log(at.d || t); return { title: '', l: out }; }
  if (x.go) put('open', IN[x.go[0] === 'over' ? x.go[1] : x.go[0]] ? 'Open in ' + IN[x.go[0] === 'over' ? x.go[1] : x.go[0]] : 'Open', { go: x.go });
  return { title: x.name || '', l: out };
}
function menuDo(x, id, arg) {
  const at = menuAt(x);
  if (at.is === 'tick') return act(x.act);
  const type = at.is === 'period' ? 'period' : 'note', d = type === 'period' ? null : at.d, p = R().get(type, d, at.k);
  if (!p) return null;
  if (p.kind === 'todo') return g.Quests.act(d, at.k, id, arg, 'home');
  const put = ch => { if (ch) R().patch(type, d, at.k, ch); else R().del(type, d, at.k); if (type === 'note') g.Journal.publishNotes(d, 'home'); };
  const undo = () => { R().set(type, d, at.k, p); if (type === 'note') g.Journal.publishNotes(d, 'home'); }, says = s => ({ undo: undo, say: [s, p.text || p.name || '', ''] });
  if (id === 'del') { put(null); return says('Deleted '); }
  if (id === 'end') { put({ to: today() }); return says('Ended '); }
  if (id === 'pri') { put({ pri: arg }); return says('Priority set: '); }
  if (id === 'cal') { put({ cal: arg }); return says(arg ? 'On the calendar: ' : 'Off the calendar: '); }
  return null;
}
function act(a) {
  const k = a[0], t = today();
  if (k === 'fold') { open[a[1]] = open[a[1]] === a[2] ? '' : a[2]; return null; }
  if (k === 'show') { open[a[1]] = a[2]; return null; }
  if (k === 'tick') { g.Today.tick(a[1], t, 'home'); return null; }
  if (k === 'cal') { J().tick(a[1], a[2], { day: t, src: 'home' }); return null; }
  if (k === 'todo') {
    const was = R().get('note', a[1], a[2]), res = J().tick(a[1], a[2], { day: t, publish: false });
    return res ? { say: [res.done ? 'Done: ' : 'Not done: ', (was && was.text) || '', ''], undo: res.undo } : null;
  }
  if (k === 'step') return g.Tasks.stepSwap();
  if (k === 'food') {
    const fd = R().get('food', null, a[1]);
    return fd ? { say: ['', fd.name, ' logged, ' + foodServe(fd).label], undo: logFood(Object.assign({}, fd, { id: a[1] })) } : null;
  }
  if (k === 'dose') { doseWrite(a[1], a[2], a[3], a[4]); return null; }
  if (k === 'flow') {
    const un = g.Flow && g.Flow.reach(a[1], a[2], a[3]), b = un && g.Flow.box(a[1], a[2]);
    return un ? { say: ['At ', b ? b.name : '', ''], undo: un } : null;
  }
  if (k === 'note') { saveNote(a[1], a[2], a[3]); return null; }
  return null;
}

g.Cards = {
  FACE, nameOf, RETIRED, retire,
  open, act, partOn, linkIn, MIN2,
  today: todayCard, goOf, noteGo, menuOf, menuDo, gistOn, next, nextTasks, nextQ, dueOfRow, openTodo, atMins, thisweek, step,
  targets, macroToday, foodServe, logFood, foods, eat, eatLeft,
  drinks, dosesTaken, drinkName, dose, doses, mgPer, doseWrite,
  PERIODS, firstDay, periodOf, periodsDef, workCols, weightDays, wFill, setIsWarm, setCounts, sums, consistency, workdone, startUw,
  weightSaid, weightAvg7, weightPlan, planAt, planSaid, weightSeries, zoomDays, zoomDaysName, weight, weightDraw, weightSub, weightName, WEIGHT_DAYS,
  lastDays, dayLines, dayNote, weekNote, saveNote, logweek,
  calDays, calLine, calIs, calLayers, spans, month, settle,
};
})(typeof window !== 'undefined' ? window : this);
