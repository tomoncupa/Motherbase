/* ══════════════ COACH, `CoachBook` ══════════════
   What COACH says and does, since 2026-12-31: the clients and the box they
   stand in, their pairs in WEALTH, a client's file taken in, nothing lost,
   their week, sessions, strength, blocks and check-ins, their programs, what
   they send and what goes back. `coach/index.html` draws it, and Main
   Menu.exe will too (`desktop/native`). No drawing and no document here: it
   runs in both.

   The `...Say` functions hand back what a card says, words and numbers and
   nothing else, and a menu comes as a list of `{label, fn}`. `CoachBook.ui`
   is what this file needs somebody to do for it. Which client, which box,
   which week is on screen are plain names here too (`share`).             */
(function (g) {
'use strict';
const Rec = g.Rec, Day = g.Day;
const window = g;
const APP = { id: 'coach' };
const CI_TYPES = ['cval', 'cphoto', 'cmark', 'cref', 'checkin'];

const ui = {
  draw() {}, toast(html, o) {}, undo(say, fn) {}, feel(kind) {},
  /** the client's own TRAIN, and the two small windows COACH opens */
  train(pid, o) {}, edit(pid, slot) {}, step(pid) {},
  copy(text, what) {}, file(key, label, why) {}, forge(query) {},
  /** how many sends wait, and why when that is worth saying */
  sends(n, why) {}, photosHere() { return true; },
  /** live sync signed in and its first answer not merged yet */
  syncPending() { return false; },
  /** a card's own moves, for the end of its menu */
  cardItems(id) { return []; },
  later(fn, ms) { return setTimeout(fn, ms); }, unlater(t) { clearTimeout(t); },
};
/* 5:30 PM and 12,340, written out: the engine in the Windows programs has no
   words for a clock or commas of its own */
const clock = t => { const d = new Date(t), h = d.getHours(), m = d.getMinutes(); return (h % 12 || 12) + ':' + (m < 10 ? '0' : '') + m + (h < 12 ? ' AM' : ' PM'); };
const commas = n => { const s = String(Math.abs(n)).split('.'); return (n < 0 ? '-' : '') + s[0].replace(/\B(?=(\d{3})+$)/g, ',') + (s[1] ? '.' + s[1] : ''); };

const BOXES = [{ id: 'one', name: '1:1' }, { id: 'online', name: 'ONLINE' }, { id: 'past', name: 'PAST' }];
const SLOTS = 30;
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const opt = (k, d) => { const v = Rec.setting(APP.id, k); return v == null ? d : v; };
const unit = () => opt('unit', 'kg');
const KG_LB = 2.20462;
const show = kg => kg == null || kg === '' ? '' : String(Math.round((unit() === 'lb' ? kg * KG_LB : kg) * 10) / 10);
/* a weight may be below zero, -20 on a pull-up being 20 of help (TRAIN 1.0.85) */
const toKg = v => { const n = parseFloat(v); if (!isFinite(n)) return null; return Math.round((unit() === 'lb' ? n / KG_LB : n) * 1000) / 1000; };
/* the suite's one estimated 1RM (shared/e1rm.js, Brzycki); sets over 12 reps still left out here */
const e1 = (kg, r, rir) => kg > 0 && r > 0 && r <= 12 ? E1RM.calc(kg, r, rir) : 0;

/* ── clients ── */
const people = () => Rec.map('cperson');
const clientsIn = box => Object.entries(people())
  .filter(([, p]) => (p.box || 'one') === box)
  .sort((a, b) => (a[1].slot == null ? 999 : a[1].slot) - (b[1].slot == null ? 999 : b[1].slot) || String(a[1].name).localeCompare(String(b[1].name)));
/* a type's rows sorted into clients once, and again only after one changes */
const sorted = {};
const own = (type, pid) => {
  if (!Rec.turn) return Rec.all(type).filter(r => String(r.key).indexOf(pid + '|') === 0);
  const turn = Rec.turn([type]);
  let s = sorted[type];
  if (!s || s.turn !== turn) {
    s = sorted[type] = { turn: turn, by: Object.create(null) };
    Rec.all(type).forEach(r => { const k = String(r.key), i = k.indexOf('|'); if (i >= 0) { const p = k.slice(0, i); (s.by[p] || (s.by[p] = [])).push(r); } });
  }
  return (s.by[pid] || []).slice();
};
/* TRAIN's rule (`TRAIN.counts`, TRAIN 1.0.78): a set TRAIN suggested
   (`plan`) is not training until ticked or UPDATEd, on any day. Tom presses
   Next for a 1:1 and the suggestions are guides; one left untouched must not
   show in the week, the sessions, strength, the range, or bill. */
const setCounts = s => !s || !s.plan || !!s.done;
const setsOf = pid => own('cset', pid).filter(r => setCounts(r.payload));
/* `below`: a lift with any set below zero is read against bodyweight, as
   TRAIN.goesBelow does (TRAIN 1.0.85). A copy, never the store's payload. */
const exOf = pid => {
  const m = {}, neg = {};
  own('cset', pid).forEach(r => { if (r.payload && (+r.payload.kg || 0) < 0) neg[r.payload.ex] = 1; });
  own('cex', pid).forEach(r => { const id = r.key.slice(pid.length + 1);
    m[id] = neg[id] ? Object.assign({}, r.payload, { below: 1 }) : r.payload; });
  return m;
};
const goesBelow = x => isAssisted(x) || !!(x && x.below);
/* An assisted lift (TRAIN 1.0.83): the weight logged is the machine's help,
   so less is stronger. TRAIN's rule: the name says "assist" unless the
   exercise's own switch (`assist` 1 or 0) says otherwise. What the body
   moved is the client's weight less the help, from CHECK IN's `cval`
   <pid>|weight in their unit; with no weigh-in an assisted set has no
   estimated 1RM and adds nothing to volume. Records come from TRAIN's own
   `pr` flag, which TRAIN works out the right way up. */
const isAssisted = x => !!x && (x.assist === 1 || x.assist === 0 ? x.assist === 1 : /assist/i.test(x.name || ''));
const bwList = pid => {
  const u = (Rec.get('cperson', null, pid) || {}).unit || 'lb', want = pid + '|weight';
  return Rec.all('cval').filter(r => r.key === want && r.date && r.payload && +r.payload.v > 0)
    .map(r => [r.date, u === 'lb' ? +r.payload.v / KG_LB : +r.payload.v])
    .sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0);
};
const bwOn = (L, date) => { let v = null; for (const x of L) { if (x[0] <= date || v === null) v = x[1]; if (x[0] > date) break; } return v; };
/* range.js multiplies weight by reps and knows no exercise names, so an
   assisted set goes in as what the body moved, or nothing */
const rangeSets = pid => {
  const ex = exOf(pid), L = bwList(pid);
  return setsOf(pid).map(r => {
    const s = r.payload || {};
    if (!goesBelow(ex[s.ex])) return r;
    return Object.assign({}, r, { payload: Object.assign({}, s, { kg: loadOf(ex[s.ex], s, r.date, L) || 0 }) });
  });
};
/* the weight the body moved; null for an assisted set, or one on a lift
   that goes below zero, with no bodyweight. Below zero: bodyweight plus the
   number, so -20 is bodyweight less 20 (TRAIN 1.0.85). */
const loadOf = (x, s, date, L) => {
  const kg = +s.kg || 0, a = isAssisted(x);
  if (!a && !(x && x.below)) return kg;
  const bw = bwOn(L, date);
  return bw ? Math.max(0, a ? bw - kg : bw + kg) : null;
};

/* ── a client's check-ins ──
   CHECK IN keys a client's answers and photos `pid|field`, under the same
   `cperson` COACH draws in the box. So nothing is copied and nothing is a
   second list: this reads the rows CHECK IN wrote, for the client already
   selected. The questions come off `cperson.fields`, which is the list that
   client's own file asked, so the labels are theirs and not Tom's. A client
   whose file predates that list has their questions read back off the rows
   themselves, which gives a plainer label and never an empty card.
   A photo is a big row, so it arrives from IndexedDB after the first paint;
   `Rec.ready(draw)` at the bottom of this file is what puts it on screen. */
const ciBare = (key, pid) => String(key).slice(pid.length + 1);
const ciTitle = s => String(s).replace(/[-_]+/g, ' ').replace(/^./, c => c.toUpperCase());
function ciFields(pid) {
  const p = people()[pid] || {};
  if (Array.isArray(p.fields) && p.fields.length) {
    return p.fields.slice().sort((a, b) => (a.ord || 0) - (b.ord || 0));
  }
  const m = {};
  own('cphoto', pid).forEach(r => { const id = ciBare(r.key, pid); m[id] = { id: id, label: ciTitle(id), kind: 'photo' }; });
  own('cval', pid).forEach(r => {
    const id = ciBare(r.key, pid);
    if (m[id] || id === 'weight') return;
    m[id] = { id: id, label: ciTitle(id), kind: typeof (r.payload || {}).v === 'number' ? 'number' : 'text' };
  });
  return Object.keys(m).sort().map(k => m[k])
    .sort((a, b) => (a.kind === 'photo' ? 0 : 1) - (b.kind === 'photo' ? 0 : 1));
}
function ciDates(pid) {
  const s = {};
  ['cval', 'cphoto', 'checkin'].forEach(t => own(t, pid).forEach(r => { if (r.date) s[r.date] = 1; }));
  return Object.keys(s).sort();
}
const ciVal = (date, id, pid) => { const r = Rec.get('cval', date, pid + '|' + id); return r ? r.v : null; };
const ciPhoto = (date, pose, pid) => Rec.get('cphoto', date, pid + '|' + pose);
const ciNum = v => v == null || v === '' ? '' : String(Math.round(+v * 10) / 10);
/* The change since the check-in before it, stated and never judged: a number
   going down is not a win or a loss until Tom decides it is. */
function ciChange(now, was) {
  if (typeof now !== 'number' || typeof was !== 'number') return '';
  const d = Math.round((now - was) * 10) / 10;
  if (!d) return '—';
  return (d > 0 ? '+' : '−') + Math.abs(d);
}

/* ── decoys (1.0.38) ──
   Tom, 2026-12-26: "Give me 5 decoy clients in 1:1 in coach, just so it
   doesn't look empty", and "don't reflect the decoys in wealth". So a decoy
   is only ever DRAWN. It is no row: `link()` pairs every `cperson` with a
   WEALTH client, and CHECK IN, FORGE and TRAIN list them too, so a row would
   turn up in all four. They stand in the empty slots after the last real
   client and give way to one. Never in the demo, which has its own. */
const DECOYS = [['Paolo', 'charmander'], ['Bea', 'eevee'], ['Miguel', 'squirtle'], ['Trisha', 'jigglypuff'], ['Kenji', 'gengar']];
const decoysOn = () => !window.MB_DEMO && opt('decoys', 1) !== 0;
function setDecoys(on) { Rec.setting(APP.id, 'decoys', on ? 1 : 0); ui.draw(); }
function hideDecoys() {
  setDecoys(false);
  ui.undo('Decoys hidden. Settings brings them back', () => setDecoys(true));
}
/* "Put marc and Jay first", the same day: their slots, moved once on one
   device, and his to drag about after that. Only where live sync's rows are
   in, or a device behind on its rows would undo a later drag. */
const FIRST = ['pmuz6ra7c0f4n', 'w-local-mu0q3rei-06ai'];
function frontOnce() {
  if (opt('frontDone', 0) || !(window.Cloud && Cloud.state && Cloud.state().loaded)) return;
  const ids = clientsIn('one').map(([pid]) => pid), first = FIRST.filter(pid => ids.includes(pid));
  if (!first.length) return;
  first.concat(ids.filter(pid => !first.includes(pid))).forEach((pid, i) => {
    if (people()[pid].slot !== i) Rec.patch('cperson', null, pid, { slot: i });
  });
  Rec.setting(APP.id, 'frontDone', 1);
}

/* ── one client, two apps ──
   Tom, 2026-09-22: "I don't see the clients in WEALTH show up in COACH...
   treat them as having equal custody." A COACH client and a WEALTH client
   are one person. Each side carries the other's id, `cperson.wc` and
   `client.cp`, and neither app is the master:
     · a WEALTH client with no COACH card gets one, in 1:1, or PAST if done
     · a COACH client with no WEALTH client gets one at no price, so nothing
       shows as owed until a price is set there: monthly for ONLINE, per
       session for 1:1
     · the name, and whether they are past, follow whichever side changed
       it last, read off the store's field times
   An existing pair is joined by an exact name the first time, when only one
   card has that name. A side that was deleted is never brought back. */
const freeSlot = to => { const taken = {}; clientsIn(to).forEach(([, p]) => { taken[p.slot] = 1; }); let i = 0; while (taken[i]) i++; return i; };
const normName = v => String(v || '').trim().toLowerCase();
const fieldAt = (type, key, f) => {
  const r = Rec.row(type, null, key); if (!r) return 0;
  return r.ft ? (r.ft[f] != null ? r.ft[f] : (r.fb || 0)) : (Date.parse(r.updated_at) || 0);
};
const creatureFor = id => { const ks = Creatures.keys(); let h = 0; String(id).split('').forEach(c => { h = (h * 31 + c.charCodeAt(0)) >>> 0; }); return ks[h % ks.length]; };
let linking = false;

/* still on its way, not missing: the store has not answered yet. Until it has,
   nothing here says "none", nothing is made up, and the pick is not dropped. */
const coming = () => Rec.answered === false;

function link() {
  if (linking || !Rec.hydrated || coming() || ui.syncPending()) return;
  linking = true;
  try {
    const ws = Rec.map('client'), ps = people();
    const joined = {};
    Object.entries(ps).forEach(([pid, p]) => { if (p.wc && ws[p.wc]) joined[p.wc] = pid; });
    /* A partner id this device has not seen yet is still on its way over live
       sync, not missing: making one here wrote blank duplicates on 2026-09-23. */
    Object.entries(ws).forEach(([wid, c]) => {
      if (joined[wid]) return;
      if (c.cp && Rec.tombstone('cperson', null, c.cp)) return;
      if (c.cp && !ps[c.cp]) return;
      if (c.cp) { const w = ps[c.cp].wc; if (w && w !== wid && ws[w]) return; }
      let pid = c.cp && ps[c.cp] ? c.cp : null;
      if (!pid) {
        const same = Object.entries(ps).filter(([, p]) => !p.wc && normName(c.name) && normName(p.name) === normName(c.name));
        if (same.length === 1) pid = same[0][0];
      }
      if (pid) { Rec.patch('cperson', null, pid, { wc: wid }); ps[pid].wc = wid; }
      else {
        pid = 'w-' + wid;
        if (Rec.tombstone('cperson', null, pid)) return;
        const to = c.status === 'done' ? 'past' : 'one';
        Rec.set('cperson', null, pid, { name: c.name || 'Client', animal: creatureFor(wid), unit: unit(), fields: null, seen: null, box: to, slot: freeSlot(to), wc: wid });
        ps[pid] = people()[pid];
      }
      if (c.cp !== pid) Rec.patch('client', null, wid, { cp: pid });
      joined[wid] = pid;
    });
    Object.entries(people()).forEach(([pid, p]) => {
      if (p.wc && Rec.get('client', null, p.wc)) return;
      if (p.wc && Rec.tombstone('client', null, p.wc)) return;
      if (p.wc) return;
      const wid = 'c-' + pid;
      if (Rec.tombstone('client', null, wid)) return;
      Rec.set('client', null, wid, { name: p.name || 'Client', rate: 0, cycle: p.box === 'online' ? 'month' : 'sesh', every: 1, start: Day.today(),
        status: p.box === 'past' ? 'done' : 'on', cp: pid });
      Rec.patch('cperson', null, pid, { wc: wid });
    });
    Object.entries(people()).forEach(([pid, p]) => {
      const c = p.wc && Rec.get('client', null, p.wc); if (!c) return;
      /* 1.0.1 made every one per session; an ONLINE one it made, still unpriced, is monthly */
      if (p.wc === 'c-' + pid && p.box === 'online' && c.cycle === 'sesh' && !(+c.rate > 0)) Rec.patch('client', null, p.wc, { cycle: 'month' });
      if (c.name && p.name && String(c.name) !== String(p.name)) {
        if (fieldAt('client', p.wc, 'name') > fieldAt('cperson', pid, 'name')) Rec.patch('cperson', null, pid, { name: c.name });
        else Rec.patch('client', null, p.wc, { name: p.name });
      }
      const past = (p.box || 'one') === 'past', done = c.status === 'done';
      if (past !== done) {
        if (fieldAt('client', p.wc, 'status') > fieldAt('cperson', pid, 'box')) {
          const to = done ? 'past' : 'one';
          Rec.patch('cperson', null, pid, { box: to, slot: freeSlot(to) });
        } else Rec.patch('client', null, p.wc, { status: past ? 'done' : 'on' });
      }
    });
  } finally { linking = false; }
}

/* ── logging a session ──
   Tom, 2026-09-22: "Most of my clients are online clients who just report
   their workouts... The log function just fills in their train." So a
   logged session is training first. It only reaches WEALTH for a client
   WEALTH bills per session or by package, where a session IS the bill. The sets are the client's own
   rows, `cset` under their id, keyed `pid|k-...` so a file from their TRAIN
   can never collide with them, and they count in STRENGTH, the sessions and
   the range exactly like a set they logged themselves.
   A day with at least one set with reps is one session in WEALTH: one `sesh`
   row per client per day, keyed so logging more sets adds nothing, and taken
   back when the day's last set goes. */
const slugOf = v => normName(v).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'x';
const coachSets = (pid, date) => Rec.all('cset', { date: date }).filter(r => String(r.key).indexOf(pid + '|k-') === 0)
  .sort((a, b) => (a.payload.ord || 0) - (b.payload.ord || 0) || String(a.key).localeCompare(String(b.key)));
const billsBySession = p => { const c = p && p.wc && Rec.get('client', null, p.wc); return !!c && (c.cycle === 'sesh' || c.cycle === 'session' || c.cycle === 'pack'); };
function countSession(pid, date) {
  const p = people()[pid]; if (!p || !p.wc) return;
  const key = 'k-' + pid, any = billsBySession(p) && coachSets(pid, date).some(r => r.payload.r > 0 && setCounts(r.payload));
  if (any) { if (!Rec.get('sesh', date, key)) Rec.set('sesh', date, key, { client: p.wc, src: 'coach', pid: pid }); }
  else if (Rec.get('sesh', date, key)) Rec.del('sesh', date, key);
}

/* ── what is on screen ── */
let box = 'one', sel = '', tab = 'first';
let view = 'client';   /* the client, or PROGRAMS, beside the box */
let editing = '', ciDay = '';
function boot() { box = opt('box', 'one'); sel = opt('sel', ''); }
function goBox(b) { box = b; Rec.setting(APP.id, 'box', box); ui.draw(); }
const stepBox = dir => { const i = BOXES.findIndex(b => b.id === box); goBox(BOXES[(i + dir + BOXES.length) % BOXES.length].id); };

/* ── opening a client's file ── */

/* categories, supersets and goals too since 1.0.3, so the client's own TRAIN
   opens in COACH with the muscle groups it was logged under */
const MAP = { set: 'cset', exercise: 'cex', phase: 'cphase', session: 'csession', excat: 'cexcat', sgroup: 'csgroup', goal: 'cgoal' };
/* A check-in file, the one CHECK IN's Send makes. Everything in COACH is a
   client, so unlike CHECK IN there is nothing to ask about whose it is. The
   rows are kept under the same `pid|key` CHECK IN uses, so opening the file
   in either app puts it in the same place, and a row is only written when
   what arrived is newer than what is here — dots Tom has already checked are
   never undone by an old file. */
/* Anyone with a Google account can put a parcel on the shelf, and what is in
   it is drawn all over COACH and TRAIN. A set whose reps were a line of HTML
   ran as code inside COACH, with Tom's sign-in in reach (found 2026-12-24).
   So a parcel is made plain at the door, whatever the screens do with it: a
   set's number fields hold numbers, and no text or field
   name carries a `<` or a straight double quote, only the look-alikes. */
const SETNUM = ['kg', 'r', 'dist', 'dur', 'ord', 'pr', 'prf', 'rir', 'q', 'sn', 'warm', 'done'];
function plain(v) {
  if (typeof v === 'string') return v.replace(/</g, '\u2039').replace(/"/g, '\u201d');
  if (Array.isArray(v)) return v.map(plain);
  if (!v || typeof v !== 'object') return v;
  const o = {};
  Object.keys(v).forEach(n => { if (n !== '__proto__') o[plain(n)] = plain(v[n]); });
  if (o.type === 'set' && o.payload && typeof o.payload === 'object') SETNUM.forEach(n => {
    const x = o.payload[n];
    if (x != null && typeof x !== 'number' && typeof x !== 'boolean') o.payload[n] = typeof x === 'string' && isFinite(Number(x)) ? Number(x) : 0;
  });
  return o;
}
function takeCheckin(bag, to) {
  to = to || 'one';
  const pid = String(bag.pid || ('n-' + slugOf(bag.name || 'client')));
  const cur = people()[pid];
  const who = { name: bag.name || (cur && cur.name) || 'Client', animal: bag.animal || (cur && cur.animal) || 'pikachu',
    unit: bag.unit || (cur && cur.unit) || 'kg', seen: new Date().toISOString() };
  if (Array.isArray(bag.fields) && bag.fields.length) who.fields = bag.fields;
  if (!cur) Rec.set('cperson', null, pid, Object.assign({ fields: null, box: to, slot: freeSlot(to) }, who));
  else Rec.patch('cperson', null, pid, who);
  let fresh = 0;
  bag.rows.forEach(r => {
    if (!r || !r.type) return;
    let type = r.type, payload = r.payload, key = String(r.key == null ? '' : r.key);
    if (type === 'ev') {
      if (key !== 'weight' || !payload || !payload.e || !payload.e.length) return;
      type = 'cval'; payload = { v: payload.e[payload.e.length - 1].v };
    }
    if (CI_TYPES.indexOf(type) < 0) return;
    const k = pid + '|' + key, have = Rec.row(type, r.date || null, k);
    if (have && (!r.updated_at || have.updated_at >= r.updated_at)) return;
    /* The store does not bump a row whose payload is unchanged, so counting
       every write would call the same file "new rows" every time it is
       opened. Count what actually changed. */
    const moved = !have || JSON.stringify(have.payload) !== JSON.stringify(payload);
    Rec.set(type, r.date || null, k, payload);
    if (moved) fresh++;
  });
  if (bag.date) ciDay = bag.date;
  return { pid: pid, name: who.name, rows: bag.rows.length, fresh: fresh };
}
/* `to` is the box a client new to COACH goes in: 1:1 for a file, ONLINE for a
   send off the shelf, since only an online client logs and sends for
   themselves (Tom, 2026-09-23: "My 1:1s don't track their own sets at ALL"). */
function takeFile(bag, to) {
  to = to || 'one';
  bag = plain(bag);
  if (bag && bag.kind === 'motherbase-checkin' && Array.isArray(bag.rows)) return takeCheckin(bag, to);
  if (!bag || bag.kind !== 'motherbase-train' || !bag.pid || !Array.isArray(bag.rows)) {
    throw new Error('That is not a file from TRAIN or CHECK IN. Ask for Send To Coach, in TRAIN’s Profile menu, or Send in CHECK IN.');
  }
  const pid = String(bag.pid);
  const cur = people()[pid];
  if (!cur) {
    Rec.set('cperson', null, pid, { name: bag.name || 'Client', animal: bag.animal || 'pikachu', unit: bag.unit || 'kg', fields: null, seen: null, box: to, slot: freeSlot(to) });
  } else {
    const ch = {};
    if (bag.name && !cur.name) ch.name = bag.name;
    if (bag.animal && !cur.animal) ch.animal = bag.animal;
    if (bag.unit) ch.unit = bag.unit;
    if (Object.keys(ch).length) Rec.patch('cperson', null, pid, ch);
  }
  const rows = [];
  bag.rows.forEach(r => {
    const type = MAP[r.type];
    if (!type || !r.updated_at) return;
    const key = pid + '|' + (r.key == null ? '' : r.key);
    let at = r.updated_at;
    /* A lift TRAIN stood in for as "Unnamed lift" before its real row had
       arrived (TRAIN before 1.0.103) was stamped then, so the client's real
       lift, older, lost to it everywhere. Their send carries the real name:
       it goes in now, newer than the stand-in (1.0.33, 2026-12-04). */
    if (type === 'cex' && !r.deleted && r.payload && r.payload.name && r.payload.name !== 'Unnamed lift') {
      const have = Rec.row('cex', null, key);
      if (have && !have.deleted && have.payload && have.payload.name === 'Unnamed lift' && have.updated_at >= at) at = new Date().toISOString();
    }
    rows.push({ id: Rec.idOf(type, r.date || null, key), user_id: Rec.USER, type: type, date: r.date || null, key: key,
      payload: r.payload, updated_at: at, deleted: r.deleted ? 1 : 0 });
  });
  const n = Rec.merge(rows);
  return { pid: pid, name: bag.name || 'Client', rows: rows.length, fresh: n };
}

/* ── names back from a backup (1.0.34, Tom 2026-12-07: "we need a better
   fix" than asking every client to send again) ──
   TRAIN before 1.0.104 stood in "Unnamed lift" for a client lift whose row
   had not arrived yet, stamped then, so it won over the real lift and live
   sync spread it. The nightly backups on the PC still hold the real `cex`
   rows from before. A backup opened with Open Client File gives each lost
   lift the newest real name any backup holds for its key, stamped now, so
   it wins everywhere. Only a lift still named Unnamed lift is touched. */
function lostLifts(pid) {
  return Rec.all('cex').filter(r => r.payload && r.payload.name === 'Unnamed lift' &&
    (!pid || String(r.key).indexOf(pid + '|') === 0));
}
function mendNames(bags) {
  const lost = {}; lostLifts().forEach(r => { lost[r.key] = r; });
  const best = {};
  bags.forEach(bag => (bag.rows || []).forEach(r => {
    if (!r || r.type !== 'cex' || r.deleted || !lost[r.key] || !r.payload) return;
    const nm = String(r.payload.name || '').trim();
    if (!nm || nm === 'Unnamed lift') return;
    if (!best[r.key] || String(r.updated_at) > String(best[r.key].updated_at)) best[r.key] = r;
  }));
  const keys = Object.keys(best);
  keys.forEach(k => Rec.set('cex', null, k, Object.assign({}, lost[k].payload, best[k].payload)));
  return { mended: keys.length, left: Object.keys(lost).length - keys.length };
}

/* ── nothing lost (1.0.36, Tom 2026-12-21: "I don't want coach to ever lose
   clients or movements") ──
   Every loss so far was the same shape: a client's `cperson` or a lift's
   `cex` was deleted or blanked somewhere else (an iPad on half a store, a
   client's own send carrying a tombstone, CHECK IN's Remove, a merge on one
   device while another still logged into the old lift), and a tombstone
   carries no payload, so the name was gone from every device at once and
   only the nightly backups on the PC still had it.
   So COACH keeps a copy. `ckeep`, key `<type>:<row key>`, holds the last
   live payload of every client and every client lift with a real name, and
   when the stamp it was taken from. Nothing ever deletes a `ckeep`. Then:
   · a client deleted while anything of theirs is left (training, a lift, a
     block, a program, their WEALTH twin) comes back, in the box they were in
   · a lift deleted while live sets still point at it comes back, unless a
     live lift of theirs has the same name (it was merged), in which case the
     late sets move onto that one
   · a lift that is blank or "Unnamed lift" gets its kept name back
   A lift deleted with its sets (TRAIN's Delete) or emptied by a merge has
   nothing pointing at it and stays deleted. Runs only once the whole store
   is in and live sync has answered, the same gate as the pairs, so a row on
   its way is never mistaken for one deleted. */
const KEEP = 'ckeep';
const realName = n => { const s = String(n || '').trim(); return !!s && s.toLowerCase() !== 'unnamed lift'; };

let wholeIn = false, keepT = 0;
function keepSoon(ms) { ui.unlater(keepT); keepT = ui.later(keepAll, ms == null ? 1500 : ms); }
/** every row is in, so nothing on its way can be mistaken for one deleted */
function whole() { wholeIn = true; keepSoon(0); }

function keepAll() {
  if (!wholeIn || !Rec.hydrated) return null;
  if (ui.syncPending()) { keepSoon(2000); return null; }
  frontOnce();
  const out = { kept: 0, clients: [], lifts: 0, moved: 0 };
  const kept = {}; Rec.all(KEEP).forEach(r => { kept[r.key] = r.payload; });
  const sets = {};
  Rec.all('cset').forEach(r => {
    const e = r.payload && r.payload.ex, k = String(r.key), i = k.indexOf('|');
    if (e == null || i < 1) return;
    (sets[k.slice(0, i) + '|' + e] || (sets[k.slice(0, i) + '|' + e] = [])).push(r);
  });
  const hold = (t, r) => {
    const k = t + ':' + r.key, was = kept[k];
    if (was && String(was.at) >= String(r.updated_at)) return;
    if (was && JSON.stringify(was.p) === JSON.stringify(r.payload)) return;
    kept[k] = { t: t, p: r.payload, at: r.updated_at };
    Rec.set(KEEP, null, k, kept[k]); out.kept++;
  };
  /* 1. what to keep: every client, every lift with a real name but an
     unused starter (TRAIN prunes those on purpose) */
  Rec.all('cperson').forEach(r => { if (r.payload) hold('cperson', r); });
  const live = {};
  Rec.all('cex').forEach(r => {
    live[r.key] = r.payload || {};
    if (!r.payload || !realName(r.payload.name)) return;
    const i = String(r.key).indexOf('|');
    if (String(r.key).slice(i + 1).indexOf('seed-') === 0 && !sets[r.key]) return;
    hold('cex', r);
  });
  /* 2. clients */
  const ps = people(), ws = Rec.map('client');
  const leftOf = pid => !!(Object.keys(live).some(k => k.indexOf(pid + '|') === 0) ||
    Object.keys(sets).some(k => k.indexOf(pid + '|') === 0) || own('cphase', pid).length ||
    Rec.get('cprog', null, clientProgKey(pid)) || Object.keys(ws).some(w => ws[w] && ws[w].cp === pid));
  Object.keys(kept).forEach(k => {
    const v = kept[k];
    if (!v || v.t !== 'cperson' || !v.p) return;
    const pid = k.slice('cperson:'.length);
    if (ps[pid] || !leftOf(pid)) return;
    const p = Object.assign({}, v.p), box = p.box || 'one';
    if (p.slot == null || clientsIn(box).some(([, q]) => q.slot === p.slot)) p.slot = freeSlot(box);
    Rec.set('cperson', null, pid, p);
    out.clients.push(p.name || 'Client');
  });
  /* 3. lifts */
  Object.keys(kept).forEach(k => {
    const v = kept[k];
    if (!v || v.t !== 'cex' || !v.p || !realName(v.p.name)) return;
    const key = k.slice('cex:'.length), cur = live[key];
    if (cur && realName(cur.name)) return;
    if (cur) { Rec.set('cex', null, key, Object.assign({}, cur, v.p)); out.lifts++; return; }
    const on = sets[key] || [];
    if (!on.length) return;
    const pid = key.slice(0, key.indexOf('|'));
    const same = Object.keys(live).find(o => o !== key && o.indexOf(pid + '|') === 0 &&
      realName(live[o].name) && normName(live[o].name) === normName(v.p.name));
    if (same) {
      const to = same.slice(pid.length + 1);
      on.forEach(r => Rec.patch('cset', r.date, r.key, { ex: to }));
      out.moved += on.length;
      return;
    }
    Rec.set('cex', null, key, v.p); out.lifts++;
  });
  if (out.clients.length || out.lifts || out.moved) {
    const bits = [];
    if (out.clients.length) bits.push('<b>' + out.clients.map(esc).join(', ') + '</b> ' + (out.clients.length === 1 ? 'is' : 'are') + ' back');
    if (out.lifts) bits.push(out.lifts + (out.lifts === 1 ? ' lift' : ' lifts') + ' back');
    if (out.moved) bits.push(out.moved + (out.moved === 1 ? ' late set' : ' late sets') + ' onto the lift ' + (out.moved === 1 ? 'it was' : 'they were') + ' merged into');
    ui.toast('Kept: ' + bits.join(', ') + '. Something deleted them on another device.');
    console.warn('[coach] kept', out);
  }
  return out;
}

/* ── files opened by hand ── `all` is each file read, null for one that is
   not a file of ours. Backups together, so the newest real name wins. */
function takeBags(all) {
  const bags = all.filter(b => b && b.kind === 'motherbase-backup');
  if (bags.length) {
    const res = mendNames(bags);
    ui.toast(res.mended ? res.mended + (res.mended === 1 ? ' lift has its name' : ' lifts have their names') + ' back' +
        (res.left ? '. ' + res.left + ' still unnamed: try an older backup.' : '.')
      : (res.left ? (res.left === 1 ? 'The unnamed lift is' : 'None of the ' + res.left + ' unnamed lifts are') + ' not named in that backup. Try an older one.' : 'No lift is missing its name.'));
  }
  all.forEach(bag => {
    if (bag && bag.kind === 'motherbase-backup') return;
    try {
      if (!bag) throw new Error('That file could not be read');
      const res = takeFile(bag);
      sel = res.pid; Rec.setting(APP.id, 'sel', sel);
      const p = people()[sel]; if (p) { box = p.box || 'one'; Rec.setting(APP.id, 'box', box); }
      ui.toast('<b>' + esc(res.name) + '</b>: ' + (res.fresh ? res.fresh + ' new rows' : 'nothing new since last time'));
    } catch (e) { ui.toast(esc((e && e.message) || 'That file could not be read'), { bad: true }); }
  });
  ui.draw();
}

/* ── adding a client by hand, and editing one ── false when there is no name */
function saveClient(pid, name, animal, at) {
  name = String(name || '').trim();
  if (!name) { ui.toast('Type a name first', { bad: true }); return false; }
  if (pid) Rec.patch('cperson', null, pid, { name: name, animal: animal });
  else {
    const id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const taken = {}; clientsIn(box).forEach(([, p]) => { taken[p.slot] = 1; });
    let slot = at != null && !taken[at] ? at : 0; while (taken[slot]) slot++;
    Rec.set('cperson', null, id, { name: name, animal: animal, unit: unit(), fields: null, seen: null, box: box, slot: slot });
    sel = id; Rec.setting(APP.id, 'sel', sel);
  }
  ui.feel('success');
  return true;
}
/* The step + and − move by in this client's TRAIN, theirs alone: TRAIN on a
   client reads `train.<pid>|increment` before Tom's (the adapter at the top
   of train/index.html). Tom, 2026-10-17: "I need to set weight intervals per
   person." The same box is in their TRAIN's Settings. */
function stepSay(pid) {
  const cur = Rec.setting('train', pid + '|increment');
  return { name: (people()[pid] || {}).name || '', cur: cur == null ? '' : String(cur), yours: String(Rec.setting('train', 'increment') || 2.5),
    unit: Rec.setting('train', pid + '|unit') || Rec.setting('train', 'unit') || 'lb' };
}
function setStep(pid, text) {
  const v = parseFloat(String(text).replace(',', '.')), s = stepSay(pid), who = esc(s.name || 'the client');
  Rec.setting('train', pid + '|increment', v > 0 ? v : null);
  ui.feel('success');
  ui.toast(v > 0 ? 'Weight step for <b>' + who + '</b>: ' + v + ' ' + esc(s.unit) : 'Weight step for <b>' + who + '</b> follows yours');
}

function moveTo(pid, to) {
  const taken = {}; clientsIn(to).forEach(([, p]) => { taken[p.slot] = 1; });
  let slot = 0; while (taken[slot]) slot++;
  Rec.patch('cperson', null, pid, { box: to, slot: slot });
  ui.toast('Moved to <b>' + esc(BOXES.find(b => b.id === to).name) + '</b>');
}

function pickClient(pid) {
  sel = pid; Rec.setting(APP.id, 'sel', sel); editing = '';
  /* on their first sets, another client's first sets; anywhere else, the client */
  if (!(view === 'prog' && tab === 'first')) view = 'client';
  ui.feel('select'); ui.draw();
}

function clientItems(pid) {
  const p = people()[pid] || {}, first = Rec.get('cprog', null, clientProgKey(pid));
  const items = [];
  if (pid !== sel) items.push({ label: 'Open ' + (p.name || 'Client'), fn: () => pickClient(pid) });
  items.push({ label: 'Log A Session', fn: () => ui.train(pid) });
  items.push({ label: 'Import Their Log', fn: () => ui.train(pid, { import: 1 }) });
  const bk = blockNow(pid);
  if (bk) items.push({ label: 'Edit ' + bk.name, fn: () => ui.train(pid, { block: bk.key }) });
  items.push({ label: 'New Training Block', fn: () => ui.train(pid, { block: 'new' }) });
  items.push({ label: 'Weight Step…', fn: () => ui.step(pid) });
  if (first && (first.days || []).some(d => (d.ex || []).some(x => x.name || x.slot))) {
    items.push({ label: 'Send First Sets To ' + (p.name || 'Client'), fn: () => sendProg(clientProgKey(pid), p.name, pid) });
  }
  items.push('-');
  items.push({ label: 'Edit Name And Pokémon', fn: () => ui.edit(pid) });
  BOXES.forEach(b => { if (b.id !== (p.box || 'one')) items.push({ label: 'Move To ' + b.name, fn: () => moveTo(pid, b.id) }); });
  items.push({ label: 'Copy Name', fn: () => ui.copy(p.name || 'Client', 'Name copied') });
  return items;
}

/* A session as text, the way RECENT SESSIONS prints it. */
function sessionText(s) {
  return [Day.label(s.date) + ' · ' + s.sets + ' sets'].concat(s.lifts.map(L => L.name + ': ' + L.sets.map(x => setText(x.s)).join(', '))).join('\n');
}

/* ── the box ──
   Thirty slots: {pid, name, animal, kind, on} a client, {decoy, name, animal}
   one that is only drawn, {} an empty one. */
function boxSay() {
  const list = clientsIn(box), bi = BOXES.findIndex(b => b.id === box), ps = people(), none = !Object.keys(ps).length;
  /* never ahead of the real ones (Tom, 2026-12-29) */
  const decoys = box === 'one' && decoysOn() && (list.length || !(coming() || (none && ui.syncPending()))) ? DECOYS.slice(0, Math.max(0, SLOTS - list.length)) : [];
  const count = none && coming() ? 'Loading…' : (list.length + decoys.length) + ' of ' + SLOTS;
  /* a second client on a taken number waits past the last slot, never on a
     number that may be someone's: list.length + i overwrote the third of
     three on 2026-10-08, and that client vanished from the box */
  const at = {}; list.forEach(([pid, p], i) => { at[p.slot != null && p.slot < SLOTS && !at[p.slot] ? p.slot : SLOTS + i] = pid; });
  /* anything without a free numbered slot fills the first empty one */
  const loose = Object.keys(at).filter(k => +k >= SLOTS).map(k => at[k]);
  for (let i = 0; i < SLOTS && loose.length; i++) if (!at[i]) at[i] = loose.shift();
  /* decoys stand after the last real client, never in a gap ahead of one,
     unless the box runs out of room behind them */
  const last = Object.keys(at).reduce((m, k) => (at[k] && +k < SLOTS ? Math.max(m, +k) : m), -1);
  const from = Math.min(last + 1, SLOTS - decoys.length), slots = [];
  for (let i = 0; i < SLOTS; i++) {
    const pid = at[i], p = pid && ps[pid];
    if (p) slots.push({ pid: pid, name: p.name || 'Client', animal: p.animal, on: pid === sel });
    else if (decoys.length && i >= from) { const d = decoys.shift(); slots.push({ decoy: 1, name: d[0], animal: d[1] }); }
    else slots.push({});
  }
  return { at: bi, title: 'BOX ' + (bi + 1) + ' · ' + BOXES[bi].name, count: count, slots: slots };
}
/* Tom, 2026-10-08: "let me drag and drop pokemon/client locations". Let go
   over another slot to trade places with whoever is there, or over an empty
   one to move in. What is written is the slot each is DRAWN in, so two
   clients a sync left on one number are pulled apart by the first drag. */
function dropSlot(pid, from, to, other) {
  Rec.patch('cperson', null, pid, { slot: to });
  if (other) Rec.patch('cperson', null, other, { slot: from });
  ui.feel('success');
  ui.draw();
}
const emptyItems = i => [{ label: 'Add A Client Here', fn: () => ui.edit(null, i) }];
const decoyItems = i => emptyItems(i).concat([{ label: 'Hide Decoys', fn: hideDecoys }]);

/* ── one client ── */

/* A day, with what was lifted in it kept rather than counted away. Tom,
   2026-09-24: "I want to see their most recent lifts per session." The old
   version threw every set on the floor the moment it had added it to the
   volume, so the profile could say a session happened and never what was in
   it. Sets are grouped by exercise and left in the order they were done,
   which is the order a coach reads them back. A warmup is still out of the
   volume, and still out of the lifts: it is not what they worked at.
   A warmup is TRAIN's: marked, else "warmup", "warm up" or "wu" in its
   comment, and a stored 0 beats the comment (1.0.20). */
const warmSet = s => s.warm === 1 || s.warm === true ? true : s.warm === 0 || s.warm === false ? false
  : !!s.note && /\bwarm[ -]?ups?\b|\bwu\b/i.test(s.note);
function lasted(a, b) {
  const m = Math.max(0, Math.floor((new Date(b) - new Date(a)) / 60000)), h = Math.floor(m / 60);
  return (h ? h + 'h ' : '') + (m % 60) + 'm';
}
function sessionsOf(pid) {
  const ex = exOf(pid), by = {}, bwL = bwList(pid);
  setsOf(pid).forEach(r => {
    const s = r.payload; if (warmSet(s)) return;
    const d = by[r.date] || (by[r.date] = { date: r.date, vol: 0, sets: 0, ex: [], lifts: [], byEx: {} });
    d.vol += (loadOf(ex[s.ex], s, r.date, bwL) || 0) * (+s.r || 0);
    d.sets++;
    const nm = (ex[s.ex] || {}).name || 'Exercise';
    let L = d.byEx[s.ex];
    if (!L) {
      L = d.byEx[s.ex] = { id: s.ex, name: nm, sets: [] };
      d.lifts.push(L);
      if (d.ex.indexOf(nm) < 0) d.ex.push(nm);
    }
    L.sets.push({ s: s, ord: +s.ord || 0, k: String(r.key) });
  });
  /* The order a session is read back in is the order it was done in. The
     store hands rows back in no particular order, and `ord` is the set's
     number within its own exercise, so it cannot tell two exercises apart:
     the earliest set key does, because a set key is a timestamp. An order
     Tom set by hand in TRAIN beats both — it is on the day's `csession`,
     exactly where TRAIN put it. */
  return Object.keys(by).sort().map(k => {
    const d = by[k];
    d.lifts.forEach(L => { L.sets.sort((a, b) => a.ord - b.ord || (a.k < b.k ? -1 : a.k > b.k ? 1 : 0)); });
    const sess = Rec.get('csession', d.date, pid + '|') || {};
    d.note = String(sess.note || '').trim();
    d.when = sess.start ? clock(sess.start) + (sess.end ? ' to ' + clock(sess.end) + ', ' + lasted(sess.start, sess.end) : '') : '';
    const set = Array.isArray(sess.order) ? sess.order : null;
    const at = L => { const i = set ? set.indexOf(L.id) : -1; return i < 0 ? 9e9 : i; };
    d.lifts.sort((a, b) => at(a) - at(b) || (a.sets[0].k < b.sets[0].k ? -1 : a.sets[0].k > b.sets[0].k ? 1 : 0));
    d.ex = d.lifts.map(L => L.name).filter((n, i, a) => a.indexOf(n) === i);
    return d;
  });
}
function liftsOf(pid) {
  const ex = exOf(pid), by = {}, bwL = bwList(pid);
  setsOf(pid).forEach(r => {
    const s = r.payload; if (warmSet(s) || (!(+s.kg) && !goesBelow(ex[s.ex])) || !(s.r > 0)) return;
    const x = by[s.ex] || (by[s.ex] = { name: (ex[s.ex] || {}).name || 'Exercise', best: 0, bs: null, days: {}, last: '' });
    x.days[r.date] = 1;
    if (r.date > x.last) x.last = r.date;
    const v = e1(loadOf(ex[s.ex], s, r.date, bwL), s.r, s.rir);
    if (v > x.best) { x.best = v; x.bs = s; }
  });
  return Object.values(by).filter(x => x.best > 0)
    .sort((a, b) => Object.keys(b.days).length - Object.keys(a.days).length).slice(0, 10);
}

/* ── strength in a block (1.0.19, 2026-10-08) ──
   Tom: "I need better visualization of strength increases in a block", and
   of the three drawn he picked two, "A and B". A: a row per lift with its
   estimated one-rep max at the block's first session, its best in the block,
   the change, and a line through every session (point at one for that day's
   set). B: every lift on one chart as a share of where it started, so a
   squat and a curl can be read side by side.
   The change is stated and never judged: muted, no colour, no arrow. BEST
   is the peak in the block rather than the last session, so a deload week
   at the end does not read as lost strength. A client with no blocks gets
   their last eight weeks instead. Warmups out, by TRAIN's rule. */
/* ── training blocks (1.0.25, 2026-10-21) ──
   Tom: "Where do I start a new training block for a client". Only inside
   their TRAIN, three menus deep. A block is still made and edited in TRAIN's
   own dialog, which holds the Days row (the block's routine in rotation), so
   COACH opens the client's TRAIN with &block= and it comes straight back
   when the dialog closes. These read the client's blocks the way TRAIN does
   (TRAIN.phases, phaseSpan): a block runs to its own end, or the day before
   the next one starts. */
function blocksFor(pid) {
  const list = own('cphase', pid).filter(r => r.payload && r.payload.start)
    .map(r => ({ key: String(r.key).slice(pid.length + 1), p: r.payload }))
    .sort((a, b) => a.p.start < b.p.start ? -1 : a.p.start > b.p.start ? 1 : 0);
  return list.map((x, i) => {
    let to = x.p.end || null;
    const nx = list[i + 1];
    if (nx) { const stop = Day.shift(nx.p.start, -1); if (!to || stop < to) to = stop; }
    return { key: x.key, name: x.p.name || 'Training block', from: x.p.start, to: to, program: x.p.program || '' };
  });
}
function blockNow(pid) {
  const d = Day.today(), bs = blocksFor(pid);
  for (let i = bs.length - 1; i >= 0; i--) {
    if (bs[i].from > d) continue;
    return !bs[i].to || d <= bs[i].to ? bs[i] : null;
  }
  return null;
}
const blockWeek = (b, d) => Math.floor(Day.diff(d, b.from) / 7) + 1;

/* One line on the client card: the block running, its week, when it ends and
   what is planned after it. Stated, never judged: an ended block is a date,
   not a warning. A tap edits the block; New Block starts the next one. */
function blockSay(pid) {
  const today = Day.today(), bs = blocksFor(pid), cur = blockNow(pid);
  const next = bs.find(b => b.from > today), past = bs.filter(b => b.to && b.to < today).pop(), m = [];
  let v = 'No block running';
  if (cur) {
    v = cur.name + ' · Week ' + blockWeek(cur, today) + (cur.to ? ' of ' + blockWeek(cur, cur.to) : '');
    m.push(cur.to ? 'Ends ' + Day.short(cur.to) : 'Started ' + Day.short(cur.from) + ', no end set');
  } else if (past) m.push(past.name + ' ended ' + Day.short(past.to));
  /* the routine the block runs, the client's own TRAIN routine row */
  const runs = cur && cur.program && (Rec.get('cprogram', null, pid + '|' + cur.program) || Rec.get('cprogram', null, pid + '|' + cur.program + '-w1'));
  if (runs) m.push('Runs ' + String(runs.name || 'Routine').replace(/ · Week 1$/, ''));
  if (next) m.push('Next: ' + next.name + ' from ' + Day.short(next.from));
  return { v: v, m: m.join(' · '), edit: cur ? cur.key : next ? next.key : 'new', name: cur ? cur.name : '', go: !(cur || next) };
}


let bkAt = -1, bkFor = '', bkN = 0;
function blockLifts(pid, a, z) {
  const ex = exOf(pid), by = {}, bwL = bwList(pid);
  setsOf(pid).forEach(r => {
    if (r.date < a || r.date > z) return;
    const s = r.payload; if (warmSet(s)) return;
    const v = e1(loadOf(ex[s.ex], s, r.date, bwL), s.r, s.rir); if (!v) return;
    const x = by[s.ex] || (by[s.ex] = { name: (ex[s.ex] || {}).name || 'Exercise', days: {} });
    const d = x.days[r.date]; if (!d || v > d.v) x.days[r.date] = { v: v, kg: s.kg, r: s.r };
  });
  return Object.values(by).map(x => {
    const ds = Object.keys(x.days).sort(), pts = ds.map(d => [d, x.days[d].v, x.days[d]]);
    return { name: x.name, pts: pts, start: pts[0][1], best: Math.max.apply(null, pts.map(p => p[1])) };
  }).filter(x => x.pts.length >= 2).sort((p, q) => q.pts.length - p.pts.length || q.best - p.best).slice(0, 8);
}

const conv5 = v => Math.round((unit() === 'lb' ? v * KG_LB : v) * 2) / 2;
const signed = (n, tail) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n) + (tail || '');
/** the block on screen: null when there is no block and nothing to show */
function strengthSay(pid) {
  const today = Day.today();
  const blocks = g.Range.blocksOf(own('cphase', pid).map(r => r.payload).filter(p => p && p.start), today);
  /* a block added or removed shows the newest; a first block arriving with
     bkAt still -1 threw here and stopped the whole client drawing (1.0.25) */
  if (bkFor !== pid || bkN !== blocks.length) { bkAt = blocks.length - 1; bkFor = pid; bkN = blocks.length; }
  if (bkAt > blocks.length - 1 || bkAt < 0) bkAt = blocks.length - 1;
  const b = blocks.length ? blocks[bkAt] : { name: 'Last 8 weeks', start: Day.shift(today, -55), end: today };
  const lifts = blockLifts(pid, b.start, b.end);
  if (!blocks.length && !lifts.length) return null;
  /* the block on screen can be edited from its own heading (1.0.25) */
  const bkey = (blocks.length && (blocksFor(pid).find(x => x.from === b.start) || {}).key) || '';
  const o = { title: 'STRENGTH · ' + String(b.name || 'Training block').toUpperCase(),
    sub: Day.short(b.start) + ' to ' + Day.short(b.end) + ' · estimated one-rep max, ' + unit(),
    back: blocks.length ? bkAt > 0 : false, next: blocks.length ? bkAt < blocks.length - 1 : false,
    key: bkey, name: b.name || 'Training Block', from: b.start, to: b.end, empty: lifts.length ? '' : 'No lift was trained twice in this block yet.' };
  /* A: a row per lift */
  o.lifts = lifts.map(L => {
    const s = conv5(L.start), t = conv5(L.best);
    return { name: L.name, start: s, best: t, ch: signed(t - s), pts: L.pts.map(p => [p[0], p[1], Day.short(p[0]) + ' · ' + show(p[2].kg) + '×' + p[2].r]),
      copy: L.name + ': ' + s + ' to ' + t + ' ' + unit() + ' est. 1RM' };
  });
  /* B: every lift as a share of its start, on one chart */
  const top = lifts.slice(0, 6);
  o.series = top.map(L => L.pts.map(p => [p[0], Math.round(p[1] / L.start * 1000) / 10]));
  o.all = [100].concat([].concat.apply([], o.series.map(sr => sr.map(p => p[1]))));
  /* one point per session day for the pointer, naming every lift that day.
     The movement word names a lift in the tag (Squat, Deadlift), the full
     name when two lifts share one (Bench Press, Overhead Press) */
  const last = L => L.name.trim().split(/\s+/).pop();
  const tagName = L => top.filter(x => last(x) === last(L)).length > 1 ? L.name : last(L);
  const byDay = {};
  o.series.forEach((sr, i) => sr.forEach(p => { (byDay[p[0]] || (byDay[p[0]] = [])).push([i, p[1]]); }));
  o.tags = Object.keys(byDay).sort().map(d => [d, Math.max.apply(null, byDay[d].map(x => x[1])),
    Day.short(d) + ' · ' + byDay[d].map(x => tagName(top[x[0]]) + ' ' + Math.round(x[1]) + '%').join(' · ')]);
  o.legend = top.map(L => L.name + ' ' + signed(Math.round((L.best / L.start - 1) * 100), '%'));
  return o;
}
const stepBlock = dir => { bkAt += dir; ui.feel('select'); ui.draw(); };
function strengthItems(pid) {
  const s = strengthSay(pid);
  return (s && s.key ? [{ label: 'Edit ' + s.name, fn: () => ui.train(pid, { block: s.key }) }] : [])
    .concat([{ label: 'New Training Block', fn: () => ui.train(pid, { block: 'new' }) }]).concat(andCard('strength'));
}
const andCard = id => { const it = ui.cardItems(id); return it.length ? ['-'].concat(it) : []; };
/** the best set of each lift ever, the ten trained most */
function allTimeSay(pid) {
  const rows = liftsOf(pid).map(x => ({ name: x.name, set: show(x.bs.kg) + ' × ' + x.bs.r, rm: show(x.best) + ' ' + unit(), days: Object.keys(x.days).length }));
  return { rows: rows, copy: ['STRENGTH · ' + ((people()[pid] || {}).name || 'Client')].concat(rows.map(x => x.name + ': best ' + x.set + ', est. 1RM ' + x.rm)).join('\n') };
}


/* ── the week, at a glance (1.0.8, 2026-09-24) ──
   Tom: "I want to see their week at a glance." Seven days, Monday first,
   each one a tile as tall as the volume in it, with the set count written
   in. Under them the week's own total and the week before it, so "lighter
   than last week" is read rather than worked out.

   The change is stated and never judged — a week down on the one before is
   not a failure until Tom says it is. Root brief, self-determination theory:
   never tell him what a behaviour did to a number.

   The arrows walk back a week at a time, because the week a coach reviews is
   usually the one that just finished rather than the one half done. Which
   week is on screen belongs to the client being looked at, so picking a
   different client comes back to this week. */
const weekStartOf = d => Day.shift(d, -((Day.dow(d) + 6) % 7));
const DOW = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
let weekAt = '', weekFor = '';
const kShort = v => v >= 10000 ? Math.round(v / 1000) + 'k' : v >= 1000 ? (Math.round(v / 100) / 10) + 'k' : String(Math.round(v));

const inUnit = v => Math.round(unit() === 'lb' ? v * KG_LB : v);
const dm = d => Day.label(d, { day: 'numeric', month: 'short' });
function weekSay(pid, ss) {
  const byDate = {};
  (ss || sessionsOf(pid)).forEach(s => { byDate[s.date] = s; });
  const today = Day.today(), thisWeek = weekStartOf(today);
  if (weekFor !== pid || !weekAt) { weekAt = thisWeek; weekFor = pid; }
  const days = Day.range(weekAt, Day.shift(weekAt, 6));
  const back = Day.range(Day.shift(weekAt, -7), Day.shift(weekAt, -1));
  const sum = list => list.reduce((a, d) => {
    const s = byDate[d];
    return s ? { n: a.n + 1, vol: a.vol + s.vol, sets: a.sets + s.sets } : a;
  }, { n: 0, vol: 0, sets: 0 });
  const now = sum(days), was = sum(back);
  const top = days.reduce((m, d) => Math.max(m, byDate[d] ? byDate[d].vol : 0), 0);
  return {
    title: weekAt === thisWeek ? 'THIS WEEK' : weekAt === Day.shift(thisWeek, -7) ? 'LAST WEEK'
      : String(dm(weekAt)).toUpperCase() + ' – ' + String(dm(Day.shift(weekAt, 6))).toUpperCase(),
    next: weekAt < thisWeek,
    days: days.map((d, i) => {
      const s = byDate[d];
      return { d: d, dn: DOW[i], on: !!s, now: d === today, past: d <= today, h: s && top > 0 ? Math.max(12, Math.round(s.vol / top * 62)) : 0,
        n: s ? s.sets : 0, vol: s ? kShort(inUnit(s.vol)) : '·',
        title: s ? Day.label(d) + ' · ' + s.sets + ' sets · ' + s.ex.join(', ') : Day.label(d) + ' · rest' };
    }),
    n: now.n, sets: now.sets, vol: commas(inUnit(now.vol)), unit: unit(),
    was: 'week before: ' + was.n + ' · ' + commas(inUnit(was.vol)) + ' ' + unit(),
  };
}
const stepWeek = dir => { weekAt = dir ? Day.shift(weekAt, 7 * dir) : weekStartOf(Day.today()); ui.draw(); };
function weekItems() {
  const now = weekStartOf(Day.today());
  return [
    { label: 'Week Before', fn: () => stepWeek(-1) },
    weekAt < now ? { label: 'Week After', fn: () => stepWeek(1) } : null,
    weekAt !== now ? { label: 'This Week', fn: () => stepWeek(0) } : null,
  ].filter(Boolean).concat(andCard('week'));
}
function dayItems(pid, d) {
  const s = sessionsOf(pid).find(x => x.date === d);
  return s ? [
    { label: 'Open ' + Day.label(d) + ' In TRAIN', fn: () => ui.train(pid, { date: d }) },
    { label: 'Copy As Text', fn: () => ui.copy(sessionText(s), 'Session copied') },
  ] : d <= Day.today() ? [{ label: 'Log A Session On ' + Day.label(d), fn: () => ui.train(pid, { date: d }) }] : [];
}


/* ── the lifts, per session (1.0.8, 2026-09-24) ──
   Tom: "I want to see their most recent lifts per session." Every session
   used to print its exercise names and a total, which answers "did they
   train" and not one question after it. So each session now prints what was
   done: the exercise, then every working set as it was logged, in order, in
   the unit Settings is set to. A set TRAIN flagged as a record is in the
   accent — it is TRAIN's own flag, read and not recalculated here.
   Warmups are not shown; sessionsOf leaves them out for the same reason
   they are out of the volume. */
function setText(s) {
  const kg = +s.kg || 0, r = +s.r || 0;
  if (kg !== 0 && r > 0) return show(kg) + '×' + r;
  if (r > 0) return r + ' reps';
  if (s.dist > 0) return (Math.round(s.dist * 100) / 100) + ' km';
  if (s.dur > 0) return Math.round(s.dur / 60) + ' min';
  return kg !== 0 ? show(kg) + ' ' + unit() : '—';
}
/* ── which session it was (1.0.43, 2026-12-29) ──
   Tom: "show the session number when I'm looking at the history". He was
   opening the client in WEALTH to see how many were left. So this is
   WEALTH's count, by WEALTH's rule (seshOf, packBlocks and seshBlocks in
   wealth/index.html; change one, change both): `sesh` rows in date order,
   filling packages oldest first, or blocks of `every` for a client billed
   after. A day WEALTH holds no session for gets no number, and a day it
   holds two for gets both. A client billed by the month has no count in
   WEALTH, so theirs is the days they trained, as the SESSIONS figure is. */
function sessionNumbers(pid, ss) {
  const p = people()[pid], c = p && p.wc && Rec.get('client', null, p.wc);
  const by = {}, out = { of: d => by[d] || '', left: '' };
  if (!billsBySession(p)) { ss.forEach((s, i) => { by[s.date] = 'Session ' + (i + 1); }); return out; }
  const mine = t => Rec.all(t).filter(r => r.payload && r.payload.client === p.wc);
  const all = mine('sesh').sort((a, b) => a.date.localeCompare(b.date) || String(a.key).localeCompare(String(b.key)));
  /* Jay and Marc (1.0.44; Tom: "pays every multiple of 15", "Count them that
     way"): counted from their first session, with what came before WEALTH
     (`client.before`), and paid at every multiple (`payEvery` on a package,
     `every` otherwise). The days before WEALTH are numbered only where COACH
     holds exactly as many as he says there were. */
  const b = Math.max(0, Math.round(+c.before || 0)), pack = c.cycle === 'pack';
  const pe = Math.max(0, Math.round(+(pack ? c.payEvery : c.every) || 0));
  if (pack ? pe > 0 : b > 0 && pe > 1) {
    const total = b + all.length, on = {};
    all.forEach((r, i) => (on[r.date] || (on[r.date] = [])).push(b + i + 1));
    Object.keys(on).forEach(d => { const n = on[d]; by[d] = n.length > 1 ? 'Sessions ' + n[0] + ' to ' + n[n.length - 1] : 'Session ' + n[0]; });
    const old = ss.filter(s => !all.length || s.date < all[0].date);
    if (old.length === b) old.forEach((s, i) => { by[s.date] = 'Session ' + (i + 1); });
    const next = (Math.floor(total / pe) + 1) * pe;
    out.left = (total && total % pe === 0 ? 'Payment falls on session ' + total + ', then ' + next
      : 'Next payment at session ' + next + ', ' + (next - total) + ' to go');
    if (pack) { const left = mine('pack').reduce((a, r) => a + Math.max(0, +r.payload.n || 0), 0) - all.length;
      out.left += left < 0 ? ' · ' + -left + ' more than they bought' : ' · ' + left + ' left in the package'; }
    return out;
  }
  const days = {};
  const put = (d, n, size) => { const k = size || 0, g = days[d] || (days[d] = []);
    const last = g[g.length - 1]; if (last && last.size === k) last.ns.push(n); else g.push({ size: k, ns: [n] }); };
  if (c.cycle === 'pack') {
    const packs = mine('pack').sort((a, b) => a.date.localeCompare(b.date)).map(r => Math.max(0, +r.payload.n || 0));
    const bought = packs.reduce((a, n) => a + n, 0);
    let i = 0;
    packs.forEach(n => { for (let j = 1; j <= n && i < all.length; j++, i++) put(all[i].date, j, n); });
    for (; i < all.length; i++) put(all[i].date, i + 1, -1);
    const left = bought - all.length;
    out.left = left < 0 ? -left + (left === -1 ? ' session' : ' sessions') + ' more than they bought' : left + (left === 1 ? ' session left' : ' sessions left');
  } else {
    const every = Math.max(1, +c.every || 1);
    all.forEach((r, i) => put(r.date, every > 1 ? i % every + 1 : i + 1, every > 1 ? every : 0));
    if (every > 1 && +c.rate > 0) out.left = (every - all.length % every) + ' to go to the next payment';
  }
  Object.keys(days).forEach(d => { by[d] = days[d].map(g => (g.ns.length > 1 ? 'Sessions ' : 'Session ') + g.ns.join(' and ') +
    (g.size > 0 ? ' of ' + g.size : g.size < 0 ? ', no package' : '')).join(', '); });
  return out;
}

/* The last program sent to their TRAIN, and whether it is in (1.0.46).
   Arrived is their TRAIN's own word, `got` on the program row, and only for
   the last send: `got.sent` is that parcel's stamp, made after `dl`. */
function sentLine(pid) {
  const p = people()[pid], v = p && p.uid && Rec.get('cprog', null, clientProgKey(pid));
  if (!v || !v.dl) return '';
  const when = t => Day.label(Day.calendar(t)) + ', ' + clock(t);
  const nm = v.name || 'Program', got = v.got && Date.parse(v.got.sent) >= +v.dl - 1000 ? Date.parse(v.got.at) : 0;
  return got ? nm + ' arrived ' + when(got) : nm + ' sent ' + when(+v.dl) + ', not in their TRAIN yet';
}

/* five, then more on a press (2026-10-18): six whole sessions were 1,045px,
   the tallest thing on the page */
let recentN = 5, recentFor = null;
function recentSay(pid, ss) {
  ss = ss || sessionsOf(pid);
  /* counted from every row, so it waits for every row */
  const nums = coming() ? null : sessionNumbers(pid, ss);
  if (recentFor !== pid) { recentN = 5; recentFor = pid; }
  return { left: (nums && nums.left) || '', more: ss.length > recentN ? Math.min(10, ss.length - recentN) : 0,
    list: ss.slice(-recentN).reverse().map(s => ({ date: s.date, title: String(Day.label(s.date)).toUpperCase(), num: (nums && nums.of(s.date)) || '',
      sum: s.lifts.length + (s.lifts.length === 1 ? ' exercise · ' : ' exercises · ') + s.sets + ' sets', vol: commas(inUnit(s.vol)) + ' ' + unit(),
      when: s.when, note: s.note,
      lifts: s.lifts.map(L => ({ id: L.id, name: L.name, sn: L.sets[0].s.sn, sets: L.sets.slice(0, 8).map(x => ({ t: setText(x.s), pr: x.s.pr ? 1 : 0 })), more: Math.max(0, L.sets.length - 8),
        /* when each set was done, from TRAIN 1.0.120 on */
        at: L.sets.map((x, i) => (x.s.at || x.s.in) ? 'Set ' + (i + 1) + ' ' + clock(x.s.at || x.s.in) : '').filter(Boolean).join(', '),
        /* their comments, each beside the set it was written on (Tom,
           2026-12-30: "where can I see HIS movement notes?") */
        said: L.sets.map((x, i) => [i + 1, String(x.s.note || '').trim()]).filter(x => x[1]) })) })) };
}
const moreRecent = () => { recentN += 10; ui.draw(); };
const sessionItems = (pid, d) => [
  { label: 'Open In TRAIN', fn: () => ui.train(pid, { date: d }) },
  { label: 'Copy As Text', fn: () => { const s = sessionsOf(pid).find(x => x.date === d); if (s) ui.copy(sessionText(s), 'Session copied'); } },
];

/* ── the card with their name ── */
function nameSay(pid, ss) {
  const p = people()[pid]; if (!p) return null;
  ss = ss || sessionsOf(pid);
  const last = ss.length ? ss[ss.length - 1].date : null, month = Day.shift(Day.today(), -28);
  return { name: p.name || 'Client', animal: p.animal,
    sub: g.Creatures.name(p.animal) + ' · ' + (BOXES.find(b => b.id === (p.box || 'one')) || BOXES[0]).name + (last ? ' · last trained ' + Day.label(last) : ''),
    block: blockSay(pid), sent: sentLine(pid), lost: lostLifts(pid).length,
    sessions: coming() ? '…' : commas(ss.length), recent: ss.filter(s => s.date >= month).length,
    volume: coming() ? '…' : commas(inUnit(ss.reduce((a, s) => a + s.vol, 0))), unit: unit() };
}
/* Tom, 2026-09-23: "My 1:1s don't track their own sets at ALL." So a 1:1
   is never waiting on a send — Tom's logging IS their record, and telling
   him to ask them for one is advice they will never act on. Only a client
   who does their own logging gets pointed at Send To Coach. */
const noneSay = p => p.box === 'one'
  ? '<p class="empty">No training for ' + esc(p.name || 'this client') + ' yet. Press <b>Log Session</b> — you log a 1:1, they do not.</p>'
  : '<p class="empty">No training from ' + esc(p.name || 'this client') + ' yet. Ask them to press <b>Send To Coach</b> in TRAIN. It arrives under <b>Sends</b>, or as a file they hand over.</p>';

/* One check-in: the photos of that day, then every answer with what it was
   at the one before. The date strip is the history, so the last twelve
   check-ins are one tap apart and Tom never leaves COACH to see whether the
   waist moved. null when there never was one. */
function checkinSay(pid) {
  const p = people()[pid] || {}, days = ciDates(pid);
  if (!days.length) return null;
  if (days.indexOf(ciDay) < 0) ciDay = days[days.length - 1];
  const at = days.indexOf(ciDay), prev = at > 0 ? days[at - 1] : null, fields = ciFields(pid);
  const o = { title: 'CHECK IN · ' + String(Day.label(ciDay)).toUpperCase(), day: ciDay,
    days: days.length > 1 ? days.slice(-12).map(d => ({ d: d, t: dm(d), on: d === ciDay })) : [],
    shots: fields.filter(f => { const ph = f.kind === 'photo' && ciPhoto(ciDay, f.id, pid); return ph && ph.img; }).map(f => ({ id: f.id, label: f.label })),
    lines: [], words: [] };
  const wNow = ciVal(ciDay, 'weight', pid);
  if (wNow != null && wNow !== '') o.lines.push(['Weight', ciNum(wNow) + ' ' + (p.unit || 'kg'), prev ? ciChange(wNow, ciVal(prev, 'weight', pid)) : '']);
  fields.forEach(f => {
    if (f.kind === 'photo' || f.id === 'weight') return;
    const v = ciVal(ciDay, f.id, pid);
    if (v == null || v === '') return;
    if (f.kind === 'text' || typeof v !== 'number') { o.words.push([f.label, String(v)]); return; }
    o.lines.push([f.label, ciNum(v) + (f.kind === 'scale' ? ' / 5' : (f.unit ? ' ' + f.unit : '')), prev ? ciChange(v, ciVal(prev, f.id, pid)) : '']);
  });
  o.empty = o.shots.length || o.lines.length || o.words.length ? '' : 'Nothing answered on this check-in.';
  return o;
}
const showCheckin = d => { ciDay = d; ui.draw(); };


/* ── programs ── */
const progs = () => Rec.map('cprog');
const clientProgKey = pid => 'c-' + pid;
const blankDay = n => ({ name: 'Day ' + n, ex: [{ name: '', sets: [{ kg: null, r: null }] }] });
/* `ed` is when COACH itself last wrote the days, so a newer `days` can be
   told apart as FORGE's SEND (see `forgeOut`). */
function saveProg(key, days, name) {
  const cur = Rec.get('cprog', null, key);
  if (cur) Rec.patch('cprog', null, key, name == null ? { days: days, ed: Date.now() } : { days: days, name: name, ed: Date.now() });
  else Rec.set('cprog', null, key, { name: name || 'Program', pid: key.indexOf('c-') === 0 ? key.slice(2) : null, days: days, ed: Date.now() });
}
/* A program FORGE built carries more than first sets: the week and plain
   name of each day, and beside each exercise its set count, RIR target,
   rest and note, and its rep range and the Algrowrithm's bands for it
   (`reps` 8-15, `bands` 13-15 · 10-13 · 8-10). They ride the file as they
   are, so TRAIN can make one routine per week and show the target. Still
   only the FIRST set travels as a set, and from FORGE only its load (Tom,
   2026-09-22, kept 2026-09-24: set two onwards follow from set one). */
const PLAN = ['catName', 'n', 'nr', 'reps', 'bands', 'rir', 'rest', 'note', 'slot', 'ss'];
/* an open slot FORGE left for the client: no exercise, a movement pattern
   or muscle group asked for instead */
const exLabel = x => x.name || (x.slot && x.slot.label ? 'Any ' + x.slot.label : '');
function fileOf(key) {
  const p = Rec.get('cprog', null, key);
  const days = (p.days || []).map(d => {
    const o = { name: d.name, ex: (d.ex || []).filter(x => x.name || x.slot).map(x => {
      const e = { name: x.name, sets: (x.sets || []).slice(0, 1).filter(s => s.kg != null || s.r != null).map(s => ({ kg: s.kg, r: s.r })) };
      PLAN.forEach(f => { if (x[f] != null && x[f] !== '') e[f] = x[f]; });
      return e;
    }) };
    if (d.wk) { o.wk = d.wk; o.day = d.day || d.name; }
    return o;
  });
  const multi = days.some(d => d.wk > 1);
  return { kind: 'motherbase-program', v: multi ? 2 : 1, id: key, name: p.name || 'Program', weeks: multi ? p.weeks : undefined,
    from: opt('me', 'Coach'), at: new Date().toISOString(), days: days };
}

const isForge = (k, v) => !!v && v.src === 'forge' && String(k).indexOf('f-') === 0;
/* One line for an exercise FORGE planned: 3 × 8-15 · 60 kg · RIR 0-3 · 2:00 */
function planLine(x) {
  const s = (x.sets || [])[0] || {}, bits = [], r = x.reps != null ? x.reps : s.r;
  /* sets or reps may be blank (Tom, 2026-12-28): what is not there is skipped */
  const n = x.nr || x.n;
  if (n != null && r != null) bits.push(n + ' × ' + r);
  else if (n != null) bits.push(n + (String(n) === '1' ? ' set' : ' sets'));
  else if (r != null) bits.push(r + (String(r) === '1' ? ' rep' : ' reps'));
  if (s.kg != null) bits.push(show(s.kg) + ' ' + unit());
  if (x.rir != null) bits.push('RIR ' + x.rir);
  if (x.rest != null) bits.push(Math.floor(x.rest / 60) + ':' + String(x.rest % 60).padStart(2, '0') + ' rest');
  return bits.join(' · ');
}

/* A FORGE program is edited in FORGE. Here it is shown, sent and put on a
   client, and never edited: FORGE publishes it again on every change, so an
   edit made here would be written over the next time Tom touched it there. */
function forgeSay(key) {
  const p = Rec.get('cprog', null, key) || {}, weeks = p.weeks || 1;
  return { say: 'Built in FORGE' + (weeks > 1 ? ', ' + weeks + ' weeks. Week one is below' : '') + '. It is edited there and this copy follows.',
    days: (p.days || []).filter(d => (d.wk || 1) === 1).map(d => {
      const nth = {};
      return { name: d.day || d.name, ex: (d.ex || []).map(x => {
        /* a superset FORGE made: A1, A2 */
        const ss = x.ss ? x.ss + (nth[x.ss] = (nth[x.ss] || 0) + 1) + ' · ' : '';
        return [ss + exLabel(x), planLine(x)];
      }) };
    }) };
}

/* A client's program goes straight to their TRAIN, 2026-09-30: into their
   account's tray, where their TRAIN picks it up the next time it opens
   (cloud.js 0.2.0). That needs their account, which COACH learns from the
   first thing they send signed in. Until then, and for a program that is not
   a client's, it is the file as before. `dl` is when it last went. */
function sendProg(key, label, pid) {
  const p = pid && people()[pid];
  if (!p || !window.Cloud || !Cloud.give) return ui.file(key, label, '');
  if (!p.uid) return ui.file(key, label, esc(p.name || 'They') + ' has not sent anything signed in yet, so it is a file.');
  const bag = fileOf(key);
  Rec.patch('cprog', null, key, { dl: Date.now() });
  return Cloud.give(p.uid, 'prog@' + key, 'program', bag, 'to ' + (p.name || 'the client')).then(r => {
    const who = esc(p.name || 'the client') + '’s TRAIN';
    if (!r.left) return ui.toast('Sent. <b>' + esc(bag.name) + '</b> opens in ' + who + ' next time it opens.');
    if (r.why === 'offline') return ui.toast('No signal. It goes to ' + who + ' when the signal is back.');
    if (r.why === 'signin') return ui.toast('Not signed in here. It goes to ' + who + ' once you sign in.', { bad: true });
    if (r.why === 'refused') return ui.toast('The database refused it. Paste the rules from Settings, COACH. It tries again next open.', { bad: true });
    Cloud.unpost(r.keys);
    ui.file(key, label, esc(r.msg || 'It did not go.'));
  }, e => ui.file(key, label, esc((e && e.message) || 'It did not go.')));
}

/* A library program becomes the picked client's first sets. */
function useFor(k) {
  const p = people()[sel], src = Rec.get('cprog', null, k);
  if (!p || !src) return;
  saveProg(clientProgKey(sel), JSON.parse(JSON.stringify(src.days || [])), null);
  if (isForge(k, src)) Rec.patch('cprog', null, clientProgKey(sel), { name: src.name, weeks: src.weeks, from: k, ed: Date.now() });
  tab = 'first'; editing = ''; ui.draw();
  ui.toast('<b>' + esc(src.name) + '</b> is now ' + esc(p.name) + '’s first sets');
}

/* ── the editor ── every change reads the program as it is now, changes one
   thing and saves it, so nothing typed waits on a Save button and a change
   from another device is never written over whole. */
const noSet = () => ({ kg: null, r: null });
const noEx = () => ({ name: '', sets: [noSet()] });
const daysOf = key => { const p = Rec.get('cprog', null, key); return p && p.days && p.days.length ? JSON.parse(JSON.stringify(p.days)) : [blankDay(1)]; };
/** change the days in place, and draw again unless a box is still being typed in */
function onDays(key, fn, quiet) { const days = daysOf(key); fn(days); saveProg(key, days, null); if (!quiet) ui.draw(); }
const renameProg = (key, name) => saveProg(key, daysOf(key), String(name).trim() || 'Program');
const renameProgDay = (key, di, name) => onDays(key, d => { if (d[di]) d[di].name = String(name).trim() || ('Day ' + (di + 1)); }, 1);
const addProgDay = key => onDays(key, d => { d.push(blankDay(d.length + 1)); });
const addEx = (key, di, at) => onDays(key, d => { const L = d[di].ex || (d[di].ex = []); L.splice(at == null ? L.length : at, 0, noEx()); });
function setEx(key, di, xi, f, text) {
  onDays(key, d => {
    const x = ((d[di] || {}).ex || [])[xi]; if (!x) return;
    if (f === 'name') { x.name = String(text).trim(); return; }
    const s = (x.sets && x.sets[0]) || (x.sets = [noSet()])[0];
    if (f === 'kg') s.kg = toKg(text); else { const k = parseInt(text, 10); s.r = k > 0 ? k : null; }
  }, 1);
}
const dropEx = (key, di, xi) => onDays(key, d => { d[di].ex.splice(xi, 1); });
function dropProgDay(key, di) {
  let was = null;
  onDays(key, d => { was = d.splice(di, 1)[0]; });
  ui.undo('Day removed', () => onDays(key, d => { d.splice(di, 0, was); }));
}
const swap = (L, a, b) => { L.splice(b, 0, L.splice(a, 1)[0]); };
function progDayItems(key, di) {
  const n = daysOf(key).length;
  return [
    { label: 'Add Exercise', fn: () => addEx(key, di) },
    { label: 'Duplicate Day', fn: () => onDays(key, d => { const c = JSON.parse(JSON.stringify(d[di])); c.name = (d[di].name || 'Day') + ' copy'; d.splice(di + 1, 0, c); }) },
    di > 0 ? { label: 'Move Day Up', fn: () => onDays(key, d => swap(d, di, di - 1)) } : null,
    di < n - 1 ? { label: 'Move Day Down', fn: () => onDays(key, d => swap(d, di, di + 1)) } : null,
    '-',
    { label: 'Remove Day', kind: 'bad', fn: () => dropProgDay(key, di) },
  ].filter(Boolean);
}
function exItems(key, di, xi) {
  const n = ((daysOf(key)[di] || {}).ex || []).length;
  return [
    { label: 'Add Exercise Below', fn: () => addEx(key, di, xi + 1) },
    xi > 0 ? { label: 'Move Up', fn: () => onDays(key, d => swap(d[di].ex, xi, xi - 1)) } : null,
    xi < n - 1 ? { label: 'Move Down', fn: () => onDays(key, d => swap(d[di].ex, xi, xi + 1)) } : null,
    '-',
    { label: 'Remove Exercise', kind: 'bad', fn: () => { let was = null; onDays(key, d => { was = d[di].ex.splice(xi, 1)[0]; });
      ui.undo('Exercise removed', () => onDays(key, d => { d[di].ex.splice(xi, 0, was); })); } },
  ].filter(Boolean);
}
/** what the editor shows: the days, and every exercise name to offer */
function editorSay(key) {
  const p = Rec.get('cprog', null, key) || {}, names = {};
  if (sel) Object.values(exOf(sel)).forEach(x => { if (x && x.name) names[x.name] = 1; });
  Object.values(progs()).forEach(pp => (pp.days || []).forEach(d => (d.ex || []).forEach(x => { if (x.name) names[x.name] = 1; })));
  return { name: p.name || '', unit: unit().toUpperCase(), names: Object.keys(names).sort(),
    days: daysOf(key).map(d => ({ name: d.name || '', ex: (d.ex || []).map(x => {
      const s = (x.sets && x.sets[0]) || {};
      return { name: x.name || '', hint: x.slot && x.slot.label ? 'Any ' + x.slot.label : 'Squat', kg: show(s.kg), r: s.r == null ? '' : String(s.r) };
    }) })) };
}
/** the picked client's first sets, made the first time they are looked at */
function firstSay() {
  const p = people()[sel]; if (!p) return null;
  const key = clientProgKey(sel);
  if (!Rec.get('cprog', null, key)) Rec.set('cprog', null, key, { name: (p.name || 'Client') + '’s program', pid: sel, days: [blankDay(1)] });
  /* where SEND puts it: their TRAIN once their account is known, a file before */
  const cp = Rec.get('cprog', null, key) || {};
  return { key: key, title: 'FIRST SETS FOR ' + String(p.name || 'CLIENT').toUpperCase(),
    why: 'The weight and reps of each exercise’s first set. In TRAIN the rest of their sets fill from their last session.',
    where: !p.uid ? 'SEND saves a file until ' + (p.name || 'they') + ' sends you something signed in.'
      : cp.dl ? sentLine(sel) + '.' : 'SEND puts it straight into their TRAIN.' };
}
/** the library, by name */
const progList = () => Object.entries(progs()).filter(([, v]) => !v.pid).sort((a, b) => String(a[1].name).localeCompare(String(b[1].name))).map(([k, v]) => {
  const fg = isForge(k, v), wk1 = (v.days || []).filter(d => (d.wk || 1) === 1);
  return { key: k, name: v.name || 'Program', say: (fg ? 'FORGE · ' + (v.weeks || 1) + ' wk · ' : '') + wk1.length + ' days · ' +
    wk1.reduce((a, d) => a + (d.ex || []).filter(x => x.name).length, 0) + ' exercises' };
});
const openProg = k => { editing = k; ui.draw(); };
function progItems(k) {
  const p = people()[sel], fg = isForge(k, Rec.get('cprog', null, k));
  const items = [{ label: 'Open', fn: () => openProg(k) }];
  if (p) items.push({ label: 'Use For ' + (p.name || 'Client'), fn: () => useFor(k) });
  items.push({ label: 'Save As File', fn: () => sendProg(k) });
  if (fg) items.push({ label: 'Edit In FORGE', fn: () => ui.forge('?p=' + encodeURIComponent(k.slice(2))) });
  else items.push('-', { label: 'Delete Program', kind: 'bad', fn: () => { const was = Rec.get('cprog', null, k); Rec.del('cprog', null, k); ui.undo('Program deleted', () => Rec.set('cprog', null, k, was)); } });
  return items;
}

/* ── what clients have sent, without a file ──

   Tom, 2026-09-23. A client's SEND TO COACH now puts a parcel on
   `drop/coach/<their account>` in the database, and this takes it off. The
   database's rules are what make that safe: a client may write only to their
   own slot and read none of it, and only this account may read the shelf or
   clear it. CLOUD.md has the block.

   Nothing new happens to the data. A parcel holds the same bag the file
   always held, so it goes through the same `takeFile` and merges on
   `updated_at` like any sync. The transport changed; the rules about what a
   client's rows are and where they land did not.

   A parcel is cleared only AFTER its rows are in. Until COACH has taken it,
   that parcel is the only copy anywhere but the client's own phone, and a
   send that vanished because the read half worked and the write half did not
   is exactly the silent loss this suite is built against. */

/* Since cloud.js 0.2.0 (2026-09-30) a client's sends sit in an in-tray, a
   parcel each: a session is `train@1`, a check-in is `ci-<date>@data` for
   the answers and one `ci-<date>@<pose>` per photo. One SEND is one group,
   the part before the @, and that is what the button counts.

   Photos live on the PC. Tom, 2026-09-24: "Client photos live on the PC."
   Live sync never carries a photo, so one taken in on a phone would stay on
   the phone. COACH on an iPhone, iPad or Android phone takes the training
   and the answers and leaves the photos in the tray for COACH on the PC,
   and says how many it left. It knows a photo by its name, so it never
   downloads one it is leaving. */
const photosHere = () => ui.photosHere();

const isPhoto = p => !p.legacy && /^ci-/.test(p.grp || '') && !/@data$/.test(p.id || '');
const sendsIn = l => { const s = {}; l.forEach(p => { s[p.from + '|' + (p.legacy ? '' : p.grp)] = 1; }); return Object.keys(s).length; };

/* "It is in", from a client's TRAIN (1.0.46). Not a send: never counted and
   taken by itself. Believed only from the account on the card it names; one
   that fits no card stays in the tray. */
const isGot = p => !p.legacy && p.grp === 'got';
function takeGot(list) {
  return Rec.whole().then(() => Promise.all(list.map(n => (n.body !== undefined ? Promise.resolve(n) : Cloud.fetch(n.from, n.id)).then(p => {
    const b = p && p.body, key = b && String(b.id || ''), v = key && Rec.get('cprog', null, key);
    const who = v && people()[key.slice(2)];
    if (!v || b.kind !== 'motherbase-got' || clientProgKey(key.slice(2)) !== key || !who || who.uid !== p.from) return;
    if (!Date.parse(b.at) || !Date.parse(b.sent)) return;
    if (!v.got || v.got.sent < b.sent) Rec.patch('cprog', null, key, { got: { sent: b.sent, at: b.at } });
    return Cloud.took(p.from, p.id);
  }).catch(() => {}))));
}

/* `loud` is a press. Quiet is the look on load, which may only change the
   button: a shelf that cannot be read on a device with no signal is not an
   error worth a message nobody asked for. The quiet look reads names only. */
function lookShelf(loud) {
  if (!window.Cloud || !Cloud.waiting) {
    ui.sends(0, 'Live sync is not set up here');
    if (loud) ui.toast('Live sync is not set up on this device', { bad: true });
    return Promise.resolve();
  }
  const names = Cloud.list ? Cloud.list() : Cloud.waiting();
  return names.then(list => {
    const got = list.filter(isGot);
    if (got.length) { takeGot(got); list = list.filter(p => !isGot(p)); }
    const here = photosHere();
    const want = list.filter(p => here || !isPhoto(p)), left = list.length - want.length;
    /* on a phone, photos waiting for the PC are not something to press for */
    ui.sends(sendsIn(want), left ? left + (left === 1 ? ' photo waits' : ' photos wait') + ' for COACH on the PC' : '');
    if (!loud) return takeKnown(want, left);
    if (!want.length) { ui.toast(left ? left + (left === 1 ? ' photo waits' : ' photos wait') + ' for COACH on the PC' : 'Nothing waiting'); return; }
    return takeShelf(want, left);
  }, e => {
    const m = (e && e.message) || 'the shelf could not be read';
    ui.sends(0, m);
    if (loud) ui.toast(esc(m), { bad: true });
  });
}

/* A send from a client COACH already knows goes in by itself (1.0.48). Tom,
   2026-12-30: "can we somehow automate this?" Known means the parcel names a
   card and came from the account tied to that card; anything else waits
   under Sends for a press, since taking it could make a card or tie an
   account. One that will not read is tried once and left there too. Nothing
   on screen moves but the client's own numbers. */
const tried = {};
let taking = false;
function takeKnown(want, left) {
  const uids = {}; Object.values(people()).forEach(p => { if (p.uid) uids[p.uid] = 1; });
  const id = p => p.from + '|' + p.id + '|' + (p.at || '');
  const mine = want.filter(p => !p.legacy && uids[p.from] && !tried[id(p)]);
  if (taking || !mine.length) return;
  taking = true;
  const names = {};
  return Rec.whole().then(() => mine.reduce((q, n) => q.then(() => Cloud.fetch(n.from, n.id)).then(p => {
    if (!p) return;
    tried[id(n)] = 1;
    const who = p.body && people()[String(p.body.pid)];
    if (!who || who.uid !== p.from) return;
    const r = takeFile(p.body, who.box);
    if (r.fresh) names[who.name || 'Client'] = 1;
    return Cloud.took(p.from, p.id);
  }).catch(() => { tried[id(n)] = 1; }), Promise.resolve())).then(() => {
    taking = false;
    const who = Object.keys(names);
    if (who.length) { ui.toast('New from <b>' + who.map(esc).join(', ') + '</b>'); ui.draw(); }
    return lookShelf(false);
  }, () => { taking = false; });
}

/* Whose account sent it. A client's programs go back to their account's
   tray, `drop/client/<uid>`, and a send is the only place COACH learns it. */
function tie(pid, uid) {
  const p = pid && uid && people()[pid];
  if (p && p.uid !== uid) Rec.patch('cperson', null, pid, { uid: uid });
}

function takeShelf(list, left) {
  let fresh = 0, bad = 0, last = null;
  const grps = {};
  return list.reduce((p, n) => p.then(() => (n.body !== undefined ? Promise.resolve(n) : Cloud.fetch(n.from, n.id)).then(parcel => {
    if (!parcel) return;   /* taken on another device a moment ago */
    let res = null;
    try { res = parcel.body ? takeFile(parcel.body, 'online') : null; } catch (e) { res = null; }
    if (!res) { bad++; return; }
    grps[parcel.from + '|' + (parcel.legacy ? '' : parcel.grp)] = 1; fresh += res.fresh; last = res;
    tie(res.pid, parcel.from);
    return Cloud.took(parcel.from, parcel.legacy ? undefined : parcel.id).catch(() => {});
  }, () => { bad++; })), Promise.resolve()).then(() => {
    const took = Object.keys(grps).length;
    if (last) {
      sel = last.pid; Rec.setting(APP.id, 'sel', sel);
      const who = people()[sel]; if (who) { box = who.box || 'one'; Rec.setting(APP.id, 'box', box); }
    }
    const parts = [];
    if (took) parts.push('<b>' + took + '</b> in, ' + (fresh ? fresh + ' new rows' : 'nothing new'));
    if (bad) parts.push(bad + ' could not be read and ' + (bad === 1 ? 'was' : 'were') + ' left on the shelf');
    if (left) parts.push(left + (left === 1 ? ' photo waits' : ' photos wait') + ' for COACH on the PC');
    ui.toast(parts.join('. ') || 'Nothing taken', { bad: !took });
    ui.draw();
    return lookShelf(false);
  });
}

/* FORGE's SEND puts a program on a client, their `cprog c-<pid>` with
   `from: 'f-<id>'`, and saves a file, and has no way of its own to reach
   their TRAIN. So it goes on from here: a client whose account COACH knows,
   whose program came from FORGE and whose days are newer than both COACH's
   own last edit (`ed`) and the last time it went (`dl`), gets it in their
   tray. Wherever COACH is open, on any of Tom's devices, once. */
function forgeOut() {
  if (!window.Cloud || !Cloud.give || !Cloud.ready || !Cloud.ready() || !Rec.hydrated) return;
  Object.entries(people()).forEach(([pid, p]) => {
    const key = clientProgKey(pid), v = p.uid && Rec.get('cprog', null, key);
    if (!v || String(v.from || '').indexOf('f-') !== 0) return;
    if (!(fieldAt('cprog', key, 'days') > Math.max(+v.ed || 0, +v.dl || 0) + 1500)) return;
    Rec.patch('cprog', null, key, { dl: Date.now() });
    Cloud.give(p.uid, 'prog@' + key, 'program', fileOf(key), 'to ' + (p.name || 'the client')).then(r => {
      ui.toast('<b>' + esc(v.name || 'Program') + '</b> ' + (r.left ? 'waits to go to ' : 'went to ') + esc(p.name || 'the client') + '’s TRAIN');
    }, () => {});
  });
}

/** what every draw starts with: the pairs, and a pick that is still a client */
function settle() {
  link();
  if (sel && !people()[sel] && !coming()) sel = '';
}

g.CoachBook = {
  ui,
  CI_TYPES, clock, commas, BOXES, SLOTS, esc, opt, unit, KG_LB, show, toKg, e1, people, clientsIn, own, setCounts,
  setsOf, exOf, goesBelow, isAssisted, bwList, bwOn, rangeSets, loadOf, ciBare, ciTitle, ciFields, ciDates, ciVal,
  ciPhoto, ciNum, ciChange, DECOYS, decoysOn, setDecoys, hideDecoys, FIRST, frontOnce, freeSlot, normName, fieldAt,
  creatureFor, coming, link, slugOf, coachSets, billsBySession, countSession, boot, goBox, stepBox, MAP, SETNUM,
  plain, takeCheckin, takeFile, lostLifts, mendNames, KEEP, realName, keepSoon, whole, keepAll, takeBags, saveClient,
  stepSay, setStep, moveTo, pickClient, clientItems, sessionText, boxSay, dropSlot, emptyItems, decoyItems, warmSet,
  lasted, sessionsOf, liftsOf, blocksFor, blockNow, blockWeek, blockSay, blockLifts, conv5, signed, strengthSay,
  stepBlock, strengthItems, andCard, allTimeSay, weekStartOf, DOW, kShort, inUnit, dm, weekSay, stepWeek, weekItems,
  dayItems, setText, sessionNumbers, sentLine, recentSay, moreRecent, sessionItems, nameSay, noneSay, checkinSay,
  showCheckin, progs, clientProgKey, blankDay, saveProg, PLAN, exLabel, fileOf, isForge, planLine, forgeSay, sendProg,
  useFor, noSet, noEx, daysOf, onDays, renameProg, renameProgDay, addProgDay, addEx, setEx, dropEx, dropProgDay, swap,
  progDayItems, exItems, editorSay, firstSay, progList, openProg, progItems, photosHere, isPhoto, sendsIn, isGot,
  takeGot, lookShelf, tried, takeKnown, tie, takeShelf, forgeOut, settle,
  /** what is on screen, as plain names on `to` */
  share(to) {
    const V = { box: [() => box, x => { box = x; }], sel: [() => sel, x => { sel = x; }], tab: [() => tab, x => { tab = x; }],
      view: [() => view, x => { view = x; }], editing: [() => editing, x => { editing = x; }] };
    Object.keys(V).forEach(k => Object.defineProperty(to, k, { get: V[k][0], set: V[k][1], configurable: true }));
  },
};
g.CoachBook.share(g.CoachBook);
boot();
})(typeof window !== 'undefined' ? window : globalThis);
