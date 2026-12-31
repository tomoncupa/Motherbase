/* The day fitted to when he got up and to what is already planned, `Fit`,
   since 2026-12-30. Tom: "can it also detect the time I say i'm up and adjust
   my day corresponsingly from there? Can it also detect plans make sure things
   don't overlap?"

   One set of rules, two callers. BLOCK draws the day with `Fit.day`; HOME,
   QUESTS, STATUS and ELEMENT read BLOCK's published plan through `Fit.plan`,
   which works the times out again, so "Up" typed on the phone moves the day
   on every screen with BLOCK closed. Nothing is written here: the routines
   keep their usual times and the fitted ones are worked out on every read.

   The rules:
   - Up is the first journal entry of the day that starts with it ("Up",
     "Woke up at 10", "Starting day"). A time in the words wins, then the
     line's own time, then when it was written.
   - The first routine starts when he got up, earlier too, by at most 3 hours.
   - Every other routine keeps its usual time unless the one before it is
     still running, so free time soaks up a late start.
   - Plans, fixed routines and fixed blocks (one with a time of its own,
     `it.at`) never move. Everything else cascades. Blocks that would run into one go
     after it, in their usual order. A block is never split.
   - A routine that would leave him waiting over 15 minutes for the plan (at
     the gym with nothing that fits before it) starts after the plan instead.

   No drawing and no document. Needs records.js, day.js and journal.js. */
