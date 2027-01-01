/* The rules of STATUS's desktop half: when a status check comes, what it
   asks, what its answers write, where the desk time goes, and what the week
   look-back says.

   Moved out of status/index.html on 2026-12-29, when these were built a second
   time as a Windows program (desktop/native). STATUS and that program both ask
   this file, so the two cannot disagree. No drawing in here and no document.
   Why each rule is what it is: status/HISTORY.md.

   Needs records.js, day.js, journal.js, dose.js and grade.js. */
(function (g) {
'use strict';
if (g.Check) return;

const R = () => g.Rec, D = () => g.Day, J = () => g.Journal, G = () => g.Grade;
const said = (k, d) => { const v = R().setting('status', k); return v == null ? d : v; };
const keep = (k, v) => R().setting('status', k, v);

/* ── his settings ── */
const DEF = { on: 1, min: 60, max: 90, from: 8, to: 21 };
function cfg() {
  return {
    on:   said('desk.on', DEF.on) ? 1 : 0,
    min:  +said('desk.min', DEF.min) || DEF.min,
    max:  +said('desk.max', DEF.max) || DEF.max,
    from: +said('desk.from', DEF.from) || 0,
    to:   +said('desk.to', DEF.to) || 0,
  };
}
/** 'screen', 'dot' or 'pop': how a check that comes due shows itself */
function how() { const h = said('desk.how', 'screen'); return h === 'dot' || h === 'pop' ? h : 'screen'; }
const style = () => said('desk.style', 'block');

/* Inside the hours he set. A window whose end is before its start runs
   through midnight. 0 in Until is the end of the day; 0 and 0 is all day. */
function awake(now) {
  const c = cfg(), h = now.getHours() + now.getMinutes() / 60, to = c.to === 0 ? 24 : c.to;
  if (c.from === to || (c.from === 0 && to === 24)) return true;
  return c.from < to ? (h >= c.from && h < to) : (h >= c.from || h < to);
}
/** the night a moment outside his hours belongs to: the small hours are the
    night before's, so one check a night is one, not two either side of twelve */
function nightKey(now) {
  const d = new Date(now), p = n => String(n).padStart(2, '0');
  if (now.getHours() < cfg().from) d.setDate(d.getDate() - 1);
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
}
/** after midnight and before his hours start: still last night */
function smallHours(now) { const c = cfg(); return c.from > 0 && now.getHours() < c.from; }

/* ── what it asks ── */
const fields = () => R().map('field');
/** a field he has on, by its id or its name */
function quick(key) {
  return Object.values(fields()).filter(f => f.on && (f.id === key || String(f.label).toLowerCase() === key))[0] || null;
}
const KINDS = ['scale', 'check', 'number', 'amount'];
const pickable = f => !!f && !!f.on && KINDS.indexOf(f.measure) > -1;
/** the fields he picked (`desk.fields`); until he has, every scale */
function chosen() {
  const pick = said('desk.fields', null);
  return Object.values(fields()).filter(f => pickable(f) &&
    (Array.isArray(pick) ? pick.indexOf(f.id) > -1 : f.measure === 'scale'))
    .sort((a, b) => (a.order || 0) - (b.order || 0));
}
/* It is a morning once the stretch at the PC he is in began after three hours
   or more with nobody at it, from 4am on. A new calendar day is not one: he is
   often up past midnight. No record of yesterday is a PC that was off. */
function back(span) {
  const t = D().today(), y = D().shift(t, -1);
  const on = (day, by) => { const r = R().get('deskon', day, ''); return r && Array.isArray(r.on) ? r.on.map(x => [x[0] + by, x[1] + by]) : []; };
  const prev = on(y, -1440);
  if (!prev.length) return true;
  const sp = prev.concat(on(t, 0));
  if (span && span.d === t) sp.push([span.a, span.b]);
  sp.sort((a, b) => a[0] - b[0]);
  let end = null, yes = false;
  sp.forEach(s => {
    if (end != null && s[0] - end >= 180 && s[0] >= 240) yes = true;
    end = end == null ? s[1] : Math.max(end, s[1]);
  });
  return yes;
}
function tracked(date) {
  const v = (R().get('day', date, '') || {}).tracked;
  return v == null || v === '' || !isFinite(+v) ? null : Math.max(0, Math.min(100, +v));
}
/** What type of day it will be, out of BLOCK's days (Tom, 2027-01-01), asked
    once a day by whichever device's check comes first after he gets up. What
    BLOCK has for the day is already pressed, so SAVE alone is an answer. A PC
    says by `morning` that he is up; a phone goes by his Up, or 4am. */
function dayType() {
  const d = D().today(), F = g.Fit;
  if (!F || !F.days || said('check.day', '') === d) return [];
  const l = F.days(d);
  if (l.length < 2) return [];
  if (new Date().getHours() < 4 && F.wake(d) == null) return [];
  const i = l.findIndex(x => x.id === F.runs(d));
  return [{ id: 'type@d', yday: 'type', date: d, measure: 'pick', label: 'Day type', days: l, was: i < 0 ? null : i, opt: 1 }];
}
/** the day's first check also asks last night and yesterday: sleep, weight,
    yesterday's steps, its summary if it has none and how much of its food was
    tracked. `was` is what a box starts with; a box left at it writes nothing */
function morning(span) {
  const d = D().today();
  /* only the type, in a check that is not the morning's: the day's first went by
     without it (an older copy, a check closed), or he is up before his hours start */
  const late = () => dayType().map(f => Object.assign(f, { late: 1 }));
  if (said('desk.newday', '') === d) return late();
  if (!back(span)) return [];
  if (smallHours(new Date())) return late();
  const y = D().shift(d, -1), out = dayType().concat(['sleep', 'weight'].map(quick).filter(f => f && !G().logged(d, f.id)));
  const st = quick('steps');
  if (st) {
    const e = (R().get('ev', y, st.id) || {}).e || [], was = e.length ? +e[e.length - 1].v : null;
    out.push(Object.assign({}, st, { id: st.id + '@y', fid: st.id, date: y, was: was, label: 'Steps yesterday' }));
  }
  if (D().line && !String((R().get('day', y, '') || {}).note || '').trim()) out.push({ id: 'sum@y', yday: 'sum', date: y, measure: 'text', label: "Yesterday's summary", was: '' });
  if (G().countCal()) out.push({ id: 'trk@y', yday: 'pct', date: y, measure: 'number', unit: '%', label: "Yesterday's food tracked, %", was: tracked(y) });
  return out;
}
/** is this the day's first check, and not only the day type asked late? */
const isNew = morn => (morn || []).some(f => !f.late);
/** what the boxes of a morning start with: {id: value} */
function start(morn) {
  const v = {};
  morn.forEach(f => { if ((f.fid || f.yday === 'pct' || f.yday === 'type') && f.was != null) v[f.id] = f.was; });
  return v;
}
/** the questions now: `only` a fixed list, else the morning's and his picks,
    less anything answered elsewhere since */
function asks(morn, only) {
  const d = D().today(), has = f => G().logged(d, f.id);
  if (only) return only.filter(f => !has(f));
  const m = (morn || []).filter(f => f.fid || f.yday || !has(f)), ids = m.map(f => f.id);
  return m.concat(chosen().filter(f => ids.indexOf(f.id) < 0 &&
    !((f.measure === 'check' || (f.measure === 'number' && f.once)) && has(f))));
}
const typed = f => f.measure === 'number' || f.measure === 'amount' || f.measure === 'text';
/** the answers of one that is pressed: [value, words, small words] */
function options(f) {
  if (f.measure === 'pick') return f.days.map((x, k) => [k, x.name, '']);
  if (f.measure === 'check') return [[1, 'YES', ''], [0, 'NOT YET', '']];
  const lo = J().scaleLo(f);
  return Array.from({ length: J().scaleHi(f) - lo + 1 }, (_, k) => [lo + k, String(lo + k), J().scaleName(f, lo + k) || '']);
}
/** what was typed, as it is kept; null is nothing */
function read(f, text) {
  text = String(text == null ? '' : text);
  if (f.measure === 'text') return text.trim() || null;
  const n = parseFloat(text);
  return isFinite(n) ? n : null;
}
/** the first one that must be pressed and has not been */
const missing = (fs, vals) => fs.filter(f => !typed(f) && !f.opt && vals[f.id] == null)[0] || null;
/** the day's brief: [{head, text}], null with none */
function brief() {
  const b = R().get('brief', D().today(), '');
  if (!b) return null;
  const out = [];
  String(b.text || '').split(/\r?\n/).forEach(l => {
    const t = l.trim();
    if (t) out.push(t.indexOf('# ') === 0 ? { head: 1, text: t.slice(2) } : { head: 0, text: t.indexOf('- ') === 0 ? '· ' + t.slice(2) : t });
  });
  (b.todo || []).forEach(x => {
    const t = typeof x === 'string' ? x : (x && x.text) || '';
    if (t) out.push({ head: 0, text: '☐ ' + t });
  });
  return out;
}

/* ── what the answers write ── */
/** one reading, now. One row a day for each field; a once-a-day one replaces */
function reading(date, fid, v) {
  const f = fields()[fid] || {}, e = f.once ? [] : ((R().get('ev', date, fid) || {}).e || []).slice();
  e.push({ t: Date.now(), v: v });
  R().set('ev', date, fid, { e: e });
}
/** SAVE: every answer, and the line typed under them. Answers how many. */
function save(fs, vals, doing) {
  const d = D().today();
  let n = 0;
  fs.forEach(f => {
    const v = vals[f.id];
    if (f.yday === 'type') {
      keep('check.day', f.date);
      if (v != null && v !== f.was && f.days[v]) { g.Fit.setDay(f.date, f.days[v].id); n++; }
      return;
    }
    if (v == null) return;
    if ((f.fid || f.id) === 'weight' && !(+v > 0)) return;   /* 0 is no weigh-in (shared/dose.js, `real`) */
    if (f.measure === 'check' && !v) return;   /* NOT YET is asked again */
    if (f.yday === 'sum') { R().patch('day', f.date, '', { note: String(v).trim() }); n++; return; }
    if (f.yday === 'pct') {
      if (v === f.was) return;
      const t = Math.max(0, Math.min(100, Math.round(v))), day = R().get('day', f.date, '') || {};
      R().patch('day', f.date, '', { tracked: t, untracked: (+day.unmeals || 0) > 0 || t < 100 ? 1 : undefined });
      n++; return;
    }
    if (f.fid) { if (v !== f.was) { reading(f.date, f.fid, v); n++; } return; }
    reading(d, f.id, v); n++;
  });
  doing = String(doing || '').trim();
  if (doing) g.Strip.note(d, g.Strip.kind(), doing, { now: true });
  return n;
}
/** a whole check answered: the night or the morning it closes, and when */
function answered(night, morn) {
  if (night) keep('desk.nightOff', night);
  if (morn) keep('desk.newday', D().today());
  keep('check.at', Date.now());   /* the phone asks three hours after this */
}

/* ── the desk ──
   What Windows sees, every 5 seconds: `hear({idle, full, exe, app})`, idle in
   seconds since the keyboard or mouse was touched. It keeps the desk time and
   says when a check is due. One of these a program; the rows are

     screen  key the program's file name, dated: {app, s}, seconds in front
             while he was there. Never a window's title.
     deskon  key '', dated: {on: [[from, to], ...]}, minutes of the day he was
             at the PC. When he left the desk at night is read from these.

   held in memory and written once a minute, so live sync carries a row a
   minute rather than one every 5 seconds. */
const AWAY = 120, GAP = 10, FLUSH = 60000, QUIET = 30000;
function desk() {
  let buf = {}, at = 0, flushed = 0;
  const k = {
    span: null,      /* {d, a, b} the stretch he is in, minutes of day d */
    next: 0,         /* when the next timed one is due, ms */
    waiting: false,  /* one came due while he was away */
    info: null, infoAt: 0,
    hear(m) {
      k.info = m || {}; k.infoAt = Date.now();
      const now = k.infoAt;
      /* a gap longer than a few ticks is the PC asleep, not him in front of it */
      const dt = at && now - at < 15000 ? now - at : 5000;
      at = now;
      if (k.info.idle != null && k.info.idle < AWAY) {
        /* the stretch first, so a new day's first tick is not written to the last */
        const d = D().today(), t = new Date(now), min = t.getHours() * 60 + t.getMinutes();
        if (k.span && k.span.d === d && min - k.span.b <= GAP) k.span.b = min;
        else { k.flush(); k.span = { d: d, a: min, b: min }; }
        const exe = String(k.info.exe || '').toLowerCase().replace(/\.exe$/, '');
        if (exe) {
          const b = buf[exe] || (buf[exe] = { app: k.info.app || exe, ms: 0 });
          b.ms += dt;
          if (k.info.app) b.app = k.info.app;
        }
      }
      if (now - flushed >= FLUSH) k.flush();
    },
    flush() {
      flushed = Date.now();
      const d = k.span ? k.span.d : D().today();
      Object.keys(buf).forEach(exe => {
        const add = Math.round(buf[exe].ms / 1000);
        if (add < 1) return;
        const old = R().get('screen', d, exe) || {};
        R().set('screen', d, exe, { app: buf[exe].app, s: (old.s || 0) + add });
      });
      buf = {};
      if (!k.span) return;
      const row = R().get('deskon', k.span.d, '') || {}, on = Array.isArray(row.on) ? row.on.slice() : [];
      const i = on.findIndex(x => x[0] === k.span.a), span = [k.span.a, k.span.b];
      if (i > -1) { if (on[i][1] === span[1]) return; on[i] = span; } else on.push(span);
      R().set('deskon', k.span.d, '', { on: on });
    },
    /* a launcher gone quiet is no evidence of anything */
    away() { return !!k.info && said('desk.wait', 1) !== 0 && Date.now() - k.infoAt <= QUIET && k.info.idle >= AWAY; },
    full() { return !!k.info && Date.now() - k.infoAt <= QUIET && k.info.full === 1; },
    held() { return k.away() || k.full(); },
    /** The day's first comes when he sits down, not on the timer. True when it
        is due, null when there is none to wait for. */
    firstDue() {
      const d = D().today();
      if (!k.span || k.span.d !== d || said('desk.newday', '') === d || smallHours(new Date()) || !back(k.span)) return null;
      return true;
    },
    /** a different gap every time: one he cannot see coming is answered honestly */
    roll() {
      const c = cfg(), lo = Math.max(1, Math.min(c.min, c.max)), hi = Math.max(lo, c.min, c.max);
      k.next = Date.now() + (lo + Math.random() * (hi - lo)) * 60000;
    },
    /** Is one to go up now? '', 'first' or 'timed'. `busy` is one already on
        the screen, or something else he has open: never two, never over it. */
    due(busy) {
      if (!cfg().on) { k.next = 0; k.waiting = false; return ''; }
      if (k.firstDue()) {
        if (busy || k.held()) return '';
        k.waiting = false;
        return 'first';
      }
      if (k.waiting) {
        if (k.held()) return '';
        k.waiting = false;
        return busy ? '' : 'timed';
      }
      if (!k.next) { k.roll(); return ''; }
      if (Date.now() < k.next) return '';
      k.roll();
      const now = new Date();
      if (!awake(now) && said('desk.nightOff', '') === nightKey(now)) return '';   /* one a night */
      if (busy) return '';
      if (k.held()) { k.waiting = true; return ''; }
      return 'timed';
    },
  };
  return k;
}

/* ── the week look-back ──
   Tom, 2026-12-29: "We want to know what happened, why, and how to improve
   it", to open once after the morning check when a week ends. It reads his
   rows, says the one thing that moved most, offers what goes with it over
   eight weeks, and asks for one change.

   A week is one of LOG's week groups that is seven days long, from the 1st,
   8th, 15th or 22nd; the odd days after the 28th are counted in no week.
   What he saves is `look` on LOG's `recap` week row, never `text`, which is
   his own summary. `look` is {head, m, f, ok, why, fix, did}. */
const LOOK_DAYS = 56;
const LOOK_MIN = 8;      /* days needed on each side before two are compared */
function lookWeek(today) {
  const n = +today.slice(8);
  let from;
  if (n >= 8) from = today.slice(0, 8) + (n >= 29 ? '22' : n >= 22 ? '15' : n >= 15 ? '08' : '01');
  else from = D().shift(today.slice(0, 8) + '01', -1).slice(0, 8) + '22';
  return { from: from, to: D().shift(from, 6) };
}
/** the week's row, wherever in the week LOG keyed it */
function lookRow(w) {
  if (R().get('recap', w.from, 'week')) return w.from;
  const r = R().all('recap').filter(x => x.key === 'week' && x.date > w.from && x.date <= w.to).sort((a, b) => a.date < b.date ? -1 : 1)[0];
  return r ? r.date : w.from;
}
/* A day his summary says he trained and TRAIN never got: "Legs" with no sets.
   Checked on his rows, 2026-12-29: nine summaries name a part, TRAIN had eight
   of those days and the ninth was a session he had not logged. It is marked on
   the look-back, a press takes it off, and Save ticks Trained for the rest. */
const LOOK_PART = /\b(chest|legs?|shoulders?|arms)\b/i, LOOK_NOT = /\b(no|not|never|skip\w*|miss\w*|sore|hurts?|pain\w*|injur\w*)\b|n't\b/i;
let off = {};   /* days he took off on this look-back */
function lookSaid(d) {
  if (off[d] || G().trainedOn(d)) return false;
  const t = String((R().get('day', d, '') || {}).note || '');
  return LOOK_PART.test(t) && !LOOK_NOT.test(t);
}
const lookTrained = d => G().trainedOn(d) || lookSaid(d) ? 1 : 0;
/* what can move in a week. `per` is the smallest change worth saying. */
function lookMeasures() {
  const out = [{ id: 'trained', name: 'Trained', yes: 1, per: 1, val: lookTrained }];
  const add = (key, o) => {
    const f = quick(key);
    if (f) out.push(Object.assign({ id: key, name: f.label, val: d => G().logged(d, f.id) ? G().value(d, f.id) : null }, o));
  };
  add('sleep', { per: .5 });
  add('mood', { per: .4 });
  add('energy', { per: .4 });
  return out;
}
/* What a day can have in it that might go with a measure. `sign` is the only
   direction that is offered: training more after short sleep is in his rows
   too, and it is no reason to sleep less. */
function lookFactors(m) {
  const slept = quick('sleep');
  const late = { id: 'late', name: 'Up late', val: d => {
    const r = R().get('deskon', d, '');
    if (!r || !Array.isArray(r.on)) return null;
    return Math.max.apply(null, [0].concat(r.on.filter(x => x[0] < 360).map(x => x[1]))) >= 180 ? 1 : 0;
  } };
  const short = { id: 'short', name: 'Slept under 7', val: d => slept && G().logged(d, slept.id) ? (G().value(d, slept.id) < 7 ? 1 : 0) : null };
  const coach = { id: 'coach', name: 'Coached', val: d => R().all('sesh', { date: d }).length ? 1 : 0 };
  const train = { id: 'trained', name: 'Trained', val: lookTrained };
  const F = (f, sign, say, fix, a, b) => Object.assign({}, f, { sign: sign, say: say, fix: fix, a: a, b: b });
  if (m.id === 'trained') return [
    F(coach, 1, "You train more on days you coach.", 'Train before I go home from coaching', 'coaching days', 'other days'),
    F(late, -1, 'You train less after a night at the PC past 3am.', 'Shut the PC by 2am', 'days after one', 'other days'),
    F(short, -1, 'You train less after sleeping under 7 hours.', 'Get 7 hours before a training day', 'short-sleep days', 'other days'),
  ];
  if (m.id === 'sleep') return [
    F(late, -1, 'You sleep less after a night at the PC past 3am.', 'Shut the PC by 2am', 'on those nights', 'on the others'),
  ];
  const n = String(m.name).toLowerCase();
  return [
    F(train, 1, 'Your ' + n + ' is higher on days you train.', 'Train one more day than this week', 'on those days', 'on the others'),
    F(short, -1, 'Your ' + n + ' is lower after sleeping under 7 hours.', 'Get 7 hours of sleep', 'on those days', 'on the others'),
  ];
}
const lookMean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
const lookVar = a => { const m = lookMean(a); return a.length > 1 ? a.reduce((x, y) => x + (y - m) * (y - m), 0) / (a.length - 1) : 0; };
/** a week's figure: how many days, or the average of at least four */
function lookFigure(m, from) {
  const v = D().range(from, D().shift(from, 6)).map(m.val).filter(x => x != null);
  if (m.yes) return v.reduce((a, b) => a + b, 0);
  return v.length >= 4 ? lookMean(v) : null;
}
const lookNum = v => String(Math.round(v * 10) / 10);
function lookHead(m, from) {
  const now = lookFigure(m, from);
  if (now == null) return null;
  const past = [];
  for (let i = 1; i <= 8; i++) past.push(lookFigure(m, D().shift(from, -7 * i)));
  const known = past.filter(x => x != null);
  /* someone who logs none of it is told nothing about it */
  if (!known.length || (m.yes && !now && !known.some(x => x))) return null;
  let was = null, when = '';
  [[past[0], 'the week before'], [past[1], 'two weeks ago']].some(x => {
    if (x[0] == null) return false;
    if (was == null || Math.abs(now - x[0]) >= m.per) { was = x[0]; when = x[1]; }
    return Math.abs(now - x[0]) >= m.per;
  });
  if (was == null) return null;
  const dir = Math.abs(now - was) < m.per ? 0 : now > was ? 1 : -1;
  const n = lookNum(now);
  const what = m.yes ? 'You trained ' + n + ' day' + (n === '1' ? '' : 's')
    : m.id === 'sleep' ? 'You slept ' + n + ' hours a night'
    : 'Your ' + String(m.name).toLowerCase() + ' averaged ' + n;
  const say = what + ', ' + (dir ? (dir > 0 ? 'up' : 'down') + ' from ' + lookNum(was) + ' ' + when
    : (m.yes ? 'the same as ' : 'about the same as ') + when);
  /* How unusual this week is beside the eight before it. Training that moved
     two days or more is the headline whatever else moved. */
  const z = Math.abs(now - lookMean(known)) / Math.max(m.per, Math.sqrt(lookVar(known)));
  return { m: m, dir: dir, say: say, z: !dir ? -1 : m.yes && Math.abs(now - was) >= 2 ? 99 : z + (dir < 0 ? .5 : 0) };
}
/** what goes with the measure over eight weeks, or null when nothing stands out */
function lookWhy(m, w) {
  const span = D().range(D().shift(w.to, 1 - LOOK_DAYS), w.to);
  const said = R().all('recap').filter(r => r.key === 'week' && r.date < w.from && r.date >= span[0] && r.payload.look && r.payload.look.m === m.id);
  const recent = D().shift(w.from, -28);
  return lookFactors(m).map(f => {
    /* one he called wrong stays away for eight weeks, one he agreed with for four */
    if (said.some(r => r.payload.look.f === f.id && (!r.payload.look.ok || r.date >= recent))) return null;
    const A = [], B = [];
    span.forEach(d => { const k = f.val(d), v = m.val(d); if (k != null && v != null) (k ? A : B).push(v); });
    if (A.length < LOOK_MIN || B.length < LOOK_MIN) return null;
    const a = lookMean(A), b = lookMean(B);
    const gap = (a - b) * f.sign;
    if (gap < (m.yes ? .15 : m.id === 'sleep' ? .5 : .3)) return null;
    let se;
    if (m.yes) { const p = lookMean(A.concat(B)); se = Math.sqrt(p * (1 - p) * (1 / A.length + 1 / B.length)); }
    else se = Math.sqrt(lookVar(A) / A.length + lookVar(B) / B.length);
    const t = se ? gap / se : 9;
    /* a yes or no a day says little in eight weeks, so the bar is lower: it is
       offered as a possible reason, with its counts, for him to turn down */
    if (t < (m.yes ? 1.3 : 2)) return null;
    const sum = x => x.reduce((p, q) => p + q, 0);
    return { f: f, t: t, text: f.say + ' In eight weeks ' + (m.yes
      ? 'you trained on ' + sum(A) + ' of ' + A.length + ' ' + f.a + ' and ' + sum(B) + ' of ' + B.length + ' ' + f.b + '.'
      : 'it averaged ' + lookNum(a) + ' ' + f.a + ' and ' + lookNum(b) + ' ' + f.b + '.') };
  }).filter(Boolean).sort((a, b) => b.t - a.t)[0] || null;
}
/** everything the look-back says, or null when there is nothing to say.
    `keep` holds it on the measure and reason already on the screen. */
function lookRead(w, keep) {
  const ms = lookMeasures().filter(m => !keep || m.id === keep.m);
  const h = ms.map(m => lookHead(m, w.from)).filter(Boolean).sort((a, b) => b.z - a.z)[0];
  if (!h) return null;
  const y = lookWhy(h.m, w);
  const last = R().all('recap').filter(r => r.key === 'week' && r.date < w.from && r.date >= D().shift(w.from, -35) && r.payload.look && r.payload.look.fix)
    .sort((a, b) => a.date < b.date ? 1 : -1)[0] || null;
  return { w: w, head: h, why: y, last: last };
}
/** the week to look back on now, or null: one handled already is done with */
function lookDue() {
  const w = lookWeek(D().today());
  if (said('look.done', '') >= w.from) return null;
  if ((R().get('recap', lookRow(w), 'week') || {}).look) return null;
  off = {};
  return w;
}
const lookDays = w => D().range(w.from, w.to);
const long = d => D().label(d, { weekday: 'long' });
/** the week a row at a time: [{name, main, dots, cells: [{d, v, say, press}]}].
    A day trained and never logged in TRAIN can be pressed; one TRAIN holds is
    TRAIN's to change. */
function lookGrid(x) {
  const m = x.head.m, days = lookDays(x.w), out = [];
  const dots = (name, val, main) => out.push({ name: name, main: main, dots: true, cells: days.map(d => {
    const v = val(d) ? 1 : 0, f = name === 'Trained' ? quick('trained') : null;
    const mine = !!f && ((R().get('ev', d, f.id) || {}).e || []).length > 0;
    return { d: d, v: v, press: !!f && (!v || mine || lookSaid(d)), say: long(d) + ', ' + name.toLowerCase() + ': ' + (v ? 'yes' : 'no') };
  }) });
  if (x.why && x.why.f.id !== m.id) dots(x.why.f.name, x.why.f.val, false);
  if (m.yes) dots(m.name, m.val, true);
  else out.push({ name: m.name, main: true, dots: false, cells: days.map(d => { const v = m.val(d); return { d: d, v: v == null ? '-' : lookNum(v), press: false, say: '' }; }) });
  return out;
}
/** a day on that grid pressed: trained or not. Answers the look-back as it is now */
function lookPress(x, d) {
  const f = quick('trained');
  if (!f) return x;
  if (((R().get('ev', d, f.id) || {}).e || []).length) R().del('ev', d, f.id);
  else if (lookSaid(d)) off[d] = 1;
  else if (off[d]) delete off[d];
  else if (!G().trainedOn(d)) reading(d, f.id, 1);
  const now = lookRead(x.w, { m: x.head.m.id }) || x;
  /* the reason he may have answered stays the one on the screen */
  if (x.why && (!now.why || now.why.f.id !== x.why.f.id)) now.why = x.why;
  return now;
}
function lookHint(x) {
  if (!x.head.m.yes || !quick('trained')) return '';
  const s = lookDays(x.w).filter(lookSaid);
  return s.length ? s.map(long).join(' and ') + (s.length > 1 ? ' come' : ' comes') + ' from what you wrote that day. Press a day to change it.'
    : 'Press a day you trained but did not log.';
}
/** what he wrote made the difference, a day at a time: [day, words] */
const lookWrote = w => lookDays(w).map(d => [long(d), String((R().get('day', d, '') || {}).why || '').trim()]).filter(a => a[1]);
/* Why, then Plan, and no question (Tom, 2026-12-29) */
const lookAsk = () => 'Plan';
const lookSpan = w => { const o = { day: 'numeric', month: 'long' }; return D().label(w.from, o) + ' to ' + D().label(w.to, o); };
/* `a` is what he answered: {ok: 1, 0 or null, why, fix, did} */
/** what is still missing, in words, or '' */
function lookNeed(x, a) {
  return x.why && a.ok == null ? 'Pick a reason first'
    : (!x.why || !a.ok) && !String(a.why || '').trim() ? 'Why is empty'
    : !String(a.fix || '').trim() ? 'Plan is empty' : '';
}
function lookSave(x, a) {
  const w = x.w, at = lookRow(w), tf = quick('trained');
  if (tf && x.head.m.yes) lookDays(w).filter(lookSaid).forEach(d => reading(d, tf.id, 1));
  const why = x.why && a.ok ? x.why.f.say : String(a.why).trim(), fix = String(a.fix).trim();
  const look = { head: x.head.say, m: x.head.m.id, why: why, fix: fix, ok: x.why ? a.ok : 1 };
  if (x.why) look.f = x.why.f.id;
  /* kept apart from `text`, his own summary of the week (Tom, 2026-12-30) */
  R().patch('recap', at, 'week', { look: look });
  if (x.last && a.did) {
    const p = R().get('recap', x.last.date, 'week');
    if (p && p.look) R().patch('recap', x.last.date, 'week', { look: Object.assign({}, p.look, { did: a.did }) });
  }
  keep('look.done', w.from);
}
const lookSkip = x => keep('look.done', x.w.from);

/* ── the S-rank overlay's settings ── `held` is a slider being dragged ── */
const OVER = { show: 0, pos: 'tr', size: 'm', text: 90, back: 60, top: 'always' };
const SIZES = {
  s: { L: 16, lab: 12, t: 12, pad: 8, gap: 8, w: 200 },
  m: { L: 20, lab: 12, t: 14, pad: 12, gap: 8, w: 260 },
  l: { L: 28, lab: 16, t: 18, pad: 16, gap: 12, w: 340 }
};
function over(held) {
  const v = k => held && held[k] != null ? held[k] : said('desk.ov.' + k, OVER[k]);
  const pick = (k, ok) => ok.indexOf(v(k)) > -1 ? v(k) : OVER[k];
  const pct = (k, lo) => { const n = Math.round(+v(k)); return isFinite(n) ? Math.max(lo, Math.min(100, n)) : OVER[k]; };
  return { show: v('show') ? 1 : 0, pos: pick('pos', ['tl', 'tr', 'bl', 'br']), size: pick('size', ['s', 'm', 'l']),
           text: pct('text', 20), back: Math.min(90, pct('back', 0)), top: pick('top', ['always', 'full', 'never']) };
}

g.Check = {
  OVER: OVER, SIZES: SIZES, over: over,
  DEF: DEF, cfg: cfg, how: how, style: style, awake: awake, nightKey: nightKey, smallHours: smallHours,
  quick: quick, pickable: pickable, chosen: chosen, back: back, dayType: dayType, morning: morning, isNew: isNew, start: start, asks: asks,
  typed: typed, options: options, read: read, missing: missing, brief: brief, save: save, answered: answered, desk: desk,
  look: { week: lookWeek, due: lookDue, read: lookRead, grid: lookGrid, press: lookPress, hint: lookHint, wrote: lookWrote,
          ask: lookAsk, span: lookSpan, need: lookNeed, save: lookSave, skip: lookSkip },
};
})(typeof window !== 'undefined' ? window : this);
