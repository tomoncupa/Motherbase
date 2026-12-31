/* ══════════════════════════════════════════════════════════════════════
   MOTHERBASE · CAL
   What can stand on a calendar day, and what does, with no drawing and no
   document in it, so CAL, HOME's CAL card and the native Main Menu say the
   same thing.

   Tom, 2026-12-31: "I want it to just be summaries and events and contexts",
   and "I should be able to right click the calendar widget and pick what's
   shown on it currently". So there is one list of LAYERS, three of them on to
   begin with, and every calendar keeps only what he changed (`show`), never
   the whole list: a default is never written.

   on(show, id, old)     is a layer shown. `show` is {layer: 1 or 0}
   flip(show, id)        the same with one turned over
   shows(kind, p, on)    does a journal line stand on the calendar
   bars(a, z, on)        contexts and TRAIN's training blocks, in rows
   extras(d, on)         goals, and STATUS's figures, as short lines
   plan(d)               BLOCK's day as pieces of routines, each in its colour
   ribbons(days)         the same, drawn small: one strip a day on one scale
   moveRoutine(d, …)     a routine moved on that date only, PLAN's own write

   The journal's own rules (which day a line stands on, saving one) stay in
   shared/log.js. Needs records.js, day.js; fit.js, muscles.js, goals.js,
   grade.js and measure.js where a page has them, and does without if not.
   ══════════════════════════════════════════════════════════════════════ */
