/* ══════════════ BLOCK, `BlockBook` ══════════════
   What BLOCK says and does, since 2026-12-30: the board built out of its rows
   and taken apart again, a day's times, ticks and streaks, the rules, Every
   and Habits, the menus, the published plan, and what the Day view reads.
   `block/index.html` draws it, and Main Menu.exe does too (`desktop/native`).
   No drawing and no document here: it runs in both.

   The board is one live object, `S`, as it always was in the page. A change is
   made on `S` and `render()` is asked for; whoever draws saves on a draw.
   `BlockBook.ui` is what this file needs somebody to do for it.            */
(function (g) {
'use strict';
const Rec = g.Rec, Day = g.Day;
const window = g;

const ui = {
  render() {}, toast(html) {}, beep(kind) {},
  /** ask for words, the answer handed to fn; nothing is called on Cancel */
  ask(q, cur, fn) {}, time(q, cur, fn) {}, sure(q, yes, no) {}, link(cur, fn) {},
  /** PLAN again, and the lines QUESTS's own menu ends with: tomorrow, a day, link, cancel */
  plan() {}, noteItems(x) { return []; },
  /** FLOW again, and its new box's name ready to type over */
  flow() {}, flowNaming() {},
  undo(say, fn) {}, backfill(r) {}, often(r) {}, show(view) {}, naming(id) {}, whole() {},
  /** Google's events for a date as [{s, e, t}], or null when not read yet */
  google(key) { return null; },
  /** why now is a bad moment to swap the board, and look again soon */
  busy() { return null; }, again() {}, adopted() {},
  later(fn, ms) { setTimeout(fn, ms); },
};
const render = () => ui.render(), toast = h => ui.toast(h), beep = k => ui.beep(k);
const ask = (q, cur, fn) => ui.ask(q, cur, v => { if (v != null && String(v).trim()) fn(String(v)); });
const sure = (q, yes, no) => ui.sure(q, yes, no);

/* The tick log as the pages have it, for a program with no page: the few
   calls BLOCK makes, straight onto the rows. */
const LifeOS = g.LifeOS || (() => {
  const slug = s => String(s || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'x';
  return { slug,
    isDone: (id, date) => !!Rec.has('tick', date || Day.today(), id),
    done(id, date, on, meta) { if (!id) return; const d = date || Day.today(); if (on === false) Rec.del('tick', d, id); else Rec.set('tick', d, id, Object.assign({ src: '?' }, meta || {})); },
    acts(list) { (list || []).forEach(a => { const id = a.id || slug(a.name); Rec.set('activity', null, id, Object.assign({ name: a.name, cat: '', dur: 0, color: '', energy: 2 }, Rec.get('activity', null, id) || {}, a, { id: undefined })); }); },
    publishToday(t) { if (t && t.date) Rec.set('plan', t.date, 'routine', t); } };
})();

/* ══ words and days ══ */
const uid = () => Math.random().toString(36).slice(2, 9);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const DSHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DLET = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
/* week order follows the "week starts on" setting — Sun/Mon/Sat, or today first, like Calendar */
const weekOrd = () => {
  const s = (S && S.weekStart != null) ? S.weekStart : 1;
  const start = s === 'today' ? new Date().getDay() : s;
  return [0, 1, 2, 3, 4, 5, 6].map(i => (start + i) % 7);
};
const dkey = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
/**
 * The seven real dates behind the week columns. Ticks belong to a DATE, not to a
 * block, which is what stops Monday's tick showing up on Tuesday.
 */
function weekCols() {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const ord = weekOrd();
  const first = new Date(today);
  if (S.weekStart !== 'today') {
    const back = (today.getDay() - ord[0] + 7) % 7;
    first.setDate(today.getDate() - back);
  }
  return ord.map((d, i) => {
    const date = new Date(first); date.setDate(first.getDate() + i);
    const k = dkey(date), tk = dkey(today);
    return { d, date, key: k, isToday: k === tk, isPast: k < tk, isFuture: k > tk };
  });
}
function pad(n) { return String(n).padStart(2, '0'); }
function parseTime(str) {
  const t = String(str == null ? '' : str).trim().toLowerCase().replace(/\s+/g, '');
  if (!t) return null;
  const m = t.match(/^(\d{1,2})(?::|\.)?(\d{2})?(am|pm|a|p)?$/);
  if (!m) return null;
  let h = +m[1];
  const mins = m[2] == null ? 0 : +m[2];
  const ap = m[3] ? m[3][0] : '';
  if (mins > 59) return null;
  /* four digits and no separator is 24-hour: 2130, 0930 */
  if (!m[2] && m[1].length > 2) return null;
  if (ap) {
    if (h < 1 || h > 12) return null;
    if (ap === 'p' && h !== 12) h += 12;
    if (ap === 'a' && h === 12) h = 0;
  } else if (h > 23) return null;
  return pad(h) + ':' + pad(mins);
}
/* ── not themed, and it must not be ──
   These are the colours you pick for a lane, and the one you pick is WRITTEN
   ONTO THE ROW. A stored colour that followed the theme would mean last
   month's plan quietly re-colouring itself every time you changed skin, and
   the colour you chose to tell two lanes apart would stop meaning anything.

   The rest of this file follows the theme. This is the line where the theme
   stops, because past the line it is your data rather than the app's chrome. */
const PAL = ['#7ee8fa', '#9d8cff', '#ffb347', '#6ee7a8', '#ff6b81', '#5aa9ff', '#ffd166', '#4fd6c0', '#e879f9', '#94a3b8'];
const SCALE = 0.75;                                     /* minutes → px, fixed. Blocks grow to fit content. */
const EGLYPH = ['', '◔', '◑', '●'];

const ENAME = ['', 'light', 'medium', 'heavy'];
const EWEIGHT = [1, 0.5, 1, 1.75];
const ECOL = ['var(--border-strong)', 'var(--success)', 'var(--warn)', 'var(--danger)'];
const PRI = ['', 'P1', 'P2', 'P3'];
const PALNAME = ['Ice', 'Violet', 'Amber', 'Mint', 'Rose', 'Blue', 'Gold', 'Teal', 'Orchid', 'Slate'];

/* ══ the board, taken apart into rows and put back ══ */
/* ============================ state ============================ */
const KEY = 'brick_v1';
/* name, minutes, colour index, energy */
/* ── the skeleton it opens with ──
   Twice revised, and the second revision is the interesting one.

   It used to ship twenty blocks and four routines — a whole prescribed day.
   Tom: "there should be no default blocks, not everyone will want a morning
   routine — being forced feels grossly unpleasant." So it shipped nothing.

   Nothing is also wrong, for a different reason: an empty board explains the
   words but not the SHAPE. Blocks group into routines and routines group into
   days, and no amount of empty-state prose teaches that as fast as one filled
   routine sitting there.

   So: a skeleton. One routine with three blocks in it, and a handful of loose
   blocks in the bin. Small enough to clear in two minutes, complete enough to
   show what the thing is. The blocks are the plainest possible — brush teeth,
   fix bed, journalling — because a demonstration should be about the
   structure, not about someone else's morning.

   The line between this and prescription is size and obviousness. Three blocks
   called Brush Teeth, Weigh In and Track Data demonstrate a routine. Twenty
   blocks across five routines is telling you how to live.                   */
const DEMO_BLOCKS = [
  /* name, minutes, colour index, effort */
  ['Fix bed', 3, 3, 1],
  ['Brush teeth', 3, 0, 1],
  ['Weigh in', 2, 0, 1],
  ['Track data', 5, 9, 1],
  ['Journalling', 10, 1, 1],
  ['Time blocking', 10, 9, 2],
  ['Training', 60, 4, 3],
  ['Read', 20, 1, 1],
  ['Walk', 20, 3, 1],
  ['Plan tomorrow', 10, 9, 1],
];
/* Which of them the demo routine actually contains. */
const DEMO_ROUTINE = ['Brush teeth', 'Weigh in', 'Track data'];

/* ── the starter content is one thing, not one per device ──

   BLOCK builds you a lane, a routine and ten blocks the first time it opens,
   and it used to give every one of them a random id. So two devices built two
   different sets of the same things, and the first time they synced you had
   two Morning Routines, two My days and twenty blocks where there should have
   been ten. Nothing was lost. It just looked broken, and the only cure was
   deleting one of each by hand.

   Fixed ids make the starter content the same fact everywhere, so a merge
   recognises it and there is nothing to tidy up. Anything you make yourself
   still gets a random id, because two blocks you happen to call Walk on two
   devices really are two different blocks. */
const seedSlug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const SEED_LANE = 'seed-morning';
const SEED_ROUTINE = 'seed-myday';
const seedBlockId = n => 'seed-b-' + seedSlug(n);
const seedItemId = n => 'seed-i-' + seedSlug(n);

function seedLib() {
  return DEMO_BLOCKS.map(([name, dur, ci, en]) => ({
    id: seedBlockId(name), name, dur, color: PAL[ci], cat: 'Basics', energy: en,
  }));
}
const seedVariant = (name, id) => ({ id: id || uid(), name, items: {} });
function seedState() {
  /* One routine, so the board shows the shape rather than describing it. */
  /* Named for what it IS. A board that opens saying Morning Routine reads
     like a routine somebody decided for you, and the first thing a new person
     asked was whether they were supposed to keep it. Tom, from her setup:
     "Change Morning routine to Sample Routine." The id stays `seed-morning`,
     because it is the id that makes this one fact on every device. */
  const lanes = [{ id: SEED_LANE, name: 'Sample Routine', start: '07:00', target: '08:00' }];
  const v = seedVariant('My day', SEED_ROUTINE);
  lanes.forEach(l => v.items[l.id] = []);
  /* The routine is filled from the same bin entries it would be filled from by
     hand, so the demo is made of real blocks and dragging one out behaves
     exactly as it will forever after. */
  const lib = seedLib();
  DEMO_ROUTINE.forEach(nm => {
    const src = lib.filter(b => b.name === nm)[0];
    if (!src) return;
    const it = mkItem(src);
    it.id = seedItemId(nm);      /* fixed, like everything else the app made */
    v.items[lanes[0].id].push(it);
  });
  return {
    v: 2, lanes, lib: lib, templates: [], variants: [v], current: v.id,
    week: [null, null, null, null, null, null, null], rules: [],
    view: 'day', gap: 0, h24: false, doneDate: '', nowline: false, sound: true, soundTheme: 'marimba', volume: 0.6, keepDone: true, weekStart: 1, proportional: false, doneRoutines: 'stay', weekMode: 'time',
    tz: (Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'),
    calName: 'Routine', tdProject: 'Routine', tdPriority: 1, exportScope: 'variant',
  };
}
let S;
/* ── storage: rows, not a blob ──
   BLOCK kept its whole world - every routine, every block, every setting - as
   one JSON string in localStorage under `block_v1`. That is the shape
   CLAUDE.md forbids and the shape SystemOS died of: last write wins over the
   entire thing, so two devices editing different routines lose one of them
   silently. It is also why BLOCK had no backup, no export and no sync, while
   every other app had all three.

   `S` stays exactly as it was. Four thousand lines read and write it and none
   of them move. What changed is how it is PUT DOWN: on the way out it is
   taken apart into rows - one per routine, one per block, one per setting -
   and on the way in it is put back together. A row only gets written when
   that row's own contents changed, so `updated_at` moves for the block you
   edited and nothing else, which is what makes a merge a comparison rather
   than a guess. */
/* `viewDate` is where you were LOOKING, not something you decided. Saving it
   meant BLOCK reopened days later still parked on some past Tuesday, showing
   a board that was not today and ticks that were not today's — the exact
   confusion this date bar exists to clear up. It opens on today, always. */
const NOT_A_ROW = { lanes: 1, lib: 1, variants: 1, viewDate: 1, rhythms: 1, log: 1 };

/** S, taken apart. */
function blockRows(st) {
  /* The live board unless handed another. Taking a state lets the same
     description be built for one BLOCK has not adopted — which is how the
     starter demo is recognised without having to load it first. */
  st = st || S;
  const out = { lane: {}, routine: {}, item: {}, rhythm: {}, setting: {} };
  const live = st === S;
  const O = (list, type, keyOf) => placeOrds(list, type, keyOf, live);
  const lanes = st.lanes || [], rhs = st.rhythms || [], lib = st.lib || [], vs = st.variants || [];
  const oL = O(lanes, 'lane', l => l.id), oR = O(rhs, 'rhythm', r => r.id);
  const oB = O(lib, 'item', b => 'lib|' + b.id), oV = O(vs, 'routine', v => v.id);
  lanes.forEach((l, i) => { out.lane[l.id] = Object.assign({}, l, { ord: oL[i] }); });
  rhs.forEach((r, i) => { out.rhythm[r.id] = Object.assign({}, r, { ord: oR[i] }); });
  lib.forEach((b, i) => { out.item['lib|' + b.id] = Object.assign({}, b, { ord: oB[i], bin: 1 }); });
  vs.forEach((v, i) => {
    const r = Object.assign({}, v, { ord: oV[i] });
    delete r.items;
    /* Live sync's database drops an empty list, so a new day's `routines: []`
       arrived elsewhere as no list at all, which reads as "runs every
       routine": a fresh day full of empty routines (2026-09-25). `picked`
       survives the trip and says the list was chosen, even when empty. */
    if (Array.isArray(v.routines)) r.picked = 1;
    out.routine[v.id] = r;
    Object.keys(v.items || {}).forEach(laneId => {
      const arr = v.items[laneId] || [], key = it => v.id + '|' + laneId + '|' + it.id;
      const o = O(arr, 'item', key);
      arr.forEach((it, j) => {
        out.item[key(it)] = Object.assign({}, it, { ord: o[j], lane: laneId, rt: v.id });
      });
    });
  });
  /* Everything that is not one of the three lists is a setting. Derived
     rather than listed, so a field added later is carried without anybody
     remembering to add it here. */
  Object.keys(st).forEach(k => { if (!NOT_A_ROW[k]) out.setting[k] = st[k]; });
  return out;
}

/* ── a move writes the block that moved, and nothing else ──
   Tom, 2026-09-18: "Something is rearranging my blocks", in Motherbase.exe.
   A position used to be the block's index, so dragging one block to the top
   renumbered every block it passed and wrote all of them. The exe, the web
   copy and the folder copy each keep a store and meet through the sheet, and
   a copy still showing the old order renumbered from THAT order on its next
   edit and stamped every number newer. The merge then held some numbers from
   one order and some from the other, and blocks swapped places.

   Now each block keeps the number it was read with. The longest run already
   in order keeps its numbers, and only the blocks out of place get a new one
   between their neighbours. A drag writes one row, so two copies moving two
   different blocks cannot overwrite each other.

   ORD remembers the number each object was read with. A board rebuilt from
   undo has fresh objects, so the live board falls back to what was last
   written under the same key. */
const ORD = new WeakMap();
function placeOrds(list, type, keyOf, live) {
  const n = list.length, p = new Array(n), out = new Array(n);
  list.forEach((x, i) => {
    let v = ORD.get(x);
    if (v == null && live && lastRows) {
      const s = lastRows[type + '::' + keyOf(x)];
      if (s) { try { v = JSON.parse(s).ord; } catch (e) {} }
    }
    p[i] = (typeof v === 'number' && isFinite(v)) ? v : null;
  });
  /* longest strictly increasing run of the numbers we have */
  const tails = [], tailAt = [], back = new Array(n).fill(-1), keep = new Array(n).fill(false);
  for (let i = 0; i < n; i++) {
    if (p[i] == null) continue;
    let lo = 0, hi = tails.length;
    while (lo < hi) { const m = (lo + hi) >> 1; if (tails[m] < p[i]) lo = m + 1; else hi = m; }
    tails[lo] = p[i]; tailAt[lo] = i; back[i] = lo > 0 ? tailAt[lo - 1] : -1;
  }
  for (let i = tails.length ? tailAt[tails.length - 1] : -1; i >= 0; i = back[i]) keep[i] = true;
  let tight = false;
  for (let i = 0; i < n; ) {
    if (keep[i]) { out[i] = p[i]; i++; continue; }
    let j = i; while (j < n && !keep[j]) j++;
    const L = i > 0 ? out[i - 1] : null, R = j < n ? p[j] : null, m = j - i;
    for (let k = 0; k < m; k++) {
      out[i + k] = L != null && R != null ? L + (R - L) * (k + 1) / (m + 1)
        : L != null ? L + k + 1 : R != null ? R - (m - k) : k;
    }
    if (L != null && R != null && (R - L) / (m + 1) < 1e-6) tight = true;
    i = j;
  }
  /* numbers squeezed too close to tell apart: renumber once, in order */
  if (tight) for (let i = 0; i < n; i++) out[i] = i;
  if (live) list.forEach((x, i) => ORD.set(x, out[i]));
  return out;
}

/* The board with the ids taken off, so one built here can be recognised as
   the same starter content as one built on another device before the ids were
   made to match. Names, lengths, colours and order still have to agree, so a
   demo you have changed one thing about is your board and no longer this. */
function boardShape(st) {
  const rows = blockRows(st), out = [];
  ['lane', 'routine', 'item'].forEach(t => {
    const lines = Object.keys(rows[t]).map(k => {
      const r = Object.assign({}, rows[t][k]);
      delete r.id; delete r.srcId; delete r.lane; delete r.rt;
      return t + ':' + JSON.stringify(r);
    });
    lines.sort().forEach(x => out.push(x));
  });
  return out.join('|');
}

/* The three lists as one string, so two boards can be compared. Settings are
   left out on purpose: the timezone and the volume are not the board. */
function boardSig(st) {
  const rows = blockRows(st), out = [];
  ['lane', 'routine', 'item', 'rhythm'].forEach(t => {
    Object.keys(rows[t]).sort().forEach(k => out.push(t + '::' + k + '=' + JSON.stringify(rows[t][k])));
  });
  return out.join('|');
}

/** rows, put back together. Null when there is nothing stored yet. */
function blockState() {
  const lanes = Rec.map('lane'), routines = Rec.map('routine'), items = Rec.map('item');
  if (!Object.keys(lanes).length && !Object.keys(routines).length) return null;
  const st = {};
  const sets = Rec.map('setting');
  Object.keys(sets).forEach(k => {
    /* A setting can arrive with no payload at all: live sync's database drops
       empty lists and nulls, so an empty `week` came down as nothing, and
       reading `.v` off it stopped BLOCK before it drew (2026-09-25). Left
       unset, normalise() fills it the way a new board would. */
    if (k.indexOf('block.') === 0 && sets[k] && sets[k].v !== undefined) st[k.slice(6)] = sets[k].v;
  });
  /* ── two things at the same position keep the same order every time ──
     Position is a number on the row, and two devices can easily land on the
     same one: add a block at the end of a lane here and another at the end of
     the same lane there, and both are written as position 2. The merge keeps
     both rows, correctly, and then this sort had nothing left to separate
     them — so which came first was whatever order the store happened to hand
     them over in, and that changes when rows are rewritten. The pair swapped
     places on a repaint, which is a board rearranging itself for no reason
     anybody could see. Falling back to the id settles it, and settles it the
     same way on every device, because the id is the same string on both. */
  const ord = (a, b) => ((a.ord || 0) - (b.ord || 0)) || String(a.id).localeCompare(String(b.id));
  st.lanes = Object.keys(lanes).map(id => Object.assign({ id: id }, lanes[id])).sort(ord);
  st.lib = Object.keys(items).filter(k => k.indexOf('lib|') === 0)
    .map(k => Object.assign({ id: k.slice(4) }, items[k])).sort(ord);
  st.variants = Object.keys(routines).map(id => {
    const v = Object.assign({ id: id }, routines[id]);
    v.items = {};
    if (v.picked && !Array.isArray(v.routines)) v.routines = [];
    return v;
  }).sort(ord);
  st.log = readLog(sets);
  const byId = {};
  st.variants.forEach(v => byId[v.id] = v);
  Object.keys(items).forEach(k => {
    if (k.indexOf('lib|') === 0) return;
    const cut = k.split('|');
    const v = byId[cut[0]]; if (!v) return;
    const laneId = cut[1];
    (v.items[laneId] = v.items[laneId] || []).push(Object.assign({ id: cut[2] }, items[k]));
  });
  st.variants.forEach(v => Object.keys(v.items).forEach(l => v.items[l].sort(ord)));
  /* the number each was read with stays with it, off the object, so a move
     can leave everyone else's alone (see placeOrds) */
  const keepOrd = x => { if (typeof x.ord === 'number') ORD.set(x, x.ord); delete x.ord; };
  st.lanes.forEach(keepOrd);
  st.lib.forEach(b => { keepOrd(b); delete b.bin; });
  const rh = Rec.map('rhythm');
  st.rhythms = Object.keys(rh).map(id => Object.assign({ id: id }, rh[id])).sort(ord);
  st.rhythms.forEach(keepOrd);
  st.variants.forEach(v => {
    keepOrd(v);
    Object.keys(v.items).forEach(l => v.items[l].forEach(it => {
      keepOrd(it); delete it.lane; delete it.rt;
    }));
  });
  return st;
}

/* What was on disk last time we looked, so a save can tell what actually
   changed instead of rewriting everything and moving every timestamp. */
let lastRows = null;

/* What was last written, as STRINGS — one per row, keyed by type and id.
   It used to be the objects themselves, and that quietly lost data: a
   setting's value is the live object off S (`out.setting[k] = S[k]`), so the
   record of "what we last saved" was the very object it would next be
   compared against. Anything mutated in place therefore never looked
   different from itself. S.log is mutated in place on every tick, so every
   tick after the first save of a session was dropped before it reached
   storage. A string cannot change behind your back. */
/* True between changing something and it reaching the store, which is the one
   window where rows arriving from somewhere else would land on top of work
   that has not been written down yet. writeRows clears it. */
let touched = false;

/* Set when an update had to be turned away, so it can be taken as soon as the
   reason has passed. Without it one unlucky moment — a repaint in flight, a
   block halfway through a drag — lost that update for good, because nothing
   was ever going to announce it a second time. */
let pendingAdopt = false;

/* ── a day's page is a row of its own ──
   What each date asked for and got ticked (`S.log`) was one setting,
   `block.log`: every date in one value, written whole on each tick. Past 64KB
   it stopped crossing devices at all, and two copies ticking two dates kept
   only the later one's. Since 2026-12-30 each date is a `blockday` row,
   `{t, d, s}`. The old setting is still read for a date with no row, and
   `splitLog` gives those dates theirs, on a page that holds the whole store. */
const LOG_DAYS = 180;
let lastDays = {};
function trimLog(log) { const k = Object.keys(log).sort(); while (k.length > LOG_DAYS) delete log[k.shift()]; return log; }
function readLog(sets) {
  const old = sets['block.log'], log = Object.assign({}, old && old.v);
  Rec.all('blockday').forEach(r => { if (r.date) log[r.date] = dayPage(r.payload); });
  return JSON.parse(JSON.stringify(trimLog(log)));
}
/* an empty list does not survive live sync's database */
const dayPage = p => Object.assign({}, p, { t: (p && p.t) || [], d: (p && p.d) || [] });
const logSnap = () => { const o = {}; Object.keys((S && S.log) || {}).forEach(k => { o[k] = JSON.stringify(S.log[k]); }); return o; };
function writeLog() {
  const log = S.log || {}, first = Object.keys(log).sort()[0], full = Object.keys(log).length >= LOG_DAYS, now = logSnap();
  Object.keys(now).forEach(k => { if (now[k] !== lastDays[k]) Rec.set('blockday', k, '', JSON.parse(now[k])); });
  /* a date wiped goes; one only past the last 180 stays in the store */
  const gone = Object.keys(lastDays).filter(k => !(k in now) && !(full && k < first));
  gone.forEach(k => { if (Rec.get('blockday', k, '')) Rec.del('blockday', k, ''); });
  const old = gone.length && Rec.setting('block', 'log');
  if (old && gone.some(k => old[k])) { const v = Object.assign({}, old); gone.forEach(k => { delete v[k]; }); Rec.setting('block', 'log', v); }
  lastDays = now;
}
/** the old setting's dates given rows; only where the whole store is in, or an old copy would stand for the full one */
function splitLog() {
  const old = Rec.setting('block', 'log') || {}; let n = 0;
  Object.keys(old).forEach(k => { if (/^\d{4}-\d\d-\d\d$/.test(k) && !Rec.get('blockday', k, '')) { Rec.set('blockday', k, '', dayPage(old[k])); n++; } });
  pullLog();
  return n;
}
/** dates written somewhere else, taken onto the board */
function pullLog() {
  if (touched || !S) return 0;
  let n = 0; S.log = S.log || {};
  Rec.all('blockday').forEach(r => { if (!r.date) return; const p = dayPage(r.payload), j = JSON.stringify(p);
    if (j !== lastDays[r.date] && j !== JSON.stringify(S.log[r.date])) { S.log[r.date] = p; n++; } });
  if (n) { trimLog(S.log); lastDays = logSnap(); }
  return n;
}
/* what is on the board now counts as already written */
const seenLog = () => { lastDays = logSnap(); };
function rowSnap(now) {
  const snap = {};
  ['lane', 'routine', 'item', 'rhythm', 'setting'].forEach(type => {
    Object.keys(now[type]).forEach(k => { snap[type + '::' + k] = JSON.stringify(now[type][k]); });
  });
  return snap;
}
function writeRows() {
  if (showingDemo) return;                 /* looked at is not made: whatever asks, the starter board is not written */
  const now = blockRows(), was = lastRows || {}, snap = rowSnap(now);
  ['lane', 'routine', 'item', 'rhythm'].forEach(type => {
    const pre = type + '::';
    /* Only the fields that changed here, patched into what the store holds.
       Writing the whole row put back every field this board had not caught up
       on: tick a block before the sheet's newer order has been taken, and the
       old position went out stamped newer than the new one. */
    Object.keys(now[type]).forEach(k => {
      if (was[pre + k] === snap[pre + k]) return;
      let old = null;
      try { old = was[pre + k] ? JSON.parse(was[pre + k]) : null; } catch (e) {}
      if (!old || Rec.get(type, null, k) == null) { Rec.set(type, null, k, now[type][k]); return; }
      const row = now[type][k], ch = {};
      Object.keys(row).forEach(f => { if (JSON.stringify(row[f]) !== JSON.stringify(old[f])) ch[f] = row[f]; });
      Object.keys(old).forEach(f => { if (!(f in row)) ch[f] = undefined; });
      Rec.patch(type, null, k, ch);
    });
    /* A tombstone, never a removal, or the deletion cannot travel. */
    Object.keys(was).forEach(id => {
      if (id.indexOf(pre) !== 0) return;
      const k = id.slice(pre.length);
      if (!(k in now[type])) Rec.del(type, null, k);
    });
  });
  Object.keys(now.setting).forEach(k => {
    if (was['setting::' + k] !== snap['setting::' + k]) Rec.setting('block', k, now.setting[k]);
  });
  writeLog();
  lastRows = snap;
  /* The edit is in the store now, so rows arriving from elsewhere are safe to
     take. `touched` guards the gap between changing something and saving it,
     not the whole session: left standing, one edit on the laptop would deafen
     it to the phone until the page was reloaded. */
  touched = false;
  /* Anything that arrived during that gap is still waiting. Taken on the next
     turn rather than here, so it cannot re-enter this function. */
  if (pendingAdopt) { pendingAdopt = false; setTimeout(() => { adoptRows(); }, 0); }
}

/* BLOCK owns these three. Said before the first write, because it is what
   stamps each row with the app that wrote it and what makes the store warn if
   another app starts writing them. */
Rec.declare('block', ['lane', 'item', 'routine', 'rhythm', 'shift', 'blockday', 'flow', 'fbox', 'farrow', 'fwalk']);

/* ── the demo is shown, not saved ──

   The starter board used to be written into the store the instant the app
   opened, which quietly made it data. Open BLOCK on the laptop for the first
   time and it wrote ten blocks stamped with this second's clock — newer, by
   the store's only rule, than the real board on the phone. The demo would
   then win the merge and overwrite months of work.

   So it is drawn and not written. Nothing reaches the store until you change
   something, and at that moment it stops being a demonstration and starts
   being your board, which is exactly when it deserves a row. A device that
   has only ever looked at the demo has nothing to send and nothing to defend,
   so the phone's board arrives and simply replaces it. */
let showingDemo = false;
/** the board read out of the store. `old` is the blob BLOCK kept before rows */
function boot(old) {
  S = blockState(); showingDemo = false;
  if (!S) {
    /* An old blob is taken across once and then left exactly where it is: it
       costs nothing, and it is the only copy of the old world until the new one
       has proved itself. A real board, so it is written down at once. */
    if (old && old.lanes && old.variants) { S = old; writeRows(); }
    else { S = seedState(); showingDemo = true; }
  }
  if (!S.lanes || !S.variants) { S = seedState(); lastRows = null; showingDemo = true; }
  normalise(); lastDays = logSnap();
  S.viewDate = null;                     /* a session always opens on today */
}
/* forward-compat for maps saved by older versions.

   Wrapped in a function because it no longer runs exactly once. The store
   hands over any row above 64KB a few milliseconds after boot, and the
   Rec.ready handler further down rebuilds S from rows when it does. That
   rebuild has to be normalised too, or a day loaded that way arrives with
   no items map and the first thing to touch it throws. */
function normalise() {
  S.templates = S.templates || []; S.rules = S.rules || []; S.week = S.week || [null, null, null, null, null, null, null]; S.rhythms = S.rhythms || [];
  S.view = S.view || 'day'; S.exportScope = S.exportScope || 'variant'; S.doneDate = S.doneDate || ''; if (S.weekStart == null) S.weekStart = 1; if (S.sound == null) S.sound = true; if (!S.soundTheme) S.soundTheme = 'marimba'; if (S.volume == null) S.volume = 0.6; if (!S.doneRoutines) S.doneRoutines = 'stay'; if (!S.weekMode) S.weekMode = 'time'; if (S.nowline == null) S.nowline = false; if (S.keepDone == null) S.keepDone = true;
  delete S.zoom;
  S.variants.forEach(v => S.lanes.forEach(l => { if (!v.items[l.id]) v.items[l.id] = []; }));
  /* Every block gets the fields mkItem() would have given it. That used to be
     guaranteed, because the only way a block existed was through mkItem. It is
     not any more: blocks are rows now, rows go into the spreadsheet, and the
     spreadsheet is a thing you can type into. A row with the days column left
     blank should read as every day, not take the board down. */
  S.variants.forEach(v => Object.keys(v.items).forEach(l => v.items[l].forEach(it => {
    if (!Array.isArray(it.days)) it.days = [0, 1, 1, 1, 1, 1, 0];
    if (it.dur == null) it.dur = 30;
    if (it.energy == null) it.energy = 2;
    if (it.pri == null) it.pri = 0;
    if (!it.color) it.color = PAL[0];
  })));
  (S.lib || []).forEach(b => {
    if (b.dur == null) b.dur = 30;
    if (b.energy == null) b.energy = 2;
    if (!b.color) b.color = PAL[0];
  });
  /* A weekday pointing at a day that no longer exists reads as a rest day and is
     invisible in the picker, so the slot looks empty and behaves as taken. Any
     delete path that missed a reference gets swept here, on load, once. */
  S.week = S.week.map(w => (w && S.variants.some(v => v.id === w)) ? w : null);
}
/* ── the date on screen ──
   BLOCK used to know about weekdays and nothing else: Monday ran whatever the
   week said Monday runs, forever. That is right for a routine and wrong for a
   life, because some days are not a repeat of anything.

   So there are now two kinds of day. A TEMPLATE is what BLOCK always had —
   Weekday, Rest day — assigned to weekdays in the week view. A ONE-OFF carries
   `date` and runs on that calendar date only, overriding whatever the week
   says. Building one is how you plan a Tuesday that is not like other
   Tuesdays: a content day, a travel day, the day of a shoot.

   `S.viewDate` is which date the board is showing. Null means today, so a save
   from before this existed opens exactly where it used to. */
const viewKey = () => S.viewDate || todayKey();
/* The week view already knew that a tick belongs to a DATE. The day view did
   not: it read the `done` flag off the block, and that flag is one per block
   for all time, so stepping the date changed which PLAN was on screen and
   never which day's ticks. `viewCol` hands the day board the same little
   {key,isToday,isPast,isFuture} object the week columns carry, so both views
   now read and write ticks through one pair of functions. */
function viewCol() {
  const k = viewKey(), t = todayKey();
  return { key: k, isToday: k === t, isPast: k < t, isFuture: k > t };
}
const isOneOff = v => !!(v && v.date);
/* the templates, which are the only things a weekday can be assigned */
const templates = () => S.variants.filter(v => !isOneOff(v));
const oneOffFor = key => S.variants.filter(v => v.date === key)[0] || null;
/* the day picked for one date (shared/fit.js, setDay), by STATUS's check or a day's menu */
const pickFor = key => { const r = Rec.get('shift', key, 'day'); return r && variant(r.vid) ? r.vid : ''; };
/** which day runs on a date: the one picked for it, else a one-off pinned to it, else the weekday's template */
function dayForDate(key) {
  const pick = pickFor(key);
  if (pick) return pick;
  const one = oneOffFor(key);
  if (one) return one.id;
  const d = new Date(key + 'T12:00:00');
  return S.week[d.getDay()] || null;
}
const dateLabel = key => {
  const d = new Date(key + 'T12:00:00');
  return DSHORT[d.getDay()] + ' ' + d.getDate() + ' ' + ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][d.getMonth()];
};
const shiftDate = (key, n) => { const d = new Date(key + 'T12:00:00'); d.setDate(d.getDate() + n); return dkey(d); };

const M = () => S.variants.find(v => v.id === S.current) || S.variants[0];
const variant = id => S.variants.find(v => v.id === id);
const lane = id => S.lanes.find(l => l.id === id);
/**
 * A day is a group of routines — and not every day runs every routine.
 * S.lanes is the shelf of routines that exist; day.routines is the ordered
 * subset THIS day actually runs. No entry = runs them all (older saves).
 */
const LANES = (vid) => {
  const v = vid ? variant(vid) : M();
  if (!v) return S.lanes.slice();
  const ids = v.routines || S.lanes.map(l => l.id);
  return ids.map(id => lane(id)).filter(Boolean);
};
const dayHas = (v, laneId) => !v.routines || v.routines.includes(laneId);
const items = laneId => (M().items[laneId] || (M().items[laneId] = []));
/** run fn with a different routine active — schedule()/items() always read the current one */
function withVariant(id, fn) { const p = S.current; S.current = id; try { return fn(); } finally { S.current = p; } }


/* ══ saving ══ */
let saveT;
/* Changing anything is the moment the starter board stops being a
   demonstration and becomes yours, which is the moment it earns a row. */
function save() { showingDemo = false; touched = true; clearTimeout(saveT); saveT = setTimeout(writeRows, 250); }

/** what is waiting goes in now; the page asks on its way out, UI.commitFocused first */
function flush() { if (!touched) return; clearTimeout(saveT); writeRows(); }
/* ── saves nobody asked for ──

   A repaint, the day turning over, a tick arriving from another app. All three
   used to go through save(), and save() writes the whole board — so merely
   opening BLOCK on a second device wrote the starter lane, routine and ten
   blocks into the store, stamped with this second's clock. By the store's one
   rule that beat the real board on the phone, and the demo won.

   Bookkeeping does not get to turn a demonstration into data. Only you do,
   by changing something. */
function saveQuiet() { if (showingDemo) return; save(); }

const HIST = [];
function snap() {
  fitMemo = {};   /* what follows changes the board, so times worked out before it are old */
  HIST.push(JSON.stringify({ lanes: S.lanes, variants: S.variants, current: S.current, lib: S.lib, templates: S.templates, rules: S.rules, week: S.week, rhythms: S.rhythms }));
  if (HIST.length > 80) HIST.shift();
}
function undo() {
  if (!HIST.length) return toast('nothing to undo');
  Object.assign(S, JSON.parse(HIST.pop()));
  render(); toast('undo');
}


/* ══ time ══ */
const hm2min = s => { const [h, m] = String(s || '0:00').split(':').map(Number); return (h || 0) * 60 + (m || 0); };
function fmt(min) {
  min = ((Math.round(min) % 1440) + 1440) % 1440;
  const h = Math.floor(min / 60), m = min % 60;
  if (S.h24) return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
  const ap = h < 12 ? 'am' : 'pm', hh = h % 12 === 0 ? 12 : h % 12;
  return hh + ':' + String(m).padStart(2, '0') + ap;
}
const dur2s = d => d >= 60 ? (d % 60 ? Math.floor(d / 60) + 'h' + String(d % 60).padStart(2, '0') : Math.floor(d / 60) + 'h') : d + 'm';
const hhmm = m => { m = ((Math.round(m) % 1440) + 1440) % 1440; return pad(Math.floor(m / 60)) + ':' + pad(m % 60); };
/* one definition of today for the whole suite: a tick before the day-start
   hour belongs to the day before. BLOCK does not get its own opinion. */
const todayIdx = () => Day.dow(Day.today());
const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
const todayKey = () => Day.today();
/**
 * Blocks flow from the lane start (buffer between them) EXCEPT anchored ones
 * (it.at = 'HH:MM'), which own their start; the flow resumes from there.
 */
/* ── a routine moved for one date ──
   Tom, 2026-09-18: dragging a routine in Google Calendar moves it on that
   date only. That is a `shift` row, dated, keyed by the routine, holding the
   start. Every other week keeps the routine's own time. `schedAt` is the date
   being worked out, for anything that walks dates rather than showing one;
   otherwise it is the date on screen. */
let schedAt = null;
const shiftOf = (L, key) => { const r = Rec.get('shift', key || schedAt || viewKey(), L.id); return r && r.start ? r.start : null; };
const startOf = (L, key) => L.start == null ? (shiftOf(L, key) || null) : (shiftOf(L, key) || L.start);
/* a block moved or put on one date (PLAN, 2026-11-29): a `shift` row keyed
   `b|<block id>`, `{at}` its start that date, `{on: 1}` it runs that date
   though its weekdays say not. Every other date keeps the block as it is. */
const bShift = (it, key) => Rec.get('shift', key || schedAt || viewKey(), 'b|' + it.id) || null;
const atOf = (it, key) => { const b = bShift(it, key); return (b && b.at) || it.at || null; };
/* a length changed on PLAN for one date (1.0.39): the same shift row, {dur} */
const durOf = (it, key) => { const b = bShift(it, key); return (b && b.dur) || it.dur; };
const runsOn = (L, it, key) => !!effDays(L, it)[Day.dow(key || schedAt || viewKey())] || !!((bShift(it, key) || {}).on);
function atDate(key, fn) { const p = schedAt; schedAt = key; try { return fn(); } finally { schedAt = p; } }

/* ── the day fitted to when he got up and to his plans ──
   Tom, 2026-12-30. The rules are shared/fit.js; this hands it the board. It
   only ever answers for the day that really runs on a date, never for a
   template open for editing, an export or the rules (`plain`). Nothing is
   written: `L.start` stays the usual time. A date's own answer is a `shift`
   row keyed `fit`: {off: 1} usual times that day, {up: 'HH:MM'} set by hand. */
let fitPlain = 0, fitMemo = {}, fitCtx = {};
function plain(fn) { fitPlain++; try { return fn(); } finally { fitPlain--; } }
const fitRow = key => Rec.get('shift', key, 'fit') || {};
/* not needed on that date: today's live flag, any other day's page of the log */
const skipOn = (it, L, key) => key === (S.doneDate || todayKey()) ? !!it.skipped
  : ((((S.log || {})[key]) || {}).s || []).includes(tickKey(it, L));
/* Google's events for a date: fresh when PLAN has read them, else as last
   published, since Google only answers for an hour after he connects. Leaves
   out what he marked free and the calendar BLOCK itself writes. */
function googleBusy(key) {
  const now = ui.google(key);
  if (now) return now;
  const p = Rec.get('plan', key, 'routine');
  return (p && p.fit && p.fit.busy) || [];
}
const fitItem = (it, L, key) => {
  const b = bShift(it, key) || {};
  return { id: it.id, dur: durOf(it, key), at: atOf(it, key), pin: b.at ? 1 : 0, ongoing: it.ongoing, timeless: it.timeless,
    hidden: it.hidden, skip: skipOn(it, L, key) };
};
/* the day's lanes as shared/fit.js wants them; the day on `key` must be current */
function fitLanes(key) {
  return LANES().map(L => {
    const st = startOf(L, key), its = items(L.id);
    return { id: L.id, name: L.name, start: st == null ? null : hm2min(st), fix: L.fix == null ? null : L.fix ? 1 : 0,
      moved: shiftOf(L, key) ? 1 : 0, runs: its.some(it => !it.hidden && runsOn(L, it, key)), items: its.map(it => fitItem(it, L, key)) };
  });
}
function fitCtxFor(key, lanes) {
  if (fitCtx[key]) return fitCtx[key];
  const f = fitRow(key), names = [], acts = [];
  lanes.forEach(L => names.push(L.name));
  LANES().forEach(L => items(L.id).forEach(it => { if (!it.hidden && runsOn(L, it, key)) { names.push(it.name); acts.push(actIdOf(it, L)); } }));
  return (fitCtx[key] = Fit.ctx(key, { off: f.off, up: f.up, names, acts, busy: googleBusy(key) }));
}
/** every fitted routine of a date, {lane id: {start, busy}}, or {} */
function fitDay(key) {
  if (fitPlain || S.fit === false || !window.Fit || S.current !== routineForDate(key)) return {};
  if (!fitMemo[key]) {
    /* kept only until this task ends: a drag changes blocks between calls */
    if (!Object.keys(fitMemo).length) Promise.resolve().then(() => { fitMemo = {}; });
    const lanes = fitLanes(key);
    fitMemo[key] = Fit.day(lanes, fitCtxFor(key, lanes), S.gap);
  }
  return fitMemo[key];
}
const fitOf = (L, key) => fitDay(key || schedAt || viewKey())[L.id] || null;
/* where a timed routine starts on a date, in minutes; past 1440 is after midnight */
const startMin = (L, key) => { const f = fitOf(L, key); return f ? f.start : hm2min(startOf(L, key)); };
const fitMoved = (L, key) => { const f = fitOf(L, key); return !!f && !f.fix && f.start !== hm2min(startOf(L, key)); };

function schedule(laneId) {
  const L = lane(laneId), key = schedAt || viewKey();
  /* an untimed routine is just an ordered list — no clock, no anchors, no now line */
  if (startOf(L) == null) return items(laneId).map(it => ({ it, s: null, e: null, gap: 0, clash: 0, hidden: !!it.hidden, untimed: true }));
  /* the walk down the routine, where a timeless block owns no clock and an
     ongoing one runs beside what follows, is Fit.lane in shared/fit.js */
  const f = fitOf(L, key), list = items(laneId);
  const its = fitPlain ? list.map(it => Object.assign(fitItem(it, L, key), { skip: false })) : list.map(it => fitItem(it, L, key));
  return Fit.lane(its, startMin(L, key), S.gap, f ? f.busy : null, f ? f.base : null)
    .map((r, i) => { const o = Object.assign({ it: list[i] }, r); delete o.id; return o; });
}
const laneEnd = laneId => {
  const L = lane(laneId);
  if (startOf(L) == null) return null;
  const sc = schedule(laneId).filter(r => !r.hidden);
  /* a fixed block can sit last in the list and end before the one above it */
  return sc.length ? Math.max(sc[sc.length - 1].e, ...sc.filter(r => !r.ongoing && !r.skip).map(r => r.e || 0)) : startMin(L);
};
const laneMins = laneId => items(laneId).filter(x => !x.hidden).reduce((a, b) => a + b.dur, 0);
/** duration sets a FLOOR — content decides the real height, so nothing can ever overlap */
const blockMin = d => Math.max(52, 22 + d * SCALE);
/** ≤10 min collapses to one row by default; it.compact overrides either way, at any duration */
const isMini = it => it.compact != null ? !!it.compact : it.dur < 10;
/** single minutes below 10, fives from 10 up */
const durStep = d => d < 10 ? 1 : 5;
/** "Vitamins 1m" / "Deep work 1h30" → name + duration */
function parseTrailingDur(s) {
  let m = s.match(/^(.+?)[\s,–-]+(\d+)\s*h(?:ours?|rs?)?(?:[\s,]*(\d+)\s*(?:m(?:in(?:ute)?s?)?)?)?$/i);
  if (m) return { name: m[1].trim(), dur: (+m[2]) * 60 + (+(m[3] || 0)) };
  m = s.match(/^(.+?)[\s,–-]+(\d+)\s*m(?:in(?:ute)?s?)?$/i);
  if (m) return { name: m[1].trim(), dur: +m[2] };
  return null;
}
const daysShort = days => {
  const on = days.map((d, i) => d ? i : -1).filter(i => i >= 0);
  if (!on.length) return 'never';
  if (on.length === 7) return 'daily';
  if (on.join() === '1,2,3,4,5') return 'M–F';
  if (on.join() === '0,6') return 'S/S';
  return on.map(i => DLET[i]).join('');
};
const locked = it => !!(it.pin || it.at);
const energyOf = it => it.energy || 2;
/** load units: one hour of medium work = 1.0 */
const loadOf = it => it.dur / 60 * EWEIGHT[energyOf(it)];
const laneLoad = laneId => items(laneId).filter(x => !x.hidden).reduce((a, b) => a + loadOf(b), 0);


/* ══ changing a block ══ */
function mkItem(src) {
  return {
    id: uid(), srcId: src.srcId || src.id || uid(),   /* instances of the same thing share srcId */
    name: src.name, dur: src.dur, color: src.color, note: src.note || '',
    days: src.days ? src.days.slice() : [0, 1, 1, 1, 1, 1, 0],
    pin: false, at: src.at || null, pri: src.pri || 0, energy: src.energy || 2, done: false, hidden: false,
  };
}
/* ---------- linked instances ----------
 * Blocks that came from the same bin entry stay in sync on WHAT they are
 * (name, length, colour, effort, note). WHEN and HOW they fit — anchored time,
 * priority, days, pin, position, ticks — stays local to each routine.
 */
const SYNCED = ['name', 'dur', 'color', 'energy', 'note'];
/**
 * Linked copies live INSIDE ONE DAY only — change Journal in your Morning routine
 * and the Evening one follows, but a Chill Sunday keeps its own Journal.
 * Days are independent by design; that is what makes them different days.
 */
function kinOf(it) {
  const out = [];
  LANES().forEach(l => items(l.id).forEach(x => { if (x.srcId && x.srcId === it.srcId && x.id !== it.id) out.push(x); }));
  return out;
}
function syncKin(it, patch) {
  const keys = Object.keys(patch).filter(k => SYNCED.includes(k));
  if (!keys.length) return 0;
  const kin = kinOf(it);                                 /* this day only */
  kin.forEach(x => keys.forEach(k => x[k] = patch[k]));
  return kin.length;
}
/** anything you type into a routine joins the bin, so it can be reused and stays linked */
function ensureInBin(it) {
  if (S.lib.some(b => b.id === it.srcId)) return;
  S.lib.push({ id: it.srcId, name: it.name, dur: it.dur, color: it.color, energy: energyOf(it), cat: 'Yours' });
}
/** copy this block into the same routine of every other day — as INDEPENDENT copies */
function spreadToAllDays(laneId, it) {
  let n = 0;
  S.variants.forEach(v => {
    if (v.id === S.current) return;
    const arr = v.items[laneId] || (v.items[laneId] = []);
    if (arr.some(x => x.srcId === it.srcId)) return;
    const copy = mkItem(it);
    copy.srcId = uid();                    /* independent: editing it there won't reach back here */
    copy.at = it.at; copy.pri = it.pri; copy.days = it.days.slice(); copy.daysEx = it.daysEx;
    /* land it in time order if it carries an anchor, otherwise at the end */
    let idx = arr.length;
    if (it.at) { const a = hm2min(it.at); idx = arr.findIndex(x => x.at && hm2min(x.at) > a); if (idx < 0) idx = arr.length; }
    arr.splice(idx, 0, copy); n++;
  });
  return n;
}
function addItem(laneId, src, idx) {
  snap(); const it = mkItem(src); const arr = items(laneId);
  arr.splice(idx == null ? arr.length : idx, 0, it); render(); return it;
}
function removeItem(laneId, id) { snap(); const a = items(laneId); const i = a.findIndex(x => x.id === id); if (i > -1) a.splice(i, 1); render(); }
function findItem(id) {
  for (const l of S.lanes) { const a = items(l.id); const i = a.findIndex(x => x.id === id); if (i > -1) return { laneId: l.id, arr: a, i, it: a[i] }; }
  return null;
}
/** priority first: P1 → P2 → P3 → unset. Stable inside a tier; pinned + anchored blocks keep their slot. */
function sortPri(laneId) {
  const arr = items(laneId);
  const idx = arr.map((x, i) => locked(x) ? -1 : i).filter(i => i >= 0);
  if (idx.length < 2) return toast('need 2+ unlocked blocks in this routine');
  const vals = idx.map(i => arr[i]);
  if (vals.every(v => !v.pri)) return toast('no priorities set yet — click a block’s <b>P</b> badge first');
  snap();
  const rank = it => (it.pri > 0 ? it.pri : 9);
  vals.map((v, i) => [v, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).forEach(([v], k) => arr[idx[k]] = v);
  render();
}


/* ══ ticks, and what a day asked ══ */
/* What BLOCK'S OWN page for that day says, and nothing else. Three answers,
   not two: true, false, and `null` for "that page has no opinion" — either
   there is no page, or the page never knew this block. The third answer is
   what stops an untick undoing itself: without it, a tick removed from the
   page fell through to the shared log, read the value it was about to
   replace, and wrote it straight back. */
function isDoneLogged(it, col, L) {
  const e = (S.log || {})[col.key];
  if (!e || !e.d) return null;
  const k = tickKey(it, L || laneOf(it));
  if (e.d.includes(k)) return true;
  if (e.d.includes(it.name) && sameNameCount(it) < 2) return true;
  if ((e.s || []).includes(k) || (e.t || []).includes(k)) return false;
  return null;
}
/** was this block ticked on that date? today reads live state, other days read the log */
function isDoneOn(it, col, L) {
  if (col.isToday) return !!it.done;
  const own = isDoneLogged(it, col, L);
  if (own !== null) return own;
  /* BLOCK has no page for that day, or the page predates this block. A tick
     made in QUESTS or on the home screen is still a tick, so fall back to the
     shared log, which files each block by name and routine. Not where the same
     name sits twice in one routine: those two share a row and it cannot say
     which one was done. Wrapped because the shared log is allowed to be
     missing entirely. */
  try {
    if (!LIFEOS_OK || !LifeOS || twinsOf(it, L).length > 1) return false;
    return !!LifeOS.isDone(actIdOf(it, L), col.key);
  } catch (x) { return false; }
}
function setDoneOn(it, col, scheduled, L) {
  if (col.isToday) return toggleDone(it);
  if (col.isFuture) return toast('you can tick that off on the day');
  S.log = S.log || {};
  const k = tickKey(it, L || laneOf(it));
  const e = S.log[col.key] || (S.log[col.key] = { t: scheduled || [k], d: [] });
  /* ticking something answers the question that "not needed" was ducking */
  if (e.s) { const si = e.s.indexOf(k); if (si > -1) e.s.splice(si, 1); }
  if (!e.t.includes(k)) e.t.push(k);
  const i = e.d.indexOf(k);
  if (i > -1) e.d.splice(i, 1); else { e.d.push(k); beep('done'); }
  shareTick(it, col);
  save(); render();
}
/** was this block marked not-needed on that date? */
function isSkippedOn(it, col, L) {
  if (col.isToday) return !!it.skipped;
  const e = (S.log || {})[col.key];
  if (!e || !e.s) return false;
  return e.s.includes(tickKey(it, L || laneOf(it)));
}
/* "not needed" was only ever a fact about today, held in a flag that the
   rollover wiped. It is a fact about a DAY, so on any other date it is written
   into that day's page of the log instead, alongside what was scheduled and
   what got ticked. Older pages have no `s` list and simply show no skips. */
function setSkippedOn(it, col, L) {
  if (col.isToday) return toggleSkip(it);
  if (col.isFuture) return toast('you can mark that on the day');
  S.log = S.log || {};
  const k = tickKey(it, L || laneOf(it));
  const e = S.log[col.key] || (S.log[col.key] = { t: [], d: [] });
  e.s = e.s || [];
  const i = e.s.indexOf(k);
  if (i > -1) { e.s.splice(i, 1); if (!e.t.includes(k)) e.t.push(k); }
  else {
    e.s.push(k);
    /* not needed is not a miss: it leaves the day's scheduled set entirely,
       so it can neither be owed nor break a streak */
    const ti = e.t.indexOf(k); if (ti > -1) e.t.splice(ti, 1);
    const di = e.d.indexOf(k); if (di > -1) e.d.splice(di, 1);
  }
  shareTick(it, col);
  beep(i > -1 ? 'untick' : 'done');
  save(); render();
  toast(i > -1
    ? '<b>' + esc(it.name) + '</b> is back on ' + dateLabel(col.key)
    : '<b>' + esc(it.name) + '</b> not needed on ' + dateLabel(col.key) + ' — it will not count against you');
}
/* A tick belongs to the whole suite on the date it happened, not only to
   BLOCK. Same rule as today's: the row is this block in this routine, and it
   only flips off once every twin sharing that row is unticked. */
function shareTick(it, col) {
  try {
    if (!LIFEOS_OK || !LifeOS) return;
    const twins = twinsOf(it);
    LifeOS.done(actIdOf(it), col.key, twins.some(x => isDoneLogged(x, col, null) === true), { src: 'block' });
  } catch (e) {}
}
/** which routine is meant to run on a date: the week assignment wins, else whatever is open */
const routineForDate = key => dayForDate(key) || (variant(S.usual) ? S.usual : S.current);
const routineForToday = () => routineForDate(todayKey());
/** blocks in a routine that actually apply on a date */
function pairsFor(vid, key) {
  const d = Day.dow(key || todayKey());
  return withVariant(vid, () => LANES(vid).flatMap(l => items(l.id).map(it => ({ l, it }))).filter(({ l, it }) => (effDays(l, it)[d] || (bShift(it, key) || {}).on) && !it.hidden));
}
/** blocks in a routine that actually apply today */
function todaysPairs(vid) { return pairsFor(vid, todayKey()); }
/** what the plan asked of a date, as log keys — the thing a tick is measured against */
function scheduledFor(key) {
  return pairsFor(routineForDate(key), key).map(({ it, l }) => tickKey(it, l));
}
function todaysBlocks(vid) { return todaysPairs(vid).map(({ it }) => it); }
/**
 * A tick belongs to one block in one routine. Brushing your teeth in the morning
 * and again at night are two different ticks, so the key carries the routine.
 * (Plain names in older logs still match — split() just returns the name.)
 */
const tickKey = (it, L) => it.name + '||' + ((L && L.name) || '');
const keyName = k => String(k).split('||')[0];
/* The shared drawer's name for a tick, built from the same two things the key
   above carries: the block's name and its routine. "Brush Teeth" in Morning
   Routine is `brush-teeth.morning-routine`, and the evening one is a different
   row. BLOCK's own page has always told them apart; the drawer now agrees with
   it, so the two can never disagree about which brush this was. A key with no
   routine — the oldest pages, from before routines were written down — stays
   under the name alone, which is where it already is. */
const idFromKey = k => { const p = String(k).split('||'); return p[1] ? LifeOS.slug(p[0]) + '.' + LifeOS.slug(p[1]) : LifeOS.slug(p[0]); };
function laneOf(it) {
  for (const L of LANES()) if (items(L.id).some(x => x.id === it.id)) return L;
  for (const L of S.lanes) if (items(L.id).some(x => x.id === it.id)) return L;
  return null;
}
/* ── not needed today ──
   A block you did not do, and did not fail to do. Someone brought dinner
   round, so the cooking block is not outstanding — it is irrelevant. There
   was no version of today where it happened.

   Ticking it would be a lie in the log, and leaving it open breaks a streak
   over something that was never a miss. So it is a third state: skipped
   blocks are struck out on the board, drop out of the day's scheduled set
   entirely, and therefore count neither as done nor as owed.

   It lives on the same clock as `done` — set for one day, wiped by the
   rollover — because "not needed" is a fact about today, not about the block.
   Nothing goes to the shared log either way: a skip is the absence of an
   event, and the rest of the suite should not see one. */
const isSkipped = it => !!it.skipped;
function toggleSkip(it) {
  snap();
  it.skipped = !it.skipped;
  /* a skipped block cannot also be ticked — the two are different answers to
     the same question, and holding both would double-count it in the log */
  if (it.skipped && it.done) { it.done = false; if (LifeOS) LifeOS.done(actIdOf(it), todayKey(), false, { src: 'block' }); }
  beep(it.skipped ? 'untick' : 'done');
  logToday();
  save(); render();
  toast(it.skipped
    ? '<b>' + esc(it.name) + '</b> not needed today — it will not count against you'
    : '<b>' + esc(it.name) + '</b> is back on today');
}

/** every block in the open day sharing this one's name — the reason ticks must not collapse */
const sameNameCount = it => LANES().reduce((n, L) => n + items(L.id).filter(x => x.name === it.name && !x.hidden).length, 0);
/* Blocks that are the SAME tick: they land on the same row in the drawer.
   That is the same name in the same routine, and only that. The same name in
   two routines is two things, set by Tom on 2026-09-14: "I can't imagine why
   we need them to sync."

   Judged by the row's id, not by comparing names. The id is slugged, so
   "Brush teeth" and "Brush Teeth" in one routine share a row, and a guard that
   compared the raw names called them strangers while the drawer called them
   one. A tick on either then painted the other. The guard and the drawer have
   to use the same idea of "same", or this is the stamp bug a third time. */
function twinsOf(it, L) {
  const id = actIdOf(it, L || laneOf(it));
  return LANES().flatMap(M => items(M.id).filter(x => !x.hidden && actIdOf(x, M) === id));
}
function clearDone(vid) { withVariant(vid, () => LANES(vid).forEach(l => items(l.id).forEach(it => { it.done = false; it.skipped = false; }))); }
/** new day → yesterday's ticks are gone, and today's come back from the LifeOS
    log (you may have ticked something in HABITS or on the home screen already) */
/* ---------- history: what was scheduled, and what actually got ticked ----------
 * S.log[date] = { t: names scheduled, d: names ticked }. Names rather than ids,
 * so a block keeps its record when you rebuild the routine around it.
 */
/* The live `done` and `skipped` flags belong to ONE date — the one in
   S.doneDate. So this takes that date, rather than assuming it is today: at
   the rollover the flags still hold yesterday's answers, and writing them
   under today's key filed yesterday's work as today's. */
function logDay(k) {
  k = k || todayKey();
  S.log = S.log || {};
  const all = pairsFor(routineForDate(k), k);
  /* another type of day picked: what was ticked before it is kept, the rest is not owed */
  const pick = pickFor(k), was = pick && S.log[k];
  if (!all.length) { if (was) was.t = was.d.slice(); return; }
  const e = S.log[k] || (S.log[k] = { t: [], d: [] });
  /* A skipped block never enters the scheduled set, so it is not something the
     day owed you. That is the whole mechanism: the streak asks whether
     everything scheduled got ticked, and this was not scheduled. It is kept in
     its own list too, so stepping back to that date can still show it struck
     out rather than merely un-ticked. */
  e.s = [...new Set(all.filter(({ it }) => isSkipped(it)).map(({ it, l }) => tickKey(it, l)))];
  e.t = [...new Set(all.filter(({ it }) => !isSkipped(it)).map(({ it, l }) => tickKey(it, l)))];
  if (pick) e.t = [...new Set(e.t.concat(e.d))];
  const ticked = new Set(e.d);
  all.forEach(({ it, l }) => { if (it.done && !isSkipped(it)) ticked.add(tickKey(it, l)); });
  e.d = [...ticked].filter(n => e.t.includes(n));
  trimLog(S.log);
}
function logToday() { logDay(todayKey()); }
/** completion rate per block name across the recorded history */
/* ── what the record covers ──
   Tom, 2026-09-05: "if I reset the date then I don't want the feedback on
   where im falling short thats the point."

   He is right and the old behaviour undid itself. Drawing a line under the
   past and then being told "0% of the 13 times it came up" about days on the
   far side of that line is not a fresh start, it is the same verdict with a
   new number next to it.

   A restart is a real device, not a comfort: a temporal landmark raises what
   people are willing to attempt, which is the entire reason to offer one. And
   the panel's own copy already says self-blame makes the next attempt less
   likely — then it listed thirty-seven failures. It cannot say both.

   So the line moves the START OF THE RECORD, not just the streak counter.
   Every old day is still logged, still on the chart, still in the backup. It
   is simply not evidence about the plan you are running now. */
/* ── a new chapter ──
   Tom, 2026-11-16: reset tracking "with zero guilt". `shared/chapter.js`
   says the day BLOCK counts from in the chapter running on `day`, or null.
   The record's start is the later of that and his own Counting since line,
   so either one can only move the start forward. Read on every draw: a
   chapter row arriving by live sync redraws the board like any other row. */
const chFrom = day => (window.Chapter && window.Rec && window.Day) ? (Chapter.from('block', day) || null) : null;
function statsFrom() { const c = chFrom(), s = S.streakFrom || null; return c && (!s || c > s) ? c : s; }

function blockStats() {
  const m = {};
  const from = statsFrom();
  const today = todayKey();
  Object.keys(S.log || {}).filter(k => !from || k >= from).forEach(day => {
    const e = S.log[day];
    /* today is still open: a block not ticked yet has not been missed */
    (e.t || []).filter(k => day !== today || (e.d || []).includes(k))
      .forEach(k => { (m[k] = m[k] || { key: k, n: keyName(k), where: String(k).split('||')[1] || '', seen: 0, done: 0 }).seen++; });
    (e.d || []).forEach(k => { if (m[k]) m[k].done++; });
  });
  return Object.values(m).map(x => Object.assign(x, { rate: x.seen ? x.done / x.seen : 0 })).sort((a, b) => a.rate - b.rate);
}
/** consecutive days back from today where everything scheduled got ticked */
/* ── the streak, and where it is allowed to start ──
   `S.streakFrom` is a line drawn under the past. The walk back stops there,
   so the number counts from that day forward and everything older is still in
   the log, still on the charts, still in the backup. Nothing is deleted.

   Tom, 2026-09-05: "add a button in block, that resets the day we start
   tracking streaks without removing tracked data. Sometimes it can be
   overwhelming to see how much wasn't done."

   That is a real reason and it does not conflict with never removing earned
   progress: the progress is all still there. What moves is where the counting
   starts, which is a thing you are allowed to decide about your own life. */
function streak() {
  const from = statsFrom();
  let n = 0;
  for (let i = 0; i < 180; i++) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const key = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    if (from && key < from) break;
    const e = (S.log || {})[key];
    /* a flow's floor reached that day keeps the run going (Flow, 1.0.30) */
    const fl = !!(window.Flow && Flow.floorMet(key));
    if (!e || !e.t.length) { if (fl) { n++; continue; } if (i === 0) continue; break; }
    /* today is still open: finished it adds one, half done it never breaks the run */
    if (e.d.length >= e.t.length || fl) n++; else if (i === 0) continue; else break;
  }
  return n;
}
function rolloverIfNewDay() {
  if (S.doneDate === todayKey()) return;
  if (S.doneDate) logDay(S.doneDate);          /* close yesterday's page before turning it */
  S.doneDate = todayKey();
  S.variants.forEach(v => clearDone(v.id));
  pullDone();
  /* A demo has no day to turn. */
  saveQuiet();
}
function toggleDone(it) {
  it.done = !it.done;
  /* an explicit tick outranks a post-completion clear */
  if (S.cleared && S.cleared.date === todayKey() && LifeOS) delete S.cleared.ids[actIdOf(it)];
  /* the tick is not ours to keep — it goes in the shared day log, which is what
     QUESTS and the home screen read. The row is this block in this routine.

     This used to find twins by NAME and write "any of them done". So with the
     evening brush ticked, unticking the morning one wrote the morning row
     straight back to true: the box emptied and the drawer kept the tick. Twins
     are now only the same name in the same routine, which is the only case
     where two boxes really do share one row. */
  const twins = twinsOf(it);
  LifeOS.done(actIdOf(it), todayKey(), twins.some(x => x.done), { src: 'block' });
  /* if the shared log can't actually store it (private mode, blocked storage, quota),
     stop mirroring from it — otherwise pullDone would quietly un-tick everything */
  if (LIFEOS_OK && LifeOS.isDone(actIdOf(it), todayKey()) !== twins.some(x => x.done)) {
    LIFEOS_OK = false;
    toast('shared log unavailable — ticks are being kept locally');
  }
  save();
  if (!it.done) { beep('untick'); return render(); }
  beep('done');
  const vid = routineForToday();
  /* what today actually asks of you: skipped blocks are not part of it, so a
     day where dinner was handed to you still completes */
  const todays = todaysBlocks(vid).filter(b => !isSkipped(b));
  const open = todays.filter(b => !b.done);
  logToday();
  render();
  if (todays.length && !open.length) {
    ui.whole();
    beep('complete');
    toast('✓ <b>' + todays.length + '/' + todays.length + '</b> — day complete, logged. Clearing the boxes…');
    ui.later(() => { clearForNextPass(vid); render(); }, 1500);
  }
}
/**
 * Wipe the checkboxes for a fresh run WITHOUT un-saying that it happened:
 * the shared LifeOS log keeps the tick (habits + streaks depend on it), and
 * pullDone() is told not to paint these back on for the rest of today.
 */
function clearForNextPass(vid) {
  if (!S.cleared || S.cleared.date !== todayKey()) S.cleared = { date: todayKey(), ids: {} };
  withVariant(vid, () => LANES(vid).forEach(l => items(l.id).forEach(it => {
    if (!it.done) return;
    it.done = false;
    if (LifeOS) S.cleared.ids[actIdOf(it)] = 1;
  })));
  save();
}

/**
 * Which weekdays a block actually runs: the routine decides, and a block only
 * overrides it if you set an exception (right-click → Days).
 */
function effDays(L, it) {
  if (it.daysEx) return it.days.slice();          /* an exception overrules the routine outright */
  return ((L && L.days) || [1, 1, 1, 1, 1, 1, 1]).slice();
}
/* ── a whole routine, for one date ──
   Tom, 2026-12-30: "We should bring back the 'not needed' today", on a
   routine's menu. It is each block's own Not needed, all at once: what is
   already ticked stays ticked, and the routine is untouched on every other day. */
function setLaneSkipped(L, key) {
  const vid = routineForDate(key), t = todayKey(), col = { key, isToday: key === t, isPast: key < t, isFuture: key > t };
  const when = col.isToday ? 'today' : 'on ' + dateLabel(key);
  withVariant(vid, () => {
    const run = laneRuns(L, key), back = laneSkipped(L, key);
    const pick = run.filter(it => back ? isSkippedOn(it, col, L) : !isSkippedOn(it, col, L) && !isDoneOn(it, col, L));
    if (!pick.length) return toast('<b>' + esc(L.name) + '</b> is already done ' + when);
    snap();
    if (col.isToday) { pick.forEach(it => { it.skipped = !back; }); logToday(); }
    else {
      S.log = S.log || {};
      const e = S.log[key] || (S.log[key] = { t: scheduledFor(key), d: [] }); e.s = e.s || [];
      pick.forEach(it => {
        const k = tickKey(it, L), out = back ? e.s : e.t, into = back ? e.t : e.s, i = out.indexOf(k);
        if (i > -1) out.splice(i, 1);
        if (!into.includes(k)) into.push(k);
      });
    }
    beep(back ? 'done' : 'untick');
    save();
    toast('<b>' + esc(L.name) + '</b> ' + (back ? 'is back ' + when : 'not needed ' + when));
  });
  render();
}
const laneRuns = (L, key) => items(L.id).filter(it => !it.hidden && runsOn(L, it, key));
/* set aside for that date: nothing in it is still asked of him, and something was set aside */
function laneSkipped(L, key) {
  const run = laneRuns(L, key), sk = run.filter(it => skipOn(it, L, key));
  const col = { key, isToday: key === todayKey() };
  return sk.length > 0 && run.every(it => sk.includes(it) || isDoneOn(it, col, L));
}
/* the menu lines about one date and about holding a routine's time */
function dayItems(L, key) {
  const vid = routineForDate(key), t = todayKey(), when = key === t ? 'today' : dateLabel(key), out = [];
  if (key <= t && vid && variant(vid)) withVariant(vid, () => {
    if (!LANES().includes(L) || !laneRuns(L, key).length) return;
    out.push({ label: laneSkipped(L, key) ? 'Put it back on ' + when : 'Not needed ' + when, k: '–', fn: () => setLaneSkipped(L, key) });
  });
  if (L.start != null && S.fit !== false) {
    const set = v => () => { snap(); L.fix = v; save(); render(); };
    out.push({ label: 'Cascades with the day', check: !Fit.isFixed(L), fn: set(0) },
      { label: 'Fixed at ' + fmt(hm2min(L.start)), check: Fit.isFixed(L), fn: set(1) });
  }
  return out;
}
/* the same two for one block: fixed is a time of its own (`it.at`), on every
   day it runs. The time offered is its usual one, not where today put it. */
function holdItems(L, it) {
  if (L.start == null || it.timeless) return [];
  const r = plain(() => schedule(L.id)).find(x => x.it.id === it.id);
  const at = it.at ? hm2min(it.at) : r ? r.s : null;
  if (at == null) return [];
  const set = v => () => { snap(); it.at = v; save(); render(); };
  return [{ label: 'Cascades with the day', check: !it.at, fn: set(null) },
    { label: 'Fixed at ' + fmt(at), check: !!it.at, fn: set(hhmm(at)) }];
}
/* why a routine sits where it does, for its time's tooltip */
function fitWhy(L) {
  const c = fitCtx[viewKey()] || {}, f = fitOf(L);
  if (c.wake != null && f && f.start === c.wake) return 'You were up at ' + fmt(c.wake) + '.';
  return 'Moved so nothing overlaps.';
}

/* ══ rules ══ */
const RULEKINDS = {
  after: { label: '‹A› starts at least ‹N›m after ‹B› ends', f: ['a', 'mins', 'b'] },
  order: { label: '‹A› comes before ‹B›', f: ['a', 'b'] },
  notbefore: { label: '‹A› never starts before ‹time›', f: ['a', 'time'] },
  notafter: { label: '‹A› never starts after ‹time›', f: ['a', 'time'] },
  endby: { label: '‹A› is finished by ‹time›', f: ['a', 'time'] },
  maxheavy: { label: 'no more than ‹N› ● heavy blocks back to back', f: ['mins'] },
};
function ruleText(r) {
  const a = '<b>' + esc(r.a || '?') + '</b>', b = '<b>' + esc(r.b || '?') + '</b>';
  if (r.kind === 'after') return a + ' starts at least <b>' + (r.mins || 0) + 'm</b> after ' + b + ' ends';
  if (r.kind === 'order') return a + ' comes before ' + b;
  if (r.kind === 'notbefore') return a + ' never starts before <b>' + esc(r.time || '') + '</b>';
  if (r.kind === 'notafter') return a + ' never starts after <b>' + esc(r.time || '') + '</b>';
  if (r.kind === 'endby') return a + ' is finished by <b>' + esc(r.time || '') + '</b>';
  if (r.kind === 'maxheavy') return 'no more than <b>' + (r.mins || 2) + '</b> ● heavy blocks back to back';
  return '?';
}
/** check the arrangement against every enabled rule; returns per-block messages + per-rule status */
function checkRules(vid) {
  const res = { byItem: new Map(), byRule: new Map(), count: 0 };
  const rows = plain(() => withVariant(vid || S.current, () => LANES(vid || S.current).flatMap(L => schedule(L.id).map(r => Object.assign({ lane: L }, r)))));
  const hit = (r, ids, msg) => {
    res.count++;
    res.byRule.set(r.id, (res.byRule.get(r.id) || 0) + 1);
    ids.forEach(id => { if (!res.byItem.has(id)) res.byItem.set(id, []); res.byItem.get(id).push(msg); });
  };
  const named = n => rows.filter(r => r.it.name.toLowerCase().trim() === String(n || '').toLowerCase().trim());
  (S.rules || []).filter(r => r.on !== false).forEach(r => {
    const A = named(r.a), B = named(r.b);
    if (r.kind === 'after') A.forEach(a => B.forEach(b => { if (a.s < b.e + (+r.mins || 0)) hit(r, [a.it.id, b.it.id], a.it.name + ' needs ' + r.mins + 'm after ' + b.it.name); }));
    if (r.kind === 'order') A.forEach(a => B.forEach(b => { if (a.s >= b.s) hit(r, [a.it.id, b.it.id], a.it.name + ' should come before ' + b.it.name); }));
    if (r.kind === 'notbefore') A.forEach(a => { if (a.s < hm2min(r.time)) hit(r, [a.it.id], a.it.name + ' starts before ' + r.time); });
    if (r.kind === 'notafter') A.forEach(a => { if (a.s > hm2min(r.time)) hit(r, [a.it.id], a.it.name + ' starts after ' + r.time); });
    if (r.kind === 'endby') A.forEach(a => { if (a.e > hm2min(r.time)) hit(r, [a.it.id], a.it.name + ' runs past ' + r.time); });
    if (r.kind === 'maxheavy') {
      const lim = +r.mins || 2;
      withVariant(vid || S.current, () => LANES(vid || S.current).forEach(L => {
        let run = [];
        items(L.id).forEach(it => {
          if (energyOf(it) === 3) run.push(it); else run = [];
          if (run.length > lim) hit(r, run.map(x => x.id), run.length + ' heavy blocks in a row in ' + L.name);
        });
      }));
    }
  });
  return res;
}
let RULECHK = { byItem: new Map(), byRule: new Map(), count: 0 };


/* ══ Every and Habits ══ */
/* ---------- every and anytime: the two rhythms beyond the week ----------
   Tom, 2026-09-14. Everything else on this board repeats weekly: a day sits on
   weekdays, and a routine or a block can be switched off on some of them. Two
   things do not fit that. A deload, a monthly review or a haircut comes round
   every so many days, weeks or months. Gym three times or reading four times
   comes round a number of times a week, on no particular day and at no set
   time. Each has its own tab rather than a place on the day, which is what he
   asked for.

   One row each, type `rhythm`. Never folded into the settings: the settings
   are everything that is not a list, and a list saved as a setting is a blob.

   What got done is not stored here. It is the shared tick log, filed under
   the slug of the name with no routine on it, so a tick for the same name
   from anywhere in the suite counts, and a Block of that name inside a
   routine (filed as name.routine) is not mixed up with it.

   Missed is OWED, Tom's call: an Every block keeps showing until it is done,
   and the next one is counted from the day it was done, not the day it was
   due. */
const RH_MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const RH_UNIT = { day: ['day', 'days'], week: ['week', 'weeks'], month: ['month', 'months'] };
const rhythms = kind => (S.rhythms || (S.rhythms = [])).filter(r => r.kind === kind);
/* A habit tracked from a block (`act`) ticks that block's own id, so a tick
   in the routine and a tick on Habits are the same tick. */
const rhTick = r => (LifeOS ? (r.act || LifeOS.slug(r.name)) : null);
const rhDate = k => { const d = new Date(k + 'T12:00:00'); return DSHORT[d.getDay()] + ' ' + d.getDate() + ' ' + RH_MON[d.getMonth()]; };
const rhEvery = r => 'every ' + (r.n > 1 ? r.n + ' ' + RH_UNIT[r.unit][1] : RH_UNIT[r.unit][0]);

/* ── habits: how often, since when, and how long it has held ──
   Tom, 2026-10-18: Anytime became Habits, with a tick grid and a streak, and
   "be flexible with different habit frequencies". A habit is done `times`
   in each period, `per` a week, two weeks or a month, on any day at no set
   time. No `per` is a week, which is every habit made before this.
   It begins on `made` or its first tick, whichever is earlier, and nothing
   writes a `made` onto an old habit: one made before this begins at its
   first tick, worked out on every draw. */
const RH_PER = {
  week: { how: 'a week', one: 'week', many: 'weeks', len: 7, max: 7 },
  fortnight: { how: 'every 2 weeks', one: 'fortnight', many: 'fortnights', len: 14, max: 14 },
  month: { how: 'a month', one: 'month', many: 'months', len: 0, max: 31 },
};
const rhPer = r => (RH_PER[r.per] ? r.per : 'week');
const rhTimes = r => {
  const p = rhPer(r);
  if (p === 'week' && r.times >= 7) return 'every day';
  return (r.times === 1 ? 'once' : r.times + ' times') + ' ' + RH_PER[p].how;
};
const rhMade = (r, dates, today) => [r.made, dates[0]].filter(Boolean).sort()[0] || today;
/** The period a date falls in, as [first day, last day]. A week follows the
    "week starts on" setting, and a rolling week (starts today) counts back
    from today in sevens. Two weeks count in fourteens from the week the habit
    began, so they never shift under it. A month is the calendar month. */
function rhPeriod(r, date, today, start, made) {
  const p = rhPer(r);
  if (p === 'month') { const f = date.slice(0, 8) + '01'; return [f, Day.shift(rhAdd(f, 1, 'month'), -1)]; }
  const len = RH_PER[p].len;
  const anchor = p === 'week' ? rhWeekStart(today, start) : rhWeekStart(made, start === 'today' ? 1 : start);
  const f = Day.shift(anchor, len * Math.floor(Day.diff(date, anchor) / len));
  return [f, Day.shift(f, len - 1)];
}
/** How many periods running the habit has held. A period that met its count
    adds one. A period short of it with any tick keeps the run without adding
    (a streak continues if he logged anything at all), and one empty period is
    forgiven silently; two empty in a row end it. The period still open adds
    once it is met and never breaks the run. Nothing before it began counts,
    and nothing that ended before `floor`, the new chapter's day: a period
    running across that day is the oldest one looked at, and on its own it
    can add one but never end the run. */
function rhStreak(r, dates, today, start, made, floor) {
  const count = (a, b) => dates.filter(d => d >= a && d <= b).length;
  const stop = floor && floor > made ? floor : made;
  let [from, to] = rhPeriod(r, today, today, start, made);
  let run = 0, empty = 0, open = true;
  for (let guard = 0; to >= stop && guard < 2000; guard++) {
    const n = count(from, to);
    if (n >= r.times) { run++; empty = 0; }
    else if (!open) { if (n) empty = 0; else if (++empty >= 2) break; }
    open = false;
    [from, to] = rhPeriod(r, Day.shift(from, -1), today, start, made);
  }
  return run;
}

/** A date moved on by n days, weeks or months. A month keeps its day where
    the month has one and takes its last day where it does not, so the 31st
    of January is followed by the 28th of February, not the 3rd of March. */
function rhAdd(date, n, unit) {
  if (unit === 'day') return Day.shift(date, n);
  if (unit === 'week') return Day.shift(date, 7 * n);
  const [y, m, d] = date.split('-').map(Number);
  const first = new Date(y, m - 1 + n, 1, 12);
  const last = new Date(first.getFullYear(), first.getMonth() + 1, 0, 12).getDate();
  return first.getFullYear() + '-' + pad(first.getMonth() + 1) + '-' + pad(Math.min(d, last));
}
/** Every day each tick was made, by tick id, oldest first. Nothing in the future. */
function rhLog() {
  const m = {}, today = todayKey();
  if (window.Rec) Rec.all('tick').forEach(t => { if (t.date && t.date <= today) (m[t.key] || (m[t.key] = [])).push(t.date); });
  Object.keys(m).forEach(k => m[k].sort());
  return m;
}
/** Where an Every block stands. Pure, so the self-test can hand it any dates.
    `floor` is the new chapter's day: a due date before it is moved up to it,
    so something missed before the chapter is due on its first day rather
    than owed for every week before. The schedule after that is untouched. */
function everyState(r, dates, today, floor) {
  const last = dates.length ? dates[dates.length - 1] : null;
  if (last === today) return { st: 'done', last: last, next: rhAdd(today, r.n, r.unit) };
  let due = last ? rhAdd(last, r.n, r.unit) : (r.from || today);
  if (floor && due < floor) due = floor;
  const late = Day.diff(today, due);
  return { st: late > 0 ? 'owed' : late === 0 ? 'due' : 'later', last: last, due: due, late: late };
}
/** The first day of the week today sits in, by the "week starts on" setting.
    Set to today, the week is the last seven days. */
function rhWeekStart(today, start) {
  if (start === 'today') return Day.shift(today, -6);
  const dow = new Date(today + 'T12:00:00').getDay();
  return Day.shift(today, -((dow - (start == null ? 1 : start) + 7) % 7));
}
/* `floor` is the new chapter's day. It cuts only the streak: this period's
   count keeps every tick in it, because a tick is never hidden and a count
   that fell on the chapter's first day would read as behind. */
function anytimeState(r, dates, today, start, floor) {
  const made = rhMade(r, dates, today), from = rhPeriod(r, today, today, start, made)[0];
  const n = dates.filter(d => d >= from && d <= today).length;
  return { n: n, of: r.times, met: n >= r.times, today: dates.indexOf(today) >= 0, made: made,
    streak: rhStreak(r, dates, today, start, made, floor), per: RH_PER[rhPer(r)] };
}

function rhToggle(r, date, force) {
  const id = rhTick(r);
  if (!id) return toast('the shared tick log did not load, so this cannot be ticked');
  date = date || todayKey();
  const on = force != null ? force : !LifeOS.isDone(id, date);
  LifeOS.done(id, date, on, { src: 'block' });
  if (on && typeof beep === 'function') beep('done');
  render();
}
const FLOOR_MAX = 5;
/** The days the Floor held. `floors` is [{made, done: {date: 1}}]. A day
    before any Floor habit began is not counted, and today counts only if it
    held, because a half-done today is still open. */
function floorDays(floors, from, to, today) {
  const held = [], counted = [];
  for (let d = from, g = 0; d <= to && g < 400; d = Day.shift(d, 1), g++) {
    const live = floors.filter(f => f.made <= d);
    if (!live.length) continue;
    const ok = live.every(f => f.done[d]);
    if (d === today && !ok) continue;
    counted.push(d);
    if (ok) held.push(d);
  }
  return { held: held, counted: counted };
}
/** A block tracked as a habit: the block stays in its routine, and a habit
    on the Habits tab ticks the block's own id, so its grid shows the block's
    whole history. Its count is the days the block runs a week. A name the
    Habits tab already has takes the routine's name after it. */
function trackBlock(it, L) {
  if (!LifeOS) return toast('the shared tick log did not load, so this cannot be tracked');
  const id = actIdOf(it, L), taken = nm => (S.rhythms || []).some(r => r.name.toLowerCase() === nm.toLowerCase());
  let nm = it.name;
  if (taken(nm)) nm = it.name + ' (' + L.name + ')';
  if (taken(nm)) return toast('<b>' + esc(nm) + '</b> is already on Every or Habits');
  const n = effDays(L, it).filter(Boolean).length || 7;
  snap(); rhythms('anytime');
  const r = { id: uid(), kind: 'anytime', name: nm, color: it.color || PAL[0], per: 'week', times: n, made: todayKey(), act: id };
  S.rhythms.push(r); render();
  toast('<b>' + esc(nm) + '</b> is tracked on Habits, ' + rhTimes(r));
}
/* ── what Every and Anytime put on one day ──
   Tom, 2026-09-14, "Build everything", answering whether an owed Every block
   should also show on the Day. They still live on their own tabs; this reads
   those tabs for one date, for the Day board and for the published plan:
   what is owed or due, what is still to do this week, and what was ticked
   that day. Counted only from ticks up to that day, so a date you step back
   to reads as it stood then. */
function rhFor(day, log) {
  const out = [];
  rhythms('every').forEach(r => {
    const s = everyState(r, (log[rhTick(r)] || []).filter(d => d <= day), day, chFrom(day));
    if (s.st === 'owed') out.push({ r: r, done: false, tone: 'owed', why: 'owed since ' + rhDate(s.due) });
    else if (s.st === 'due') out.push({ r: r, done: false, tone: 'due', why: 'due' });
    else if (s.st === 'done') out.push({ r: r, done: true, why: 'done, next ' + rhDate(s.next) });
  });
  /* a habit tracked from a block is left out: the block is already on the day */
  rhythms('anytime').filter(r => !r.act).forEach(r => {
    const s = anytimeState(r, (log[rhTick(r)] || []).filter(d => d <= day), day, S.weekStart);
    if (s.today || !s.met) out.push({ r: r, done: s.today, why: s.n + ' of ' + s.of + ' this ' + s.per.one });
  });
  return out;
}

/* ══ days and routines ══ */
/* ── these three ask to be saved, out loud ──
   Which routines a day runs is `v.routines`, and taking one off REPLACES that
   array while putting one back or moving one EDITS IT IN PLACE. Under the old
   save, a replaced array looked different and was written; an edited one could
   not look different from itself and was not. So a routine taken off a day
   stayed off, and putting it back changed only what was on the screen. The tab
   you were in looked right and a new tab read storage and the routine was
   gone. That is fixed in writeRows, and none of the three asked for a save of
   its own either — they left it to whatever happened next, which on a tab you
   then closed was nothing. */
/** take a routine out of THIS day, leaving it intact everywhere else */
function removeLaneFromDay(id) {
  const v = M();
  if (!v.routines) v.routines = S.lanes.map(l => l.id);
  /* A day with nothing on it is a legitimate day — it is what a new one is,
     and what a rest day looks like before you decide it needs anything. */
  snap();
  v.routines = v.routines.filter(x => x !== id);
  save();
  focusId = null; render();
  toast('<b>' + esc(lane(id).name) + '</b> is off ' + esc(v.name) + ' — its blocks are kept, and it still runs on your other days');
}
/* Build a routine and put it on the day being looked at. One function, because
   there are now three ways in — the board's empty state, the routine bin, and
   the + at the end of the board — and three copies of a prompt is three places
   for them to drift apart. */
function newRoutine() {
  ask('Name this routine', S.lanes.length ? 'Routine ' + (S.lanes.length + 1) : 'Morning', nm => {
    snap();
    const L = { id: uid(), name: nm.trim(), start: '09:00', target: '' };
    S.lanes.push(L);
    S.variants.forEach(v => { v.items[L.id] = []; });
    addLaneToDay(L.id);
  });
}

/* ── a routine brings its blocks ──
   Blocks are kept per day, so a routine put on a second day used to land there
   with nothing in it while the bin said it held 13 (Tom, 2027-01-02: "its
   showing up unpopulated so whats the damn point"). A day with none of its own
   gets a copy from the day that holds the most; a day that has some keeps them.
   The copies keep their srcId, so nothing joins the bin twice. */
const shown = (v, id) => ((v && v.items[id]) || []).filter(x => !x.hidden).length;
/** the day a routine's blocks would come from, or null when it is empty everywhere else */
function laneFrom(id, v) {
  return S.variants.reduce((best, x) => x !== v && shown(x, id) > (best ? shown(best, id) : 0) ? x : best, null);
}
function fillLane(v, id) {
  if ((v.items[id] || []).length) return null;
  const from = laneFrom(id, v); if (!from) return null;
  v.items[id] = from.items[id].map(it => { const c = Object.assign({}, it, { id: uid(), days: it.days.slice(), done: false }); delete c.skipped; return c; });
  return from;
}
const filledSay = (v, id, from) => toast('<b>' + esc(lane(id).name) + '</b> is on ' + esc(v.name) + ' with its ' + tally(shown(v, id), 'block') + ' from ' + esc(from.name) + ' · Ctrl+Z to undo');
/** the press on a routine standing empty on this day */
function bringBlocks(id) { snap(); const from = fillLane(M(), id); render(); if (from) filledSay(M(), id, from); }

function addLaneToDay(id) {
  const v = M();
  if (!v.routines) v.routines = S.lanes.map(l => l.id);
  if (v.routines.includes(id)) return;
  snap();
  /* Back where it belongs, not on the end. S.lanes is the shelf and its order
     is the one you arranged, so a routine taken off a day and put back lands
     between the same two neighbours instead of jumping to the far right. */
  const shelf = S.lanes.map(l => l.id);
  const want = shelf.indexOf(id);
  let at = v.routines.length;
  for (let i = 0; i < v.routines.length; i++) {
    const k = shelf.indexOf(v.routines[i]);
    if (k > want) { at = i; break; }
  }
  v.routines.splice(at, 0, id);
  const from = fillLane(v, id);
  save();
  render();
  if (from) filledSay(v, id, from);
}
/** order is a per-day thing, so reordering here never disturbs your other days */
function moveLane(id, dir) {
  const v = M();
  if (!v.routines) v.routines = S.lanes.map(l => l.id);
  const i = v.routines.indexOf(id), j = i + dir;
  if (i < 0 || j < 0 || j >= v.routines.length) return toast('already at the end');
  snap();
  const [x] = v.routines.splice(i, 1); v.routines.splice(j, 0, x);
  save();
  focusId = id; render();
}
let focusId = null;
const focusLaneObj = () => lane(focusId) || LANES()[0];
/* ---------- multi-select: ctrl/shift-click blocks, then act on the lot ---------- */
let SEL = new Set();
const selected = () => LANES().flatMap(l => items(l.id).map(it => ({ l, it }))).filter(x => SEL.has(x.it.id));
function clearSel() { if (!SEL.size) return false; SEL.clear(); return true; }
function dupVariant(src) {
  snap();
  const v = { id: uid(), name: src.name + ' copy', items: {} };
  v.routines = (src.routines || S.lanes.map(l => l.id)).slice();
  S.lanes.forEach(l => v.items[l.id] = (src.items[l.id] || []).map(it => Object.assign({}, it, { id: uid(), srcId: uid(), days: it.days.slice(), done: false })));
  S.variants.push(v); S.current = v.id; render();
}
/* ── empty, on purpose ──
   A new day used to arrive running every routine you own, so "Rest day" opened
   as a full copy of your working day and the first job was deleting it. You
   build a day by putting things on it, not by clearing things off it.

   The blocks were always empty; it is the ROUTINES that came pre-loaded. Now
   `routines: []` says so explicitly, and the board offers to add them back one
   at a time. Nothing about existing days changes: no `routines` key still
   means "runs them all", which is what every save before this relies on. */
function newDay(once) {
  const key = viewKey();
  if (once && oneOffFor(key)) return toast('there is already a one-off on ' + dateLabel(key));
  ask(once ? 'Name this one-off day' : 'Name this day', once ? 'Content day' : 'Rest day', n => {
    snap();
    const v = seedVariant(n.trim());
    S.lanes.forEach(l => v.items[l.id] = []);
    v.routines = [];
    if (once) { v.date = key; Rec.del('shift', key, 'day'); }
    S.variants.push(v); S.current = v.id; render();
    toast(once
      ? '<b>' + esc(n.trim()) + '</b> runs on ' + dateLabel(key) + ' only. Add the routines it needs.'
      : '<b>' + esc(n.trim()) + '</b> starts empty. Add the routines it needs.');
  });
}
function saveTemplate(laneId) {
  const arr = items(laneId);
  if (!arr.length) return toast('nothing in this routine to save');
  ask('Template name', lane(laneId).name, n => {
  snap();
  S.templates.push({ id: uid(), name: n.trim(), blocks: arr.map(it => ({ name: it.name, dur: it.dur, color: it.color, note: it.note, days: it.days.slice(), pri: it.pri, energy: it.energy })) });
  render(); toast('saved <b>' + esc(n.trim()) + '</b> to the bin');
  });
}
function applyTemplate(t, laneId, idx) {
  snap();
  const arr = items(laneId);
  const made = t.blocks.map(b => mkItem(b));
  arr.splice(idx == null ? arr.length : idx, 0, ...made);
  render(); toast('<b>' + esc(t.name) + '</b> — ' + made.length + ' blocks added');
}
/* a block's top edge on the Day (1.0.40). Anchored: its start moves. First in a
   timed routine: the routine's start moves. Otherwise it shares a line with the
   block above, and that line moves. Its end stays put in every case. */
function topWay(laneId, it) {
  if (it.hidden || it.timeless || it.ongoing) return null;
  if (it.at) return { at: 1 };
  const list = items(laneId).filter(x => !x.hidden && !x.timeless && !x.ongoing);
  const i = list.findIndex(x => x.id === it.id);
  if (i > 0) return { prev: list[i - 1] };
  return startOf(lane(laneId)) != null ? { first: 1 } : null;
}
function stepMin(dy) { const raw = dy / SCALE, a = Math.abs(raw); return Math.sign(raw) * (a < 15 ? Math.round(a) : Math.round(a / 5) * 5); }

function renameDay(v) { ask('Day name', v.name, n => { snap(); v.name = n.trim(); render(); }); }
function dropDay(v) {
  sure('Delete day "' + v.name + '"?', () => {
    snap(); S.variants = S.variants.filter(z => z.id !== v.id);
    S.week = S.week.map(w => w === v.id ? null : w);
    if (S.usual === v.id) S.usual = '';
    if (S.current === v.id) S.current = S.variants[0].id;
    render();
  });
}
function dropLane(L) {
  sure('Delete the routine "' + L.name + '" everywhere?\n\nIts blocks are removed from every day. To just drop it from ' + M().name + ', use “Remove from ' + M().name + '”.', () => {
    snap();
    S.lanes = S.lanes.filter(z => z.id !== L.id);
    S.variants.forEach(v => { delete v.items[L.id]; if (v.routines) v.routines = v.routines.filter(id => id !== L.id); });
    if (focusId === L.id) focusId = null;
    render();
  });
}
function emptyLane(L) { if (items(L.id).length) sure('Clear ' + L.name + '?', () => { snap(); M().items[L.id] = []; render(); }); }
/** an empty block at the end of a routine, with the cursor in its name */
function blankBlock(L) {
  focusId = L.id;
  const it = addItem(L.id, { name: 'New block', dur: 30, color: PAL[Math.floor(Math.random() * PAL.length)], energy: 2 });
  ui.naming(it.id);
  return it;
}

/* ══ the menus, as lists: {label, k, check, sub, danger, fn}, {head}, {sep}, {pal} ══ */
/** this day on the date on screen and no other; pressed again on a picked one, back to what the date had */
function runDay(v) {
  const key = viewKey(), was = Rec.get('shift', key, 'day');
  save(); flush();
  let back;
  if (pickFor(key) === v.id) { Rec.del('shift', key, 'day'); back = () => Rec.set('shift', key, 'day', was); }
  else back = Fit.setDay(key, v.id);
  const show = () => { showDay(key); if (key === todayKey()) logToday(); save(); render(); };
  show();
  ui.undo('<b>' + esc((variant(routineForDate(key)) || v).name) + '</b> runs ' + (key === todayKey() ? 'today' : 'on ' + dateLabel(key)), () => { back(); show(); });
}
function dayMenu(v) {
  const runs = weekOrd().filter(d => S.week[d] === v.id);
  return ([
    { head: v.name },
    { label: 'Routines in this day', k: LANES(v.id).length + '/' + S.lanes.length, sub: () => {
        const has = v.routines || S.lanes.map(l => l.id);
        return [
          { head: 'Which routines ' + v.name + ' runs' },
          ...S.lanes.map(L => ({ label: L.name, check: has.includes(L.id), keepOpen: 1, fn: () => {
              snap();
              if (!v.routines) v.routines = S.lanes.map(x => x.id);
              if (v.routines.includes(L.id)) {
                v.routines = v.routines.filter(x => x !== L.id);
              } else { v.routines.push(L.id); fillLane(v, L.id); }
              render();
            } })),
        ];
      } },
    { label: 'Runs on', k: runs.length ? runs.map(d => DLET[d]).join('') : 'nothing', sub: () => [
        { head: 'Weekdays this day covers' },
        { label: 'Every weekday (Mon–Fri)', keepOpen: 1, fn: () => { snap(); [1, 2, 3, 4, 5].forEach(d => S.week[d] = v.id); render(); } },
        { label: 'The weekend', keepOpen: 1, fn: () => { snap(); [0, 6].forEach(d => S.week[d] = v.id); render(); } },
        { label: 'Every day of the week', keepOpen: 1, fn: () => { snap(); for (let d = 0; d < 7; d++) S.week[d] = v.id; render(); } },
        { label: 'None — take it off the week', keepOpen: 1, fn: () => { snap(); S.week = S.week.map(w => w === v.id ? null : w); render(); } },
        { sep: 1 },
        ...weekOrd().map(d => ({ label: DAYS[d], check: S.week[d] === v.id, keepOpen: 1,
          k: S.week[d] && S.week[d] !== v.id ? (variant(S.week[d]) || {}).name : '',
          fn: () => { snap(); S.week[d] = S.week[d] === v.id ? null : v.id; render(); } })),
      ] },
    ...(S.variants.length > 1 && (!v.date || v.date === viewKey()) ? [{ label: 'Run it ' + (viewCol().isToday ? 'today' : 'on ' + dateLabel(viewKey())), check: routineForDate(viewKey()) === v.id, fn: () => runDay(v) }] : []),
    { sep: 1 },
    { label: 'Rename…', fn: () => renameDay(v) },
    { label: 'Duplicate this day', fn: () => dupVariant(v) },
    { label: 'Open it', fn: () => { S.current = v.id; S.view = 'day'; render(); } },
    ...(S.variants.length > 1 ? [{ sep: 1 }, { label: 'Delete day', danger: 1, fn: () => dropDay(v) }] : []),
  ]);
}
function selMenu() {
  const picks = selected();
  if (!picks.length) return [];
  const each = fn => { snap(); picks.forEach(({ it }) => fn(it)); render(); };
  return ([
    { head: picks.length + ' blocks selected' },
    { label: 'Effort', sub: [1, 2, 3].map(k => ({ label: EGLYPH[k] + ' ' + ENAME[k], fn: () => each(it => { it.energy = k; syncKin(it, { energy: k }); }) })) },
    { label: 'Priority', sub: [0, 1, 2, 3].map(k => ({ label: k ? 'P' + k : 'none', fn: () => each(it => it.pri = k) })) },
    { label: 'Colour', sub: [{ pal: PAL.map((c, i) => ({
      color: c, label: PALNAME[i],
      fn: () => each(it => { it.color = c; syncKin(it, { color: c }); }),
    })) }] },
    { sep: 1 },
    { label: 'Tick them all off', fn: () => {
        const col = viewCol();
        picks.forEach(({ it }) => { if (!isDoneOn(it, col, null)) setDoneOn(it, col, scheduledFor(col.key), null); });
      } },
    { label: 'Compact them', fn: () => each(it => it.compact = true) },
    { label: 'Expand them', fn: () => each(it => it.compact = false) },
    { label: 'Move to routine', sub: LANES().map(L => ({ label: L.name, fn: () => {
        snap();
        picks.forEach(({ it }) => { const f = findItem(it.id); if (f && f.laneId !== L.id) { f.arr.splice(f.i, 1); items(L.id).push(it); } });
        render();
      } })) },
    { sep: 1 },
    { label: 'Delete ' + picks.length + ' blocks', danger: 1, fn: () => {
        snap();
        picks.forEach(({ it }) => { const f = findItem(it.id); if (f) f.arr.splice(f.i, 1); });
        SEL.clear(); render();
      } },
  ]);
}
/* A routine's own colour, `color` on its row. '' and never set both mean it
   takes the colour most of its blocks wear (laneCol). Picking one leaves its
   blocks' colours alone. '' and not a deleted key, so the choice to take it
   off reaches his other devices. */
const laneHue = L => ({ label: 'Colour', sub: () => [
  { pal: PAL.map((c, i) => ({ color: c, label: PALNAME[i], on: L.color === c, fn: () => { snap(); L.color = c; render(); } })) },
  { label: 'Same as its blocks', check: !L.color, fn: () => { snap(); L.color = ''; render(); } }] });
/** what a right-click on a routine in Plan's calendar offers */
const planLaneMenu = (L, key) => [{ head: L.name }, ...dayItems(L, key), { sep: 1 }, laneHue(L)];
function laneMenu(L) {
  const others = S.variants.filter(v => v.id !== S.current);
  return ([
    { head: L.name },
    ...dayItems(L, viewKey()),
    { sep: 1 },
    { label: 'Add blank block', fn: () => blankBlock(L) },
    { label: 'Sort by priority', k: '↓P', fn: () => sortPri(L.id) },
    { label: 'Save as template', k: '⇩', fn: () => saveTemplate(L.id) },
    { sep: 1 },
    { label: 'Set start time…', fn: () => ui.time('Routine starts at (HH:MM)', L.start || '', v => { snap(); L.start = v || '00:00'; render(); }) },
    { label: 'No set time', check: L.start == null, fn: () => { snap(); L.start = L.start == null ? '09:00' : null; render(); } },
    { label: 'Show the now line here', check: L.nowline !== false, fn: () => { L.nowline = L.nowline === false; render(); } },
    { label: 'Set target finish…', fn: () => ui.time('Must be done by (HH:MM)', L.target || '', v => { snap(); L.target = v; render(); }) },
    { label: 'Rename routine…', fn: () => { ask('Routine name', L.name, v => { snap(); L.name = v.trim(); render(); }); } },
    laneHue(L),
    { label: 'Days this routine runs', sub: () => {
        const cur = L.days || [1, 1, 1, 1, 1, 1, 1];
        const set = arr => { snap(); L.days = arr; render(); };
        return [
          { label: 'Every day it exists', check: !L.days, fn: () => { snap(); L.days = null; render(); } },
          { label: 'Weekdays only', check: !!L.days && L.days.join('') === '0111110', fn: () => set([0, 1, 1, 1, 1, 1, 0]) },
          { label: 'Weekend only', check: !!L.days && L.days.join('') === '1000001', fn: () => set([1, 0, 0, 0, 0, 0, 1]) },
          { sep: 1 },
          ...weekOrd().map(d => ({ label: DAYS[d], check: !!cur[d], keepOpen: 1,
          fn: () => { snap(); const n = (L.days || [1, 1, 1, 1, 1, 1, 1]).slice(); n[d] = n[d] ? 0 : 1; L.days = n; render(); } })),
        ];
      } },
    { label: 'Move left', fn: () => moveLane(L.id, -1) },
    { label: 'Move right', fn: () => moveLane(L.id, 1) },
    { sep: 1 },
    ...(others.length ? [{ label: 'Copy this routine into', sub: others.map(v => ({ label: v.name, fn: () => {
        snap();
        v.items[L.id] = (v.items[L.id] || []).concat(items(L.id).map(it => Object.assign({}, it, { id: uid(), days: it.days.slice(), done: false })));
        render(); toast('copied into <b>' + esc(v.name) + '</b>');
      } })) }] : []),
    { label: 'Clear its blocks', danger: 1, fn: () => { emptyLane(L); } },
    { label: 'Remove from ' + M().name, danger: 1, fn: () => { removeLaneFromDay(L.id); } },
    ...(S.lanes.length > 1 ? [{ label: 'Delete it from every day', danger: 1, fn: () => { dropLane(L); } }] : []),
  ]);
}
function blockMenu(laneId, it) {
  const setDays = arr => { snap(); it.days = arr.slice(); it.daysEx = true; render(); };
  return ([
    { head: it.name },
    (() => {
      const col = viewCol(), L0 = lane(laneId), sk = isSkippedOn(it, col, L0);
      const when = col.isToday ? 'today' : dateLabel(col.key);
      return { label: sk ? 'Put it back on ' + when : 'Not needed ' + when, k: '–',
        fn: () => setSkippedOn(it, col, L0) };
    })(),
    ...holdItems(lane(laneId), it),
    { sep: 1 },
    { label: 'Set start time…', k: '⚓', fn: () => ui.time('Start time (HH:MM), fixed there', it.at || '', v => { snap(); it.at = v || null; render(); }) },
    { label: 'Set end time…', fn: () => {
        const st = schedule(laneId).find(r => r.it.id === it.id);
        ui.time('Finish time (HH:MM)', hhmm(st.e), v => { if (!v) return; snap(); let d = hm2min(v) - (st.s % 1440); if (d <= 0) d += 1440; it.dur = clamp(d, 1, 1440); syncKin(it, { dur: it.dur }); render(); });
      } },
    { label: 'Set duration…', fn: () => { ask('Minutes', it.dur, v => { snap(); it.dur = clamp(parseInt(v) || it.dur, 1, 1440); render(); }); } },
    { sep: 1 },
    { label: 'Effort', sub: [1, 2, 3].map(k => ({ label: EGLYPH[k] + ' ' + ENAME[k], check: energyOf(it) === k, fn: () => { snap(); it.energy = k; syncKin(it, { energy: k }); render(); } })) },
    { label: 'Priority', sub: [0, 1, 2, 3].map(k => ({ label: k ? 'P' + k : 'none', check: (it.pri || 0) === k, fn: () => { snap(); it.pri = k; render(); } })) },
    { label: 'Colour', sub: [{ pal: PAL.map((c, i) => ({
      color: c, label: PALNAME[i], on: it.color === c,
      fn: () => { snap(); it.color = c; syncKin(it, { color: c }); render(); },
    })) }] },
    { label: 'Days', sub: () => {
        const L = lane(laneId);
        const rd = (L.days || [1, 1, 1, 1, 1, 1, 1]);
        return [
          { head: it.daysEx ? 'Exception' : 'Following ' + L.name },
          { label: 'Follow the routine (' + daysShort(rd) + ')', check: !it.daysEx, fn: () => { snap(); it.daysEx = false; render(); } },
          { sep: 1 },
          { label: 'Exception: every day', keepOpen: 1, fn: () => setDays([1, 1, 1, 1, 1, 1, 1]) },
          { label: 'Exception: weekdays', keepOpen: 1, fn: () => setDays([0, 1, 1, 1, 1, 1, 0]) },
          { label: 'Exception: weekend', keepOpen: 1, fn: () => setDays([1, 0, 0, 0, 0, 0, 1]) },
          ...weekOrd().map(d => ({ label: DAYS[d], check: !!effDays(L, it)[d], keepOpen: 1,
            fn: () => { snap(); if (!it.daysEx) { it.days = rd.slice(); it.daysEx = true; } it.days[d] = it.days[d] ? 0 : 1; render(); } })),
        ];
      } },
    /* Tom, 2026-10-18: an every-day thing stays a block in its routine,
       with the option to track it as a habit too */
    (() => {
      const L = lane(laneId), id = LifeOS ? actIdOf(it, L) : null;
      const has = id && (S.rhythms || []).find(r => r.act === id);
      return has ? { label: 'Tracked on Habits', fn: () => { ui.show('anytime'); } }
        : { label: 'Track as a habit', fn: () => trackBlock(it, L) };
    })(),
    { sep: 1 },
    /* ── the link, and the rename it displaces ──
       A linked block's title opens the link, so renaming has to live here.
       Only shown on a block that HAS one: an extra line in the menu for every
       block, to serve the few that go somewhere, is the same clutter in a
       different place. */
    /* a spot in the suite or a web page, from the suite's one picker
       (UI.pickLink, shared/ui.js; Tom, 2026-10-26) */
    { label: it.link ? 'Change where it goes' : 'Make the title a link',
      fn: () => ui.link(it.link, v => {
        if (v === null || v === (it.link || '')) return;
        snap();
        it.link = v || '';
        syncKin(it, { link: it.link });
        render();
        toast(v ? '<b>' + esc(it.name) + '</b> opens that now' : 'link removed');
      }) },
    ...(it.link ? [{ label: 'Rename', fn: () => {
        ask('Rename this block', it.name, x => {
          const v = x.replace(/\s+/g, ' ').trim();
          if (!v || v === it.name) return;
          snap(); it.name = v; syncKin(it, { name: v }); ensureInBin(it); render();
        });
      } }] : []),
    { label: it.note ? 'Edit note' : 'Add note', fn: () => { it.noteOpen = true; it.compact = false; render(); } },
    { label: 'Pin position', check: !!it.pin, fn: () => { snap(); it.pin = !it.pin; render(); } },
    { label: 'Timeless — no clock, just a to-do', check: !!it.timeless,
      fn: () => { snap(); it.timeless = !it.timeless; render(); } },
    { label: 'Ongoing / multi-tasked', check: !!it.ongoing,
      fn: () => { snap(); it.ongoing = !it.ongoing; render(); toast(it.ongoing ? 'the blocks after it now run <b>alongside</b> it' : 'back in the queue'); } },
    { label: isMini(it) ? 'Expand to full card' : 'Compact to one line', check: isMini(it),
      fn: () => { it.compact = !isMini(it); render(); } },
    { sep: 1 },
    { label: 'Add to every day', k: kinOf(it).length ? kinOf(it).length + ' linked' : '',
      fn: () => { snap(); ensureInBin(it); const n = spreadToAllDays(laneId, it); render(); toast(n ? 'added to <b>' + n + '</b> other day' + (n > 1 ? 's' : '') + ' — edits stay in sync' : 'already in every day'); } },
    { label: 'Hide in this day', check: !!it.hidden,
      fn: () => { snap(); it.hidden = !it.hidden; render(); toast(it.hidden ? 'hidden here — it still runs in your other days' : 'back in'); } },
    ...(kinOf(it).length ? [{ label: 'Unlink from its copies', fn: () => { snap(); it.srcId = uid(); ensureInBin(it); render(); toast('unlinked — edits here stay here'); } }] : []),
    { sep: 1 },
    { label: 'Move to routine', sub: S.lanes.filter(L => L.id !== laneId).map(L => ({
        label: L.name, fn: () => { const f = findItem(it.id); snap(); f.arr.splice(f.i, 1); items(L.id).push(it); render(); } })) },
    { label: 'Duplicate', fn: () => { const f = findItem(it.id); snap(); f.arr.splice(f.i + 1, 0, Object.assign({}, it, { id: uid(), days: it.days.slice(), at: null, done: false })); render(); } },
    { label: 'Save to bin', fn: () => { snap(); S.lib.push({ id: uid(), name: it.name, dur: it.dur, color: it.color, cat: 'Custom', energy: energyOf(it) }); render(); toast('<b>' + esc(it.name) + '</b> saved to the bin'); } },
    { sep: 1 },
    { label: 'Delete block', danger: 1, fn: () => removeItem(laneId, it.id) },
  ]);
}
function rhMenu(r) {
  const every = r.kind === 'every';
  return ([
    { head: r.name },
    { label: 'Done on another day…', fn: () => ui.backfill(r) },
    { label: 'How often…', fn: () => ui.often(r) },
    ...(every ? [] : [{ label: r.floor ? 'Take off the Floor' : 'Make it Floor', fn: () => {
        if (!r.floor && (S.rhythms || []).filter(z => z.kind === 'anytime' && z.floor).length >= FLOOR_MAX)
          return toast('the Floor holds ' + FLOOR_MAX + ' at most. Take one off first.');
        snap();
        if (r.floor) delete r.floor; else r.floor = 1;
        render();
      } }]),
    { label: 'Rename…', fn: () => {
        ask('Name', r.name, v => {
        const nm = v.trim();
        if (!nm || nm === r.name) return;
        if ((S.rhythms || []).some(z => z !== r && z.name.toLowerCase() === nm.toLowerCase())) return toast('<b>' + esc(nm) + '</b> is already on Every or Habits');
        snap();
        /* The ticks are filed under the name, so a new name starts a fresh
           page, as renaming a block on the board does. An Every block keeps
           its place in the schedule by taking the date it was next due. */
        if (every) { const s = everyState(r, rhLog()[rhTick(r)] || [], todayKey()); r.from = s.st === 'done' ? s.next : s.due; }
        r.name = nm; render();
        });
      } },
    { sep: 1 },
    { label: 'Delete', fn: () => {
        const at = S.rhythms.indexOf(r);
        snap(); S.rhythms.splice(at, 1); render();
        const back = () => { S.rhythms.splice(Math.min(at, S.rhythms.length), 0, r); render(); };
        ui.undo(r.name + ' deleted. Its ticks are kept.', back);
      } },
  ]);
}
function whatFits(laneId, idx, mins) {
  const fits = binOnce().filter(b => b.dur <= mins).sort((a, b) => b.dur - a.dur).slice(0, 12);
  return ([
    { head: dur2s(mins) + ' free — what fits' },
    ...(fits.length ? fits.map(b => ({ label: b.name, k: dur2s(b.dur) + ' ' + EGLYPH[b.energy || 2], fn: () => addItem(laneId, b, idx) }))
      : [{ label: 'nothing in the bin is that short' }]),
    { sep: 1 },
    { label: 'Stretch the block above to fill it', fn: () => {
        const arr = items(laneId), prev = arr[idx - 1];
        if (!prev) return toast('nothing above to stretch');
        snap(); prev.dur += mins; syncKin(prev, { dur: prev.dur }); render();
      } },
  ]);
}

/* ══ rows arriving from somewhere else ══ */
function adoptRows() {
  if (ui.busy()) { ui.again(); return false; }
  const fresh = blockState();
  if (!fresh) return false;

  const before = boardSig(S);

  /* ── a demo an older version already wrote down ──

     The demo is not saved any more, but versions before this one saved it the
     moment the app opened, so there are devices carrying starter rows with
     their own random ids. Those cannot merge with anybody else's and would sit
     alongside the real board as a second Morning Routine.

     Recognised by shape rather than by id, and only when it is untouched, so a
     starter board you have changed anything at all about is yours and is left
     alone. Then it is cleared out and the real one takes its place. */
  const demoNow = boardShape(seedState());
  if (showingDemo || boardShape(S) === demoNow) {
    if (boardShape(fresh) !== demoNow) {          /* a real board has turned up */
      /* Clear our own starter rows first, if an older version wrote them down.
         Ours by name, taken from the board we are showing, so nothing that
         arrived is touched. */
      if (!showingDemo) {
        const mine = blockRows(S);
        ['lane', 'routine', 'item'].forEach(t => Object.keys(mine[t]).forEach(k => Rec.del(t, null, k)));
      }
      const after = blockState();
      if (after) {
        const at = S.viewDate; S = after; normalise(); S.viewDate = at; ui.adopted(); lastRows = rowSnap(blockRows()); lastDays = logSnap(); showingDemo = false;
        try { render(); } catch (e) {}
        return true;
      }
    }
  }

  if (boardSig(fresh) === before) return false;  /* nothing moved that we can see */
  showingDemo = false;
  /* the date on screen is where he is looking, not a row: a sync landing must
     not jump the board back to today */
  const at = S.viewDate; S = fresh; normalise(); S.viewDate = at; ui.adopted(); lastRows = rowSnap(blockRows()); lastDays = logSnap();
  try { render(); } catch (e) {}
  return true;
}

/* ══ what the rest of the suite reads: the tick log, the vocabulary, the published plan ══ */
/* ══════════════════════ LifeOS bridge ══════════════════════
   BLOCK owns the schedule. LifeOS owns what actually got done. Three wires:
     library  →  the shared activity vocabulary (so HABITS can promote any of it)
     ticks    →  the shared day log (so a tick here is a tick everywhere)
     plan     →  today's blocks, published for the home screen to show and tick
   Blocks are matched across apps by name AND routine: see actIdOf below.  */
/* ── a block's tick identity is its NAME, worked out fresh every time ──
   This used to be cached: the first time a block was asked for its identity it
   was stamped with the slug of whatever it was called AT THAT MOMENT, and the
   stamp was never revisited. Every block starts life called "New block", so a
   board built the ordinary way — click "+ New block", type the real name over
   it — left every one of them stamped `new-block`, and the shared log then
   believed eight different things were one thing. Ticking Check Ins also
   ticked Bed, Daily Pic and both Meds.

   The guard against exactly that (pullDone's `seen[it.name] > 1`) asks whether
   two blocks share a NAME. It waved these through, because they don't. The
   stamp and the guard were using two different ideas of what makes two blocks
   the same block. Deriving it from the current name every time leaves one
   idea, which is the one the rest of this file already uses: twins are found
   by name, the day log is keyed by name, the vocabulary is slugged by name.

   The cost of not caching is that renaming a block moves its shared streak to
   a new name. That is the right answer anyway — BLOCK's own day log is keyed
   by name and lane, so a rename already starts a fresh page there.

   ── and then the routine joined it, 2026-09-14 ──
   Name alone still made morning Brush Teeth and evening Brush Teeth one row,
   while BLOCK's own page — keyed by name and routine since it was written —
   said they were two. Same disease as the stamp: two ideas of what makes a
   block the same block. The id is now built from tickKey, the one BLOCK's page
   already used, so there is one idea again and it is the one Tom asked for.
   Renaming a ROUTINE now moves the streaks of everything in it, for the same
   reason renaming a block does, and BLOCK's page already behaved that way. */
const actIdOf = (it, L) => idFromKey(tickKey(it, L || laneOf(it)));

/* ── one-off: unstick the blocks that were stamped with a placeholder name ──
   A board built before the fix above carries a frozen `actId` on every block.
   Where that stamp disagrees with the block's name, its ticks were filed under
   something else — usually `new-block`, shared with every other block made by
   clicking "+ New block" and typing over it. This puts each one's history back
   under its own name, reading it out of BLOCK's own day log, which was never
   confused because it is keyed by name and routine rather than by the stamp.
   Runs once per board. */
function repairActIds() {
  if (S.actIdFixed) return 0;
  S.actIdFixed = 1;
  const filed = {};                        /* stored id → the names filed under it */
  const stale = [];                        /* blocks whose stamp outlived their name */
  const eachBlock = fn => S.variants.forEach(v => S.lanes.forEach(l => (v.items[l.id] || []).forEach(fn)));
  eachBlock(it => {
    if (!it.actId) return;
    const f = filed[it.actId] || (filed[it.actId] = []);
    if (f.indexOf(it.name) < 0) f.push(it.name);
    if (it.actId !== LifeOS.slug(it.name)) stale.push(it);
    delete it.actId;                       /* identity comes from the name now */
  });
  if (!stale.length) { saveQuiet(); return 0; }

  const want = {};
  stale.forEach(it => want[it.name] = 1);
  let moved = 0;
  Object.keys(S.log || {}).forEach(date => ((S.log[date] || {}).d || []).forEach(k => {
    const nm = keyName(k);
    if (!want[nm]) return;
    LifeOS.done(LifeOS.slug(nm), date, true, { src: 'block' });
    moved++;
  }));
  /* today has not been closed into the log yet, so it is still in the boxes */
  stale.forEach(it => { if (it.done) { LifeOS.done(actIdOf(it), todayKey(), true, { src: 'block' }); moved++; } });

  /* then drop the rows that claimed all of them at once. Only where no block
     answers to that id any more, so one genuinely called "New block" keeps its
     ticks. */
  const live = {};
  eachBlock(it => live[LifeOS.slug(it.name)] = 1);
  Object.keys(filed).forEach(id => {
    if (filed[id].length < 2 || live[id]) return;
    Object.keys(S.log || {}).forEach(date => LifeOS.done(id, date, false, { src: 'block' }));
    LifeOS.done(id, todayKey(), false, { src: 'block' });
  });
  saveQuiet();
  console.info('[block] ' + stale.length + ' blocks were filed under a name they no longer have; moved ' + moved + ' ticks');
  return moved;
}

/* ── one-off: refile the tick history by routine ──
   Every past tick BLOCK wrote sits under the name alone. BLOCK's own day pages
   know the routine for each one, so they are replayed into the new rows and
   nothing anyone did is lost. The old name-only rows are left where they are:
   some were written by other apps, all of them are true, and nothing reads
   them for BLOCK any more.

   The store tells every listener about every write, one at a time, and BLOCK's
   own listener re-syncs the whole board each time. A year of pages is a
   thousand writes, so BLOCK stops listening for the length of the replay and
   syncs once at the end. Runs once per board. */
let REPLAYING = false;
function repairTickIds() {
  if (S.tickIdsByRoutine) return 0;
  S.tickIdsByRoutine = 1;
  let n = 0;
  REPLAYING = true;
  try {
    Object.keys(S.log || {}).forEach(date => ((S.log[date] || {}).d || []).forEach(k => {
      if (String(k).indexOf('||') < 0) return;
      const id = idFromKey(k);
      if (!LifeOS.isDone(id, date)) { LifeOS.done(id, date, true, { src: 'block' }); n++; }
    }));
    /* today's page is written as you go, but the boxes are the truth for today */
    S.variants.forEach(v => withVariant(v.id, () => LANES(v.id).forEach(l => items(l.id).forEach(it => {
      const id = actIdOf(it, l);
      if (it.done && !LifeOS.isDone(id, todayKey())) { LifeOS.done(id, todayKey(), true, { src: 'block' }); n++; }
    }))));
  } finally { REPLAYING = false; }
  saveQuiet();
  console.info('[block] tick history refiled by routine: ' + n + ' rows');
  return n;
}

function pushLib() {
  const seen = {}, out = [];
  const add = (id, name, cat, dur, color, energy) => {
    if (seen[id]) return; seen[id] = 1;
    out.push({ id: id, name: name, cat: cat || '', dur: dur || 0, color: color || '', energy: energy || 2 });
  };
  S.lib.forEach(l => add(LifeOS.slug(l.name), l.name, l.cat, l.dur, l.color, l.energy));
  /* A block in a routine is offered under the id its ticks are filed under,
     with the routine as its category, so anything that picks it from this list
     finds its real history and can tell the morning brush from the evening. */
  S.variants.forEach(v => S.lanes.forEach(l => (v.items[l.id] || []).forEach(it =>
    add(actIdOf(it, l), it.name, l.name, it.dur, it.color, it.energy))));
  LifeOS.acts(out);
}
/* ── publishing the plan ──
   One day's blocks, worked out for a date and written where anything else can
   read them. The phone cannot work this out for itself: the routines, the
   lanes and the day rules all live in here.

   AHEAD, not just today. Tom, 2026-09-05: "What if I just open block 1x a week
   and pre plan it?" That is the right way round, and it costs almost nothing,
   because everything under this already takes a date - routineForDate(key)
   picks the routine and pairsFor(vid, key) filters by that date's weekday.
   Only this function was pinned to today, so a phone opened on a morning the
   computer had not been touched found nothing and looked broken.

   A fortnight, so a week of pre-planning has a week of slack behind it. */
const PUBLISH_AHEAD = 14;

/* `quiet` writes the row without telling anyone. LifeOS.publishToday pokes
   every frame on the page, and a poke makes each one reload the store - fine
   once, fourteen times per render is fourteen reloads of the home screen while
   you are dragging a block around. So the fortnight is written quietly and
   today goes through the shim, which is one poke for the lot. */
/* worked out for its own date, so a routine moved that day publishes moved */
function publishFor(key, quiet, log) { return atDate(key, () => publishDay(key, quiet, log)); }
function publishDay(key, quiet, log) {
  const vid = routineForDate(key), d = Day.dow(key);
  /* "Not needed" leaves the day's scheduled set, so it leaves the plan too.
     Tom, 2026-09-14: "If I put a block as not needed today in BLOCK, it still
     shows up in today view." The live flag belongs to S.doneDate; any other
     day keeps its skips in that day's log page. */
  const hue = {}; withVariant(vid, () => S.lanes.forEach(l => { hue[l.id] = laneCol(l, items(l.id).filter(it => !it.hidden)); }));
  const blocks = withVariant(vid, () => S.lanes.flatMap(l =>
    schedule(l.id).filter(r => runsOn(lane(l.id), r.it, key) && !skipOn(r.it, lane(l.id), key)).map(r => ({
      id: r.it.id, lid: l.id, actId: actIdOf(r.it, lane(l.id)), name: r.it.name, s: r.s, dur: durOf(r.it, key),
      /* `lcolor` is the routine's colour, for a calendar zoomed out past its blocks */
      color: r.it.color, lane: lane(l.id).name, lcolor: hue[l.id],
      /* Where it goes, if it goes anywhere. "Todoist Run Through" is only
         useful as a link on the screen he is actually following, which is the
         phone. The note comes too, because a link written in a note before
         there was a link field should not stop working. */
      link: r.it.link || '',
      note: r.it.note || '',
    })))).sort((a, b) => a.s - b.s);
  /* Every and Anytime ride along at the end, with no clock (`s: null`, which
     every reader already handles for an untimed routine) and `why`, the few
     words that say where each one stands. Their tick is the ordinary tick
     under the name, so ticking one on the home screen or in QUESTS ticks it
     here. */
  const extra = rhFor(key, log || rhLog()).map(x => ({
    id: x.r.id, actId: rhTick(x.r), name: x.r.name, s: null, dur: 0, color: x.r.color || '',
    lane: x.r.kind === 'every' ? 'Every' : 'Habits', why: x.why, link: '', note: '',
  }));
  const plan = { date: key, vid: vid, name: (variant(vid) || {}).name || 'routine', blocks: blocks.concat(extra) };
  /* what `Fit.plan` needs to work the times out again without BLOCK open */
  if (S.fit !== false && window.Fit && variant(vid)) {
    const f = fitRow(key);
    plan.fit = { gap: S.gap || 0, off: f.off ? 1 : 0, up: f.up || '', busy: googleBusy(key),
      l: withVariant(vid, () => fitLanes(key)).filter(L => L.start != null && L.items.length)
        .map(L => Object.assign(L, { items: L.items.map(it => { const o = {}; Object.keys(it).forEach(k => { if (it[k]) o[k] = it[k]; }); return o; }) })) };
  }
  if (quiet) Rec.set('plan', key, 'routine', plan);
  else LifeOS.publishToday(plan);
}

/* every type of day with its blocks, so a type picked in STATUS's check runs on
   every screen before BLOCK is next open (shared/fit.js, `published`). Undated
   and written only when it changed: one row a type, not one a date. */
function publishTypes() {
  if (showingDemo || !window.Fit) return;
  const t = todayKey(), last = Day.shift(t, PUBLISH_AHEAD - 1), want = {};
  const l = S.variants.filter(v => !v.date || (v.date >= t && v.date <= last));
  if (l.length > 1) l.forEach(v => { want[Fit.DAYROW + v.id] = withVariant(v.id, () => ({
    name: v.name, gap: S.gap || 0, off: S.fit === false ? 1 : 0,
    blocks: S.lanes.flatMap(L => { const hue = laneCol(L, items(L.id).filter(it => !it.hidden)); return items(L.id).map(it => ({
      id: it.id, lid: L.id, actId: actIdOf(it, L), name: it.name, dur: it.dur, color: it.color, lane: L.name, lcolor: hue,
      link: it.link || '', note: it.note || '', days: effDays(L, it) })); }),
    l: LANES().filter(L => L.start != null && items(L.id).length).map(L => ({ id: L.id, name: L.name, start: hm2min(L.start), fix: L.fix == null ? null : L.fix ? 1 : 0,
      items: items(L.id).map(it => { const o = {}; ['id', 'dur', 'at', 'ongoing', 'timeless', 'hidden'].forEach(k => { if (it[k]) o[k] = it[k]; }); return o; }) })),
  })); });
  Rec.all('plan').forEach(r => { if (!r.date && String(r.key).indexOf(Fit.DAYROW) === 0 && !want[r.key]) Rec.del('plan', null, r.key); });
  Object.keys(want).forEach(k => Rec.set('plan', null, k, want[k]));
}
function publishToday() {
  publishTypes();
  /* The days ahead first and quietly, then today through the shim, so exactly
     one poke goes out and it goes out after everything is written. */
  const log = rhLog();
  for (let i = 1; i < PUBLISH_AHEAD; i++) publishFor(Day.shift(todayKey(), i), true, log);
  publishFor(todayKey(), false, log);
}
/** the shared log is the truth about what got done — mirror it onto the blocks */
let LIFEOS_OK = true;
function pullDone() {
  if (!LIFEOS_OK) return 0;
  if (!LifeOS) return 0;
  const date = todayKey(); let changed = pullLog();
  const cleared = (S.cleared && S.cleared.date === date) ? S.cleared.ids : {};
  S.variants.forEach(v => withVariant(v.id, () => {
    /* the shared log files each block by name and routine. Where two blocks
       land on one row — the same name twice in ONE routine, capitals aside —
       the row cannot say which was done, so local ticks win. Counted by row
       id, the same thing the drawer counts by. */
    const seen = {};
    LANES(v.id).forEach(l => items(l.id).forEach(it => { const k = actIdOf(it, l); seen[k] = (seen[k] || 0) + 1; }));
    LANES(v.id).forEach(l => items(l.id).forEach(it => {
      const aid = actIdOf(it, l);
      if (seen[aid] > 1) return;
      if (cleared[aid]) return;            /* boxes deliberately cleared after a full pass — leave them empty */
      const on = LifeOS.isDone(aid, date);
      if (!!it.done !== on) { it.done = on; changed++; }
    }));
  }));
  return changed;
}

/* ══ what the Day says, for whoever draws it ══
   Tips are the page's own small HTML: <b> and <br>, nothing else. */
const tally = (n, one, many) => n + ' ' + (n === 1 ? one : many || one + 's');
const when = col => col.isToday ? 'today' : dateLabel(col.key);
/** everything worked out before a draw: a new day turned, the rules checked */
/* The day a date has of its own (picked, a one-off, a weekday's) comes on the
   board without becoming the usual one: with no weekdays set, the open day is
   what every other date runs, so `usual` holds it meanwhile. */
function showDay(key) {
  const vid = dayForDate(key);
  if (vid && variant(vid)) { if (S.current !== vid) { S.usual = S.usual || S.current; S.current = vid; } }
  else if (S.usual) { if (variant(S.usual)) S.current = S.usual; S.usual = ''; }
}
/* today's pick, made here or on another device: shown once, then he may look at any tab */
let pickSeen = '';
function followPick() {
  const t = todayKey(), now = t + pickFor(t);
  if (now === pickSeen) return;
  pickSeen = now;
  if (viewKey() === t && (pickFor(t) || (S.usual && !dayForDate(t)))) showDay(t);
  if (pickFor(t)) { logToday(); saveQuiet(); }
}
function fresh() { fitMemo = {}; fitCtx = {}; rolloverIfNewDay(); followPick(); RULECHK = checkRules(S.current); }

/** the day's own answer beside the date: when he got up, and the way back to
    the usual times. Null when there is nothing to say */
function fitSay(key) {
  if (S.fit === false || S.current !== routineForDate(key)) return null;
  const f = fitRow(key), day = fitDay(key), c = fitCtx[key] || {};
  const moved = LANES().filter(L => L.start != null && day[L.id] && fitMoved(L, key)).length;
  if (!f.off && c.wake == null && !moved) return null;
  const set = p => { if (Object.keys(p).length) Rec.set('shift', key, 'fit', p); else Rec.del('shift', key, 'fit'); render(); };
  return {
    label: f.off ? 'Usual times' : c.wake != null ? 'Up ' + fmt(c.wake) : 'Fitted',
    tip: f.off ? 'This day keeps its usual times' : (c.wake != null ? 'Your day starts from here. ' : '') +
      (moved ? moved + (moved === 1 ? ' routine' : ' routines') + ' moved so nothing overlaps' : 'Nothing had to move'),
    menu: () => [{ head: dateLabel(key) },
      ...(f.off || key > todayKey() ? [] : [{ label: 'Set when I got up…', fn: () => ui.time('Got up at (HH:MM)', f.up || (c.wake != null ? hhmm(c.wake) : ''), v => set(v ? { up: v } : {})) }]),
      { label: 'Usual times on this day', check: !!f.off, fn: () => set(f.off ? {} : { off: 1 }) }],
  };
}
/** what a date's fit was worked out from, as one string: the board redraws only when it moved */
const fitMark = key => { const vid = routineForDate(key);
  return variant(vid) && S.fit !== false ? key + vid + JSON.stringify([fitRow(key), atDate(key, () => withVariant(vid, () => fitCtxFor(key, fitLanes(key))))]) : key + vid; };

/** open a date, and with it whatever day runs there */
function goDate(key) {
  S.viewDate = key === todayKey() ? null : key;
  showDay(key);
  render();
}

/** the days along the top */
function tabSay(v) {
  const on = weekOrd().filter(d => S.week[d] === v.id);
  return { id: v.id, name: v.name, on: v.id === S.current, pip: pickFor(viewKey()) === v.id ? (viewKey() === todayKey() ? 'Today' : dateLabel(viewKey())) : isOneOff(v) ? dateLabel(v.date) : on.map(d => DLET[d]).join(''),
    tip: '<b>' + esc(v.name) + '</b>' + (on.length ? ' — runs on ' + on.map(d => DSHORT[d]).join(', ') : ' — not on the week yet') + '<br><b>Right-click</b> to set which weekdays it runs · double-click to rename' };
}

/** the routines on screen in the order they stand, and the finished ones tucked away */
function dayLanes(col) {
  const over = L => { const a = items(L.id).filter(x => !x.hidden); return a.length > 0 && a.every(x => isDoneOn(x, col, L) || isSkippedOn(x, col, L)); };
  const all = LANES();
  /* Getting out of the way is about DOING the day, so it only happens on
     today. A date you stepped back to is a record, and a record that hides
     the routine you finished is the exact opposite of useful — finishing it
     is why you went to look. */
  if (col.isToday && S.doneRoutines === 'right') return { lanes: all.slice().sort((a, b) => (over(a) ? 1 : 0) - (over(b) ? 1 : 0)), hidden: [] };
  if (col.isToday && S.doneRoutines === 'hide') return { lanes: all.filter(L => !over(L)), hidden: all.filter(over) };
  return { lanes: all, hidden: [] };
}
/* It used to say only that something was hidden. A routine you cannot see and
   did not ask to lose reads as a routine that has been deleted, so this names
   it and says out loud that it is still here. */
const tuckedSay = hidden => '✓ ' + hidden.map(L => L.name).join(', ') + ' — finished, so ' + (hidden.length > 1 ? 'they are' : 'it is') +
  ' tucked away. Nothing deleted. Click to show ' + (hidden.length > 1 ? 'them' : 'it') + ' again.';
function untuck() { S.doneRoutines = 'stay'; save(); render(); toast('Finished routines stay on the board now'); }

/** a day with nothing on it says what to do rather than looking broken */
function emptySay() {
  const none = !S.lanes.length;
  return { title: (M() ? M().name : 'This day') + ' has no routines on it yet.', add: none ? '+ Build your first routine' : '+ Add a routine',
    text: none ? 'A group of blocks is a routine. A group of routines is a day. Think about the routines you would like to have in your day and try putting blocks in them.'
      : 'A day is a set of routines. Put the ones this day needs on it.' };
}
/** the routines this day does not run yet, and a way to make one */
function addLaneMenu() {
  const off = offLanes();
  return [{ head: 'Add a routine to ' + M().name }, { label: '+ Build a new routine', fn: newRoutine },
    ...(off.length ? [{ sep: 1 }, { head: 'Or reuse one from another day' }, ...off] : [])];
}
/** the routines not on this day, as menu lines: each with how many blocks it brings, the empty ones together at the end */
function offLanes() {
  const off = S.lanes.filter(L => !dayHas(M(), L.id)), row = L => ({ label: L.name, k: laneCount(L) ? String(laneCount(L)) : 'empty', fn: () => addLaneToDay(L.id) });
  const bare = off.filter(L => !laneCount(L));
  return [...off.filter(laneCount).map(row), ...(bare.length ? [{ label: tally(bare.length, 'empty routine'), sub: () => bare.map(row) }] : [])];
}

/** a routine's head: its time, its count, its warnings, how far along it is */
function laneSay(L) {
  const key = viewKey(), col = viewCol(), sc = schedule(L.id), o = { id: L.id, name: L.name, color: L.color || '', tags: [] };
  if (L.start == null) o.untimed = 1;
  else {
    /* moved for this date in the calendar, or by the fit: the box edits that
       date's time, and right-click puts it back on the usual one */
    const byHand = shiftOf(L), fitted = !byHand && fitMoved(L), usual = fmt(hm2min(L.start));
    o.moved = byHand || (fitted ? hhmm(startMin(L)) : null); o.fitted = fitted ? 1 : 0;
    o.at = o.moved || L.start; o.from = fmt(hm2min(o.at)); o.end = fmt(laneEnd(L.id));
    o.off = !fitPlain && laneSkipped(L, key) ? 1 : 0;    /* a routine set aside for the date runs from nothing to nothing */
    o.tip = fitted ? fitWhy(L) + ' Usually ' + usual + '.<br>Right-click for the usual time, on this day only.'
      : o.moved ? 'Moved for ' + dateLabel(key) + ' only. Usually ' + usual + '.<br>Right-click to put it back.'
      : 'When this routine starts — everything below flows from here.<br>Right-click for “no set time”.';
  }
  o.read = tally(sc.length, 'block') + ' · ' + dur2s(laneMins(L.id));
  if (L.target && L.start != null) {
    const over = laneEnd(L.id) - hm2min(L.target);
    o.tags.push({ text: (over > 0 ? '+' : '') + dur2s(Math.abs(over)) + (over > 0 ? ' over' : ' spare'), tone: over > 0 ? 'over' : 'ok', tip: 'Target finish is <b>' + fmt(hm2min(L.target)) + '</b>' });
  }
  const clash = sc.filter(r => r.clash > 0).length;
  if (clash) o.tags.push({ text: '⚠ ' + clash + ' clash' + (clash > 1 ? 'es' : ''), tone: 'over', tip: 'A block runs past an ⚓ anchored start below it' });
  /* routines are independent clocks — say so when two of them cover the same wall time */
  const runs = O => LANES().includes(O) && items(O.id).some(it => !it.hidden && runsOn(O, it) && !skipOn(it, O, key));
  const mine = L.start == null || !runs(L) ? null : [startMin(L), laneEnd(L.id)];
  const bump = !mine ? [] : S.lanes.filter(O => O.id !== L.id && O.start != null && runs(O))
    .filter(O => mine[0] < laneEnd(O.id) && startMin(O) < mine[1]).map(O => O.name);
  /* the other routine's name lives in the tip: in a 278px column it wrapped the head onto five lines */
  if (sc.length && bump.length) o.tags.push({ text: '⚠ overlaps' + (bump.length > 1 ? ' ×' + bump.length : ''), tone: 'warn', tip: 'This routine runs at the same wall-clock time as <b>' + esc(bump.join(', ')) + '</b>' });
  /* A routine with no days of its own, holding blocks that each carry their
     own, is not a routine that never runs: it says what actually runs. */
  const own = L.days || [1, 1, 1, 1, 1, 1, 1];
  o.days = daysShort(own.some(Boolean) ? own : [0, 1, 2, 3, 4, 5, 6].map(d => items(L.id).some(it => !it.hidden && effDays(L, it)[d]) ? 1 : 0));
  o.daysTip = own.some(Boolean) ? 'Days this whole routine runs — blocks follow it unless they carry an exception'
    : 'This routine has no days of its own, so these are the days its blocks run on.';
  /* a "must be done by" means nothing without a clock to measure it against */
  if (L.start != null) o.target = L.target ? '⏱ ' + L.target : '⏱ target';
  const done = sc.filter(r => isDoneOn(r.it, col, L)).length, owed = sc.length - sc.filter(r => isSkippedOn(r.it, col, L)).length;
  if (sc.length) {
    o.share = owed ? done / owed : 0; o.shareTip = '<b>' + done + ' of ' + owed + '</b> checked off in this routine';
    o.load = sc.map(({ it }) => [it.dur, energyOf(it)]);
    o.loadTip = 'Effort load <b>' + laneLoad(L.id).toFixed(1) + '</b> — width is time, colour is effort (◔ light / ◑ medium / ● heavy)';
    let run = 0, worst = 0;
    items(L.id).forEach(it => { run = energyOf(it) === 3 ? run + 1 : 0; worst = Math.max(worst, run); });
    if (worst > 1) o.heavy = { text: '⚡ ' + worst + ' heavy in a row', tone: 'warn', tip: 'Back-to-back heavy blocks — consider putting something light between them' };
  }
  const from = items(L.id).length ? null : laneFrom(L.id, M());
  if (from) o.fill = 'Bring in its ' + tally(shown(from, L.id), 'block') + ' from ' + from.name;
  o.total = dur2s(laneMins(L.id)); o.sizes = sc.some(r => !r.hidden && !r.timeless && !r.ongoing) ? 1 : 0;
  return o;
}
/** a routine's start typed: on a date it was moved for, that date only */
function setLaneStart(L, v) {
  if (shiftOf(L) || fitMoved(L)) Rec.set('shift', viewKey(), L.id, { start: v || '00:00' }); else { snap(); L.start = v || '00:00'; }
  render();
}
/** right-click on the time: back to the usual one, or no clock at all */
function easeLaneStart(L) {
  const byHand = shiftOf(L), fitted = !byHand && fitMoved(L);
  if (fitted) Rec.set('shift', viewKey(), L.id, { start: L.start });
  else if (byHand) Rec.del('shift', viewKey(), L.id);
  else { snap(); L.start = null; }
  render();
  toast('<b>' + esc(L.name) + '</b> is ' + (byHand || fitted ? 'back on its usual time' : 'now untimed'));
}

/** one block as the Day shows it; `r` is its line from schedule() */
function blockSay(laneId, it, r) {
  const col = viewCol(), L = lane(laneId), done = isDoneOn(it, col, L), skip = isSkippedOn(it, col, L), mini = isMini(it), broke = RULECHK.byItem.get(it.id);
  const o = { id: it.id, name: it.name, color: it.color, mini, done, skip, pin: !!it.pin, hid: !!it.hidden, ongoing: !!it.ongoing, broke: !!broke, dur: dur2s(it.dur), mins: it.dur,
    fixed: !!it.at, s: r.s == null ? '' : fmt(r.s), e: r.e == null ? '' : fmt(r.e), link: it.link || '', note: it.note || '', flags: [],
    startTip: it.at ? 'Starts at <b>' + it.at + '</b> — fixed, so it holds this time and the rest flows around it.<br>Click to change or release.'
      : 'Click to set an exact <b>start</b> time (fixes the block there)',
    checkTip: skip ? '<b>Not needed ' + esc(when(col)) + '</b> — counts neither as done nor as owed, and cannot break your streak.<br>Click to put it back.'
      : done ? 'Done — click to un-check' : col.isFuture ? 'You can tick this off on the day'
      : col.isToday ? 'Check it off. When today’s whole routine is ticked, it resets itself.<br>Right-click for <b>not needed today</b>.'
      : 'Tick it off for <b>' + esc(when(col)) + '</b> — backfilling a past day is normal.<br>Right-click for <b>not needed</b>.',
    effort: EGLYPH[energyOf(it)], energy: it.energy || 0, effortTip: 'Effort: <b>' + ENAME[energyOf(it)] + '</b> — click to cycle ◔ light / ◑ medium / ● heavy.<br>Feeds the routine’s load meter.',
    pri: it.pri || 0, priTip: 'Priority: <b>' + (it.pri ? 'P' + it.pri : 'none') + '</b> — click to pick.<br>Exports as Todoist p1–p3 and drives the ↓P sort.' };
  if (r.gap > 0) o.gap = { text: '↧' + dur2s(r.gap), mins: r.gap, tip: '<b>' + dur2s(r.gap) + '</b> of empty time before this block — click to see what fits' };
  if (r.clash > 0) o.flags.push({ text: '⚠' + dur2s(r.clash), bad: 1, tip: 'The block above runs <b>' + dur2s(r.clash) + '</b> past this anchored start' });
  if (broke) o.flags.push({ text: '⚠ rule', bad: 1, tip: broke.map(esc).join('<br>') });
  if (it.ongoing) o.flags.push({ text: '⟲ ongoing', tip: 'Runs <b>alongside</b> the blocks below — they don’t wait for it' });
  /* days follow the routine, so they are only said when this block breaks step */
  if (it.daysEx) o.days = { text: daysShort(effDays(L, it)), tip: '<b>Day exception</b> — runs ' + esc(daysLabel(effDays(L, it))) + ' instead of following <b>' + esc(L ? L.name : '') + '</b>.<br>Click to change or clear.' };
  if (mini) o.short = daysShort(effDays(L, it)) + ' · ' + dur2s(it.dur);
  return o;
}
const TDD = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
function daysLabel(days) {
  const on = days.map((d, i) => d ? i : -1).filter(i => i >= 0);
  if (!on.length) return '(no days)';
  if (on.length === 7) return 'every day';
  if (on.length === 5 && on.join() === '1,2,3,4,5') return 'every weekday';
  return 'every ' + on.map(i => TDD[i]).join(', ');
}
/** the tick box pressed: a block set aside comes back, anything else is ticked or unticked */
function pressCheck(laneId, it) { const col = viewCol(), L = lane(laneId); return isSkippedOn(it, col, L) ? setSkippedOn(it, col, L) : setDoneOn(it, col, scheduledFor(col.key), L); }
/** a length typed or stepped, copied to its linked blocks */
function setDur(it, d) { d = clamp(Math.round(d) || it.dur, 1, 1440); if (d !== it.dur) { snap(); it.dur = d; syncKin(it, { dur: d }); } render(); }
const stepDur = (it, way) => setDur(it, way < 0 ? it.dur - durStep(it.dur) : it.dur + durStep(it.dur + 1));
function setAt(it, v) { snap(); it.at = v || null; render(); }
/** the finish typed: just a length, and an end before the start runs past midnight */
function setEnd(it, s, v) { if (!v) return; let d = hm2min(v) - (((s % 1440) + 1440) % 1440); if (d <= 0) d += 1440; setDur(it, d); }
function cycleEffort(it) { snap(); it.energy = ((it.energy || 0) % 3) + 1; syncKin(it, { energy: it.energy }); render(); }
const priMenu = it => [{ head: 'Priority' }, ...[1, 2, 3, 0].map(k => ({ label: k ? 'P' + k + (k === 1 ? ' — must happen' : k === 2 ? ' — should happen' : ' — nice to have') : 'No priority',
  check: (it.pri || 0) === k, fn: () => { snap(); it.pri = k; render(); } }))];
function twinBlock(it) { const f = findItem(it.id); snap(); f.arr.splice(f.i + 1, 0, Object.assign({}, it, { id: uid(), days: it.days.slice(), at: null, done: false })); render(); }
/** a name typed on a block. "Vitamins 1m" sets the name and the length */
function renameBlock(it, text) {
  const v = String(text || '').replace(/\s+/g, ' ').trim();
  if (!v || v === it.name) return false;
  snap();
  const p = parseTrailingDur(v), patch = (p && p.dur >= 1 && p.dur <= 1440) ? { name: p.name, dur: p.dur } : { name: v };
  Object.assign(it, patch);
  const kin = kinOf(it), alone = () => { it.srcId = uid(); ensureInBin(it); render(); };
  if (!kin.length) { ensureInBin(it); render(); return true; }
  /* a renamed block has copies elsewhere — follow them, or break away */
  sure('“' + it.name + '” has ' + kin.length + ' linked cop' + (kin.length > 1 ? 'ies' : 'y') + ' in other days.\n\nOK — rename them too and stay linked.\nCancel — split this one off and let it live its own life.',
    () => { syncKin(it, patch); render(); }, alone);
  return true;
}
function setNote(it, text) { const v = String(text || '').replace(/\s+/g, ' ').trim(); if (v !== (it.note || '')) { snap(); it.note = v; syncKin(it, { note: v }); } if (!v) it.noteOpen = false; return v; }

/* ── dragging, as what it does to the board ── */
/** a block lifted and put down at `idx` of a routine (counted without it), or off the board */
function moveBlock(id, laneId, idx) {
  const f = findItem(id); if (!f) return;
  snap(); f.arr.splice(f.i, 1);
  if (laneId) items(laneId).splice(idx, 0, f.it); else toast('block removed — <b>Ctrl+Z</b> to undo');
  render();
}
/** a routine put where another one stands on this day */
function putLane(id, on) {
  const v = M(); if (!v.routines) v.routines = S.lanes.map(x => x.id);
  const a = v.routines.indexOf(id), b = v.routines.indexOf(on);
  if (a < 0 || b < 0 || a === b) return false;
  snap(); v.routines.splice(b, 0, v.routines.splice(a, 1)[0]); focusId = id;
  return true;
}
/** the top edge of a block moved by `dm` minutes: `tw` is what topWay said. Its end stays put */
function sizeTop(laneId, it, tw, dm) {
  snap();
  const L = lane(laneId);
  if (tw.prev) tw.prev.dur += dm;
  else if (tw.at) it.at = hhmm(((hm2min(it.at) + dm) % 1440 + 1440) % 1440);
  else {
    const st = hhmm(((startMin(L) + dm) % 1440 + 1440) % 1440);
    if (shiftOf(L) || fitMoved(L)) Rec.set('shift', viewKey(), L.id, { start: st }); else L.start = st;
  }
  it.dur -= dm;
  render();
}
const sizeable = L => items(L.id).filter(x => !x.hidden && !x.timeless && !x.ongoing);
/** a whole routine stretched or shrunk by `dm` minutes, every block by the same share */
function sizeLane(L, dm) {
  const list = sizeable(L), t0 = list.reduce((a, b) => a + b.dur, 0);
  if (!t0) return;
  snap();
  list.forEach(x => { x.dur = Math.max(1, Math.round(x.dur * (t0 + dm) / t0)); });
  render();
  toast('<b>' + esc(L.name) + '</b> takes ' + dur2s(list.reduce((a, b) => a + b.dur, 0)) + ', every block by the same share');
}

/** the line along the bottom */
function footSay() {
  const sum = f => LANES().reduce((a, l) => a + f(l.id), 0), cnt = sum(id => items(id).length), col = viewCol(), vid = routineForDate(col.key);
  const td = pairsFor(vid, col.key).filter(({ it, l }) => !isSkippedOn(it, col, l)), dn = td.filter(({ it, l }) => isDoneOn(it, col, l)).length;
  return { name: M().name, count: tally(cnt, 'block'), long: dur2s(sum(laneMins)), load: sum(laneLoad).toFixed(1), picked: SEL.size,
    day: DSHORT[Day.dow(col.key)], done: dn, of: td.length, none: 'nothing scheduled ' + (col.isToday ? 'today' : 'that day'),
    tip: (col.isToday ? 'Today’s' : esc(dateLabel(col.key)) + '’s') + ' checklist from <b>' + esc((variant(vid) || M()).name) + '</b>.' + (col.isToday ? ' Tick them all and it resets itself.' : '') };
}

/** the bin: templates, then the loose blocks by kind, then the starters he deleted */
/* One line for each block, however many copies are saved. Two devices once saved
   the ten starters under ids of their own, so each sat in Basics twice (Tom,
   2027-01-02: "why is fix bed showing up twice"). Same group, name and length is
   the same block: one is shown, the one his routines came from if any, and an
   edit or a delete on it reaches the rest, or a hidden copy would step forward. */
const binKey = b => (b.cat || 'Custom') + '|' + String(b.name).trim().toLowerCase() + '|' + b.dur;
const binTwins = b => S.lib.filter(x => x === b || binKey(x) === binKey(b));
function binOnce() {
  const used = new Set(), at = new Map();
  S.variants.forEach(v => Object.keys(v.items).forEach(l => v.items[l].forEach(it => used.add(it.srcId))));
  S.lib.forEach(b => { const k = binKey(b), was = at.get(k); if (!was || (!used.has(was.id) && used.has(b.id))) at.set(k, b); });
  return [...at.values()];
}
function binSay(q) {
  q = String(q || '').toLowerCase().trim();
  const hit = x => !q || String(x.name).toLowerCase().includes(q), cats = [...new Set(S.lib.map(b => b.cat || 'Custom'))];
  const once = binOnce(), have = new Set(S.lib.map(b => b.id)), names = new Set(S.lib.map(b => String(b.name).trim().toLowerCase()));
  return { bare: !S.lib.length && !q, tpls: S.templates.filter(hit),
    cats: cats.map(c => ({ name: c, blocks: once.filter(b => (b.cat || 'Custom') === c && hit(b)) })).filter(c => c.blocks.length),
    gone: q ? [] : seedLib().filter(b => !have.has(b.id) && !names.has(b.name.toLowerCase())) };
}
function binMenu(b) {
  const edit = fn => { const all = binTwins(b); snap(); all.forEach(fn); render(); };
  return [{ head: b.name },
    { label: 'Add to routine', sub: LANES().map(L => ({ label: L.name, fn: () => { addItem(L.id, b); toast('added to <b>' + esc(L.name) + '</b>'); } })) },
    { sep: 1 },
    { label: 'Rename…', fn: () => ask('Name', b.name, v => edit(x => x.name = v.trim())) },
    { label: 'Set duration…', fn: () => ask('Minutes', b.dur, v => { const n = clamp(parseInt(v) || b.dur, 1, 1440); edit(x => x.dur = n); }) },
    { label: 'Effort', sub: [1, 2, 3].map(k => ({ label: EGLYPH[k] + ' ' + ENAME[k], check: (b.energy || 2) === k, fn: () => edit(x => x.energy = k) })) },
    { sep: 1 },
    { label: 'Delete from bin', danger: 1, fn: () => dropLib(b) }];
}
function dropLib(b) { const all = binTwins(b); snap(); S.lib = S.lib.filter(x => !all.includes(x)); render(); }
function dropTemplate(t) { snap(); S.templates = S.templates.filter(x => x.id !== t.id); render(); }
/** a bin block pressed: onto the end of the routine clicks go to */
function useLib(b) { const l = focusLaneObj(); if (l) { addItem(l.id, b); toast('<b>' + esc(b.name) + '</b> → ' + esc(l.name) + ' · Ctrl+Z to undo'); } }
function bringBack(gone) { snap(); gone.forEach(b => S.lib.push(b)); render(); toast('<b>' + gone.length + '</b> starter block' + (gone.length === 1 ? '' : 's') + ' back in Basics'); }
function makeLib(name, mins, color, energy) {
  if (!String(name || '').trim()) return toast('give it a name first');
  snap(); S.lib.push({ id: uid(), name: name.trim(), dur: Math.max(5, parseInt(mins) || 30), color: color || PAL[0], cat: 'Custom', energy: parseInt(energy) || 2 }); render();
}
const targetMenu = () => [{ head: 'Send clicked blocks to' }, ...LANES().map(L => ({ label: L.name, check: L.id === focusId, fn: () => { focusId = L.id; render(); } }))];
/** how many blocks a routine holds: what stands on the day being looked at when it runs it, else what it would bring */
const laneCount = L => { const v = M(); return v && dayHas(v, L.id) ? shown(v, L.id) : Math.max(0, ...S.variants.map(x => shown(x, L.id))); };
/** the routine bin: the ones to use, and apart from them the ones with nothing in them on any day */
function shelfSay() {
  const on = new Set(LANES().map(L => L.id)), bare = L => !on.has(L.id) && !S.variants.some(v => (v.items[L.id] || []).length);
  const row = L => ({ id: L.id, name: L.name, on: on.has(L.id), n: laneCount(L) });
  return { rows: S.lanes.filter(L => !bare(L)).map(row), empty: S.lanes.filter(bare).map(row) };
}
const shelfMenu = L => [{ head: L.name }, { label: 'Rename…', fn: () => ask('Routine name', L.name, v => { snap(); L.name = v.trim(); render(); }) }, { sep: 1 },
  { label: 'Delete everywhere', danger: 1, fn: () => dropLane(L) }];

/* ══ what Week, Every, Habits, Month and Summary say ══
   Plain lists, drawn by block/index.html and by Main Menu.exe. Words in a tip
   may carry <b> and <br>, already escaped. */
const offBlocks = (v, d) => withVariant(v.id, () => LANES(v.id).flatMap(l => items(l.id).map(it => ({ l, it }))).filter(({ l, it }) => !effDays(l, it)[d]).map(({ it }) => it));
function turnOn(vid, d) { snap(); offBlocks(variant(vid), d).forEach(it => { if (!it.daysEx) { it.days = [1, 1, 1, 1, 1, 1, 1]; it.daysEx = true; } it.days[d] = 1; }); render(); }
/** which day runs on a weekday. Blocks not set to that weekday would silently
    never run, so it offers to turn them on. */
function setWeekday(d, vid) {
  snap(); S.week[d] = vid || null; weekCols().forEach(c => { if (c.d === d && !c.isPast) Rec.del('shift', c.key, 'day'); }); const v = variant(S.week[d]), off = v ? offBlocks(v, d) : [];
  render();
  if (off.length) ui.sure(v.name + ' now runs on ' + DAYS[d] + ', but ' + off.length + ' of its blocks aren\'t set to run that day.\n\nTurn ' + DSHORT[d] + ' on for them?', () => turnOn(vid, d));
}
const weekStartMenu = () => [{ head: 'Week starts on' }, { label: 'Today', check: S.weekStart === 'today', fn: () => { S.weekStart = 'today'; render(); } }, { sep: 1 },
  ...[0, 1, 6].map(k => ({ label: DAYS[k], check: S.weekStart === k, fn: () => { S.weekStart = k; render(); } }))];
function weekSay() {
  return { pri: S.weekMode === 'pri', keep: !!S.keepDone, starts: S.weekStart === 'today' ? 'today' : DSHORT[S.weekStart],
    note: weekOrd().reduce((a, d) => a + (variant(S.week[d]) ? 1 : 0), 0) + '/7 weekdays assigned',
    /* one-offs are not offered: they belong to a date, not to a weekday */
    opts: templates().map(x => ({ id: x.id, name: x.name })), cols: weekCols().map(weekCol) };
}
function weekCol(col) {
  /* what actually runs that day, which a one-off can take over */
  const d = col.d, one = oneOffFor(col.key), vid = pickFor(col.key) || (one ? one.id : S.week[d]), v = variant(vid);
  const o = { d, key: col.key, name: DSHORT[d], num: col.date.getDate(), today: col.isToday, past: col.isPast, future: col.isFuture, vid: v ? vid : '', day: v ? v.name : '', sel: 'Which day runs on ' + DAYS[d] + '?', meta: [], groups: [] };
  if (!v) return o;
  const rows = atDate(col.key, () => withVariant(v.id, () => LANES(v.id).map(L => ({ L, sc: schedule(L.id).filter(r => effDays(L, r.it)[d]) })).filter(x => x.sc.length)));
  const sum = f => rows.reduce((a, x) => a + x.sc.reduce((b, r) => b + f(r), 0), 0), n = sum(() => 1), chk = checkRules(v.id), off = offBlocks(v, d);
  o.meta.push({ text: n + (n === 1 ? ' block' : ' blocks') }, { text: dur2s(sum(r => r.it.dur)) }, { text: 'load ' + sum(r => loadOf(r.it)).toFixed(1), tip: 'Effort load for ' + DAYS[d] + '. One hour of medium effort is 1.0' });
  if (chk.count) o.meta.push({ text: '⚠ ' + chk.count, bad: 1, tip: 'Rule breaks in this day' });
  if (off.length) o.meta.push({ text: off.length + ' off', bad: 1, off: 1, tip: '<b>' + off.length + ' blocks</b> in this routine aren’t set to run on ' + DSHORT[d] + ', so they won’t fire or export.<br>Click to switch ' + DSHORT[d] + ' on for them.' });
  /* priority mode: one flat list per day, P1 first, the routine as the small words */
  const pri = S.weekMode === 'pri', groups = pri ? [1, 2, 3, 0].map(k => ({ L: { name: k ? 'P' + k : 'Unflagged', pri: k }, sc: rows.flatMap(x => x.sc.filter(r => (r.it.pri || 0) === k).map(r => Object.assign({ from: x.L }, r))) })).filter(g => g.sc.length) : rows;
  groups.forEach(({ L, sc }) => {
    const l = sc.filter(r => S.keepDone || !isDoneOn(r.it, col, r.from || L)).map(({ it, s, from }) => {
      const on = isDoneOn(it, col, from || L);
      return { id: it.id, lid: (from || L).id, name: it.name, color: it.color, on, pri: !pri && it.pri ? PRI[it.pri] : '', at: pri && from ? from.name : s == null ? '◷' : fmt(s),
        ckTip: col.isToday ? (on ? 'Done today. Click to untick.' : 'Tick it off') : col.isPast ? 'Backfill <b>' + DSHORT[d] + ' ' + col.date.getDate() + '</b>. Ticks belong to that date, not to the block.' : 'Not yet. You can tick this on the day.',
        tip: '<b>' + esc(it.name) + '</b>: ' + dur2s(it.dur) + ', ' + ENAME[energyOf(it)] + ' effort' + (from ? '<br>' + esc(from.name) + (s == null ? '' : ' · ' + fmt(s)) : '') };
    });
    if (l.length) o.groups.push({ name: L.name, pri: L.pri || 0, color: L.color || '', rows: l });
  });
  if (!rows.length) o.none = 'nothing scheduled on ' + DSHORT[d];
  return o;
}
/** one block ticked on one date of the week */
function weekTick(key, vid, lid, id) {
  const col = weekCols().filter(c => c.key === key)[0], f = col && findItemIn(vid, id), L = lane(lid); if (!f) return;
  const names = atDate(key, () => withVariant(vid, () => LANES(vid).flatMap(l => schedule(l.id).filter(r => effDays(l, r.it)[col.d]).map(r => tickKey(r.it, l)))));
  setDoneOn(f.arr[f.i], col, names, L);
}
function findItemIn(vid, id) {
  return withVariant(vid, () => {
    for (const l of S.lanes) { const a = items(l.id); const i = a.findIndex(x => x.id === id); if (i > -1) return { arr: a, i }; }
    return null;
  });
}

/** the blocks that come round, by what they ask: each row is {r, how, status, tone, done, cls} */
function everySay() {
  const log = rhLog(), today = todayKey(), list = rhythms('every').map(r => ({ r, s: everyState(r, log[rhTick(r)] || [], today, chFrom()) }));
  const how = x => rhEvery(x.r) + (x.s.last ? ', last done ' + rhDate(x.s.last) : ', not done yet'), by = st => list.filter(x => x.s.st === st);
  return { note: 'Comes round every few days, weeks or months. Missed, it stays owed until it is done.', none: list.length ? '' : 'Nothing here yet. Name one above and say how often it comes round.',
    groups: [
      { name: 'Owed', rows: by('owed').sort((a, b) => b.s.late - a.s.late).map(x => ({ r: x.r, how: how(x), tone: 'owed', status: 'owed since ' + rhDate(x.s.due) })) },
      { name: 'Due today', rows: by('due').map(x => ({ r: x.r, how: how(x), tone: 'due', status: 'due today' })) },
      { name: 'Done today', rows: by('done').map(x => ({ r: x.r, how: rhEvery(x.r), done: true, status: 'next ' + rhDate(x.s.next), cls: 'isdone' })) },
      { name: 'Coming up', rows: by('later').sort((a, b) => (a.s.due < b.s.due ? -1 : 1)).map(x => ({ r: x.r, how: how(x), status: rhDate(x.s.due) + (x.s.late === -1 ? ', tomorrow' : ', in ' + (-x.s.late) + ' days') })) },
    ].filter(g => g.rows.length) };
}
/** the habits: `dots` [ticked, asked for] while they can be counted at a glance, `grid` every week since it began */
function habitsSay() {
  const today = todayKey(), start = S.weekStart, from = rhWeekStart(today, start), ch = chFrom(), log = rhLog();
  const list = rhythms('anytime').map(r => { const dates = log[rhTick(r)] || []; return { r, dates, s: anytimeState(r, dates, today, start, ch) }; });
  const row = ({ r, dates, s }) => ({ r, how: rhTimes(r) + (r.floor ? ', Floor' : ''), done: s.today, status: s.n + ' of ' + s.of + ' this ' + s.per.one, cls: s.met ? 'met' : '',
    dots: Math.max(s.of, s.n) > 14 ? null : [s.n, s.of], grid: gridSay(dates, s.made, today),
    streak: s.streak ? s.streak + ' ' + (s.streak === 1 ? s.per.one : s.per.many) : '', streakTip: '<b>Streak</b>: ' + s.per.many + ' with the target met. A short ' + s.per.one + ' with any tick keeps it going, and one empty ' + s.per.one + ' is forgiven.' });
  return { note: 'Done on any day, at no set time, as often as you say. ' + (start === 'today' ? 'A week is the last seven days.' : 'This week is ' + rhDate(from) + ' to ' + rhDate(Day.shift(from, 6)) + '.') + (ch ? ' Streaks count since ' + rhDate(ch) + '.' : ''),
    none: list.length ? '' : 'Nothing here yet. Name one above and say how often.',
    groups: [{ name: 'Still to do', rows: list.filter(x => !x.s.met).map(row) }, { name: 'Target met', rows: list.filter(x => x.s.met).map(row) }].filter(g => g.rows.length) };
}
/** a column a week, a row a weekday; a day outside the habit's life is null */
function gridSay(dates, made, today) {
  const s0 = S.weekStart === 'today' ? 1 : (S.weekStart == null ? 1 : S.weekStart), done = {}, cols = []; dates.forEach(d => { done[d] = 1; });
  const last = rhWeekStart(today, s0);
  for (let c = rhWeekStart(made, s0), first = true; c <= last; c = Day.shift(c, 7), first = false) {
    let mon = '';
    const days = [0, 1, 2, 3, 4, 5, 6].map(i => { const d = Day.shift(c, i); if (d.slice(8) === '01') mon = RH_MON[+d.slice(5, 7) - 1]; return d < made || d > today ? null : { d, on: done[d] ? 1 : 0, now: d === today ? 1 : 0 }; });
    if (first && !mon) mon = RH_MON[+made.slice(5, 7) - 1];
    cols.push({ mon, days });
  }
  return { head: [0, 1, 2, 3, 4, 5, 6].map(i => DLET[(s0 + i) % 7]), cols };
}
/** a new Every block (a: how many, b: the unit, c: first due) or habit (a: times, b: per) */
function rhAddNew(kind, name, a, b, c) {
  const nm = String(name || '').trim();
  if (!nm) { toast('give it a name first'); return false; }
  /* the ticks are filed by name, so two with one name would share them */
  if ((S.rhythms || []).some(x => x.name.toLowerCase() === nm.toLowerCase())) { toast('<b>' + esc(nm) + '</b> is already on Every or Habits'); return false; }
  const r = { id: uid(), kind, name: nm, color: PAL[Math.floor(Math.random() * PAL.length)] };
  if (kind === 'every') { r.n = Math.max(1, Math.round(+a || 1)); r.unit = b; r.from = c || todayKey(); }
  else { r.per = b; r.times = clamp(Math.round(+a || 1), 1, RH_PER[b].max); r.made = todayKey(); }
  snap(); rhythms(kind); S.rhythms.push(r); render(); return true;
}
function rhSetOften(r, a, b) {
  snap();
  if (r.kind === 'every') { r.n = Math.max(1, Math.round(+a || 1)); r.unit = b; } else { r.per = b; r.times = clamp(Math.round(+a || 1), 1, RH_PER[b].max); }
  render();
}
/** every habit on one month: `days` along the top, a cell a day: 1 done, 0 not, null outside the habit, -1 still to come */
function monthSay(ym) {
  const today = todayKey(), cur = today.slice(0, 7); if (!ym || ym > cur) ym = cur;
  const first = ym + '-01', last = Day.shift(rhAdd(first, 1, 'month'), -1), n = +last.slice(8), end = last < today ? last : today, log = rhLog(), next = rhAdd(first, 1, 'month').slice(0, 7);
  const list = rhythms('anytime').map(r => { const dates = log[rhTick(r)] || [], done = {}; dates.forEach(d => { done[d] = 1; }); return { r, done, made: rhMade(r, dates, today) }; });
  const floors = list.filter(x => x.r.floor), rest = list.filter(x => !x.r.floor), fd = floors.length ? floorDays(floors, first, end, today) : null, held = new Set(fd ? fd.held : []);
  const at = i => first.slice(0, 8) + pad(i + 1), days = Array.from({ length: n }, (_, i) => ({ d: at(i), n: i + 1, held: held.has(at(i)) ? 1 : 0, now: at(i) === today ? 1 : 0 }));
  return { ym, label: RH_MON[+first.slice(5, 7) - 1] + ' ' + first.slice(0, 4), prev: rhAdd(first, -1, 'month').slice(0, 7), next: next > cur ? '' : next, days, split: floors.length && rest.length ? floors.length : 0,
    none: list.length ? '' : 'Add a habit above and it gets a row here.',
    rows: floors.concat(rest).map(x => {
      let did = 0, of = 0;
      const cells = days.map(({ d }) => { if (d < x.made) return null; if (d > today) return -1; const on = x.done[d] ? 1 : 0; if (on) did++; if (d < today || on) of++; return on; });
      return { r: x.r, how: rhTimes(x.r) + (x.r.floor ? ', Floor' : ''), cells, count: of ? did + '/' + of : '', tip: of ? 'Done on ' + did + ' of the ' + of + ' days so far this month' + (x.made > first ? ', since it began' : '') : '' };
    }),
    foot: fd ? (fd.counted.length ? 'Floor held ' + fd.held.length + ' of ' + fd.counted.length + ' days.' : 'The Floor starts counting tomorrow.')
      : 'Make up to ' + FLOOR_MAX + ' habits the Floor from their menu, and a day is underlined when all of them are done.' };
}
/** how many Every blocks are owed or due today, the number on the Week tab. A
    count of habits not yet met would read as a debt every Monday morning. */
function dueCount() { const log = rhLog(), today = todayKey(); return rhythms('every').filter(r => { const s = everyState(r, log[rhTick(r)] || [], today, chFrom()).st; return s === 'owed' || s === 'due'; }).length; }

/* ── what the record says ── */
function sumSay() {
  const stats = blockStats(), log = S.log || {}, days = Object.keys(log).sort(), st = streak(), since = statsFrom(), today = todayKey();
  const spark = Array.from({ length: 14 }, (_, i) => { const k = Day.shift(today, i - 13), e = log[k], r = e && e.t.length ? e.d.length / e.t.length : null; return { k, r, tip: k + (r == null ? ' — nothing recorded' : ' — ' + Math.round(r * 100) + '% finished') }; });
  /* the bars still draw every day; the average only takes days since the line,
     and today only once it is finished, because an open day is not a miss */
  const avg = spark.filter((x, i) => x.r != null && !(since && x.k < since) && (i < 13 || x.r >= 1)).map(x => x.r);
  const o = { note: days.length ? days.length + ' days recorded' : 'no history yet — tick some blocks off', since: S.streakFrom || '', max: today, spark, advice: [], chapter: '',
    cards: [
      { big: st + (st === 1 ? ' day' : ' days'), label: 'current streak', tip: 'Days in a row where everything scheduled got ticked, or the floor of a flow was reached' + (since ? ' — counting from ' + rhDate(since) : '') },
      { big: avg.length ? Math.round(avg.reduce((a, b) => a + b, 0) / avg.length * 100) + '%' : '—', label: 'finished, last 14 days' },
      { big: String(stats.filter(s => s.rate >= .8 && s.seen >= 3).length), label: 'blocks you reliably do', tip: 'Done 80%+ of the times they came up' }] };
  /* a chapter later than his own line wins; said once, beside the line */
  const ch = chFrom(); if (ch && since === ch && ch !== S.streakFrom) { const c = g.Chapter && g.Chapter.current(); o.chapter = (c && c.name ? c.name : 'New chapter') + ', since ' + rhDate(ch); }
  /* Only days since the line, and never more than three at once: thirty-seven
     cards is not feedback, it is an inventory of failure. */
  const chronic = stats.filter(s => s.seen >= 4 && s.rate < .5).slice(0, 3), solid = stats.filter(s => s.seen >= 3 && s.rate >= .8), n = since ? days.filter(k => k >= since).length : days.length, best = solid[solid.length - 1];
  /* four days is the floor for calling anything a pattern */
  if (since && n < 4) o.advice.push({ html: 'Counting from <b>' + rhDate(since) + '</b>. ' + (n ? n + (n === 1 ? ' day' : ' days') + ' in.' : 'Starts today.'), dim: 'Nothing to say yet.' });
  else if (!days.length) o.advice.push({ html: 'No ticks yet.' });
  else if (!chronic.length) o.advice.push({ tone: 'good', html: '<b>No block under 50%.</b>', dim: best ? esc(best.n) + ' at ' + Math.round(best.rate * 100) + '%.' : '' });
  else o.advice.push({ tone: 'note', html: '<b>' + chronic.length + (chronic.length > 1 ? ' blocks' : ' block') + ' under 50%.</b>' });
  chronic.forEach(s => {
    const f = S.variants.flatMap(v => withVariant(v.id, () => LANES(v.id).flatMap(l => items(l.id).filter(i => i.name === s.n && (!s.where || l.name === s.where)).map(i => ({ v, l, i })))))[0];
    const anchor = f ? withVariant(f.v.id, () => {
      const sc = schedule(f.l.id).filter(r => !r.hidden), i = sc.findIndex(r => r.it.id === f.i.id), prev = i > 0 ? sc[i - 1].it : null, was = prev ? stats.find(x => x.n === prev.name && (!x.where || x.where === f.l.name)) : null;
      return was && was.rate >= .8 ? was : null;
    }) : null;
    o.advice.push({ html: '<b>' + esc(s.n) + '</b> — done <b>' + Math.round(s.rate * 100) + '%</b> of the ' + s.seen + ' times it came up' + (f ? ' · ' + esc(f.l.name) + ' · ' + esc(f.v.name) : ''), own: 1,
      dim: f && f.i.dur >= 45 ? 'It is ' + dur2s(f.i.dur) + '. Try ' + dur2s(Math.round(f.i.dur / 2)) + '.' : f && f.i.at ? 'Fixed at ' + f.i.at + '. Unanchor it to let it move.'
        : anchor ? 'Comes after <b>' + esc(anchor.n) + '</b>, done ' + Math.round(anchor.rate * 100) + '% of the time. Try a shorter one.'
        : 'Nothing done regularly comes right before it.' + (best ? ' Move it after <b>' + esc(best.n) + '</b>.' : ''),
      vid: f ? f.v.id : '', id: f ? f.i.id : '' });
  });
  o.history = days.reverse().slice(0, 60).map(k => {
    const e = log[k], dt = Day.parse ? Day.parse(k) : new Date(k + 'T00:00:00'), nm = l => l.map(x => { const p = String(x).split('|'); return p.length > 1 ? p[0] : x; }).join(', ');
    return { k, say: DSHORT[dt.getDay()] + ' ' + dt.getDate() + ' ' + RH_MON[dt.getMonth()], rate: e.t.length ? e.d.length / e.t.length : 0, n: e.d.length + '/' + e.t.length,
      tip: e.t.length ? '<b>Done:</b> ' + (e.d.length ? esc(nm(e.d)) : '—') + '<br><b>Missed:</b> ' + (esc(nm(e.t.filter(x => !e.d.includes(x)))) || '—') : 'nothing scheduled' };
  });
  return o;
}
/** what the advice offers for one block: halve it, or cut it */
function sumHalve(vid, id) { const f = findItemIn(vid, id); if (!f) return; const it = f.arr[f.i]; snap(); it.dur = Math.max(1, Math.round(it.dur / 2)); syncKin(it, { dur: it.dur }); render(); toast('<b>' + esc(it.name) + '</b> → ' + dur2s(it.dur)); }
function sumCut(vid, id) { const f = findItemIn(vid, id); if (!f) return; const nm = f.arr[f.i].name; ui.sure('Remove "' + nm + '" from ' + ((S.lanes.find(l => (variant(vid).items[l.id] || []).indexOf(f.arr[f.i]) > -1) || {}).name || 'its routine') + '?', () => { snap(); const z = findItemIn(vid, id); if (z) z.arr.splice(z.i, 1); render(); }); }
/** where the record starts counting. Nothing before it is deleted. */
function countFrom(d) { const was = S.streakFrom || null; S.streakFrom = d || null; save(); render(); ui.undo(d ? 'Counting from ' + d : 'Counting all of it', () => { S.streakFrom = was; save(); render(); }); }
function wipeLog() { ui.sure('Delete the completion history? Your routines stay.', () => { snap(); S.log = {}; render(); }); }

/* ══ PLAN ══
   One date planned on one page: the calendar with the day's routines, the
   main quests, what is not planned yet, that day's quests and the log of the
   day before. Moves are for THAT DATE only: a routine moved writes the `shift`
   row, a block a `shift` keyed `b|<block id>` (see `bShift`).
   A main quest's colour is its linked QUESTS project's, else its place in the
   list: QUESTS keeps no colour on the main quest itself.
   `PL` is where he is in it. A quest or an event is handed about as the note
   itself, with its own `date` and `key`. */
const PL = { date: null, open: null, logD: null, skip: {} };
const PL_SNAP = 5;
const plSlug = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const plDraw = () => ui.plan();
/* past 3pm the night's planning is for tomorrow; before that, today */
function plDefault() { return new Date().getHours() >= 15 ? Day.shift(todayKey(), 1) : todayKey(); }
const plDate = () => PL.date || (PL.date = plDefault());
const plDay = k => { const d = new Date(k + 'T12:00:00'); return DSHORT[d.getDay()] + ' ' + d.getDate(); };
const plCol = k => ({ key: k, isToday: k === todayKey(), isPast: k < todayKey(), isFuture: k > todayKey() });
const plHM = m => hhmm(m);
const plLen = m => { m = Math.max(0, Math.round(m)); const h = Math.floor(m / 60), r = m % 60; return h ? h + 'h' + (r ? ' ' + r + 'm' : '') : r + 'm'; };
function plGo(d) { PL.date = d; PL.logD = null; PL.open = null; plDraw(); }

/* ── the main quests, with a colour each ── */
function plAims() {
  if (!g.Goals) return [];
  const projs = Object.entries(Rec.map('project') || {}).map(([k, p]) => Object.assign({ key: k }, p));
  return g.Goals.aims().slice(0, 3).map((a, i) => {
    const pr = projs.find(p => p.aim === a.key);
    const slot = (pr && pr.slot) || (i + 1);
    return Object.assign({}, a, { slot: slot, col: 'var(--data-' + slot + ')' });
  });
}
/* the open quests that serve each main quest, by pace */
function plServing(aims) {
  const out = {}; aims.forEach(a => out[a.key] = { d: [], w: [], all: [] });
  if (!g.Goals) return out;
  g.Goals.todos().forEach(x => {
    const k = g.Goals.of(x); if (!out[k]) return;
    out[k].all.push(x);
    const u = x.rep && x.rep.unit;
    if (u === 'day') out[k].d.push(x); else if (u === 'week') out[k].w.push(x);
  });
  return out;
}
/* which main quest a block belongs to: a quest fed by its tick, its ^name in
   the block's name, or one of its quests named like the block */
function plAimOfBlock(it, L, aims, serv) {
  const act = actIdOf(it, L), nm = plSlug(it.name);
  for (const a of aims) {
    const src = a.src || {};
    if (src.kind === 'tick' && src.act && (src.act === act || String(src.act).split('.')[0] === act.split('.')[0])) return a;
    if (a.tag && nm.includes(plSlug(a.tag))) return a;
    if ((serv[a.key] || { all: [] }).all.some(t => plSlug(t.text) === nm)) return a;
  }
  return null;
}

/* ── that day's events, the journal's own (1.0.48): LOG's Calendar, STATUS and
   HOME read the same rows. Written with no `src`, like any line of his own ── */
function plEvents(d) {
  if (!g.Journal) return [];
  return g.Journal.notes(d).filter(x => x.kind === 'event' && !x.cancelled);
}
const plSpan = (s, e) => fmt(s) + (e > s ? ' - ' + fmt(e % 1440) : '');
function plMoveEvent(x, at, dur) {
  const p = { at: plHM(at), dur: dur || null, notime: 0 };
  plPatchQuest(x, p, '<b>' + esc(x.text) + '</b> ' + plSpan(at, at + (dur || 0)));
}
function plDropEvent(x) {
  const J = g.Journal, was = Rec.get('note', x.date, x.key); if (!was) return;
  const pub = () => { J.publishNotes(x.date, 'block'); plDraw(); };
  Rec.del('note', x.date, x.key);
  /* its Mood reading goes with it and comes back with the undo, as in LOG */
  J.moodToDay(x.date, x.key, null);
  pub();
  ui.undo('Removed <b>' + esc(was.text || '') + '</b>', () => {
    Rec.set('note', x.date, x.key, was);
    if (was.mood != null && was.mood !== '') J.moodToDay(x.date, x.key, +was.mood, was.at, was.t);
    pub();
  });
}
/* an event's box saved: `x` the event being changed or null, `from` and `to`
   HH:MM or blank, `was` the start the box opened with. A time typed at the end
   of the name, "Dentist 3pm", wins unless the start was changed. False when
   there is no name. */
function plSaveEvent(d, x, text, from, to, was) {
  const J = g.Journal;
  text = String(text || '').trim(); if (!text) return false;
  let at = from ? hm2min(from) : null, len = 0;
  if (at != null && to) len = (hm2min(to) - at + 1440) % 1440;
  if (from === was) {
    const pz = J.readLine(text, d);
    if (pz.at && pz.text) { text = pz.text; at = hm2min(pz.at); len = pz.dur || len; }
  }
  const tm = at == null ? { at: null, dur: null, notime: 1 } : { at: plHM(at), dur: len || null, notime: 0 };
  const when = at == null ? '' : ' ' + plSpan(at, at + len);
  if (x) { plPatchQuest(x, Object.assign({ text }, tm), '<b>' + esc(text) + '</b>' + when); return true; }
  /* `cal`: LOG's Calendar shows it, as it does one written there */
  const key = J.add(d, 'event', text, Object.assign({ parsed: true, cal: 1 }, tm), 'block');
  plDraw();
  ui.undo('<b>' + esc(text) + '</b>' + when + ' on ' + plDay(d), () => { Rec.del('note', d, key); J.publishNotes(d, 'block'); plDraw(); });
  return true;
}

/* ── that day's quests ── */
function plQuests(d) {
  if (!g.Journal) return [];
  return g.Journal.notes(d).filter(x => x.kind === 'todo' && !x.cancelled && !x.movedAway);
}
const plQEnd = x => {
  if (!x.at) return null;
  const s = hm2min(x.at);
  if (x.by) { const e = hm2min(x.by); return e > s ? e : e + 1440; }
  return s + (x.dur || 0);
};

/* ── the day's routines, worked out for the date ── */
function plDayData(d) {
  const vid = routineForDate(d);
  const aims = plAims(), serv = plServing(aims);
  const out = { vid, aims, serv, rts: [], loose: [], untimed: [] };
  if (!vid || !variant(vid)) return out;
  atDate(d, () => withVariant(vid, () => {
    LANES(vid).forEach(L => {
      const sc = schedule(L.id);
      const on = sc.filter(r => !r.hidden && !r.skip && runsOn(L, r.it, d) && !skipOn(r.it, L, d));
      if (startOf(L, d) == null) {
        if (on.length) out.untimed.push({ L, blocks: on.map(r => r.it) });
      } else {
        const tim = on.filter(r => r.s != null);
        if (tim.length) {
          const s = Math.min(...tim.map(r => r.s)), e = Math.max(...tim.map(r => r.e));
          out.rts.push({ L, s, e, mins: tim.reduce((a, r) => a + (r.ongoing ? 0 : r.e - r.s), 0),
            blocks: tim.map(r => Object.assign({}, r, { aim: plAimOfBlock(r.it, L, aims, serv) })) });
        }
      }
      /* blocks in this day's routines that do not run on this weekday */
      sc.forEach(r => { if (!r.hidden && !runsOn(L, r.it, d)) out.loose.push({ L, it: r.it }); });
    });
  }));
  out.rts.sort((a, b) => a.s - b.s);
  return out;
}

/* ── one place for every change made here, with an Undo ── */
function plShift(key, payload, said) { plShiftMany([[key, payload]], said); }
/* several shift rows as one change with one Undo (1.0.40: top edges and whole routines) */
function plShiftMany(list, said) {
  const d = plDate(), was = list.map(([k]) => [k, Rec.get('shift', d, k)]);
  const put = l => l.forEach(([k, p]) => { if (p) Rec.set('shift', d, k, p); else Rec.del('shift', d, k); });
  put(list); render();
  ui.undo(said, () => { put(was); render(); });
}
function plMoveRoutine(L, start) {
  const v = plHM(start);
  plShift(L.id, S.fit === false && v === L.start ? null : { start: v }, '<b>' + esc(L.name) + '</b> starts ' + fmt(start) + ' on ' + plDay(plDate()));
}
/* a routine dragged by `dm` minutes: its own start moves by the same amount,
   so its first block lands where dropped */
function plNudgeRoutine(L, dm) {
  const d = plDate(), st = atDate(d, () => withVariant(routineForDate(d), () => startMin(L, d))) + dm;
  plMoveRoutine(L, ((st % 1440) + 1440) % 1440);
}
function plMoveBlock(it, at, on) {
  const d = plDate(), was = Rec.get('shift', d, 'b|' + it.id) || {};
  const p = Object.assign({}, was, { at: plHM(at) }); if (on) p.on = 1;
  plShift('b|' + it.id, p, '<b>' + esc(it.name) + '</b> at ' + fmt(at) + ' on ' + plDay(d));
}
/* a block's length on this date only (1.0.39): its bottom edge dragged */
function plSizeBlock(it, dur) {
  const d = plDate(), was = Rec.get('shift', d, 'b|' + it.id) || {};
  const p = Object.assign({}, was);
  if (dur === it.dur) delete p.dur; else p.dur = dur;
  plShift('b|' + it.id, Object.keys(p).length ? p : null, '<b>' + esc(it.name) + '</b> takes ' + plLen(dur) + ' on ' + plDay(d));
}
/* a block's shift row with a new length and, when given, a new start; a length back to usual drops it */
function plBlockPay(it, dur, at) {
  const p = Object.assign({}, Rec.get('shift', plDate(), 'b|' + it.id) || {});
  if (dur != null) { if (dur === it.dur) delete p.dur; else p.dur = dur; }
  if (at != null) p.at = plHM(((at % 1440) + 1440) % 1440);
  return ['b|' + it.id, Object.keys(p).length ? p : null];
}
/* a block's top edge: against the block straight above it, the line between them
   moves and both lengths change; with room above it, its start moves and its end stays */
function plTopBlock(b, prev, dm) {
  const len = (b.e - b.s) - dm, list = [];
  if (prev) {
    list.push(plBlockPay(prev.it, (prev.e - prev.s) + dm));
    list.push(plBlockPay(b.it, len, atOf(b.it, plDate()) ? b.s + dm : null));
  } else list.push(plBlockPay(b.it, len, b.s + dm));
  plShiftMany(list, '<b>' + esc(b.it.name) + '</b> ' + fmt(b.s + dm) + ' - ' + fmt(b.e) + (prev ? ', <b>' + esc(prev.it.name) + '</b> ' + plLen((prev.e - prev.s) + dm) : '') + ' on ' + plDay(plDate()));
}
/* a routine's bottom edge: every block in that piece stretches or shrinks by the same share */
function plSizeRoutine(pc, span) {
  const f = span / Math.max(1, pc.e - pc.s), d = plDate();
  const list = pc.blocks.map(b => plBlockPay(b.it, Math.max(1, Math.round((b.e - b.s) * f)), atOf(b.it, d) ? pc.s + Math.round((b.s - pc.s) * f) : null));
  plShiftMany(list, '<b>' + esc(pc.L.name) + '</b> ' + fmt(pc.s) + ' - ' + fmt(pc.s + span) + ' on ' + plDay(d));
}
function plPatchQuest(x, patch, said) {
  const J = g.Journal, was = Rec.get('note', x.date, x.key);
  if (!was) return;
  Rec.patch('note', x.date, x.key, patch);
  if (J.publishNotes) J.publishNotes(x.date, 'block');
  plDraw();
  ui.undo(said, () => { Rec.set('note', x.date, x.key, was); if (J.publishNotes) J.publishNotes(x.date, 'block'); plDraw(); });
}
function plTimeQuest(x, at) {
  const d = plDate();
  const len = x.at ? (plQEnd(x) - hm2min(x.at)) : 0;
  const patch = { at: plHM(at) };
  if (x.by && !x.done) patch.by = plHM(at + Math.max(len, 0));
  /* a quest on another day comes to this one; a repeat keeps its pace */
  if (!x.rep && x.due !== d) patch.due = d;
  plPatchQuest(x, patch, '<b>' + esc(x.text) + '</b> at ' + fmt(at) + ' in QUESTS');
}
function plSizeQuest(x, len) {
  const s = hm2min(x.at);
  plPatchQuest(x, { by: plHM((s + len) % 1440), dur: null }, '<b>' + esc(x.text) + '</b> ' + fmt(s) + ' - ' + fmt(s + len));
}
function plTopQuest(x, dm) {
  const s = hm2min(x.at), e = plQEnd(x);
  plPatchQuest(x, { at: plHM(s + dm), by: plHM(e % 1440), dur: null }, '<b>' + esc(x.text) + '</b> ' + fmt(s + dm) + ' - ' + fmt(e));
}
/* ── three for the day (1.0.46, Tom 2026-12-19) ──
   The night before, up to three tasks for the day are offered, one for each
   main quest first (shared/tasks.js, three). Pick makes it due that day and
   marks it (`pick`), and QUESTS puts the three on top of that day's list.
   Swap offers the next one; nothing is written by swapping. */
function plThree(d) {
  if (!g.Tasks || d < todayKey()) return null;
  const r = g.Tasks.three(d, PL.skip[d]);
  if (!r.picked.length && !r.offer.length) return null;
  return { head: 'Your three for ' + plDay(d) + ' · ' + r.picked.length + ' picked',
    offTip: 'Takes it off ' + plDay(d) + ' and leaves it with no date', pickTip: 'Puts it on ' + plDay(d) + ', on top of QUESTS', swapTip: 'Offers a different task',
    rows: r.picked.map(x => ({ x, on: 1, swap: 0 })).concat(r.offer.map(x => ({ x, on: 0, swap: r.more > r.offer.length ? 1 : 0 }))) };
}
const plUnpick = x => plPatchQuest(x, { pick: '', due: '', at: null, by: null }, '<b>' + esc(x.text) + '</b> is off ' + plDay(plDate()));
const plPick = x => plPatchQuest(x, g.Tasks.pickFor(x, plDate()), '<b>' + esc(x.text) + '</b> picked for ' + plDay(plDate()));
function plSwap(x) { const d = plDate(); (PL.skip[d] = PL.skip[d] || {})[x.key] = 1; plDraw(); }
function plTickQuest(x) {
  const d = plDate(), t = todayKey();
  const res = g.Journal.tick(x.date, x.key, { day: d > t ? t : d, stamp: hhmm(nowMin()), row: x, src: 'block' });
  plDraw();
  if (res && res.undo) ui.undo((res.done ? 'Done: ' : 'Not done: ') + '<b>' + esc(x.text) + '</b>', () => { res.undo(); plDraw(); });
}
function plAddQuest() {
  const d = plDate();
  ask('A quest for ' + plDay(d) + ' (a time at the end sets it, like "Call Dan 3pm")', '', t => { g.Journal.add(d, 'todo', t.trim(), { due: d, src: 'block' }, 'block'); plDraw(); });
}
/* the quest menu: a time, then QUESTS's own Move to tomorrow, Move to a day, Cancel it */
function plQuestMenu(x) {
  const items = [{ label: x.at ? 'Change the time' : 'Set a time', fn: () => ask('Time for ' + x.text + ' (like 3pm or 15:30)', x.at ? fmt(hm2min(x.at)) : '', v => {
    const pz = g.Journal.parseLine ? g.Journal.parseLine('x ' + v.trim(), plDate()) : null;
    if (!pz || !pz.at) return toast('Not a time: ' + esc(v));
    plTimeQuest(x, hm2min(pz.at));
  }) }];
  if (x.at) items.push({ label: 'Clear the time', fn: () => plPatchQuest(x, { at: null, by: null, dur: null }, '<b>' + esc(x.text) + '</b> has no time') });
  return items.concat(ui.noteItems(x));
}
/* a block in the pop-out: right-click, its tick, and a new one */
function plBlockMenu(D, L, it, d) {
  const col = plCol(d);
  return [{ head: it.name },
    ...(col.isFuture ? [] : [{ label: 'Not needed ' + (col.isToday ? 'today' : dateLabel(d)), k: '–', fn: () => withVariant(D.vid, () => setSkippedOn(it, col, L)) }]),
    ...withVariant(D.vid, () => atDate(d, () => holdItems(L, it)))];
}
const plTickBlock = (D, L, it, d) => withVariant(D.vid, () => setDoneOn(it, plCol(d), scheduledFor(d), L));
function plNewBlock(D, L) {
  ask('Name of the new block in ' + L.name, 'New block', n => withVariant(D.vid, () => addItem(L.id, { name: n.trim(), dur: 15, color: PAL[0], energy: 2 })));
}

/* ── the panes: how the columns and the stacked panes share the room ── */
const PL_SPLIT0 = { c: [1.15, 1, .85], m: 0, r: 0 };
function plSplit() { const v = Rec.setting('block', 'planSplit'); return Object.assign({}, PL_SPLIT0, v || {}); }

/* a quest's colour: its main quest's, else its QUESTS project's, else none */
function plQCol(x, aimCol, projs) {
  const k = g.Goals ? g.Goals.of(x) : '';
  if (aimCol[k]) return aimCol[k];
  const p = x.proj && projs[x.proj];
  return p && p.slot ? 'var(--data-' + p.slot + ')' : '';
}
/* a routine's colour: the one he picked, else the colour most of its blocks wear */
const laneCol = (L, blocks) => L.color || plLaneCol(blocks);
function plLaneCol(blocks) {
  const n = {}; blocks.forEach(b => { const c = (b.it || b).color; if (c) n[c] = (n[c] || 0) + 1; });
  return Object.keys(n).sort((a, b) => n[b] - n[a])[0] || 'var(--text-muted)';
}
/* columns for things that overlap in time: columns per group of things that
   overlap, so one clash never halves the whole day. Inside a group the most
   important goes left (rank: lower is first, QUESTS's P1 is 1), then the
   earliest; something that overlaps nothing keeps the whole width */
function plPack(items, rank) {
  rank = rank || (() => 0);
  const place = group => {
    const cols = [];
    group.slice().sort((a, b) => (rank(a) - rank(b)) || (a.s - b.s)).forEach(it => {
      let c = cols.findIndex(col => col.every(o => o.e <= it.s || o.s >= it.e));
      if (c < 0) { c = cols.length; cols.push([]); }
      cols[c].push(it); it.col = c;
    });
    group.forEach(it => it.ncol = Math.max(1, cols.length));
  };
  let group = [], gEnd = -1;
  items.sort((a, b) => a.s - b.s).forEach(it => {
    if (it.s >= gEnd && group.length) { place(group); group = []; gEnd = -1; }
    group.push(it); gEnd = Math.max(gEnd, it.e);
  });
  if (group.length) place(group);
  return items;
}
const plPri = x => +(x && x.pri) || 4;
/* where a quest came from, named the way QUESTS names it (quest/index.html SRC_NAME) */
const PL_SRC = { quest: 'QUESTS', status: 'STATUS', block: 'BLOCK', arc: 'ARC', wealth: 'WEALTH', brief: 'BRIEF', todoist: 'TODOIST', goals: 'MAIN QUESTS', woop: 'QUESTS', loadout: 'TOOLS', kitchen: 'KITCHEN' };
const plSrc = x => { const s = x.src || (('pri' in x && 'proj' in x && 'rep' in x) ? 'quest' : 'status'); return PL_SRC[s] || String(s).toUpperCase(); };

/** everything PLAN shows for a date but where it sits on the calendar */
function planSay(d) {
  const J = g.Journal, D = plDayData(d), qs = plQuests(d), evs = plEvents(d), projs = Rec.map('project') || {}, today = todayKey();
  const aimCol = {}; D.aims.forEach(a => aimCol[a.key] = a.col);
  const qCol = x => plQCol(x, aimCol, projs), aimOf = x => (g.Goals ? g.Goals.of(x) : '') || '';
  const sorted = qs.slice().sort((a, b) => (a.done - b.done) || (a.at || '99').localeCompare(b.at || '99'));
  const row = x => ({ x, col: qCol(x), time: x.at ? fmt(hm2min(x.at)) + (plQEnd(x) > hm2min(x.at) ? ' - ' + fmt(plQEnd(x)) : '') : '' });
  /* hours planned: block minutes, timed quests and events; open is what is left of wake to lights out */
  const wake = D.rts.length ? D.rts[0].s : 360, out = D.rts.length ? Math.max(...D.rts.map(r => r.e)) : 1380;
  const planned = D.rts.reduce((a, r) => a + r.mins, 0) + qs.filter(x => x.at && !x.done).reduce((a, x) => a + Math.max(0, plQEnd(x) - hm2min(x.at)), 0)
    + evs.filter(x => x.at).reduce((a, x) => a + (x.dur || 0), 0);
  const aims = D.aims.map(a => {
    const dq = D.serv[a.key].d, placed = x => !!x.at || D.rts.some(r => r.blocks.some(b => plSlug(b.it.name) === plSlug(x.text)));
    const miss = dq.filter(x => !placed(x));
    return { text: a.text, col: a.col, ok: dq.length && !miss.length ? 1 : 0,
      why: (!dq.length ? 'No daily quests yet.' : miss.length ? 'Not on the day: ' + miss.map(x => x.text).join(', ') + '.' : 'Daily quests all on the day.')
        + ' A tick needs every daily quest on the day and the weekly quests planned in the weekly session, which is not built yet.',
      rows: sorted.filter(x => aimOf(x) === a.key).map(row) };
  });
  const rest = sorted.filter(x => !aimCol[aimOf(x)]).map(row);
  const log = plLogSay(PL.logD || Day.shift(d, -1), D, qCol);
  return { D, qs, evs, qCol, day: plDay(d), rel: d === today ? 'Today' : d === Day.shift(today, 1) ? 'Tomorrow' : d === Day.shift(today, -1) ? 'Yesterday' : '',
    name: (variant(D.vid) || {}).name || 'No day set', addTip: 'Add an event to ' + plDay(d) + '. A press on a blank hour does the same, and a drag sets its length.',
    allDay: evs.filter(x => !x.at), sum: plLen(planned) + ' planned · ' + plLen(Math.max(0, (out - wake) - planned)) + ' open',
    aims, noAims: 'No main quests. Set them in QUESTS.', noRows: 'No quests on ' + plDay(d) + '.',
    untimed: D.untimed.map(u => ({ L: u.L, name: u.L.name, how: u.blocks.length + ' blocks · ' + plLen(u.blocks.reduce((a, b) => a + b.dur, 0)), col: laneCol(u.L, u.blocks),
      tip: u.L.name + ' has no start time. Drop it on the day to start it there on ' + plDay(d) + '.' })),
    loose: D.loose.map(({ L, it }) => { const a = plAimOfBlock(it, L, D.aims, D.serv);
      return { L, it, name: it.name, how: daysShort(effDays(L, it)) + ' · ' + plLen(it.dur), col: a ? a.col : (it.color || 'var(--text-muted)'),
        tip: L.name + ', not on ' + DSHORT[Day.dow(d)] + 'days. Drop it on the day to run it this date only.' }; }),
    noTime: qs.filter(x => !x.at && !x.done).map(row), allOn: 'Everything is on the day.',
    three: plThree(d), hint: 'Tick to finish. Drag onto the day to set its time. Its time opens Move and Cancel.',
    rest, noRest: qs.length ? 'Every quest on ' + plDay(d) + ' is under a main quest.' : 'No quests on ' + plDay(d) + '.', log };
}
/* the log pane: the day's summary and its bullets, each with its time: typed,
   else when it was ticked, else when it was written (muted) */
function plLogSay(ld, D, qCol) {
  const J = g.Journal, note = (Rec.get('day', ld, '') || {}).note, e = (S.log || {})[ld];
  const line = Day.line && note ? note : e && e.t ? (e.d || []).length + ' of ' + e.t.length + ' blocks done.' : Day.line ? 'No summary written.' : '';
  const blockAim = {}; D.rts.forEach(r => r.blocks.forEach(b => { if (b.aim) blockAim[plSlug(b.it.name)] = b.aim.col; }));
  const lines = J ? J.notes(ld).filter(x => !x.movedAway && !(x.kind === 'todo' && !x.done)) : [];
  const sk = x => J.sortClock ? J.sortClock(x) : +(String(x.at || '9999').replace(':', ''));
  lines.sort((a, b) => sk(a) - sk(b));
  const MKS = { todo: '×', entry: '–', event: '○', idea: '!' };
  return { d: ld, day: 'Log · ' + plDay(ld), line, none: 'No bullets on ' + plDay(ld) + '.', rows: lines.map(x => {
    const tt = J.timeText ? J.timeText(x) : { s: x.at ? fmt(hm2min(x.at)) : '' };
    return { mark: MKS[x.kind] || '–', text: x.text, time: tt.s || '', wrote: tt.wrote ? 1 : 0, col: qCol(x) || blockAim[plSlug(x.text)] || '' };
  }) };
}

/** what sits on the day's hours and in which column: Google's events with his
    own beside them, the timed quests, the routines in pieces. `google` is that
    day's [{t, s, e, cal}], `dr` an event being written ({at, len, text}). */
function planCal(D, qs, evs, google, dr) {
  const hasEv = google.length > 0;
  const mine = evs.filter(x => x.at).map(x => { const s = hm2min(x.at); return { ev: x, s, e: Math.max(s + (x.dur || 0), s + 20) }; });
  if (dr) mine.push({ ev: { text: dr.text || 'New event', dur: dr.len }, draft: 1, s: dr.at, e: Math.max(dr.at + dr.len, dr.at + 20) });
  /* his own events share the lane of Google's words when there are any, else the quests' */
  const events = plPack(google.map(e => Object.assign({}, e)).concat(hasEv ? mine : []));
  const quests = plPack(qs.filter(x => x.at).map(x => { const s = hm2min(x.at); return { x, s, e: Math.max(plQEnd(x), s + 20) }; }).concat(hasEv ? [] : mine), q => plPri(q.x || q.ev));
  /* a routine is split where a block sits more than half an hour from the one
     before (a block moved away), and each piece is a cluster of its own */
  const pieces = [];
  D.rts.forEach(r => {
    let cur = null;
    r.blocks.filter(b => !b.ongoing).sort((a, b) => a.s - b.s).forEach(b => {
      if (!cur || b.s - cur.e > 30) { cur = { r, L: r.L, s: b.s, e: b.e, mins: 0, blocks: [] }; pieces.push(cur); }
      cur.blocks.push(b); cur.e = Math.max(cur.e, b.e); cur.mins += b.e - b.s;
    });
  });
  /* a routine's priority is its most important block's (P1 to P3, none last) */
  plPack(pieces, pc => Math.min(4, ...pc.blocks.map(b => plPri(b.it)))).forEach((pc, i) => {
    pc.first = pieces.findIndex(x => x.L === pc.L) === i; pc.color = laneCol(pc.L, pc.r.blocks);
  });
  return { hasEv, events, quests, pieces };
}
/* how far a block's top edge may go. `prev` is the block straight above it, if
   nothing sits between them: the edge is then the line they share. A short
   block on either side of the line moves it a minute at a time. */
function plTopWay(pc, bi) {
  const b = pc.blocks[bi], len = b.e - b.s, pv = bi ? pc.blocks[bi - 1] : null;
  const prev = pv && b.s - pv.e >= 0 && b.s - pv.e <= Math.max(S.gap || 0, 0) ? pv : null;
  const step = Math.min(len, prev ? prev.e - prev.s : 99) < 15 ? 1 : PL_SNAP;
  return { prev, step, lo: prev ? step - (prev.e - prev.s) : -120, hi: len - step };
}
/** one routine's blocks, for the pop-out beside it */
function planPop(r, d, D) {
  const col = plCol(d);
  return { head: fmt(r.s) + ' - ' + fmt(r.e) + ' · ' + plLen(r.mins), fut: col.isFuture ? 1 : 0, rows: r.blocks.map(b => {
    const it = b.it, bs = bShift(it, d) || {};
    return { b, it, done: withVariant(D.vid, () => isDoneOn(it, col, r.L)) ? 1 : 0, at: fmt(b.s), len: plLen(b.e - b.s),
      flags: [it.pri ? 'P' + it.pri : '', atOf(it, d) ? 'at ' + fmt(hm2min(atOf(it, d))) : '', bs.at || bs.on || bs.dur ? 'this date' : '', it.ongoing ? 'alongside' : ''].filter(Boolean).join(' · ') };
  }) };
}

/* ══════════════════════════════════════════════════════════════════════════
   FLOW: what the tab says and does. The rules of a flow are shared/flow.js;
   this is the drawing of one worked out, and every press on it. Whoever draws
   measures the boxes and hands their height to `flLines`.
   ══════════════════════════════════════════════════════════════════════════ */
const FV = { fid: null, mode: null, sel: null, connect: null, loaded: false };
/* his 2020 chart's proportions: a box twice as wide as tall, a row gap half a
   box tall, a column gap a third of a box wide */
const FB = { w: 144, grid: 12, col: 192, row: 108, pad: 48 };
const flKind = k => (g.Flow && g.Flow.KINDS[k]) || { label: '', token: '--line2' };
const flGap = m => m == null ? '' : m === 0 ? 'Immediately' : m < 60 ? m + ' min' : Math.floor(m / 60) + ' hr' + (m % 60 ? ' ' + m % 60 + ' min' : '');
const flAt = at => { if (!at) return ''; const p = at.split(':'), h = +p[0]; return (h % 12 || 12) + ':' + p[1] + (h < 12 ? 'am' : 'pm'); };
function flRemember() { Rec.setting('block', 'flowOpen', { fid: FV.fid, mode: FV.mode }); }
const flDraw = () => ui.flow();
function flSel(type, id) { FV.sel = type ? { type: type, id: id } : null; FV.connect = null; flDraw(); }
function flOpen(fid, mode) { FV.fid = fid; if (mode) FV.mode = mode; FV.sel = null; FV.connect = null; flRemember(); flDraw(); }
function flMode(v) { FV.mode = v; FV.sel = null; FV.connect = null; flRemember(); flDraw(); }

/* ── an arrow's route: straight lines, right-angle turns ──
   Below in the same column: straight down. The next row along: down,
   across, down. Anywhere else beside it: out the side, along the gap between
   the columns, in the side, each arrow into the same box on its own lane.
   Far above, or stacked in the same column: round the right of everything,
   as his "Some down time" loop does. */
function flRoute(s, t, o) {
  const G = FB.grid, sc = s.x + s.w / 2, tc = t.x + t.w / 2, sm = s.y + s.h / 2, tm = t.y + t.h / 2;
  const below = t.y >= s.y + s.h + G, above = t.y + t.h <= s.y - G;
  const rightOf = t.x >= s.x + s.w, leftOf = t.x + t.w <= s.x;
  const x1 = rightOf ? s.x + s.w : s.x, x2 = rightOf ? t.x : t.x + t.w;
  /* each line down one gap between columns gets a lane of its own */
  const gapKey = Math.round(x2) + (rightOf ? 'l' : 'r');
  const lane = () => o.fan ? 0 : (o.into[gapKey] || 0) * G;   /* a fan shares one line, as his down time does */
  const C = [];
  if (!below && !above && (rightOf || leftOf)) {
    if (Math.abs(sm - tm) < 2) C.push({ pts: [[x1, sm], [x2, tm]], lab: [(x1 + x2) / 2, sm], side: false });
    else { const mx = (x1 + x2) / 2; C.push({ pts: [[x1, sm], [mx, sm], [mx, tm], [x2, tm]], lab: [mx, (sm + tm) / 2], side: true }); }
  }
  if (below && Math.abs(sc - tc) < 2) C.push({ pts: [[sc, s.y + s.h], [tc, t.y]], lab: [sc, (s.y + s.h + t.y) / 2], side: true });
  if (below && !o.fan) { const gy = Math.max(s.y + s.h + G / 2, t.y - Math.max(G, (FB.row - t.h) / 2));
    C.push({ pts: [[sc, s.y + s.h], [sc, gy], [tc, gy], [tc, t.y]], lab: [(sc + tc) / 2, gy], side: false }); }
  if ((below || above) && (rightOf || leftOf)) {
    const bx = rightOf ? x2 - G * 2 - lane() : x2 + G * 2 + lane();
    const long = !o.share && Math.abs(bx - x1) >= FB.col;
    C.push({ pts: [[x1, sm], [bx, sm], [bx, tm], [x2, tm]], lab: long ? [(x1 + bx) / 2, sm] : [bx, (sm + tm) / 2], side: !long });
    if (above) { const gy = t.y - G * 2;
      C.push({ pts: [[sc, s.y], [sc, gy], [bx, gy], [bx, tm], [x2, tm]], lab: [(sc + bx) / 2, gy], side: false }); }
  }
  const rx = o.right + G * 3 + o.loops * G;
  const by = s.y + s.h + G * 2;
  const round = { pts: [[sc, s.y + s.h], [sc, by], [rx, by], [rx, tm], [t.x + t.w, tm]], lab: [rx, (by + tm) / 2], side: true, loop: true };
  if (above && !rightOf && s.y - t.y > FB.row * 3) C.unshift(round); else C.push(round);
  /* the first route that crosses no other box */
  const hits = pts => pts.slice(1).some((p, i) => { const q = pts[i];
    const ax = Math.min(p[0], q[0]), bx2 = Math.max(p[0], q[0]), ay = Math.min(p[1], q[1]), by = Math.max(p[1], q[1]);
    return o.boxes.some(r => !(r.x === s.x && r.y === s.y) && !(r.x === t.x && r.y === t.y) && ax < r.x + r.w - 1 && bx2 > r.x + 1 && ay < r.y + r.h - 1 && by > r.y + 1); });
  const R = C.find(c => !hits(c.pts)) || C[0];
  if (R.pts.length > 2 && !R.loop && !o.fan) o.into[gapKey] = (o.into[gapKey] || 0) + 1;
  return R;
}

/** the flow that is open, its boxes and what each says, and the side panel.
    `{missing}` when shared/flow.js is not there, `{none}` with no flow made. */
function flSay() {
  const Flow = g.Flow;
  if (!Flow) return { missing: 1 };
  if (!FV.loaded) { const o = Rec.setting('block', 'flowOpen') || {}; FV.fid = o.fid || null; FV.mode = o.mode || null; FV.loaded = true; }
  const flows = Flow.list();
  if (!flows.some(f => f.id === FV.fid)) { FV.fid = flows[0] ? flows[0].id : null; FV.sel = null; }
  if (!FV.fid) return { none: 1 };
  const f = Flow.get(FV.fid), bs = Flow.boxes(f.id), as = Flow.arrows(f.id);
  if (!FV.mode) FV.mode = bs.length > 1 ? 'today' : 'plan';
  if (FV.sel && !(FV.sel.type === 'box' ? bs.some(b => b.id === FV.sel.id) : as.some(a => a.id === FV.sel.id))) FV.sel = null;
  const plan = FV.mode === 'plan', st = f.start && bs.find(b => b.id === f.start);
  /* what today looks like on the canvas */
  const h = Flow.here(f.id) || {}, steps = h.walk ? h.walk.steps : [];
  const walked = {}, took = {};
  steps.forEach(s => { walked[s.box] = s.t; if (s.arrow) took[s.arrow] = 1; });
  const ways = {}; (h.ways || []).forEach(w => { ways[w.b] = w; });
  const ahead = plan ? {} : Flow.times(f.id), counts = plan ? {} : Flow.counts(f.id, 14);
  const nowb = {}; Flow.noWayBack(f.id).forEach(id => { nowb[id] = 1; });
  const m = { f, bs, as, plan, h, took, counts, name: f.name, start: st ? 'Starts from ' + st.name + '.' : 'No start box yet.',
    connect: FV.connect ? 'Click the box it leads to. Esc stops.' : '',
    kinds: ['g', 'r', 't', 'd'].map(k => ({ id: k, label: flKind(k).label, token: flKind(k).token })) };
  m.boxes = bs.map(b => {
    const sub = [];
    if (!plan && walked[b.id] != null) sub.push({ s: Flow.clock(walked[b.id]), c: 'on' });
    else if (!plan && ahead[b.id] != null) sub.push({ s: Flow.clock(ahead[b.id]) + ', planned', c: '' });
    else if (b.at) sub.push({ s: flAt(b.at), c: '' });
    if (f.start === b.id) sub.push({ s: 'Start', c: 'flag' });
    if (b.floor) sub.push({ s: 'Floor', c: 'flag' });
    if (nowb[b.id]) sub.push({ s: 'No way back', c: 'warn' });
    return { id: b.id, name: b.name, kind: b.kind, token: flKind(b.kind).token, x: b.x || 0, y: b.y || 0, sub, walked: walked[b.id] != null ? 1 : 0,
      now: !plan && h.box && h.box.id === b.id ? 1 : 0, way: !plan && ways[b.id] ? 1 : 0, sel: FV.sel && FV.sel.type === 'box' && FV.sel.id === b.id ? 1 : 0,
      tip: ': ' + flKind(b.kind).label.toLowerCase() + (plan ? '. Drag to move, click to change.' : ways[b.id] ? '. Click to go here.' : '.') };
  });
  m.side = plan ? flPlanSay(f, bs, as) : flTodaySay(f, h, bs, as, counts);
  return m;
}
/** The arrows of a drawing, once its boxes have their real height: `tall`, or
    a list of them in the order of `m.boxes`. Each line's corners, the words on
    it and where, and what he keeps typing off the flow, offered beside it. */
function flLines(m, tall) {
  const Flow = g.Flow, { f, bs, as, plan, h, took, counts } = m, at = {};
  bs.forEach((b, i) => { at[b.id] = { x: b.x || 0, y: b.y || 0, w: FB.w, h: Array.isArray(tall) ? tall[i] : tall }; });
  const rects = bs.map(b => at[b.id]), out = { lines: [], chips: [], offers: [] };
  let W = 0, H = 0, loops = 0;
  rects.forEach(r => { W = Math.max(W, r.x + r.w); H = Math.max(H, r.y + r.h); });
  const right = W, into = {};
  as.forEach(a => {
    const s = at[a.a], t = at[a.b];
    if (!s || !t) return;
    /* two lines leaving one box the same way would put their words in one spot */
    const share = as.filter(x => x.a === a.a && x.id !== a.id && at[x.b] && Math.sign(at[x.b].x - s.x) === Math.sign(t.x - s.x) && at[x.b].y !== s.y).length > 0;
    const R = flRoute(s, t, { fan: as.filter(x => x.a === a.a).length >= 3, right: right, loops: loops, into: into, boxes: rects, share: share });
    if (R.loop) { loops++; W = Math.max(W, R.pts[1][0]); }
    const sel = FV.sel && FV.sel.type === 'arrow' && FV.sel.id === a.id ? 1 : 0, gold = (!plan && took[a.id]) || (plan && sel) ? 1 : 0;
    out.lines.push({ id: a.id, pts: R.pts, gold, dash: a.dash ? 1 : 0 });
    const words = a.label || '', gap = a.gap != null ? flGap(a.gap) : '', c = counts[a.id], n = c && c.of ? c.n + ' of ' + c.of : '';
    if (!words && !gap && !a.sleep && !n) return;
    const A = bs.find(x => x.id === a.a).name, B = bs.find(x => x.id === a.b).name;
    out.chips.push({ id: a.id, x: R.lab[0], y: R.lab[1], side: R.side ? 1 : 0, gold, sel, words, gap, sleep: a.sleep ? (a.sleep === 'short' ? 'short sleep' : 'enough sleep') : '', n,
      says: A + ' to ' + B, tip: A + ' to ' + B + (n ? '. Taken ' + c.n + ' of the ' + c.of + ' times you left ' + A + ', last 14 days.' : ''),
      go: plan || (h.box && h.box.id === a.a) ? 1 : 0 });
  });
  /* words he typed off the flow three times or more in 30 days, offered as
     dashed boxes to the right of the chart (Tom, 2026-11-19, B1 and D):
     Add makes the box after the block he most often left for it */
  const used = [], ox = W + FB.pad;
  Flow.offers(f.id, 30, 3).slice(0, 6).forEach(o => {
    const fb = o.from && bs.find(b => b.id === o.from);
    let y = fb ? (fb.y || 0) : FB.pad;
    while (used.some(u => Math.abs(u - y) < FB.w)) y += FB.w;
    used.push(y);
    out.offers.push({ o, x: ox, y, w: FB.w * 1.5, text: o.text, why: 'Typed ' + o.n + ' times off the flow' + (fb ? ', after ' + fb.name : ''),
      addTip: fb ? 'Adds it as a box after ' + fb.name + ', with an arrow from it.' : 'Adds it as a box.', noTip: 'Stops offering it for this flow.' });
    W = Math.max(W, ox + FB.w * 1.5);
  });
  out.w = W; out.h = H; out.pad = FB.pad * 2;
  return out;
}

/* ── the side panel ── */
function flPlanSay(f, bs, as) {
  const Flow = g.Flow, sel = FV.sel;
  if (sel && sel.type === 'box') {
    const b = bs.find(x => x.id === sel.id), names = new Set();
    (S.lib || []).forEach(x => names.add(x.name)); S.variants.forEach(v => Object.keys(v.items).forEach(l => v.items[l].forEach(it => names.add(it.name))));
    return { v: 'box', id: b.id, name: b.name, kind: b.kind, at: b.at || '', floor: b.floor ? 1 : 0, start: f.start === b.id ? 1 : 0, names: [...names].sort(),
      nameSay: 'A green box with a block\'s name ticks that block when you reach it.', atSay: 'Used when no arrow\'s gap times this box.',
      floorSay: 'The floor is the smallest day that still counts. Reach every floor box and BLOCK\'s streak keeps going.' };
  }
  if (sel && sel.type === 'arrow') {
    const a = as.find(x => x.id === sel.id), A = bs.find(b => b.id === a.a), B = bs.find(b => b.id === a.b);
    return { v: 'arrow', id: a.id, says: (A ? A.name : '') + ' to ' + (B ? B.name : ''), label: a.label || '', gap: a.gap == null ? null : a.gap, sleep: a.sleep || '', dash: a.dash ? 1 : 0,
      gaps: [['Immediately', 0], ['15 min', 15], ['1 hr', 60], ['None', null]].map(([s, v]) => ({ s, v, on: a.gap === v ? 1 : 0 })),
      sleeps: [['No', ''], ['Short sleep', 'short'], ['Enough sleep', 'enough']].map(([s, v]) => ({ s, v, on: (a.sleep || '') === v ? 1 : 0 })),
      gapSay: 'A gap times the next box from the moment you reach this one.' };
  }
  const nw = Flow.noWayBack(f.id);
  return { v: 'plan', say: 'Drag a box to move it. Click a box or an arrow to change it. Right-click either for its menu.',
    noBack: nw.length ? nw.map(id => (bs.find(b => b.id === id) || {}).name).join(', ') + ' never leads back to a green box.' : '',
    short: f.short || 6, shortSay: 'Last night\'s sleep in STATUS picks the arrow marked short sleep or enough sleep for you.', entries: Flow.entries() ? 1 : 0 };
}
function flTodaySay(f, h, bs, as, counts) {
  const Flow = g.Flow, box = id => bs.find(b => b.id === id), tok = b => flKind(b.kind).token, steps = h.walk ? h.walk.steps : [], o = { v: 'today', steps: [], ways: [] };
  if (steps.length) {
    o.head = h.walk.date === todayKey() ? 'Today so far' : 'Since ' + rhDate(h.walk.date);
    steps.forEach(st => {
      const b = box(st.box), a = st.arrow && as.find(x => x.id === st.arrow);
      if (!b && st.free != null) o.steps.push({ t: Flow.clock(st.t), s: st.free + ', off the flow', off: 1 });
      else if (b) o.steps.push({ t: Flow.clock(st.t), s: b.name, token: tok(b), via: a && a.label || '' });
    });
  }
  if (!h.box) {
    o.at = h.walk && h.walk.over ? 'Reached the end' : 'Not started';
    if (h.start) o.go = { box: h.start.id, s: 'Start at ' + h.start.name, token: tok(h.start) };
    o.say = 'Or click the box you are at.';
  } else {
    o.at = 'You are at'; o.name = h.box.name;
    const sug = Flow.suggest(f.id);
    o.ways = h.ways.map(w => {
      const c = counts[w.id], on = sug && sug.arrow.id === w.id;
      return { id: w.id, box: w.b, s: w.to.name, token: tok(w.to), lab: w.label || (w.gap != null ? flGap(w.gap) : ''), sug: on ? 'Slept ' + Flow.hours(sug.hours) : '',
        n: c && c.of ? c.n + ' of ' + c.of : '', tip: on ? 'Last night\'s sleep in STATUS points here. Pick it or another.' : '' };
    });
    if (!h.ways.length) o.say = 'No way out of this box yet. Add one in Plan.';
  }
  const ahead = Flow.times(f.id);
  o.next = Object.keys(ahead).map(id => [box(id), ahead[id]]).filter(x => x[0]).sort((a, b) => a[1] - b[1]).slice(0, 6).map(([b, t]) => ({ t: Flow.clock(t), s: b.name, token: tok(b) }));
  const fl = Flow.floor(f.id);
  if (fl.length) {
    const t = todayKey(), got = {};
    [t, shiftDate(t, -1)].forEach(d => Flow.walk(f.id, d).forEach(st => { if (Day.of(st.t) === t) got[st.box] = 1; }));
    const n = fl.filter(id => got[id]).length;
    o.floor = n === fl.length ? 'Reached today. The streak keeps going.' : n + ' of ' + fl.length + ' reached today: ' + fl.map(id => (box(id) || {}).name).join(', ') + '.';
  }
  const letter = d => { try { const x = g.Grade && g.Grade.day(d); return x && x.letter ? ' ' + x.letter : ''; } catch (e) { return ''; } };
  o.back = Flow.lookBack(f.id, 30).filter(x => x.ways.some(w => w.days.length)).map(x => ({ from: x.box.name, ways: x.ways.filter(w => w.days.length).map(w => ({
    s: w.to ? w.to.name : '', lab: w.arrow.label || '', n: w.days.length + (w.days.length === 1 ? ' day' : ' days'), days: w.days.slice(-8).map(d => rhDate(d) + letter(d)) })) }));
  return o;
}

/* ── making and choosing one ── */
function flMake(what) { flOpen(g.Flow.sample(what), 'plan'); }
function flNew() {
  ui.ask('Name the flow', 'Low day', name => {
    if (name == null) return;
    FV.fid = g.Flow.make(name); FV.mode = 'plan'; FV.sel = null; FV.connect = null;
    const b = g.Flow.addBox(FV.fid, { name: 'Wake up', kind: 't', x: FB.pad, y: FB.pad });
    flRemember(); FV.sel = { type: 'box', id: b }; flDraw();
  });
}
function flMenu() {
  const f = g.Flow.get(FV.fid);
  return g.Flow.list().map(o => ({ label: o.name, check: o.id === FV.fid, fn: () => flOpen(o.id) })).concat({ sep: 1 },
    { label: 'New flow', fn: flNew },
    { label: 'Add the sample day', fn: () => flMake('day') },
    { label: 'Add your 2020 chart', fn: () => flMake('2020') },
    { label: 'Rename this flow', fn: () => ui.ask('Rename the flow', f.name, n => { if (n && n.trim()) g.Flow.patchFlow(f.id, { name: n.trim() }); flDraw(); }) },
    { label: 'Delete this flow', fn: () => flDelFlow(f) });
}
function flDelFlow(f) {
  const Flow = g.Flow, rows = [['flow', f.id, Rec.get('flow', null, f.id)]]
    .concat(Flow.boxes(f.id).map(b => ['fbox', f.id + '|' + b.id, Rec.get('fbox', null, f.id + '|' + b.id)]))
    .concat(Flow.arrows(f.id).map(a => ['farrow', f.id + '|' + a.id, Rec.get('farrow', null, f.id + '|' + a.id)]));
  Flow.delFlow(f.id); FV.sel = null; flDraw();
  ui.undo('Deleted ' + esc(f.name), () => { rows.forEach(r => Rec.set(r[0], null, r[1], r[2])); FV.fid = f.id; flDraw(); });
}

/* ── plan: moving, picking, joining, changing ── */
function flDrop(id, x, y) { const snap = v => Math.max(0, Math.round(v / FB.grid) * FB.grid); g.Flow.patchBox(FV.fid, id, { x: snap(x), y: snap(y) }); flDraw(); }
function flTap(id) {
  if (FV.connect && FV.connect !== id) {
    const a = g.Flow.addArrow(FV.fid, FV.connect, id);
    FV.connect = null; FV.sel = a ? { type: 'arrow', id: a } : null; flDraw();
    return;
  }
  flSel('box', id);
}
function flConnect(id) { FV.sel = { type: 'box', id }; FV.connect = id; flDraw(); }
function flSetBox(id, ch) { g.Flow.patchBox(FV.fid, id, ch); flDraw(); }
function flSetArrow(id, ch) { g.Flow.patchArrow(FV.fid, id, ch); flDraw(); }
function flName(id, v) { const b = g.Flow.box(FV.fid, id); v = String(v).trim(); if (b && v && v !== b.name) g.Flow.patchBox(FV.fid, id, { name: v }); flDraw(); }
function flGapSet(id, v) { v = String(v).trim(); flSetArrow(id, { gap: v === '' ? null : Math.max(0, Math.round(+v) || 0) }); }
function flShort(v) { v = parseFloat(v); if (v > 0 && v < 24) g.Flow.patchFlow(FV.fid, { short: v }); flDraw(); }
function flStart(id) { g.Flow.patchFlow(FV.fid, { start: id }); flDraw(); }
function flAddBox() {
  const bs = g.Flow.boxes(FV.fid), y = bs.length ? Math.max(...bs.map(b => (b.y || 0))) + FB.row : FB.pad;
  const x = bs.length ? (bs.slice().sort((a, b) => (b.y || 0) - (a.y || 0))[0].x || 0) : FB.pad;
  FV.sel = { type: 'box', id: g.Flow.addBox(FV.fid, { name: 'New box', kind: 'g', x: x, y: y }) }; FV.connect = null; flDraw(); ui.flowNaming();
}
function flDelBox(id) {
  const Flow = g.Flow, fid = FV.fid, b = Flow.box(fid, id); if (!b) return;
  const was = Rec.get('fbox', null, fid + '|' + id), start = Flow.get(fid).start;
  const arr = Flow.arrows(fid).filter(a => a.a === id || a.b === id).map(a => [fid + '|' + a.id, Rec.get('farrow', null, fid + '|' + a.id)]);
  Flow.delBox(fid, id); FV.sel = null; flDraw();
  ui.undo('Deleted ' + esc(b.name), () => {
    Rec.set('fbox', null, fid + '|' + id, was); arr.forEach(r => Rec.set('farrow', null, r[0], r[1]));
    if (start === id) Flow.patchFlow(fid, { start: id });
    flDraw();
  });
}
function flDelArrow(id) {
  const fid = FV.fid, was = Rec.get('farrow', null, fid + '|' + id); if (!was) return;
  g.Flow.delArrow(fid, id); FV.sel = null; flDraw();
  ui.undo('Deleted the arrow', () => { Rec.set('farrow', null, fid + '|' + id, was); flDraw(); });
}
/** Delete pressed on what is picked, and Escape */
function flDelSel() { if (FV.sel) (FV.sel.type === 'box' ? flDelBox : flDelArrow)(FV.sel.id); }
function flEsc() { if (!FV.connect && !FV.sel) return false; FV.connect = null; FV.sel = null; flDraw(); return true; }
function flBoxMenu(id) {
  const b = g.Flow.box(FV.fid, id);
  return FV.mode === 'plan' ? [
    { label: 'Change it', fn: () => flSel('box', id) },
    { label: 'Arrow to another box', fn: () => flConnect(id) },
    { label: 'Start here', check: g.Flow.get(FV.fid).start === id, fn: () => flStart(id) },
    { label: 'Part of the floor', check: !!b.floor, fn: () => flSetBox(id, { floor: b.floor ? 0 : 1 }) },
    { sep: 1 },
    { label: 'Delete', fn: () => flDelBox(id) },
  ] : [{ label: 'I am here now', fn: () => flReach(id, null) }];
}
const flArrowMenu = id => [{ label: 'Change it', fn: () => flSel('arrow', id) }, { label: 'Delete', fn: () => flDelArrow(id) }];
function flTake(o) {
  const fid = FV.fid, id = g.Flow.takeOffer(fid, o);
  FV.mode = 'plan'; FV.sel = { type: 'box', id: id }; flRemember(); flDraw();
  ui.undo('Added ' + esc(o.text), () => { g.Flow.delBox(fid, id); FV.sel = null; flDraw(); });
}
function flDismiss(o) {
  const was = Rec.setting('block', 'flowNo') || {}; g.Flow.dropOffer(FV.fid, o.key); flDraw();
  ui.undo('No longer offering ' + esc(o.text), () => { Rec.setting('block', 'flowNo', was); flDraw(); });
}

/* ── today: following it ── */
function flReach(id, arrow) {
  const b = g.Flow.box(FV.fid, id); if (!b) return;
  const un = g.Flow.reach(FV.fid, id, arrow || null);
  flDraw();
  if (un) ui.undo((b.kind === 'g' ? 'Ticked ' : 'At ') + esc(b.name), () => { un(); flDraw(); });
}
/** a box pressed: a way out of where he is takes it; anywhere else hands back
    the menu to open, and where he is hands back nothing */
function flAtMenu(id) {
  const h = g.Flow.here(FV.fid), w = h && h.ways.find(x => x.b === id);
  if (w) { flReach(id, w.id); return null; }
  if (h && h.box && h.box.id === id) return null;
  return [{ label: h && h.box ? 'I am here now' : 'Start here', fn: () => flReach(id, null) }];
}
function flBack() { const h = g.Flow.here(FV.fid), s = h && h.walk ? h.walk.steps : []; if (s.length) { g.Flow.undo(FV.fid, h.walk.date, s[s.length - 1].t); flDraw(); } }

g.BlockBook = {
  FB, FV, flAddBox, flArrowMenu, flAt, flAtMenu, flBack, flBoxMenu, flConnect, flDelArrow, flDelBox, flDelFlow, flDelSel, flDismiss, flDraw, flDrop, flEsc, flGap, flGapSet, flKind, flLines, flMake, flMenu, flMode, flName, flNew, flOpen, flPlanSay, flReach, flRemember, flRoute, flSay, flSel, flSetArrow, flSetBox, flShort, flStart, flTake, flTap, flTodaySay,
  PL, PL_SNAP, plSlug, plDraw, plDefault, plDate, plDay, plCol, plHM, plLen, plGo, plAims, plServing, plAimOfBlock, plEvents, plSpan, plMoveEvent, plDropEvent, plSaveEvent, plQuests, plQEnd, plDayData, plShift, plShiftMany, plMoveRoutine, plNudgeRoutine, plMoveBlock, plSizeBlock, plBlockPay, plTopBlock, plSizeRoutine, plPatchQuest, plTimeQuest, plSizeQuest, plTopQuest, plThree, plUnpick, plPick, plSwap, plTickQuest, plAddQuest, plQuestMenu, plBlockMenu, plTickBlock, plNewBlock, PL_SPLIT0, plSplit, plQCol, plLaneCol, laneCol, planLaneMenu, plPack, plPri, PL_SRC, plSrc, planSay, plLogSay, planCal, plTopWay, planPop,
  ui, LifeOS,
  /** the live board and the few flags that go with it, as plain names on `to` */
  share(to) {
    const V = { LIFEOS_OK: [() => LIFEOS_OK, x => { LIFEOS_OK = x; }],
      REPLAYING: [() => REPLAYING, x => { REPLAYING = x; }],
      RULECHK: [() => RULECHK, x => { RULECHK = x; }],
      S: [() => S, x => { S = x; }],
      SEL: [() => SEL, x => { SEL = x; }],
      fitCtx: [() => fitCtx, x => { fitCtx = x; }],
      fitMemo: [() => fitMemo, x => { fitMemo = x; }],
      fitPlain: [() => fitPlain, x => { fitPlain = x; }],
      focusId: [() => focusId, x => { focusId = x; }],
      lastRows: [() => lastRows, x => { lastRows = x; }],
      pendingAdopt: [() => pendingAdopt, x => { pendingAdopt = x; }],
      saveT: [() => saveT, x => { saveT = x; }],
      schedAt: [() => schedAt, x => { schedAt = x; }],
      showingDemo: [() => showingDemo, x => { showingDemo = x; }],
      touched: [() => touched, x => { touched = x; }] };
    Object.keys(V).forEach(k => Object.defineProperty(to, k, { get: V[k][0], set: V[k][1], configurable: true }));
  },
  DAYS, DEMO_BLOCKS, DEMO_ROUTINE, DLET, DSHORT, ECOL, EGLYPH, ENAME, EWEIGHT,
  FLOOR_MAX, HIST, KEY, LANES, M, NOT_A_ROW, ORD, PAL, PALNAME,
  PRI, PUBLISH_AHEAD, RH_MON, RH_PER, RH_UNIT, RULEKINDS, SCALE, SEED_LANE, SEED_ROUTINE,
  SYNCED, TDD, actIdOf, addItem, addLaneMenu, addLaneToDay, adoptRows, anytimeState, applyTemplate,
  atDate, atOf, bShift, binMenu, binOnce, binSay, bringBlocks, blankBlock, blockMenu, blockMin, blockRows,
  blockSay, blockState, blockStats, boardShape, boardSig, boot, bringBack, chFrom, checkRules,
  clamp, clearDone, clearForNextPass, clearSel, cycleEffort, dateLabel, dayForDate, pickFor, runDay, showDay, dayHas, dayItems,
  dayLanes, dayMenu, daysLabel, daysShort, dkey, dropDay, dropLane, dropLib, dropTemplate,
  dupVariant, dur2s, durOf, durStep, easeLaneStart, effDays, emptyLane, emptySay, energyOf,
  ensureInBin, esc, everyState, findItem, fitCtxFor, fitDay, fitItem, fitLanes, fitMark,
  fitMoved, fitOf, fitRow, fitSay, fitWhy, floorDays, flush, fmt, focusLaneObj,
  footSay, fresh, goDate, googleBusy, hhmm, hm2min, holdItems, idFromKey, isDoneLogged,
  isDoneOn, isMini, isOneOff, isSkipped, isSkippedOn, items, keyName, kinOf, lane,
  laneCount, laneEnd, offLanes, shelfSay, laneLoad, laneMenu, laneMins, laneOf, laneRuns, laneSay, laneSkipped,
  loadOf, locked, logDay, logToday, makeLib, mkItem, moveBlock, moveLane, newDay,
  newRoutine, normalise, nowMin, oneOffFor, pad, pairsFor, parseTime, parseTrailingDur, placeOrds,
  plain, pressCheck, priMenu, publishDay, publishFor, publishToday, pullDone, publishTypes, pushLib, putLane,
  removeItem, removeLaneFromDay, renameBlock, renameDay, repairActIds, repairTickIds, rhAdd, rhDate, rhEvery,
  rhFor, rhLog, rhMade, rhMenu, rhPer, rhPeriod, rhStreak, rhTick, rhTimes,
  rhToggle, rhWeekStart, rhythms, rolloverIfNewDay, routineForDate, routineForToday, rowSnap, ruleText, runsOn,
  sameNameCount, save, saveQuiet, saveTemplate, schedule, scheduledFor, seedBlockId, seedItemId, seedLib,
  seedSlug, seedState, seedVariant, selMenu, selected, setAt, setDoneOn, setDur, setEnd,
  setLaneSkipped, setLaneStart, setNote, setSkippedOn, shareTick, shelfMenu, shiftDate, shiftOf, sizeLane,
  sizeTop, sizeable, skipOn, snap, sortPri, splitLog, spreadToAllDays, startMin, startOf, statsFrom,
  stepDur, stepMin, streak, syncKin, tabSay, tally, targetMenu, templates, tickKey,
  todayIdx, todayKey, todaysBlocks, todaysPairs, toggleDone, toggleSkip, topWay, trackBlock, tuckedSay,
  twinBlock, twinsOf, uid, undo, untuck, useLib, variant, viewCol, viewKey,
  countFrom, dayPage, dueCount, seenLog, everySay, findItemIn, gridSay, habitsSay, monthSay, offBlocks, rhAddNew, rhSetOften,
  setWeekday, sumCut, sumHalve, sumSay, turnOn, weekSay, weekStartMenu, weekTick, wipeLog,
  weekCols, weekOrd, whatFits, when, withVariant, writeLog, writeRows,
};
g.BlockBook.share(g.BlockBook);
})(typeof window !== 'undefined' ? window : globalThis);
