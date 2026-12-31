/* ══════════════════════════════════════════════════════════════════════
   MOTHERBASE · LOG
   What LOG says and writes, with no drawing and no document in it.

   Out of log/index.html since 2026-12-30, so Main Menu.exe can draw LOG
   itself (Tom, 2026-12-24: "Everything, apps included"). The page and the
   program both ask this file, so a line lands on the same day, a week starts
   on the same date and a summary is saved the same way in each. Change a
   rule here, never in one of the two.

   at({today, first})    the day it is and the first day there is, told by
                         whoever draws, so a screen left open past midnight
                         turns over once and everywhere
   index(show, sort, tasks)  the journal by day: {byDay, byKey, firstMin, doneBy,
                         doneRow, count, hid}. The rest reads the last one made
   graph()               the readings, meals and purchases by day
   timeline(a, z)        the years, quarters, months, week groups and days
   year(T, desc)         every week and what he wrote about it
   saveLine, putLine, removeLine, saveSummary, saveCell, saveRecap, saveSpan,
   calSave               the writes. One that cannot be made hands back
                         {error}, in words for the screen; one that can be
                         taken back hands back the way
   ══════════════════════════════════════════════════════════════════════ */
(function (g) {
'use strict';
const Rec = g.Rec, Day = g.Day, Journal = g.Journal;
const ME = 'log';
let TODAY = Day.today(), FIRST = TODAY;
function at(o) { if (o.today) TODAY = o.today; if (o.first) FIRST = o.first; }
/* Month names in full. Tom, 2026-09-13: "Don't abbreviate the name of the
   months." */
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DATE_OK = /^\d{4}-\d{2}-\d{2}$/;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
/* written out here: the engine in the Windows programs has no day names of its own */
const wd3 = d => WEEKDAYS[Day.dow(d)].slice(0, 3);
const S = {
  get: (k, d) => { const v = Rec.setting(ME, k); return v == null ? d : v; },
  set: (k, v) => Rec.setting(ME, k, v),
};
/* A setting that is a list, kept in a fixed order so it reads the same way
   twice. */
/* Live sync keeps no empty list, and a list gone missing reads as everything
   on, so none is saved as a word. */
const orNone = list => list.length ? list : ['none'];
const setInList = (key, all, cur, id, on) => S.set(key, all.filter(v => v === id ? on : cur.indexOf(v) > -1));
/* ── the arrows ──
   Tom, 2026-09-14: "The arrows should change between dates, not the year."
   One step is what the view shows: Day, 2 Days and 3 Days move that many
   days; Week one week group; Weeks two (1–14, 15–28, the rest); Month a
   month; Quarter a quarter; Year a year. Between them, what is in focus. */
const p2 = n => String(n).padStart(2, '0');
const monthOn = (d, k) => { const t = new Date(+d.slice(0, 4), +d.slice(5, 7) - 1 + k, 1, 12); return t.getFullYear() + '-' + p2(t.getMonth() + 1) + '-01'; };

/* ══════════════ THE VIEWS ══════════════ */
/* Tom, 2026-12-30: "Views should be Day Week Month Year. Seperate calendar and
   timeline away from these". Those four are the strip; `apart` marks the two
   with buttons of their own, and `off` one that is gone from every menu but
   whose code stays, as Weeks has since 2026-09-22. */
const LEVELS = [
  /* Tom, 2026-12-01, with a sketch: "This is what I want the day view to
     be". The date, the day's line beside it growing as it is written, What
     got done as a box on the right, the bullets under the date. That is the
     column layout with one day, so Day is no longer a notebook. */
  { id: 'd1', name: 'Day',     n: 1,   cols: [],              one: true },
  /* Tom, 2026-09-22: "a view in LOG that has a list of days on the left
     side, and a day view open on the right." The right is Day's own drawing
     of the one day chosen; `focus` is that day. */
  { id: 'ls', name: 'List',    n: 1,   cols: [],              list: true, off: true },
  /* Tom, 2026-11-10: "For 2 days I just want to see 2 days side by side",
     and "For week I want to see all 7 days on 1 side and the open day on
     the other", each day "only its line". Both are drawn like List: 2 Days
     is two pages, a day on each; Week is List limited to the week group.
     They were notebook views; "Not everything needs a notebook view." */
  { id: 'd2', name: '2 Days',  n: 2,   cols: [],              list: true, pair: true, off: true },
  { id: 'd3', name: '3 Days',  n: 3,   cols: [],              spread: 3, off: true },
  { id: 'w1', name: 'Week',    n: 7,   cols: [],              list: true, wk: true },
  /* Tom, 2026-12-03: "it's time we add a calendar view". A month as a wall
     calendar: seven columns, a week a row, each day its line and every
     bullet, wrapping, so a day is never cut off and a row grows to its
     busiest day. Drawn like List (`list`), one month at a time; the arrows
     move a month. */
  { id: 'mc', name: 'Calendar', n: 31, cols: [],              list: true, grid: true, apart: true },
  /* Tom, 2026-12-11, with a sketch: "a chronological left to right timeline
     view that also lets me see over how many days i've been sick and such".
     The days left to right along a line, each with its line and bullets
     under it; spans (`period` rows) above it, a bar over the days they
     cover, named with how many days that is. Drawn like List (`list`), its
     own scroller moving sideways. */
  { id: 'tl', name: 'Timeline', n: 7,  cols: [],              list: true, tl: true, apart: true },
  /* Off the strip since 2026-09-22. Tom: "the week and weeks view dont do
     much different from each other, I think just remove the weeks view."
     Kept whole; deleting `off` puts it back. */
  { id: 'w2', name: 'Weeks',   n: 14,  cols: ['w'],           spread: 'ww', off: true },
  /* `far`: a zoomed-out view, which never becomes the journal however tall
     the window. Until 2026-10-02 the journal zoom was picked by pixels alone,
     so a window 1300 tall gave Month 38px a day, past the line where a day
     opens up, and every day with bullets grew: Month showed nine days, not
     31, and scrolled 5.5 screens where a 1000-tall window scrolled 3.4. */
  { id: 'm',  name: 'Month',   n: 31,  cols: ['m', 'w'],      snap: 'w', far: 1 },
  { id: 'q',  name: 'Quarter', n: 92,  cols: ['q', 'm'],      snap: 'm', far: 1, off: true },
  /* Tom, 2026-12-30: "Year view should show week summaries". Every week and
     what he wrote about it, a month a block, on a page of its own (`yr`); it
     was a sliver a day with the year, quarters and months beside it. */
  { id: 'y',  name: 'Year',    n: 366, cols: [],              list: true, yr: true, far: 1 },
];
const LV = id => LEVELS.findIndex(l => l.id === id);
const OFFERABLE = LEVELS.filter(l => !l.off && !l.apart);
const APART = LEVELS.filter(l => l.apart);
/* Which views are offered at all. Tom, 2026-09-13: "Right click
   functionality to pick what view modes are even available." A right click
   on the view strip, or the Views row in Settings. One always stays. Kept as
   `strip` since 2026-12-30: the old `views` was a choice among ten. */
const viewsOn = () => { const v = S.get('strip', null); const ok = Array.isArray(v) ? v.filter(id => OFFERABLE.some(l => l.id === id)) : []; return ok.length ? ok : OFFERABLE.map(l => l.id); };
const viewOn = i => !!LEVELS[i].apart || viewsOn().indexOf(LEVELS[i].id) > -1;
const onStrip = i => !LEVELS[i].apart && viewOn(i);
/* The nearest offered view to `i`, looking in `dir` first. */
function nearestView(i, dir) {
  if (viewOn(i)) return i;
  for (let j = i; j >= 0 && j < LEVELS.length; j += dir || 1) if (onStrip(j)) return j;
  for (let j = i; j >= 0 && j < LEVELS.length; j -= dir || 1) if (onStrip(j)) return j;
  return LV(viewsOn()[0]);
}
/* The view LOG opens on is a setting; Month unless he picks another. */
/* A view taken off the strip opens on the one below it: Weeks on Week. */
const openLevel = () => { const i = LV(S.get('open', 'm')); return i < 0 ? nearestView(LV('m'), 1) : nearestView(i, LEVELS[i].off ? -1 : 1); };
/* Singular since 2026-10-18. Tom: "Use singular nouns for the dates". */
const COL_NAMES = { y: 'Year', q: 'Quarter', m: 'Month', w: 'Week' };
const COL_KIND = { y: 'year', q: 'quarter', m: 'month', w: 'week' };
/* Side columns he has hidden, per view. Tom, 2026-09-13: "definitely include
   the option to hide quarters in the year view." */
const hiddenSide = id => { const h = S.get('hide', null); return h && Array.isArray(h[id]) ? h[id] : []; };
function toggleSide(id, k) {
  const h = Object.assign({}, S.get('hide', null) || {}), cur = hiddenSide(id);
  h[id] = cur.indexOf(k) > -1 ? cur.filter(x => x !== k) : cur.concat(k);
  S.set('hide', h);
}
/* Newest days first, or oldest first. A re-click on the view that is on
   flips it, and the "Newest day first" switch shows and sets the same. */
const desc = () => !!S.get('desc', false);

/* ══════════════ THE DAY COLUMNS ══════════════ */
/* ── the day columns ──
   The days themselves (`d`), and beside them, in his order: what got done,
   then every measure STATUS tracks, then calories, protein and spending
   from its meals and purchases.

   Tom, 2026-09-14: "Pair LOG closer to STATUS, so I don't have to ask for a
   manual weight column. Sometimes I will want to see it, sometimes I won't.
   LOG is like a way to view my STATUS entries en masse." So the columns are
   read off STATUS's own field list: a measure added in STATUS is a column
   here without anyone asking. Each can be shown or hidden, renamed, resized
   and moved. What got done, mood and energy show until hidden; everything
   else waits to be shown. */
const X_EXTRA = [
  { key: 'kcal',    kind: 'meal',  prop: 'kcal', name: 'Calories' },
  { key: 'protein', kind: 'meal',  prop: 'p',    name: 'Protein', unit: 'g' },
  { key: 'spent',   kind: 'spend',               name: 'Spent' },
];
/* Spent joined these on 2026-09-18: Tom wanted the day's spending beside the days. */
/* Why is off until he turns it on. Tom, 2026-12-30: "The why as well, why is
   that there? Who put that there?" */
const X_SHOWN_FIRST = ['sum', 'done', 'f-mood', 'f-energy', 'spent'];
let xDefCache = null;
/* cleared whenever the store changes, since a field can be added in STATUS */
function xDefs() {
  if (xDefCache) return xDefCache;
  const fields = Object.values(Rec.map('field')).filter(f => f && f.id)
    .sort((a, b) => (a.order || 0) - (b.order || 0) || String(a.label || '').localeCompare(String(b.label || '')));
  /* Tom, 2026-10-18: "I want the date and the summary of the day to be
     different columns." The day's line was a box beside the date inside the
     Days column; it is a column of its own now, still `day.note`. */
  xDefCache = (Day.line ? [{ key: 'sum', kind: 'sum', name: 'Summary' }] : []).concat([{ key: 'why', kind: 'text', name: 'Why' },
    { key: 'done', kind: 'text', name: 'What got done today' }])
    /* Tom, 2026-09-19: "Give me the option to add columns in LOG". Text
       columns of his own, each day's box a `cell` row like What got done. */
    .concat(myCols().map(c => ({ key: c.k, kind: 'text', name: c.name, mine: true })))
    .concat(fields.map(f => ({ key: 'f-' + String(f.id).replace(/[^a-zA-Z0-9_-]/g, '_'), kind: 'field', name: f.label || f.id, unit: f.unit || '', f })))
    .concat(X_EXTRA);
  return xDefCache;
}
const freshCols = () => { xDefCache = null; };
const xDef = k => xDefs().find(x => x.key === k) || null;
const xKeys = () => xDefs().map(x => x.key);
const defaultName = k => { const d = xDef(k); return d ? d.name : k === 'd' ? 'Day' : COL_NAMES[k] || k; };
const colName = k => { const n = S.get('colnames', null); return (n && n[k]) || defaultName(k); };
const isXOn = k => { const v = S.get('xvis', null) || {}; return k in v ? !!v[k] : X_SHOWN_FIRST.indexOf(k) > -1; };
function xOrder() {
  const all = ['d'].concat(xKeys()), saved = S.get('xorder', null);
  const out = (Array.isArray(saved) ? saved : []).filter(k => all.indexOf(k) > -1);
  /* An order saved before the Summary column existed gets it beside the date, not at the end. */
  if (Day.line && out.length && out.indexOf('sum') < 0) out.splice(Math.max(0, out.indexOf('d')) + 1, 0, 'sum');
  /* and one saved before the why line gets it beside the summary (2026-12-29) */
  if (out.length && out.indexOf('why') < 0) out.splice(Math.max(out.indexOf('sum'), out.indexOf('d')) + 1, 0, 'why');
  all.forEach(k => { if (out.indexOf(k) < 0) out.push(k); });
  return out;
}
const visibleX = () => xOrder().filter(k => k === 'd' || isXOn(k));
/* His own columns, in the setting `xcols`: [{k, name}]. A deleted one leaves
   its days' writing in the store, so bringing a column back by the same name
   is not possible, but nothing he wrote is destroyed. */
function myCols() { const v = S.get('xcols', null); return Array.isArray(v) ? v.filter(c => c && c.k && c.name) : []; }

/* ══════════════ WHAT SHOWS, AND ON WHICH DAY ══════════════ */
const NOTE_KINDS = Journal.KINDS;
const MARK = { todo: '×', entry: '·', event: '–', idea: '!' };
function parseLine(raw, date) { return Journal.parseLine(raw, date); }
function hhmm(ms) { return Journal.hhmm(ms); }
function clockLabel(at) { return Journal.clockLabel(at); }
function durLabel(d) { return Journal.durLabel(d); }
function publishNotes(d) { return Journal.publishNotes(d, ME); }
const perView = (view, key, dflt) => { const m = S.get(key + 'v', null); return m && m[view] !== undefined ? m[view] : S.get(key, dflt); };
const setPerView = (view, key, v) => S.set(key + 'v', Object.assign({}, S.get(key + 'v', null) || {}, { [view]: v }));
/* Month, Quarter and Year draw no bullets, so no kind can be switched off there. */
const shown = view => { if ((LEVELS[LV(view)] || {}).far) return NOTE_KINDS.map(k => k.id); const v = perView(view, 'show', null); return Array.isArray(v) ? v.filter(k => k !== 'none') : NOTE_KINDS.map(k => k.id); };
/* Tom, 2026-12-31: "in general when I'm looking at log I don't really want to
   see open tasks or forwarded tasks or sometimes tasks at all , let that be an
   easy access toggle". One pick for every view and device. Only what is drawn:
   no row is touched, and `hid` counts what each day holds back. A view whose
   Todos were switched off before this reads as None.
   tools/build-client.py turns the next line to 'all': clients see everything
   until they press it. */
const TASKS_START = 'done';
const TASKS = [{ id: 'done', name: 'Done', says: 'Done tasks only' }, { id: 'none', name: 'None', says: 'No tasks' }, { id: 'all', name: 'All', says: 'All tasks' }];
const tasksSet = () => { const v = S.get('tasks', TASKS_START); return TASKS.some(t => t.id === v) ? v : TASKS_START; };
const tasks = view => view && shown(view).indexOf('todo') < 0 ? 'none' : tasksSet();
function setTasks(v) {
  if (v !== 'none') {
    const back = l => Array.isArray(l) && l.indexOf('todo') < 0 ? l.filter(k => k !== 'none').concat('todo') : l;
    const m = S.get('showv', null), one = S.get('show', null);
    if (m && Object.keys(m).some(k => back(m[k]) !== m[k])) S.set('showv', Object.keys(m).reduce((o, k) => { o[k] = back(m[k]); return o; }, {}));
    if (back(one) !== one) S.set('show', back(one));
  }
  S.set('tasks', v);
}
/* What is held back: a number for a day whose lines are drawn, a word on the
   Timeline and in Month (None empties What got done), nothing where the view draws no tasks anyway. */
function hidSays(view, day) {
  const L = LEVELS[LV(view)] || {}, n = hid.get(day) || 0;
  if (L.far) return L.yr ? '' : tasksSet() === 'none' && hid.done && visibleX().indexOf('done') > -1 ? 'Tasks hidden' : '';
  if (L.tl) return hid.size ? 'Tasks hidden' : '';
  return n ? n + (n === 1 ? ' task hidden' : ' tasks hidden') : '';
}
const sortMode = view => perView(view, 'sort', 'time');
const SORTS = [{ id: 'time', name: 'By time' }, { id: 'manual', name: 'As arranged' }, { id: 'newest', name: 'Latest first' },
  { id: 'kind', name: 'By kind' }, { id: 'az', name: 'A to Z' }];
/* Tom, 2026-12-01: "more comprehensive bullet organization. Todo and quests
   together, or grouped vertically or along 2 columns". Todos (his own and
   QUESTS's, which are todo lines too) apart from entries, events and ideas:
   one list, the two stacked, or the two side by side. */
const GROUPS = [{ id: 'none', name: 'One list' }, { id: 'stack', name: 'Todos, then notes' }, { id: 'cols', name: 'Side by side' }];
const groupMode = view => { const v = perView(view, 'group', 'none'); return GROUPS.some(g => g.id === v) ? v : 'none'; };
const KIND_ORDER = { todo: 0, event: 1, entry: 2, idea: 3 };
let byDay = new Map();
let byKey = new Map();
let firstMin = new Map();
let lineCount = 0;
let hid = new Map();
/* The todos ticked on each day, for What got done. Tom, 2026-10-25, picked
   from a count of his own log: 57 todos ticked on 23 days, the column typed
   on 12. Read off the journal every draw and never written, so a tick or an
   untick anywhere shows here at once. Not filtered by the Show panel: what
   got done does not depend on which kinds the day is showing. */
let doneBy = new Map(), doneRow = new Map();
/* Time order is the start, the same as STATUS: Journal.sortClock. */
function sortClock(p) { return Journal.sortClock(p); }
function index(show, mode, only) {
  hid = new Map(); hid.done = 0;
  const hide = d => hid.set(d, (hid.get(d) || 0) + 1);
  byDay = new Map(); byKey = new Map(); firstMin = new Map(); doneBy = new Map(); doneRow = new Map(); lineCount = 0;
  Rec.all('note', {}).forEach(r => {
    const p = r.payload;
    if (!p) return;
    const kind = p.kind === 'para' ? 'entry' : p.kind;
    if (!MARK[kind]) return;
    lineCount++;
    /* A todo Alice wrote (a session, a gym day) is her
       reminder, not his words: never in What got done, and one closed after
       the day it was for is on no day here. Tom, 2026-12-30: "I might not want
       this for my log". Still in STATUS, QUESTS and Todoist. */
    const alice = kind === 'todo' && p.done && p.src === 'todoist' && (p.tags || []).indexOf('alice') > -1;
    if (alice && p.doneOn > (p.due || r.date)) return;
    /* A cancelled todo shows faded and is not counted, the way STATUS shows
       it. An open todo with a due date sits on its due day, so Move to
       tomorrow moves it here too. (Tom, 2026-09-14: no differences.) */
    const open = kind === 'todo' && !p.done && !p.cancelled;
    /* `due: ''` is QUESTS's No date: shown nowhere until done, as in STATUS */
    if (open && p.due === '') return;
    if (open && Journal.fed(p)) return;
    const day = kind === 'todo' && p.done ? (p.doneOn || r.date) : (open && p.due ? Journal.dueNow(p, r.date) : r.date);
    if (!day || !DATE_OK.test(day)) return;
    if (kind === 'todo' && p.done && !alice && !p.cancelled && String(p.text || '').trim() && (only !== 'none' || !++hid.done)) {
      if (!doneBy.has(day)) doneBy.set(day, []);
      const y = { key: r.key, date: r.date, day, kind, open: false, p };
      doneBy.get(day).push(y);
      doneRow.set(r.date + '|' + r.key, y);
    }
    const c = sortClock(p);
    if (c !== 9999) {
      const m = Math.floor(c / 100) * 60 + c % 100;
      if (!firstMin.has(day) || m < firstMin.get(day)) firstMin.set(day, m);
    }
    if (show.indexOf(kind) < 0) { if (kind === 'todo') hide(day); return; }
    const off = kind === 'todo' && (only === 'none' || (only === 'done' && (!p.done || p.cancelled)));
    if (off) hide(day);
    const x = { key: r.key, date: r.date, day, kind, open, p };
    if (!off) {
      byKey.set(r.date + '|' + r.key, x);
      if (!byDay.has(day)) byDay.set(day, []);
      byDay.get(day).push(x);
    }
    /* A todo moved to another day still shows on the days it was moved from,
       as > at the bottom, the way STATUS shows it (Tom, 2026-09-14). The
       spans are `moved`, written by Journal.moveToTomorrow. */
    if (kind === 'todo' && Array.isArray(p.moved)) p.moved.forEach(m => {
      if (!m || !DATE_OK.test(m.from || '') || !DATE_OK.test(m.to || '')) return;
      /* every day it touched and was not done on, from the day it sat on to
         the day it was moved from; never the days it skipped after the move
         (Tom, 2026-09-14) */
      for (let dd = m.from, n = 0; dd <= m.to && n < 400; dd = Day.shift(dd, 1), n++) {
        if (dd === day || (p.due && dd >= p.due) || (p.done && p.doneOn === dd)) continue;
        if (only === 'none' || only === 'done') { hide(dd); continue; }
        if (!byDay.has(dd)) byDay.set(dd, []);
        if (byDay.get(dd).some(y => y.key === r.key && y.movedAway)) continue;
        byDay.get(dd).push({ key: r.key, date: r.date, day: dd, kind, open: false, p, movedAway: true });
      }
    });
  });
  const cmp = (a, b) => {
    if (!!a.movedAway !== !!b.movedAway) return a.movedAway ? 1 : -1;
    if (a.open !== b.open) return a.open ? -1 : 1;
    if (mode === 'manual') return (a.p.ord || 0) - (b.p.ord || 0) || (a.p.t || 0) - (b.p.t || 0);
    if (mode === 'newest') return (b.p.t || 0) - (a.p.t || 0);
    if (mode === 'kind') return KIND_ORDER[a.kind] - KIND_ORDER[b.kind] || sortClock(a.p) - sortClock(b.p) || (a.p.t || 0) - (b.p.t || 0);
    if (mode === 'az') return String(a.p.text || '').localeCompare(String(b.p.text || ''), undefined, { sensitivity: 'base', numeric: true });
    return sortClock(a.p) - sortClock(b.p) || (a.p.t || 0) - (b.p.t || 0);
  };
  byDay.forEach(list => list.sort(cmp));
  doneBy.forEach(list => list.sort((a, b) => String(a.p.doneAt || '').localeCompare(String(b.p.doneAt || '')) || (a.p.t || 0) - (b.p.t || 0)));
  return { byDay, byKey, firstMin, doneBy, doneRow, count: lineCount, hid };
}
/* What a day's row in the list says while the day line is hidden: its events,
   what got done and its entries, three at most. An open todo is left out. */
const dayHolds = d => { const r = { event: 0, todo: 1, entry: 2, idea: 3 };
  return (byDay.get(d) || []).filter(x => x.p && x.p.text && !x.p.cancelled && !(x.kind === 'todo' && !x.p.done))
    .sort((a, b) => r[a.kind] - r[b.kind]).slice(0, 3).map(x => x.p.text).join(', '); };

/* ══════════════ A DAY'S FIGURES ══════════════ */
let G = null;
function graph() {
  const F = Rec.map('field');
  const caf = (F.caffeine && +F.caffeine.half > 0) ? F.caffeine
    : Object.values(F).find(f => f && f.from === 'caff' && +f.half > 0) || null;
  /* Meals and purchases by day, for caffeine off a label and for the
     calories, protein and spending columns. */
  const byDate = type => {
    const m = new Map();
    Rec.all(type, {}).forEach(r => {
      if (!r.payload || !r.date) return;
      if (!m.has(r.date)) m.set(r.date, []);
      m.get(r.date).push(r.payload);
    });
    return m;
  };
  /* The days TRAIN has a session or a set on. Tom, 2026-10-25: "Fill in the
     trained column for me". STATUS's tile already ticks Trained off TRAIN
     (its `logged`, 2026-09-18) and LOG's column never did, so 15 of his 34
     TRAIN days since 21 Aug read blank here. Same rule as STATUS, read and
     never written. Sets are read only once the store is in, as STATUS does,
     so LOG's first paint never waits on them; their arrival redraws. */
  const trained = new Set(Rec.all('session', {}).map(r => r.date));
  if (Rec.hydrated || Rec.loaded('set')) Rec.all('set', {}).forEach(r => trained.add(r.date));
  G = { mood: F.mood || null, energy: F.energy || null, caf, meals: byDate('meal'), spends: byDate('spend'), trained };
  xDefCache = null;
  return G;
}
const evList = (date, fid) => { const r = Rec.get('ev', date, fid); return r && r.e ? r.e : []; };
const minuteOf = t => { const d = new Date(t); return d.getHours() * 60 + d.getMinutes(); };
/* A day's figure for a column, as STATUS shows it on its tile. A measure is
   STATUS's value(): typed entries plus any food-label amount it is fed by,
   then the last reading, the average or the total, as the field says. A
   check is a tick; a scale or a decimal field has one decimal; anything
   else is a whole number. Calories and protein are the day's meals added
   up; Spent is the day's purchases. Blank when there is nothing. */
const r1 = v => String(Math.round(v * 10) / 10);
const money = v => Math.round(v).toLocaleString();
function xValue(def, d) {
  if (def.kind === 'meal') {
    const s = (G.meals.get(d) || []).reduce((a, m) => a + (parseFloat(m[def.prop]) || 0), 0);
    return s ? Math.round(s).toLocaleString() : '';
  }
  if (def.kind === 'spend') {
    const s = (G.spends.get(d) || []).reduce((a, x) => a + (parseFloat(String(x.amt).replace(/,/g, '')) || 0), 0);
    return s ? money(s) : '';
  }
  const f = def.f, per = f.per == null ? 1 : f.per;
  /* STATUS's trainField: Trained, or any field whose id starts with train */
  if (f.measure === 'check' && (f.id === 'trained' || /^train/i.test(f.id)) && G.trained.has(d)) return '✓';
  const e = evList(d, f.id).map(x => ({ t: +x.t || 0, v: +x.v || 0 }));
  if (f.from) (G.meals.get(d) || []).forEach(m => {
    const v = (parseFloat(m[f.from]) || 0) * per;
    if (v > 0) e.push({ t: +m.t || 0, v: v });
  });
  if (!e.length) return '';
  e.sort((a, b) => a.t - b.t);
  /* The rule for a day's one number lives in shared/measure.js since
     2026-09-16, so LOG, STATUS and the home screen cannot answer differently.
     The READING stays here: the calendar draws a year at a time off G's
     indexes, and going back to the store per day per column would be slow. */
  const v = (typeof Measure !== 'undefined' ? Measure : g.Measure).dayValue(f, e);
  if (v == null) return '';
  if (f.measure === 'check') return v ? '✓' : '';
  if (f.measure === 'scale' || f.dec) return r1(v);
  return Math.round(v).toLocaleString();
}

/* ══════════════ DATE MATHS ══════════════ */
function firstRecord() {
  let s = TODAY;
  ['note', 'day', 'ev', 'meal', 'spend', 'cell'].forEach(t => Rec.all(t, {}).forEach(r => {
    if (r.date && DATE_OK.test(r.date) && r.date < s) s = r.date;
  }));
  return s;
}
function startDate() {
  const set = S.get('start', '');
  return set && DATE_OK.test(set) && set <= TODAY ? set : firstRecord();
}
const WEEK_STARTS = [1, 8, 15, 22, 29];
/* ── what a day is called ──
   Tom, 2026-09-14: "I want to see things like 2026, M9, Week 37, Day 256",
   configured in Settings, since sometimes just "Day 256" or "Week 37" or
   "Week 37/52" or "Week 37 Day 2" is what he wants. So a label is built from
   parts he switches on, always in this order: the year, the month's number,
   the week of the year with the day's place in that week, the day of the
   year, then the date in words. "Out of" adds the totals.

   WEEKS OF THE YEAR count from January 1 in sevens by default, the same way
   his week groups count from the 1st of a month, so week 1 is January 1 to 7
   and Day 2 of a week is its second day. Settings can switch to ISO weeks
   instead: Monday to Sunday, week 1 holding the year's first Thursday, Day 1
   a Monday. Either way a 365-day year has 53 weeks, the last one short. */
const LABEL_PARTS = [
  { id: 'yr', name: 'Year' },
  { id: 'mn', name: 'Month number' },
  { id: 'wk', name: 'Week of year' },
  { id: 'wn', name: 'Day of week' },
  { id: 'dy', name: 'Day of year' },
  { id: 'wd', name: 'Weekday' },
  { id: 'dt', name: 'Date' },
  { id: 'mo', name: 'Month' },
];
const labelParts = () => {
  const v = S.get('dlabel', null);
  const ok = Array.isArray(v) ? LABEL_PARTS.map(p => p.id).filter(id => v.indexOf(id) > -1) : [];
  return ok.length ? ok : ['wd', 'dt'];
};
const labelTotals = () => !!S.get('dltot', false);
const weekMode = () => S.get('wkmode', 'jan1') === 'iso' ? 'iso' : 'jan1';
const labelKey = () => labelParts().join() + '|' + labelTotals() + '|' + weekMode();
const yearLen = y => Day.diff(y + '-12-31', y + '-01-01') + 1;
function isoWeek(d) {
  const t = new Date(d + 'T12:00:00'), wd = (t.getDay() + 6) % 7;
  t.setDate(t.getDate() - wd + 3);
  const jan4 = new Date(t.getFullYear(), 0, 4, 12);
  return { week: 1 + Math.round(((t - jan4) / 86400000 - 3 + (jan4.getDay() + 6) % 7) / 7), year: t.getFullYear() };
}
function dayLabel(d) {
  const parts = labelParts(), tot = labelTotals(), has = id => parts.indexOf(id) > -1;
  const y = +d.slice(0, 4), doy = Day.diff(d, y + '-01-01') + 1, out = [];
  if (has('yr')) out.push(String(y));
  if (has('mn')) out.push('M' + +d.slice(5, 7));
  let week = '';
  if (weekMode() === 'iso') {
    const w = isoWeek(d);
    if (has('wk')) week = 'Week ' + w.week + (tot ? '/' + isoWeek(w.year + '-12-28').week : '');
    if (has('wn')) week += (week ? ' ' : '') + 'Day ' + ((Day.dow(d) + 6) % 7 + 1) + (tot ? '/7' : '');
  } else {
    if (has('wk')) week = 'Week ' + Math.ceil(doy / 7) + (tot ? '/' + Math.ceil(yearLen(y) / 7) : '');
    if (has('wn')) week += (week ? ' ' : '') + 'Day ' + ((doy - 1) % 7 + 1) + (tot ? '/7' : '');
  }
  if (week) out.push(week);
  if (has('dy')) out.push('Day ' + doy + (tot ? '/' + yearLen(y) : ''));
  const words = [];
  if (has('wd')) words.push(wd3(d));
  if (has('dt')) words.push(String(+d.slice(8)));
  if (has('mo')) words.push(MONTHS[+d.slice(5, 7) - 1]);
  if (words.length) out.push(words.join(' '));
  return out.join(', ');
}
function timeline(first, last) {
  const days = Day.range(first, last);
  const cut = (from, to, extra) => {
    const f = from < first ? first : from, t = to > last ? last : to;
    return f > t ? null : Object.assign({ from: f, to: t, p0: from, i0: Day.diff(f, first), n: Day.diff(t, f) + 1 }, extra);
  };
  const mStart = (y, m) => y + '-' + String(m + 1).padStart(2, '0') + '-01';
  const mEnd = (y, m) => Day.shift(m === 11 ? (y + 1) + '-01-01' : mStart(y, m + 1), -1);
  const add = (list, s) => { if (s) list.push(s); };
  const y0 = +first.slice(0, 4), y1 = +last.slice(0, 4);

  const years = [], quarters = [], months = [], weeks = [];
  /* Every week group's place counted from January 2000, so the soft surface
     on every other group stays put whichever stretch of days is drawn. */
  let g = 0;
  for (let y = 2000; y < y0; y++) for (let m = 0; m < 12; m++) g += +mEnd(y, m).slice(8) >= 29 ? 5 : 4;
  for (let y = y0; y <= y1; y++) {
    add(years, cut(mStart(y, 0), mEnd(y, 11), { label: String(y) }));
    [0, 1, 2, 3].forEach(q => add(quarters, cut(mStart(y, q * 3), mEnd(y, q * 3 + 2), { label: 'Q' + (q + 1) + ' ' + y })));
    MONTHS.forEach((nm, m) => {
      const ms = mStart(y, m), me = mEnd(y, m);
      add(months, cut(ms, me, { label: nm + (m === 0 || (ms <= first && me >= first) ? ' ' + y : '') }));
      const end = +me.slice(8);
      WEEK_STARTS.forEach((s, i) => {
        if (s > end) return;
        const gi = g++;
        const e = i < WEEK_STARTS.length - 1 ? Math.min(WEEK_STARTS[i + 1] - 1, end) : end;
        const dd = n => ms.slice(0, 8) + String(n).padStart(2, '0');
        const w = cut(dd(s), dd(e), { gi });
        if (!w) return;
        const a = +w.from.slice(8), b = +w.to.slice(8);
        w.label = 'Week ' + (i + 1) + ': ' + a + (a === b ? '' : '–' + b);
        weeks.push(w);
      });
    });
  }

  const dayList = days.map(d => {
    const lab = dayLabel(d);
    const month = d.slice(8) === '01' || d === first ? MONTHS[+d.slice(5, 7) - 1] + ' ' + d.slice(0, 4) : '';
    return cut(d, d, { label: lab, month });
  });
  /* Every other week group along the whole timeline, for the soft surface
     that groups days without lines. */
  weeks.forEach(w => { for (let k = 0; k < w.n; k++) dayList[w.i0 + k].alt = w.gi % 2 === 1; });

  return { y0, y1, first, last, days, years, quarters, months, weeks, dayList };
}
const STEP_STARTS = { w1: WEEK_STARTS, w2: [1, 15, 29] };
/* Tom, 2026-12-01: "Week View should have an option to either show the last
   seven days or starting from the last sunday". Last 7 days counts back in
   sevens from today; Sunday start is Sunday to Saturday; Month weeks is the
   1–7, 8–14 groups Week always used. */
const WEEK_FROM = [{ id: 'last7', name: 'Last 7 days' }, { id: 'sun', name: 'Sunday start' }, { id: 'group', name: 'Month weeks' }];
const weekFrom = () => { const v = S.get('weekFrom', 'last7'); return WEEK_FROM.some(w => w.id === v) ? v : 'last7'; };
function unitStart(id, d) {
  const m = +d.slice(5, 7);
  if (id === 'w1' && weekFrom() === 'sun') return Day.shift(d, -Day.dow(d));
  if (id === 'w1' && weekFrom() === 'last7') return Day.shift(TODAY, -6 - 7 * Math.floor(Math.max(0, Day.diff(TODAY, d)) / 7));
  if (id === 'y') return d.slice(0, 4) + '-01-01';
  if (id === 'q') return d.slice(0, 5) + p2(m - (m - 1) % 3) + '-01';
  if (id === 'm' || id === 'mc') return d.slice(0, 8) + '01';
  return d.slice(0, 8) + p2(STEP_STARTS[id].filter(s => s <= +d.slice(8)).pop());
}
function nextStart(id, u) {
  if (id === 'w1' && weekFrom() !== 'group') return Day.shift(u, 7);
  if (id === 'y') return (+u.slice(0, 4) + 1) + '-01-01';
  if (id === 'q') return monthOn(u, 3);
  if (id === 'm' || id === 'mc') return monthOn(u, 1);
  const len = new Date(+u.slice(0, 4), +u.slice(5, 7), 0).getDate();
  const s = STEP_STARTS[id].find(v => v > +u.slice(8));
  return s && s <= len ? u.slice(0, 8) + p2(s) : monthOn(u, 1);
}
/* ── the List view's days ──
   Newest at the top, back to the first record. Each row is the day's name
   and its line. */
/* The days down the side: every day in List, the week group in Week. */
function weekDays(focus) {
  const a = unitStart('w1', focus), z = Day.shift(nextStart('w1', a), -1);
  const d = Day.range(a < FIRST ? FIRST : a, z > TODAY ? TODAY : z);
  return desc() ? d.reverse() : d;
}
/* 2 Days: the day in focus and its neighbour, older on the left. */
function pairDays(focus) {
  if (desc()) { const z = focus <= FIRST ? Day.shift(FIRST, 1) : focus; return [Day.shift(z, -1), z > TODAY ? TODAY : z]; }
  const a = focus >= TODAY ? Day.shift(TODAY, -1) : focus;
  return [a < FIRST ? FIRST : a, Day.shift(a, 1)];
}
/* Where an arrow puts the day in focus, in a view that is not a page of its
   own to scroll. The same date back means it cannot go. */
function stepDay(id, focus, dir) {
  const n = LEVELS[LV(id)].n;
  if (n <= 3) {
    if (!desc()) {
      const base = focus === TODAY ? Day.shift(TODAY, 1 - n) : focus;
      const t = Day.shift(base, dir * n);
      if (Day.shift(t, n - 1) >= TODAY) return TODAY;
      return t < FIRST ? FIRST : t;
    }
    const base = focus === FIRST ? Day.shift(FIRST, n - 1) : focus;
    const t = Day.shift(base, dir * n);
    if (Day.shift(t, 1 - n) <= FIRST) return FIRST;
    return t > TODAY ? TODAY : t;
  }
  const cur = unitStart(id, focus);
  if (dir < 0 && cur <= FIRST) return focus;
  const u = dir > 0 ? nextStart(id, cur) : unitStart(id, Day.shift(cur, -1));
  if (u > TODAY) return focus;
  const end = Day.shift(nextStart(id, u), -1);
  if (desc()) return end > TODAY ? TODAY : end;
  if (end >= TODAY) return TODAY;
  return u < FIRST ? FIRST : u;
}
/* one date, and a stretch of them, as LOG writes them everywhere */
const oneSay = d => wd3(d) + ' ' + +d.slice(8) + ' ' + MONTHS[+d.slice(5, 7) - 1].slice(0, 3) + ' ' + d.slice(0, 4);
function span(a, b) {
  const yr = d => d.slice(0, 4), mon = d => MONTHS[+d.slice(5, 7) - 1];
  if (a > b) { const t = a; a = b; b = t; }
  if (a === b) return oneSay(a);
  const short = d => mon(d).slice(0, 3);
  if (a.slice(0, 7) === b.slice(0, 7)) return +a.slice(8) + '–' + +b.slice(8) + ' ' + short(b) + ' ' + yr(b);
  return +a.slice(8) + ' ' + short(a) + (yr(a) === yr(b) ? '' : ' ' + yr(a)) + ' – ' + +b.slice(8) + ' ' + short(b) + ' ' + yr(b);
}

/* ══════════════ WHAT HE WROTE ══════════════ */
/* A summary belongs to its week, month, quarter or year, found by the real
   first day. One written before 2026-12-29 on the timeline's first block was
   dated on the first record instead, so the rest of the period is looked
   through too. */
const recapRow = (kind, from, to) => {
  if (Rec.get('recap', from, kind)) return from;
  const r = Rec.all('recap').filter(x => x.key === kind && x.date > from && x.date <= to).sort((a, b) => a.date < b.date ? -1 : 1)[0];
  return r ? r.date : from;
};
const recapOf = (kind, from, to) => Journal.weekText(Rec.get('recap', recapRow(kind, from, to), kind));
/* the day summary */
const noteOf = d => Day.line ? (Rec.get('day', d, '') || {}).note || '' : '';
/* What made the difference (Tom, 2026-12-29) is `why` on the day's `day` row,
   beside the summary, because STATUS writes it from the phone. */
const cellOf = (d, col) => col === 'why' ? (Rec.get('day', d, '') || {}).why || '' : col === 'sum' ? noteOf(d) : (Rec.get('cell', d, col) || {}).text || '';
function saveSummary(d, raw, field) {
  const f = field || 'note', v = String(raw || '').trim();
  const cur = Rec.get('day', d, '') || {};
  if ((cur[f] || '') === v) return;
  const next = Object.assign({}, cur, { [f]: v });
  if (!v) delete next[f];
  if (Object.keys(next).length) Rec.set('day', d, '', next);
  else Rec.del('day', d, '');
}
/* What he wrote about a week, month, quarter or year. A week STATUS's
   look-back saved keeps its answers when the words are emptied. */
function saveRecap(kind, p0, to, raw) {
  const v = String(raw || '').trim(), at = recapRow(kind, p0, to), cur = Rec.get('recap', at, kind);
  if (v || (cur && cur.look)) Rec.set('recap', at, kind, Object.assign({}, cur || {}, { text: v }));
  else if (cur) Rec.del('recap', at, kind);
}
/* A ticked todo in What got done, edited where it stands: only its words. */
function saveDone(x, v) {
  if (!Rec.get('note', x.date, x.key)) return;
  Rec.patch('note', x.date, x.key, { text: v });
  publishNotes(x.date);
}
/* One day's entry in a text column. Trailing space is dropped, the lines
   inside are kept. */
function saveCell(d, col, raw) {
  if (col === 'why') { saveSummary(d, raw, 'why'); return; }
  if (col === 'sum') { saveSummary(d, raw); return; }
  const v = String(raw || '').replace(/\s+$/, '');
  const cur = Rec.get('cell', d, col);
  if (((cur && cur.text) || '') === v) return;
  if (v) Rec.set('cell', d, col, Object.assign({}, cur || {}, { text: v }));
  else if (cur) Rec.del('cell', d, col);
}
/* Every week and what he wrote about it, a month a block: the Year view.
   T is `timeline`. A quarter shows only where one was written about. */
function year(T) {
  /* every summary read once: a week is found by its first day, else by any
     day in it (recapRow's rule) */
  const by = {};
  Rec.all('recap').forEach(x => { const t = Journal.weekText(x.payload); if (t) (by[x.key] = by[x.key] || []).push([x.date, t]); });
  const said = (kind, p) => { const l = (by[kind] || []).filter(x => x[0] >= p.p0 && x[0] <= p.to).sort((a, b) => a[0] < b[0] ? -1 : 1); return l.length ? l[0][1] : ''; };
  const flip = l => desc() ? l.slice().reverse() : l;
  return flip(T.years).map(y => ({ p: y, said: said('year', y), months: flip(T.months.filter(m => m.from.slice(0, 4) === y.label)).map(m => {
    const q = T.quarters.find(x => x.from <= m.from && x.to >= m.from), qt = q && q.from.slice(0, 7) === m.from.slice(0, 7) ? said('quarter', q) : '';
    return { p: m, mi: +m.from.slice(5, 7) - 1, said: said('month', m), quarter: qt ? { p: q, said: qt } : null,
      weeks: flip(T.weeks.filter(w => w.from >= m.from && w.from <= m.to)).map(w => ({ p: w, said: said('week', w) })) };
  }) }));
}

/* ══════════════ CONTEXTS AND THE TIMELINE ══════════════ */
const TL_ZOOMS = [{ id: 'read', name: 'Read' }, { id: 'scan', name: 'Scan' }, { id: 'far', name: 'Far' }];
const tlZoom = () => { const v = S.get('tlZoom', 'read'); return TL_ZOOMS.some(z => z.id === v) ? v : 'read'; };
const TL_PARTS = (Day.line ? [{ id: 'sum', name: 'Day line' }] : []).concat([{ id: 'bul', name: 'Bullets' }, { id: 'spn', name: 'Contexts' }]);
const tlParts = () => { const v = S.get('tlParts', null); return Array.isArray(v) ? v : TL_PARTS.map(p => p.id); };
const tlHidden = () => { const v = S.get('tlHide', null); return Array.isArray(v) ? v : []; };
const SLOTS = [1, 2, 3, 4, 5];
const periods = () => Rec.all('period').filter(r => r && r.payload && DATE_OK.test(r.payload.from || ''))
  .map(r => Object.assign({ key: r.key }, r.payload));
const pOpen = p => !DATE_OK.test(p.to || '');
const pEnd = p => { const z = pOpen(p) ? TODAY : p.to; return z < p.from ? p.from : z; };
const pDays = p => Day.diff(pEnd(p), p.from) + 1;
const daysWord = n => n + (n === 1 ? ' day' : ' days');
const pSays = p => daysWord(pDays(p)) + (pOpen(p) ? ', still going' : '');
const slotOf = p => SLOTS.indexOf(+p.slot) > -1 ? +p.slot : 1;
/* Runs of days whose bullets or day line hold a word, a quiet day or two
   between still one run. Newest first. */
function findRuns(word) {
  const w = String(word || '').trim().toLowerCase();
  if (w.length < 2) return [];
  const re = new RegExp('(^|[^a-z0-9])' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  const hits = new Map();
  const hit = d => { if (DATE_OK.test(d || '') && d <= TODAY) hits.set(d, (hits.get(d) || 0) + 1); };
  Rec.all('note', {}).forEach(r => {
    const p = r.payload;
    if (!p || p.cancelled || !re.test(String(p.text || ''))) return;
    hit(p.kind === 'todo' && p.done ? (p.doneOn || r.date) : r.date);
  });
  if (Day.line) Rec.all('day', {}).forEach(r => { if (r.payload && re.test(String(r.payload.note || ''))) hit(r.date); });
  const days = [...hits.keys()].sort(), runs = [];
  days.forEach(d => {
    const last = runs[runs.length - 1];
    if (last && Day.diff(d, last.to) <= 3) { last.to = d; last.n += hits.get(d); last.days++; }
    else runs.push({ from: d, to: d, n: hits.get(d), days: 1 });
  });
  return runs.reverse();
}
/* The last day the Timeline draws: a year past today, or further if something
   is on a later day, never past five years. Every other view ends on today. */
function tlReach() {
  let z = Day.shift(TODAY, 366);
  byDay.forEach((l, d) => { if (d > z) z = d; });
  periods().forEach(p => { if (pEnd(p) > z) z = pEnd(p); });
  const cap = Day.shift(TODAY, 1826);
  return z > cap ? cap : z;
}
/* a new context's colour: the first none has yet */
const freeSlot = () => { const used = periods().map(x => +x.slot); return SLOTS.find(s => used.indexOf(s) < 0) || SLOTS[used.length % SLOTS.length]; };
function saveSpan(key, name, from, to, slot) {
  const nm = String(name || '').trim();
  if (!nm) return { error: 'Give it a name', at: 'name' };
  if (!DATE_OK.test(from)) return { error: 'Pick the day it started' };
  if (from > TODAY && !to) return { error: 'Pick the day it ends' };
  if (to && to < from) return { error: 'It ends before it starts' };
  const isNew = !key;
  if (isNew) key = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const cur = isNew ? null : Rec.get('period', null, key);
  Rec.set('period', null, key, Object.assign({}, cur || {}, { name: nm, from, to, slot, t: (cur && cur.t) || Date.now() }));
  if (tlHidden().indexOf(key) > -1) S.set('tlHide', tlHidden().filter(k => k !== key));
  return { key };
}
/* the way back, or null when it was gone already */
function removeSpan(key) {
  const keep = Rec.get('period', null, key);
  if (!keep) return null;
  Rec.del('period', null, key);
  return { name: keep.name || '', undo: () => Rec.set('period', null, key, keep) };
}

/* ══════════════ THE CALENDAR ══════════════ */
const CAL_FROM = [{ id: 'sun', name: 'Sunday first' }, { id: 'mon', name: 'Monday first' }];
const calFrom = () => S.get('calFrom', 'sun') === 'mon' ? 'mon' : 'sun';
const CAL_MODES = [{ id: 'month', name: 'Month', key: 'M' }, { id: 'week', name: 'Week', key: 'W' }, { id: 'day', name: 'Day', key: 'D' }];
const calMode = () => { const v = S.get('calMode', 'month'); return CAL_MODES.some(m => m.id === v) ? v : 'month'; };
const calHide = () => { const v = S.get('calHide', null); return Array.isArray(v) ? v : []; };
const wkStart = d => Day.shift(d, -((Day.dow(d) - (calFrom() === 'mon' ? 1 : 0) + 7) % 7));
const calSpan = (d, m) => {
  if (m === 'day') return [d, d];
  if (m === 'week') return [wkStart(d), Day.shift(wkStart(d), 6)];
  const a = d.slice(0, 8) + '01', z = Day.shift(monthOn(a, 1), -1);
  return [wkStart(a), Day.shift(wkStart(z), 6)];
};
const calNext = (d, m, dir) => m === 'day' ? Day.shift(d, dir) : m === 'week' ? Day.shift(d, 7 * dir) : monthOn(d, dir);
/* ── what a day holds ── */
const mins = hm => { const a = String(hm || '').split(':'); return +a[0] * 60 + (+a[1] || 0); };
const hmOf = m => p2(Math.floor(m / 60) % 24) + ':' + p2(m % 60);
/* "3pm", "3:30pm", the way Google writes it */
const shortClock = hm => clockLabel(hm).replace(':00', '');
/* a line's end in minutes past its day's midnight, or null when it has none */
const endOf = p => { if (!p.at) return null; const a = mins(p.at); if (p.dur) return a + p.dur; const e = p.kind === 'todo' && p.by ? mins(p.by) : null; return e != null && e > a ? e : null; };
const kindRank = x => +x.p.pri === 1 ? 0 : { event: 1, todo: 2, entry: 3, idea: 4 }[x.kind];
const calLines = d => (byDay.get(d) || []).filter(x => x.p && !x.movedAway && (x.p.cal || +x.p.pri === 1))
  .sort((a, b) => (a.p.at ? 1 : 0) - (b.p.at ? 1 : 0) || (a.p.at ? mins(a.p.at) - mins(b.p.at) : (a.p.done ? 1 : 0) - (b.p.done ? 1 : 0) || kindRank(a) - kindRank(b)));
const dayLine = d => calHide().indexOf('sum') > -1 ? '' : noteOf(d);
const whenSays = p => { const e = endOf(p); return p.at ? shortClock(p.at) + (e ? ' – ' + shortClock(hmOf(e)) : '') : ''; };
/* Two lines at the same time stand side by side: each run of overlapping
   lines shares its width between as many columns as it needs. */
function blocksOf(list) {
  const min = 24, bs = list.map(x => { const s = mins(x.p.at), e = endOf(x.p); return { x, s, e: Math.min(1440, e || s + 30), v: Math.min(1440, Math.max(s + min, e || s + 30)) }; }).sort((a, b) => a.s - b.s || b.v - a.v);
  let run = [], cols = [], end = -1;
  const close = () => { run.forEach(b => { b.cs = cols.length; }); run = []; cols = []; };
  bs.forEach(b => {
    if (b.s >= end) close();
    let c = cols.findIndex(e => e <= b.s);
    if (c < 0) c = cols.length;
    cols[c] = b.v; b.co = c; run.push(b); end = Math.max(end, b.v);
    if (run.length === 1) end = b.v;
  });
  close();
  return bs;
}
/* LOG's contexts over a stretch of days, in rows: which day each starts on,
   how many it covers, its row, and whether it runs past either end */
function spanRows(a, z) {
  const n = Day.diff(z, a) + 1, ends = [], lanes = {};
  if (calHide().indexOf('spn') > -1) return { bars: [], lanes };
  const bars = periods().filter(p => p.from <= z && pEnd(p) >= a).sort((x, y) => x.from < y.from ? -1 : x.from > y.from ? 1 : pDays(y) - pDays(x)).map(p => {
    const i = Math.max(0, Day.diff(p.from, a)), j = Math.min(n - 1, Day.diff(pEnd(p), a));
    let l = ends.findIndex(e => e < i);
    if (l < 0) l = ends.length;
    ends[l] = j;
    for (let k = i; k <= j; k++) lanes[k] = Math.max(lanes[k] || 0, l + 1);
    return { p, i, n: j - i + 1, l, cl: p.from < a, cr: pEnd(p) > z };
  });
  return { bars, lanes };
}
/* what he trained, by day. `fresh` when TRAIN's rows have changed; the sets
   must be in first (Rec.need), which is the caller's to ask for */
let trainMap = null;
const freshTrain = () => { trainMap = null; };
function trainedDay(d) {
  if (!g.Muscles || !g.Muscles.trained || calHide().indexOf('trn') > -1 || !Rec.loaded('set')) return null;
  if (!trainMap) trainMap = g.Muscles.trained(Rec);
  return trainMap[d] || null;
}
const setsWord = n => n + (n === 1 ? ' set' : ' sets');

/* ══════════════ WRITING A LINE ══════════════ */
/* A priority typed into the words, QUESTS's way: "p1" to "p3" as a word of
   its own, "p4" for none. Taken out of the words. */
function readPri(raw) {
  let pri = null;
  const text = raw.replace(/(^|\s)p([1-4])(?=\s|$)/gi, (m, sp, n) => { pri = +n === 4 ? 0 : +n; return sp; }).replace(/\s{2,}/g, ' ').trim();
  return { text, pri };
}
/* A line typed in the box: a new one on day `d` when `x` is null, else the
   words, kind, priority and calendar mark of the one it already is, its times
   read off the end of the words. {error}, or {day} it now stands on. */
function saveLine(x, d, o) {
  const rp = readPri(String(o.raw || '').trim()), raw = rp.text, pri = rp.pri != null ? rp.pri : +o.pri || 0;
  if (!raw) return { error: 'Nothing to save' };
  if (!x) {
    if (!Day.editable(d)) return { error: 'Tomorrow isn’t here yet' };
    /* the suite's one creator, shared/journal.js, so a line written here is
       the same row STATUS would write (Tom, 2026-09-18) */
    const ex = {};
    if (pri) ex.pri = pri;
    if (o.cal) ex.cal = 1;
    if (o.whole) { const t = Journal.readLine(raw, d); if (!t.at && !t.dur) ex.notime = 1; }
    const key = Journal.add(d, o.kind, raw, ex, ME);
    publishNotes(d);
    return { day: d, key };
  }
  /* STATUS's BULLETS can switch time tracking off, and then a time at the
     end of the words stays words (shared/journal.js, 2026-09-25). `o.whole`
     is the Whole day switch: Journal.lineTimes. */
  const pz = Journal.readLine(raw, x.day || x.date), kind = o.kind;
  const cur = Rec.get('note', x.date, x.key);
  if (!cur) return { error: 'That line is gone', gone: 1 };
  Rec.set('note', x.date, x.key, Object.assign({}, cur, { kind: kind, text: pz.text }, Journal.lineTimes(cur, kind, pz, o.whole), {
    pri: pri || 0, cal: o.cal ? 1 : 0,
  }));
  publishNotes(x.date);
  return { day: x.day, key: x.key };
}
/* the words of a line with its times after them, as the box shows it */
const lineText = x => { const p = x.p || {}; return String(p.text || '') + (Journal.timesOn() ? (p.at ? ' ' + clockLabel(p.at) + (x.kind === 'todo' && p.by ? '-' + clockLabel(p.by) : '') : '') + (p.dur ? ' ' + durLabel(p.dur) : '') : ''); };
function removeLine(x) {
  const keep = Rec.get('note', x.date, x.key);
  if (!keep) return null;
  Rec.del('note', x.date, x.key);
  publishNotes(x.date);
  /* its Mood reading goes with it and comes back with the undo, as in STATUS */
  Journal.moodToDay(x.date, x.key, null);
  return { text: keep.text || '', undo: () => {
    Rec.set('note', x.date, x.key, keep);
    publishNotes(x.date);
    if (keep.mood != null && keep.mood !== '') Journal.moodToDay(x.date, x.key, +keep.mood, keep.at, keep.t);
  } };
}
/* A field or two on a line, merged into what is there. */
function patchLine(x, ch) {
  if (!Rec.get('note', x.date, x.key)) return false;
  Rec.patch('note', x.date, x.key, ch);
  publishNotes(x.date);
  return true;
}
/* `ch` is merged into the row and the line is put on day `d`; {undo}, or
   {error} when it cannot go there. Which field says the day depends on the
   line: an open todo has a due day (Journal.movedAfter, the suite's rule for
   one pushed later), a done one the day it was done, and anything else is the
   row's own date, which is part of its id, so it is written on the new day
   and removed from the old. */
function putLine(x, ch, d) {
  const cur = Rec.get('note', x.date, x.key);
  if (!cur) return { error: 'That line is gone' };
  const next = Object.assign({}, cur, ch), todo = next.kind === 'todo', open = todo && !next.done && !next.cancelled;
  if (d > TODAY && !open && next.kind !== 'event') return { error: 'Only open todos and events go on a day to come' };
  let date = x.date;
  if (open) {
    if (d !== x.day || (x.kind !== 'todo' && d !== x.date)) { next.moved = Journal.movedAfter(cur, x.date, d, TODAY); next.due = d; if (!next.moved.length) delete next.moved; }
  } else if (todo && next.done) next.doneOn = d;
  else {
    date = d;
    /* on another day, the clock it was written at says nothing */
    if (d !== x.date && !todo && !next.at && !next.dur) next.notime = 1;
    if (!todo) ['due', 'moved', 'by', 'byWas', 'byAuto', 'rep'].forEach(k => { delete next[k]; });
  }
  const mood = (from, to) => { if (cur.mood == null || cur.mood === '') return; Journal.moodToDay(from, x.key, null); Journal.moodToDay(to, x.key, +cur.mood, next.at, cur.t); };
  Rec.set('note', date, x.key, next);
  if (date !== x.date) { Rec.del('note', x.date, x.key); mood(x.date, date); }
  publishNotes(x.date);
  if (date !== x.date) publishNotes(date);
  return { undo: () => {
    Rec.set('note', x.date, x.key, cur);
    if (date !== x.date) { Rec.del('note', date, x.key); mood(date, x.date); publishNotes(date); }
    publishNotes(x.date);
  } };
}
/* A start and an end in minutes, as this kind of line keeps them. */
function timesFor(kind, cur, at, end) {
  if (at == null) return kind === 'todo' ? Object.assign({ at: null, dur: null }, (cur || {}).done ? {} : { by: null }) : { at: null, dur: null, notime: 1 };
  const m = end != null && end !== at ? (end > at ? end - at : end + 1440 - at) : null;
  if (kind !== 'todo') return { at: hmOf(at), dur: m, notime: 0 };
  return Object.assign({ at: hmOf(at), dur: null }, (cur || {}).done && m == null ? {} : { by: m == null ? null : hmOf(at + m) });
}
/* The Calendar's box: `x` the line being changed or null, `o` what it says:
   {raw, kind, pri, day, at, end, was}, the times "HH:MM" or '', `was` the
   start it opened with. {error}, or {undo} with `new: 1` for a line made. */
function calSave(x, o) {
  const rp = readPri(String(o.raw || '').trim()), d = o.day, kind = o.kind, pri = rp.pri != null ? rp.pri : +o.pri || 0;
  if (!DATE_OK.test(d)) return { error: 'Pick a day' };
  let text = rp.text, at = o.at ? mins(o.at) : null, end = o.at && o.end ? mins(o.end) : null;
  if (!text) return { error: 'Nothing to save', at: 'text' };
  /* a time typed at the end of the words, "Dentist 3pm" */
  if (Journal.timesOn()) {
    const pz = Journal.readLine(text, d);
    if (pz.at && (at == null || (!x && o.at === o.was))) { text = pz.text; at = mins(pz.at); end = pz.dur ? at + pz.dur : null; }
  }
  if (d > TODAY && kind !== 'todo' && kind !== 'event') return { error: 'Only todos and events go on a day to come' };
  if (x) {
    const p = x.p, e0 = endOf(p);
    const same = at === (p.at ? mins(p.at) : null) && (end == null ? null : end % 1440) === (e0 == null ? null : e0 % 1440) && kind === x.kind;
    return putLine(x, Object.assign({ kind, text, pri }, same ? {} : timesFor(kind, p, at, end)), d);
  }
  const future = kind === 'todo' && d > TODAY, tm = timesFor(kind, null, at, end), on = future ? TODAY : d;
  const ex = Object.assign({ parsed: true, cal: 1 }, tm, pri ? { pri } : {}, future ? { due: d } : {});
  const key = Journal.add(on, kind, text, ex, ME);
  return { new: 1, undo: () => { Rec.del('note', on, key); publishNotes(on); } };
}

g.LogBook = {
  at, MONTHS, WEEKDAYS, DATE_OK, clamp, S, orNone, setInList, p2, monthOn, LEVELS, LV,
  OFFERABLE, APART, viewsOn, viewOn, onStrip, nearestView, openLevel, COL_NAMES, COL_KIND,
  hiddenSide, toggleSide, desc, X_EXTRA, xDefs, freshCols, xDef, xKeys, defaultName, colName,
  isXOn, xOrder, visibleX, myCols, NOTE_KINDS, MARK, parseLine, hhmm, clockLabel, durLabel,
  publishNotes, perView, setPerView, shown, TASKS, tasks, tasksSet, setTasks, hidSays, sortMode, SORTS, GROUPS, groupMode, sortClock,
  index, dayHolds, graph, evList, minuteOf, xValue, firstRecord, startDate, WEEK_STARTS,
  LABEL_PARTS, labelParts, labelTotals, weekMode, labelKey, isoWeek, dayLabel, timeline,
  WEEK_FROM, weekFrom, unitStart, nextStart, weekDays, pairDays, stepDay, oneSay, span,
  recapRow, recapOf, noteOf, cellOf, saveSummary, saveRecap, saveDone, saveCell, year, TL_ZOOMS,
  tlZoom, TL_PARTS, tlParts, tlHidden, SLOTS, periods, pOpen, pEnd, pDays, daysWord, pSays,
  slotOf, findRuns, tlReach, freeSlot, saveSpan, removeSpan, CAL_FROM, calFrom, CAL_MODES,
  calMode, calHide, wkStart, calSpan, calNext, mins, hmOf, shortClock, endOf, calLines, dayLine,
  whenSays, blocksOf, spanRows, freshTrain, trainedDay, setsWord, readPri, saveLine, lineText,
  removeLine, patchLine, putLine, timesFor, calSave,
};
})(typeof window !== 'undefined' ? window : this);