(function (g) {
'use strict';
if (g.CalBook) return;
const R = () => g.Rec, D = () => g.Day;
const DATE = /^\d{4}-\d\d-\d\d$/;
const mins = hm => { const a = String(hm || '').split(':'); return +a[0] * 60 + (+a[1] || 0); };
const hmOf = m => { const p = n => String(n).padStart(2, '0'); return p(Math.floor(m / 60) % 24) + ':' + p(Math.round(m) % 60); };

/* ══════════════ THE LAYERS ══════════════ */
const LAYERS = [
  { id: 'sum', name: 'Summaries', def: 1 },
  /* every event, and any line put on the calendar by hand (`cal`) */
  { id: 'ev', name: 'Events', def: 1 },
  { id: 'spn', name: 'Contexts', def: 1 },
  { id: 'plan', name: 'BLOCK', grp: 1 },
  { id: 'gcal', name: 'Google Calendar' },
  { id: 'todo', name: 'Todos', grp: 1 },
  { id: 'p1', name: 'P1 todos' },
  { id: 'entry', name: 'Entries' },
  { id: 'idea', name: 'Ideas' },
  { id: 'aim', name: 'Goal dates' },
  /* `own`: on to begin with in CAL itself, not on HOME's card (Tom, 2026-12-31:
     "I want to see what muscle group I trained in calendar view") */
  { id: 'trn', name: 'Trained', grp: 1, own: 1 },
  { id: 'phase', name: 'Training blocks' },
  { id: 'grade', name: 'Day grade' },
  { id: 'weight', name: 'Weight' },
  { id: 'sleep', name: 'Sleep' },
];
const layer = id => LAYERS.find(l => l.id === id);
/* `old` is a HOME card's list from before the layers, what he had switched
   off: a summary or a context he had taken off stays off. */
const WAS = { ev: 'cal' };
function on(show, id, old) {
  if (show && show[id] != null) return !!+show[id];
  if (Array.isArray(old) && old.indexOf(WAS[id] || id) > -1) return false;
  return !!(layer(id) || {}).def;
}
const flip = (show, id, old) => Object.assign({}, show || {}, { [id]: on(show, id, old) ? 0 : 1 });
/* CAL's own, beside whatever a card keeps for itself */
const mine = () => R().setting('cal', 'show') || null;
const myOn = id => { const s = mine(); return s && s[id] != null ? !!+s[id] : !!((layer(id) || {}).def || (layer(id) || {}).own); };
const setMine = id => R().setting('cal', 'show', Object.assign({}, mine() || {}, { [id]: myOn(id) ? 0 : 1 }));

/* ══════════════ THE JOURNAL ══════════════ */
const shows = (kind, p, is) => !!((is('ev') && (kind === 'event' || p.cal)) || (is('p1') && kind === 'todo' && +p.pri === 1) || (is(kind) && kind !== 'event'));

/* ══════════════ BARS ACROSS DAYS ══════════════ */
/* contexts, then TRAIN's training blocks; one still going ends today */
function stretches(is) {
  const t = D().today(), out = [];
  const add = (type, id, slot) => {
    if (!is(id)) return;
    R().all(type).forEach(r => {
      const p = r.payload || {}, from = type === 'period' ? p.from : p.start, end = type === 'period' ? p.to : p.end;
      if (!DATE.test(from || '')) return;
      const open = !DATE.test(end || ''), to = open ? t : end;
      out.push({ key: r.key, type: type, name: p.name || '', from: from, to: to < from ? from : to, open: open,
        slot: slot || (+p.slot >= 1 && +p.slot <= 5 ? +p.slot : 1) });
    });
  };
  add('period', 'spn', 0); add('phase', 'phase', 6);
  return out;
}
/* a run of days laid out: which day each bar starts on, how many it covers,
   its row, and whether it runs past either end; `lanes[i]` the rows day i needs */
function bars(a, z, is, list) {
  const n = D().diff(z, a) + 1, ends = [], lanes = {}, len = p => D().diff(p.to, p.from);
  const out = (list || stretches(is)).filter(p => p.from <= z && p.to >= a)
    .sort((x, y) => x.from < y.from ? -1 : x.from > y.from ? 1 : len(y) - len(x)).map(p => {
      const i = Math.max(0, D().diff(p.from, a)), j = Math.min(n - 1, D().diff(p.to, a));
      let l = ends.findIndex(e => e < i);
      if (l < 0) l = ends.length;
      ends[l] = j;
      for (let k = i; k <= j; k++) lanes[k] = Math.max(lanes[k] || 0, l + 1);
      return { p: p, i: i, n: j - i + 1, l: l, cl: p.from < a, cr: p.to > z };
    });
  return { bars: out, lanes: lanes };
}

/* ══════════════ GOALS AND FIGURES ══════════════ */
const one = v => String(Math.round(v * 10) / 10);
function extras(d, is) {
  const out = [];
  if (is('aim')) Object.entries(R().map('aim') || {}).forEach(e => {
    const p = e[1] || {};
    if (p.state === 'dropped') return;
    if (p.by === d) out.push({ id: 'aim', icon: 'app.quest', text: p.text || '', say: 'Goal due: ' + (p.text || ''), done: p.state === 'done' });
    (p.cp || []).forEach(c => { if (c && c.d === d && c.text) out.push({ id: 'aim', icon: 'app.quest', text: c.text, say: 'Checkpoint, ' + (p.text || '') + ': ' + c.text }); });
  });
  if (d <= D().today()) {
    const fig = [], M = g.Measure;
    if (is('grade') && g.Grade) { const l = g.Grade.day(d); if (l && l.letter) fig.push(l.letter); }
    if (is('weight') && M) { const v = M.value(d, 'weight'); if (v != null) fig.push(one(v) + ' ' + ((R().get('field', null, 'weight') || {}).unit || 'kg')); }
    if (is('sleep') && M) { const v = M.value(d, 'sleep'); if (v != null) fig.push(one(v) + 'h'); }
    if (fig.length) out.push({ id: 'fig', icon: 'app.status', text: fig.join(' \u00b7 '), say: 'From STATUS: ' + fig.join(', ') });
  }
  return out;
}

/* ══════════════ BLOCK'S DAY ══════════════
   A routine is often two sittings (a morning half, an evening half) in one
   lane, so it is cut wherever over half an hour stands empty, as PLAN cuts
   it. Its colour is the one he gave the routine, else the one most of its
   blocks wear. Every and Habits have no hour and come back in `loose`. */
/* a colour safe to write into a style; anything else is grey */
const colour = c => /^(#[0-9a-f]{3,8}|var\(--[\w-]+\)|(rgb|hsl)a?\([\d\s.,%/]+\))$/i.test(c || '') ? c : 'var(--text-muted)';
const HOLE = 30;
function laneColour(lid, list) {
  const b = list.find(x => x.lcolor);
  if (b) return b.lcolor;
  const own = (R().get('lane', null, lid) || {}).color;
  if (own) return own;
  const n = {};
  list.forEach(x => { if (x.color) n[x.color] = (n[x.color] || 0) + (x.dur || 1); });
  return Object.keys(n).sort((a, c) => n[c] - n[a])[0] || 'var(--text-muted)';
}
function plan(d) {
  const p = g.Fit ? g.Fit.plan(d) : R().get('plan', d, 'routine');
  if (!p || !Array.isArray(p.blocks)) return null;
  const by = {}, order = [], out = { name: p.name || '', pieces: [], loose: [], busy: (p.fit && p.fit.busy) || [] };
  p.blocks.forEach(b => {
    const k = b.lid || b.lane || '';
    if (!by[k]) { by[k] = []; order.push(k); }
    by[k].push(b);
  });
  const say = b => ({ id: b.id, act: b.actId, name: b.name || '', s: b.s, dur: b.dur || 0, color: b.color || '', link: b.link || '',
    done: !!(b.actId && R().has('tick', d, b.actId)) });
  order.forEach(k => {
    const l = by[k], col = laneColour(k, l), name = l[0].lane || '', timed = l.filter(b => b.s != null).sort((a, b) => a.s - b.s), un = l.filter(b => b.s == null);
    let cur = null;
    timed.forEach(b => {
      const e = b.s + (b.dur || 0);
      if (!cur || b.s > cur.e + HOLE) { cur = { lid: k, name: name, color: col, s: b.s, e: e, blocks: [] }; out.pieces.push(cur); }
      cur.e = Math.max(cur.e, e);
      cur.blocks.push(say(b));
    });
    if (un.length) out.loose.push({ lid: k, name: name, color: col, blocks: un.map(say) });
  });
  out.pieces.sort((a, b) => a.s - b.s);
  return out;
}
/* one strip a day, all on one scale, so the same hour is the same place in
   every square; and the routines among them, for the key */
function ribbons(days, planOf) {
  const P = {}, key = [], seen = {};
  let a = 1440, z = 0;
  days.forEach(d => {
    const p = (planOf || plan)(d);
    if (!p || !p.pieces.length) return;
    P[d] = p.pieces;
    p.pieces.forEach(x => { a = Math.min(a, x.s); z = Math.max(z, x.e); if (!seen[x.name + x.color]) { seen[x.name + x.color] = 1; key.push({ name: x.name, color: x.color }); } });
  });
  const w = Math.max(1, z - a), by = {};
  Object.keys(P).forEach(d => { by[d] = P[d].map(x => ({ x: (x.s - a) / w, w: Math.max(4, x.e - x.s) / w, color: x.color, name: x.name })); });
  return { by: by, key: key, a: a, z: z };
}
/* A routine's start on one date, as BLOCK's PLAN writes it: every other week
   keeps its own time. `at` minutes past midnight. */
function moveRoutine(d, lid, at) {
  const was = R().get('shift', d, lid);
  R().patch('shift', d, lid, { start: hmOf(at) });
  return { undo: () => { if (was) R().set('shift', d, lid, was); else R().del('shift', d, lid); } };
}
/* the start a routine has on that date, before its first block is fitted */
function startOf(d, lid) {
  const s = R().get('shift', d, lid), p = R().get('plan', d, 'routine');
  if (s && s.start) return mins(s.start);
  const l = p && p.fit && p.fit.l && p.fit.l.find(x => x.id === lid);
  return l ? l.start : null;
}

g.CalBook = { LAYERS: LAYERS, layer: layer, on: on, flip: flip, mine: mine, myOn: myOn, setMine: setMine,
  shows: shows, stretches: stretches, bars: bars, extras: extras, plan: plan, ribbons: ribbons,
  moveRoutine: moveRoutine, startOf: startOf, laneColour: laneColour, colour: colour };
})(typeof window !== 'undefined' ? window : this);