(function (g) {
'use strict';
if (g.Fit) return;

const EARLY = 180;            /* a first routine is pulled this much earlier at most */
const WAIT = 15;              /* the longest wait for a plan inside a routine */
const PLAN_LEN = 60;          /* a plan with no length typed, PLAN's own default */
const mins = s => { const h = String(s).split(':'); return +h[0] * 60 + (+h[1] || 0); };
const isHM = s => /^\d\d?:\d\d$/.test(s || '');
const clock = t => { const d = new Date(t); return d.getHours() * 60 + d.getMinutes(); };
const dayOf = t => { const d = new Date(t), p = n => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); };
const slug = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/* ── when he got up ── */
const LEAD = "(?:(?:ok|okay|and|just|finally|good morning|gm|i'?m|i am|i|got|now)[\\s,.!]+)*";
const UP_RE = new RegExp('^' + LEAD + "(?:woke(?:\\s+up)?|awake|up(?=\\s*(?:$|[.,!;:(-]|(?:at|since|by|around|early|late|now|already|finally|\\d)\\b|\\d))|start(?:ing|ed)\\s+(?:my\\s+|the\\s+)?day)\\b", 'i');
const AT_RE = /^[\s,]*(?:at|since|by|around|about|@)?\s*(\d{1,2})(?::(\d\d))?\s*(am|pm|nn)?(?:\s*-?ish)?\b(?!\s*(?:hours?|hrs?|h|m|mins?|minutes?|days?|times?|x|%|lbs?|kgs?|kilos?|pounds?)\b)/i;
/** minutes past midnight a line says he got up at, or null when it is not one */
function wakeOf(p) {
  if (!p || p.kind !== 'entry' || p.cancelled) return null;
  const text = String(p.text || '').replace(/[\u2018\u2019]/g, "'").trim(), m = UP_RE.exec(text);
  if (!m) return null;
  const rest = text.slice(m[0].length), wrote = p.t ? clock(p.t) : null;
  let k = AT_RE.exec(rest);
  /* a bare number is a time only when nothing follows it: "Up 6", never "up, 2 eggs" */
  if (k && !/at|since|by|around|about|@|:|am|pm|nn|ish/i.test(k[0]) && !/^\s*(?:$|[.,;!])/.test(rest.slice(k[0].length))) k = null;
  if (!k && /^\s*\d/.test(rest)) return null;
  if (k && +k[1] <= 23 && +(k[2] || 0) < 60) {
    let h = +k[1]; const mi = +(k[2] || 0), ap = (k[3] || '').toLowerCase();
    if (ap === 'am') h = h % 12; else if (ap) h = h % 12 + 12;
    else if (h <= 12) {
      /* "at 12", "10ish": the last time the clock said so before he wrote it */
      const ref = isHM(p.at) ? mins(p.at) : wrote, a = (h % 12) * 60 + mi, b = a + 720;
      return ref != null && b <= ref ? b : a;
    }
    return h * 60 + mi;
  }
  return isHM(p.at) ? mins(p.at) : wrote;
}
/** the day's first Up. `acts` are the plan's tick ids: a block ticked before
    it means he was up already, so a nap's "Woke up" never moves the day */
function wake(day, acts) {
  let w = null;
  g.Rec.all('note', { date: day }).forEach(r => {
    const p = r.payload;
    if (!p || (p.t && !isHM(p.at) && dayOf(p.t) !== day)) return;
    const m = wakeOf(p);
    if (m != null && m >= 180 && (w == null || m < w)) w = m;
  });
  if (w == null || !acts || !acts.length) return w;
  const mine = {}; acts.forEach(a => { mine[a] = 1; });
  let first = null;
  g.Rec.all('tick', { date: day }).forEach(r => {
    if (!mine[r.key] || !r.updated_at) return;
    const t = new Date(r.updated_at).getTime();
    if (!t || dayOf(t) !== day) return;
    const m = clock(t);
    if (m >= 180 && (first == null || m < first)) first = m;
  });
  if (first != null && first < w) return w - first > 90 ? null : first;
  return w;
}

/* every line with a time on it, kept until a row moves: a fortnight of plans
   asks for this fourteen times over */
let timed = null, heard = false;
function timedNotes() {
  if (!heard && g.Rec.on) { heard = true; g.Rec.on(() => { timed = null; }); }
  if (!heard) timed = null;
  return timed || (timed = g.Rec.all('note').filter(r => r.payload && !r.payload.cancelled && isHM(r.payload.at)));
}

/* ── what is already planned ──
   Events, timed quests with a length, and a line written ahead of its time
   ("Marc Coaching 1pm"). A line logged after it began is a record, not a
   plan. Anything named like a block or a routine of the day is that block. */
function plans(day, names) {
  const own = {}; (names || []).forEach(n => { own[slug(n)] = 1; });
  const out = [], J = g.Journal;
  timedNotes().forEach(r => {
    const p = r.payload;
    if ((p.src === 'plan' && !p.dur) || own[slug(p.text)]) return;
    if (p.kind === 'todo' ? !(J && J.onDay(r, day)) : r.date !== day) return;
    const s = mins(p.at);
    let len = +p.dur || 0;
    if (p.kind === 'todo') {
      const end = p.done ? p.byWas : (p.byAuto ? null : p.by);
      if (isHM(end)) { len = mins(end) - s; if (len < 0) len += 1440; if (len > 720) len = 0; }
      if (!len) return;
    } else if (p.kind === 'event') len = len || PLAN_LEN;
    else if (p.kind === 'entry') {
      const at = new Date(day + 'T00:00:00').getTime() + s * 60000;
      if (!p.t || p.t > at - 5 * 60000 || wakeOf(p) != null) return;
      len = len || PLAN_LEN;
    } else return;
    out.push({ s: s, e: s + len, t: p.text });
  });
  return out;
}

/** everything a day is fitted to. `o`: names, acts, busy (Google's, read by
    BLOCK), off (usual times that day), up ("HH:MM" he set by hand) */
function ctx(day, o) {
  o = o || {};
  if (o.off) return { off: 1, wake: null, busy: [] };
  return { wake: isHM(o.up) ? mins(o.up) : wake(day, o.acts), busy: plans(day, o.names).concat(o.busy || []) };
}

/* ── one routine, laid out ──
   items: {id, dur, at, pin (put at `at` by hand that date), ongoing, timeless,
   hidden, skip (not needed that date, so it takes no time)}. A block with an
   `at` always holds it. `busy` null is a routine nothing moves, where the
   block above may overrun one (its clash flag); otherwise the rest step past
   what is busy, the fixed blocks included, and never back in time. `base` is
   the routine's usual start, which says when an `at` is past midnight. */
const holds = (it, base) => mins(it.at) + (base > mins(it.at) + 720 ? 1440 : 0);
function lane(items, start, gap, busy, base) {
  let cur = start;
  const step = (s, dur) => {
    if (!busy) return s;
    const e = Math.max(1, dur);
    for (let i = 0, moved = true; moved && i < 50; i++) {
      moved = false;
      busy.forEach(b => { if (s < b.e && s + e > b.s) { s = b.e; moved = true; } });
    }
    return s;
  };
  return items.map((it, i) => {
    if (it.hidden) return { id: it.id, s: cur, e: cur, gap: 0, clash: 0, hidden: true };
    if (it.skip) return { id: it.id, s: cur, e: cur, gap: 0, clash: 0, skip: true };
    if (i) cur += gap || 0;
    if (it.timeless) return { id: it.id, s: null, e: null, gap: 0, clash: 0, timeless: true };
    if (it.ongoing) {
      const os = it.at ? mins(it.at) : cur;
      cur = busy ? Math.max(cur, os) : os;
      return { id: it.id, s: os, e: os + it.dur, gap: 0, clash: 0, ongoing: true };
    }
    let s = cur, hole = 0, clash = 0;
    if (it.at) {
      s = holds(it, busy && base != null ? base : cur);
      if (!busy && i && s < cur) clash = cur - s;
    } else s = step(s, it.dur);
    if (i && s > cur) hole = s - cur;
    cur = busy ? Math.max(cur, s + it.dur) : s + it.dur;
    return { id: it.id, s: s, e: s + it.dur, gap: hole, clash: clash };
  });
}

/* minutes of a stretch that plans take up, overlapping ones counted once */
function taken(busy, a, b) {
  let n = 0, at = a;
  busy.filter(x => x.e > a && x.s < b).sort((x, y) => x.s - y.s).forEach(x => {
    const s = Math.max(at, x.s), e = Math.min(b, x.e);
    if (e > s) { n += e - s; at = e; }
  });
  return n;
}

/* a routine named like something other people are waiting on keeps its time
   until its own menu says otherwise */
const FIXED = /\b(coach|coaching|clients?|class|meeting|appointment|call|school|church)\b/i;
const isFixed = L => L.fix == null ? FIXED.test(L.name || '') : !!L.fix;

/* ── the whole day ──
   lanes: {id, name, start (minutes, null untimed), fix, moved (put there by
   hand that date), runs (any block runs that day), items}. Returns, for every
   timed routine that runs, where it starts and what is busy round it. */
function day(lanes, c, gap) {
  const out = {};
  if (!c || c.off) return out;
  const timed = lanes.filter(L => L.start != null).sort((a, b) => a.start - b.start);
  const on = timed.filter(L => L.runs !== false && L.items.some(it => !it.hidden && !it.skip && !it.timeless));
  const first = timed.filter(L => L.runs !== false)[0];
  const busy = c.busy.slice();
  const span = rows => {
    const t = rows.filter(r => r.s != null && !r.hidden && !r.skip && !r.ongoing);
    return t.length ? { s: Math.min.apply(null, t.map(r => r.s)), e: Math.max.apply(null, t.map(r => r.e)) } : null;
  };
  const still = L => L.moved || isFixed(L);
  on.filter(still).forEach(L => {
    const sp = span(lane(L.items, L.start, gap, null));
    out[L.id] = { start: L.start, busy: null, fix: 1 };
    if (sp) busy.push(sp);
  });
  const live = it => !it.hidden && !it.skip && !it.timeless && !it.ongoing;
  /* a block fixed at its own time is as busy as a plan, to every routine */
  const own = {};
  on.filter(L => !still(L)).forEach(L => {
    own[L.id] = L.items.filter(it => it.at && live(it)).map(it => { const s = holds(it, L.start); return { s: s, e: s + it.dur }; });
    own[L.id].forEach(b => busy.push(b));
  });
  let cur = -1;
  on.filter(L => !still(L)).forEach(L => {
    let st = L.start;
    if (c.wake != null) {
      if (c.wake > st || (L === first && st - c.wake <= EARLY)) st = c.wake;
    }
    if (st < cur) st = cur;
    let rows = lane(L.items, st, gap, busy, L.start);
    /* waiting for a fixed block of its own is that routine as he set it */
    const mine = x => own[L.id].some(b => b.s < x.s && b.e > x.s - x.gap);
    for (let i = 0; i < 20; i++) {
      const j = rows.findIndex((x, n) => x.gap > 0 && !L.items[n].at && !mine(x) && x.gap - taken(busy, x.s - x.gap, x.s) > WAIT);
      if (j < 0) break;
      st = rows[j].s;
      rows = lane(L.items, st, gap, busy, L.start);
    }
    /* where the flow starts, not a fixed block he is already past */
    const sp = span(rows), head = rows.filter((x, n) => live(L.items[n]))[0];
    const all = L.items.every(it => it.at || !live(it));
    out[L.id] = { start: !head ? st : all ? sp.s : Math.max(st, head.s), busy: busy, base: L.start };
    if (sp) cur = Math.max(cur, sp.e);
  });
  return out;
}

/* Moves for that date written after BLOCK last published: a routine's start, a
   block's time or length, the hour he got up (`shift` rows, shared/block.js).
   BLOCK publishes only while it is open, so a routine dragged in CAL would
   otherwise stand still on every other screen until then. `n` how many differ. */
function shifted(f, date) {
  const get = k => g.Rec.get('shift', date, k), dur = {}, top = get('fit') || {};
  let n = 0;
  const l = f.l.map(L => {
    const r = get(L.id), st = r && isHM(r.start) ? mins(r.start) : null;
    if (st != null && st !== L.start) n++;
    return Object.assign({}, L, st == null ? {} : { start: st, moved: 1 }, { items: L.items.map(it => {
      const b = get('b|' + it.id);
      if (!b || !(isHM(b.at) || +b.dur)) return it;
      if ((isHM(b.at) && b.at !== it.at) || (+b.dur && +b.dur !== it.dur)) n++;
      if (+b.dur) dur[it.id] = +b.dur;
      return Object.assign({}, it, isHM(b.at) ? { at: b.at, pin: 1 } : {}, +b.dur ? { dur: +b.dur } : {});
    }) });
  });
  return { n: n, dur: dur, f: Object.assign({}, f, { l: l }, top.up ? { up: top.up } : {}, top.off ? { off: 1 } : {}) };
}

/* ── what type of day a date is ──
   Tom, 2027-01-01: "Status check should ask me what type of day it will be".
   A type is one of BLOCK's days ("Ideal Normal Day"). BLOCK gives a date one
   by its weekday; a pick for one date is a `shift` row, dated, key `day`,
   `{vid}`, and beats that. STATUS's check and BLOCK's day menu both write it
   through `setDay`. BLOCK keeps every type's blocks, days not yet applied, in
   an undated `plan` row `day|<vid>`, so a pick made on the phone moves every
   screen with BLOCK closed. Ticks are filed by name and routine and are never
   touched. */
const DAYROW = 'day|';
const typesOn = date => g.Rec.all('routine').filter(r => r.payload && r.payload.name && (!r.payload.date || r.payload.date === date))
  .sort((a, b) => (a.payload.ord || 0) - (b.payload.ord || 0) || (a.key < b.key ? -1 : 1));
/** the types a date can be: [{id, name}], in BLOCK's order */
const days = date => typesOn(date).map(r => ({ id: r.key, name: r.payload.name }));
/** the type picked for that date, '' with none or one deleted since */
function picked(date) {
  const p = g.Rec.get('shift', date, 'day');
  return p && p.vid && g.Rec.get('routine', null, p.vid) ? p.vid : '';
}
/** the type a date runs: picked, else a one-off, else its weekday's, else the usual */
function runs(date) {
  const l = typesOn(date), has = id => id && l.some(r => r.key === id) ? id : '', set = k => g.Rec.setting('block', k);
  const once = l.filter(r => r.payload.date)[0];
  return picked(date) || (once ? once.key : '') || has((set('week') || [])[g.Day.dow(date)]) || has(set('usual')) || has(set('current'));
}
/** that date is this type now. A block moved by hand on the date stays moved
    on the type's own block of that name; the moves of the other type are kept
    for a change back. Hands back how to undo it. */
function setDay(date, vid) {
  const R = g.Rec, was = R.get('shift', date, 'day'), from = picked(date) || (R.get('plan', date, 'routine') || {}).vid || runs(date), put = [];
  const rows = id => (R.get('plan', null, DAYROW + id) || {}).blocks || [];
  if (from && from !== vid) rows(from).forEach(b => {
    const mv = R.get('shift', date, 'b|' + b.id); if (!mv) return;
    const to = rows(vid).filter(x => x.actId === b.actId && !R.get('shift', date, 'b|' + x.id))[0];
    if (to) { R.set('shift', date, 'b|' + to.id, mv); put.push('b|' + to.id); }
  });
  R.set('shift', date, 'day', { vid: vid });
  return () => { put.forEach(k => R.del('shift', date, k)); if (was) R.set('shift', date, 'day', was); else R.del('shift', date, 'day'); };
}
/* the plan BLOCK would publish for a type picked since it last did. Every and
   Habits lines belong to the date, not the type, so they ride along. */
function published(date) {
  const p = g.Rec.get('plan', date, 'routine'), vid = (g.Rec.get('shift', date, 'day') || {}).vid;
  if (!vid || (p && p.vid === vid)) return p;
  const t = g.Rec.get('plan', null, DAYROW + vid);
  if (!t) return p;
  const d = g.Day.dow(date), move = b => g.Rec.get('shift', date, 'b|' + b.id) || {};
  const on = (t.blocks || []).filter(b => (b.days || [])[d] || move(b).on), live = {};
  on.forEach(b => { live[b.lid] = 1; });
  return { date: date, vid: vid, name: t.name, made: 1,
    blocks: on.map(b => { const o = Object.assign({ s: null }, b); delete o.days; return o; }).concat(((p && p.blocks) || []).filter(b => !b.lid)),
    fit: { gap: t.gap || 0, off: t.off ? 1 : 0, up: '', busy: (p && p.fit && p.fit.busy) || [], l: (t.l || []).map(L => Object.assign({}, L, { runs: !!live[L.id] })) } };
}

/** BLOCK's published plan for a day with its times fitted. A plan published
    before this carries no `fit` and comes back as it is */
function plan(date) {
  const p = published(date);
  if (!p || !p.fit || !p.fit.l) return p;
  const mv = shifted(p.fit, date), f = mv.f;
  const c = ctx(date, { off: f.off, up: f.up, busy: f.busy || [],
    acts: (p.blocks || []).map(b => b.actId), names: f.l.map(L => L.name).concat((p.blocks || []).map(b => b.name)) });
  if (c.off && !mv.n && !p.made) return p;
  const at = {}, d = day(f.l, c, f.gap);
  f.l.forEach(L => {
    if (L.start == null) return;
    const w = d[L.id];
    lane(L.items, w ? w.start : L.start, f.gap, w ? w.busy : null, w ? w.base : null).forEach(r => { at[L.id + '|' + r.id] = r.s; });
  });
  const blocks = (p.blocks || []).map(b => { const s = at[b.lid + '|' + b.id]; return s == null ? b : Object.assign({}, b, { s: s }, mv.dur[b.id] ? { dur: mv.dur[b.id] } : {}); });
  blocks.sort((a, b) => (a.s == null ? 1e6 : a.s) - (b.s == null ? 1e6 : b.s));
  return Object.assign({}, p, { blocks: blocks });
}

g.Fit = { wakeOf: wakeOf, wake: wake, plans: plans, ctx: ctx, lane: lane, day: day, isFixed: isFixed, plan: plan,
  DAYROW: DAYROW, days: days, picked: picked, runs: runs, setDay: setDay };
})(typeof window !== 'undefined' ? window : this);
