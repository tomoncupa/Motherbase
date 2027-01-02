/* ══════════════════════ MOTHERBASE · RECORDS ══════════════════════
   The one store. Every app reads and writes through this and nothing else
   touches storage directly.

   THE RULE, from the brief: everything persists as independently addressable
   rows, never as one blob. A blob is how SystemOS died — one big JSON synced
   with last-write-wins, so one device silently ate the other's day.

     { id, user_id, type, date, key, payload, updated_at, deleted }

   • `id` is derived from user+type+date+key, so the same fact written on two
     devices is the same row and a merge is a comparison, not a guess.
   • `updated_at` decides conflicts: the newer write wins, per row. A row that
     has been edited also knows when each field changed, and two versions of
     it merge a field at a time. See FIELD TIMES below.
   • `deleted` is a tombstone. Rows are never removed, or a deletion cannot
     travel anywhere.
   • one row per field per day. Finer is theatre; coarser is a blob.

   Storage is one localStorage entry PER ROW (`mb.r.<id>`) — addressable in
   storage too, not just in the API. Reads are synchronous and instant, which
   is what the logging loop needs.

     <script src="shared/day.js"></script>
     <script src="shared/records.js"></script>
     Rec.declare('block', ['lane','item','routine']);   // what this app owns
*/
(function (g) {
'use strict';

const PREFIX = 'mb.r.';
const USER = 'local';                 /* every row carries it from day one, so accounts change nothing */
const CH = 'motherbase';

/* ── storage adapter: window.storage if the host provides one, else localStorage ── */
const Store = {
  get(k) { return g.storage && g.storage.getItem ? g.storage.getItem(k) : localStorage.getItem(k); },
  set(k, v) { return g.storage && g.storage.setItem ? g.storage.setItem(k, v) : localStorage.setItem(k, v); },
  del(k) { return g.storage && g.storage.removeItem ? g.storage.removeItem(k) : localStorage.removeItem(k); },
  keys() {
    const s = g.storage && g.storage.length != null ? g.storage : localStorage, out = [];
    for (let i = 0; i < s.length; i++) { const k = s.key(i); if (k && k.indexOf(PREFIX) === 0) out.push(k); }
    return out;
  },
};

/* ══════════════ where the rows actually live ══════════════

   localStorage is about 5MB and it is the only storage that can be read
   synchronously. Every app in this suite reads the store on the line after it
   loads it, so that synchronous read is not a detail — it is the API.

   5MB is also not enough. STATUS keeps photographs of labels, ARC keeps pasted
   images on its nodes, and either one fills the whole allowance on its own.
   ARC avoided the problem by keeping its own IndexedDB and staying outside the
   store entirely, which is the exact exception this change exists to remove.

   So: both. The in-memory picture stays the single source of truth and stays
   synchronous. localStorage is the FAST half — written where a row fits, and
   read at boot so the first paint has data with no waiting. IndexedDB is the
   BIG half — written always, read straight after boot, and merged in.

   The merge is what makes that safe rather than clever. Every row carries
   updated_at, merge is idempotent and newer-wins per row, so a late arrival
   from IndexedDB cannot undo anything and cannot double anything. A row too
   big for localStorage is simply absent from the first paint and present a few
   milliseconds later, which is what Rec.ready() is for and why STATUS and
   TRAIN already wait on it.

   Nothing is lost if IndexedDB is unavailable: writes fall back to
   localStorage alone, which is exactly the behaviour before this existed. */
/* ── FILES BESIDE THE ROWS (2027-01-01) ──

   A full-size photo is 5 to 10 MB. As a row it would be read into memory on
   every open and written out as text in every backup. So the file itself sits
   in a database of its own, as the bytes it came as, read one at a time by
   name, and the row it belongs to says it exists. On this device only: never
   synced, never in a backup, so a row that says there is a file must still
   read well when `get` hands back null. Every call answers a promise. */
const FILES = (() => {
  let dbp = null;
  const open = () => dbp || (dbp = new Promise((res, rej) => {
    const q = g.indexedDB.open('motherbase-files', 1);
    q.onupgradeneeded = () => q.result.createObjectStore('files');
    q.onsuccess = () => res(q.result);
    q.onerror = () => { dbp = null; rej(q.error); };
  }));
  const run = (mode, fn) => open().then(d => new Promise((res, rej) => {
    const t = d.transaction('files', mode), q = fn(t.objectStore('files'));
    t.oncomplete = () => res(q.result);
    t.onerror = t.onabort = () => rej(t.error || new Error('the file could not be kept'));
  }));
  return {
    /* the bytes and the type, never the Blob itself: Safari refuses to store a
       Blob in a private window (seen in WebKit 2027-01-02) */
    put: (name, blob) => blob.arrayBuffer().then(b => run('readwrite', s => s.put({ b: b, type: blob.type }, name))).then(() => true),
    get: name => run('readonly', s => s.get(name)).then(f => f ? new Blob([f.b], { type: f.type }) : null),
    del: name => run('readwrite', s => s.delete(name)).then(() => true),
    names: () => run('readonly', s => s.getAllKeys()),
    /** every file whose name starts with `pre`, or all of them */
    clear: pre => run('readwrite', s => pre ? s.delete(g.IDBKeyRange.bound(pre, pre + '\uffff')) : s.clear()).then(() => true),
  };
})();

const IDBNAME = 'motherbase', IDBSTORE = 'rows';
const IDB = (() => {
  let dbp = null, dead = false;
  function open() {
    if (dead) return Promise.reject();
    if (dbp) return dbp;
    dbp = new Promise((res, rej) => {
      let q;
      try { q = g.indexedDB.open(IDBNAME, 1); } catch (e) { dead = true; rej(e); return; }
      q.onupgradeneeded = () => {
        const d = q.result;
        if (!d.objectStoreNames.contains(IDBSTORE)) d.createObjectStore(IDBSTORE);
      };
      q.onsuccess = () => res(q.result);
      q.onerror = () => { dead = true; rej(q.error); };
    });
    return dbp;
  }
  return {
    get available() { return !dead && typeof g.indexedDB !== 'undefined'; },
    /* every row, in one pass */
    all() {
      return open().then(d => new Promise((res, rej) => {
        const t = d.transaction(IDBSTORE).objectStore(IDBSTORE).getAll();
        t.onsuccess = () => res(t.result || []);
        t.onerror = () => rej(t.error);
      }));
    },
    /* Every row whose id sits in [lo, hi): one type's rows, since an id is
       `local|<type>|<date>|<key>` and '}' is the character after '|'. */
    range(lo, hi) {
      return open().then(d => new Promise((res, rej) => {
        const t = d.transaction(IDBSTORE).objectStore(IDBSTORE).getAll(g.IDBKeyRange.bound(lo, hi, false, true));
        t.onsuccess = () => res(t.result || []);
        t.onerror = () => rej(t.error);
      }));
    },
    /* Every row EXCEPT the id ranges given ([[lo, hi], ...], sorted): the
       gaps between them, read in one transaction. With no ranges, all(). */
    allBut(skip) {
      if (!skip.length || !g.IDBKeyRange) return this.all();
      return open().then(d => new Promise((res, rej) => {
        const st = d.transaction(IDBSTORE).objectStore(IDBSTORE), K = g.IDBKeyRange, qs = [];
        qs.push(K.upperBound(skip[0][0], true));
        for (let i = 0; i + 1 < skip.length; i++) qs.push(K.bound(skip[i][1], skip[i + 1][0], false, true));
        qs.push(K.lowerBound(skip[skip.length - 1][1]));
        const out = []; let left = qs.length, failed = false;
        qs.forEach(q => {
          const t = st.getAll(q);
          t.onsuccess = () => { if (t.result) for (let i = 0; i < t.result.length; i++) out.push(t.result[i]); if (!--left && !failed) res(out); };
          t.onerror = () => { if (!failed) { failed = true; rej(t.error); } };
        });
      }));
    },
    /* only the id ranges given, in one transaction: a page that says which
       types it reads (A PAGE'S OWN LIST) */
    only(ranges) {
      return open().then(d => new Promise((res, rej) => {
        const st = d.transaction(IDBSTORE).objectStore(IDBSTORE), out = [];
        let left = ranges.length, failed = false;
        if (!left) { res(out); return; }
        ranges.forEach(x => {
          const t = st.getAll(g.IDBKeyRange.bound(x[0], x[1], false, true));
          t.onsuccess = () => { if (t.result) for (let i = 0; i < t.result.length; i++) out.push(t.result[i]); if (!--left && !failed) res(out); };
          t.onerror = () => { if (!failed) { failed = true; rej(t.error); } };
        });
      }));
    },
    /* a range read `n` rows at a time, each handed to `fn` in its own turn, so
       a tap gets in between pages of a type thousands of rows long */
    pages(lo, hi, n, fn) {
      return open().then(d => new Promise((res, rej) => {
        (function next(from, first) {
          const t = d.transaction(IDBSTORE).objectStore(IDBSTORE).getAll(g.IDBKeyRange.bound(from, hi, !first, true), n);
          t.onsuccess = () => {
            const l = t.result || [];
            try { fn(l); } catch (e) { rej(e); return; }
            if (l.length < n || !l[l.length - 1].id) { res(); return; }
            setTimeout(() => { try { next(l[l.length - 1].id, false); } catch (e) { rej(e); } }, 0);
          };
          t.onerror = () => rej(t.error);
        })(lo, true);
      }));
    },
    /* the types held, one hop of a key cursor each, reading no row */
    types() {
      return open().then(d => new Promise((res, rej) => {
        const out = [], t = d.transaction(IDBSTORE).objectStore(IDBSTORE).openKeyCursor();
        t.onsuccess = () => {
          const c = t.result;
          if (!c) { res(out); return; }
          const p = String(c.key).split('|');
          if (p.length < 2) { c.continue(); return; }
          if (p[0] === USER) out.push(p[1]);
          c.continue(p[0] + '|' + p[1] + '}');
        };
        t.onerror = () => rej(t.error);
      }));
    },
    /* take one type's rows out, both kinds, in one transaction */
    delRange(lo, hi) {
      return open().then(d => new Promise((res, rej) => {
        const tx = d.transaction(IDBSTORE, 'readwrite');
        tx.objectStore(IDBSTORE).delete(g.IDBKeyRange.bound(lo, hi, false, true));
        tx.oncomplete = res; tx.onerror = () => rej(tx.error);
      }));
    },
    /* one transaction for a burst of writes: an import is twelve thousand rows
       and twelve thousand transactions is minutes of work to say one thing */
    put(list, gone) {
      return open().then(d => new Promise((res, rej) => {
        const tx = d.transaction(IDBSTORE, 'readwrite'), st = tx.objectStore(IDBSTORE);
        list.forEach(r => st.put(r, r.id));
        (gone || []).forEach(id => st.delete(id));
        tx.oncomplete = res;
        tx.onerror = () => rej(tx.error);
      }));
    },
    wipe() {
      return open().then(d => new Promise((res, rej) => {
        const tx = d.transaction(IDBSTORE, 'readwrite');
        tx.objectStore(IDBSTORE).clear();
        tx.oncomplete = res; tx.onerror = () => rej(tx.error);
      }));
    },
  };
})();

/* Writes are queued and flushed on the next turn, so a burst costs one
   transaction. Nothing waits on the flush: the memory picture is already
   correct and localStorage already has whatever fits. */
const idbQ = Object.create(null), idbGone = Object.create(null);
let idbT = null, lastPut = Promise.resolve();
function idbPush(r, deleting) {
  if (!IDB.available) return;
  if (deleting) { delete idbQ[r.id]; idbGone[r.id] = 1; }
  else { delete idbGone[r.id]; idbQ[r.id] = r; }
  if (idbT) return;
  idbT = setTimeout(() => {
    idbT = null;
    const list = Object.keys(idbQ).map(k => idbQ[k]);
    const gone = Object.keys(idbGone);
    Object.keys(idbQ).forEach(k => delete idbQ[k]);
    Object.keys(idbGone).forEach(k => delete idbGone[k]);
    if (!list.length && !gone.length) return;
    lastPut = IDB.put(list, gone).catch(e => {
      console.warn('[records] indexeddb write failed', e);
      /* a row whose fast-half copy was given up for this one is now nowhere */
      lostRows(list.filter(r => { try { return Store.get(PREFIX + r.id) == null; } catch (x) { return true; } }).length);
    });
  }, 60);
}

/* ── rows that reached neither half ──

   Tom's Chrome, 2026-09-30: localStorage full at 5.15M characters and every
   IndexedDB open answering "Internal error". A row arriving then lived in
   memory only, gone on the next load, and live sync had already marked it
   received, so it never came down again. Two weeks of rows went that way.
   The store cannot save what it has nowhere to put, but it can say so:
   `Rec.unkept()` counts, and `Rec.onUnkept(fn)` hears each loss. */
let unkept = 0;
const unkeptFns = [];
function lostRows(n) {
  if (!n) return;
  unkept += n;
  unkeptFns.forEach(f => { try { f(unkept); } catch (e) { console.warn('[records]', e); } });
}

const rows = Object.create(null);      /* id -> row, the live picture */
/* type -> {id: 1}, kept in step with `rows` by keep() and drop() below, so a
   read of one type walks that type and not the whole store. Rec.all(type)
   used to visit every row in memory to find one type; the home screen calls
   it hundreds of times a draw, and TRAIN's twelve thousand sets made each
   call a scan of twelve thousand rows. Every write here goes through the two
   helpers, and nothing else touches `rows` directly. */
const byType = Object.create(null);
/* and type -> date -> {id: 1}, because "this type on this day" is the read
   the widgets make most: a week of sets, a day of spends, a day of ticks */
const byDay = Object.create(null);
/* type -> its rows' ids in the order `all` hands them back, by date and then
   key. A row's place never moves while it lives, so the list is only sorted
   again after an id comes or goes. Sorting twelve thousand sets on every read
   was most of the time TRAIN took to open (2026-12-31). */
const inOrder = Object.create(null);
const byDate = (a, b) => a.date === b.date ? 0 : (a.date || '') < (b.date || '') ? -1 : 1;
const placed = (a, b) => byDate(a, b) || a.key.localeCompare(b.key);
function orderOf(type) {
  if (inOrder[type]) return inOrder[type];
  /* day by day: sorting the days, then each day's few rows, asks a third of
     the questions that sorting them all at once does */
  const days = byDay[type] || {}, out = [], byKey = (a, b) => rows[a].key.localeCompare(rows[b].key);
  Object.keys(days).sort().forEach(d => {
    const ids = Object.keys(days[d]);
    if (ids.length > 1) ids.sort(byKey);
    for (let i = 0; i < ids.length; i++) out.push(ids[i]);
  });
  return (inOrder[type] = out);
}
/* the first of `ids` dated `from` or later */
function firstFrom(ids, from) {
  let lo = 0, hi = ids.length;
  while (lo < hi) { const mid = (lo + hi) >> 1; if ((rows[ids[mid]].date || '') < from) lo = mid + 1; else hi = mid; }
  return lo;
}
/* type -> how many times a row of it was written, replaced or dropped here */
const turns = Object.create(null);
function unindex(r) {
  turns[r.type] = (turns[r.type] || 0) + 1;
  delete inOrder[r.type];
  if (byType[r.type]) delete byType[r.type][r.id];
  const d = byDay[r.type] && byDay[r.type][r.date || ''];
  if (d) delete d[r.id];
}
function keep(r) {
  const was = rows[r.id];
  turns[r.type] = (turns[r.type] || 0) + 1;
  if (was && (was.type !== r.type || (was.date || '') !== (r.date || ''))) unindex(was);
  if (!was || was.type !== r.type || was.key !== r.key) delete inOrder[r.type];
  rows[r.id] = r;
  (byType[r.type] || (byType[r.type] = Object.create(null)))[r.id] = 1;
  const days = byDay[r.type] || (byDay[r.type] = Object.create(null));
  (days[r.date || ''] || (days[r.date || ''] = Object.create(null)))[r.id] = 1;
}
function drop(id) {
  const r = rows[id];
  if (!r) return;
  unindex(r);
  delete rows[id];
}
const idsOf = type => byType[type] ? Object.keys(byType[type]) : [];
const idsOn = (type, date) => (byDay[type] && byDay[type][date || '']) ? Object.keys(byDay[type][date || '']) : [];
const owners = Object.create(null);    /* type -> app id, so a bug is a warning not a mystery */
let me = 'app', subs = [], bc = null, booted = false, hydrated = false;

const now = () => new Date().toISOString();
/* A new version of a row is always LATER than the version it replaces.

   Found 2026-09-16, watched: ARC wrote a map row and deleted it inside one
   millisecond, so the live row and its tombstone carried the same updated_at.
   Another page on the origin heard the live row first and wrote it into the
   storage every page shares, then heard the tombstone, saw an equal time and
   kept what it had. The deleted map came back, in both halves, for every page.
   A person cannot save and delete inside a millisecond; code does it all the
   time, and the home screen keeps every app it has opened in a frame, so there
   is nearly always another page listening.

   So a write is stamped at least one millisecond past the row's own previous
   time. One writer's versions of one row are then in order however fast they
   come, and a delete followed by a re-create inside a millisecond keeps the
   re-create too. The clock only moves ahead for that one row, and only by the
   milliseconds that were actually crowded. */
/* STARTERS. What an app puts in an empty store (STATUS's measures, TRAIN's
   lifts) is nobody's choice yet, so it must lose to anything a person set on
   another device. Written inside Rec.seed, a new row is dated SEED_AT and a
   filled-in one a millisecond past what it was. Found 2027-01-02: a second
   device opened before signing in wrote its starters with today's time, and
   they put kg back to lb, renamed lifts back and brought deleted ones back. */
const SEED_AT = '2000-01-01T00:00:00.000Z';
let seeding = 0;
function later(prev) {
  if (seeding) {
    const was = prev ? Date.parse(prev.updated_at) : NaN;
    return isFinite(was) ? new Date(was + 1).toISOString() : SEED_AT;
  }
  const t = now();
  const p = prev ? Date.parse(prev.updated_at) : NaN;
  return isFinite(p) && p >= Date.parse(t) ? new Date(p + 1).toISOString() : t;
}
const clean = s => String(s == null ? '' : s).replace(/\|/g, '-');
const rowId = (type, date, key) => USER + '|' + clean(type) + '|' + clean(date || '') + '|' + clean(key);
const alive = r => r && !r.deleted;

/* ══════════════ FIELD TIMES ══════════════

   Tom, 2026-09-15, on two devices each changing a different part of the same
   thing before they meet: "go". Until then the newer ROW won whole, so a phone
   that changed a food's protein and a laptop that renamed it kept one of the
   two edits and quietly lost the other.

   So a row that is EDITED after it was made remembers when each top-level
   field last changed: `ft` {field: ms}, and `fb`, the moment the row stood at
   before its first edit, which is the time of every field `ft` does not name.
   Two versions of one row then merge a field at a time, the newer field
   winning, and both edits survive. A row never edited carries neither, so an
   ordinary logged meal costs nothing extra, and two rows with no field times
   still merge whole exactly as they always have.

   Lists join. An `ev` row keeps a day's readings as one list, and two devices
   each adding a weigh-in would otherwise be two edits of one field. Entries
   are matched on their `t`, and an entry taken out leaves `gone` {t: ms}
   behind, so joining two lists cannot bring a deleted reading back. A copy of
   the app from before this leaves no `gone`, so a reading it removed can come
   back once; the next removal on a current copy sticks.

   What stays whole. A deleted row against a live one is the newer row
   winning, as before. `tick` is one cell and one fact. `set` is twelve
   thousand rows the record pass rewrites together, where a time per field
   would cost more storage than two phones editing one set could ever save.

   The Google Sheet needs nothing new: its save tab keeps each row whole, times
   and all, and every merge happens here. */
const WHOLE_ROW = { tick: 1, set: 1 };
const LISTS = { ev: { field: 'e', id: 't' } };
const msOf = iso => Date.parse(iso) || 0;
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
/* JSON with keys in order, so the same content always compares equal */
function canon(v) {
  if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
  if (isObj(v)) return '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}';
  return JSON.stringify(v === undefined ? null : v);
}
const fieldTime = (r, k) => r.ft ? (r.ft[k] != null ? r.ft[k] : (r.fb || 0)) : msOf(r.updated_at);

/* What a write changed, as field times to put on the row. `was` is the
   payload as last written, from the snapshot, because a caller can have
   mutated the live object in place. null when the row stays whole. */
function stampFields(prev, was, type, payload, at) {
  if (WHOLE_ROW[type] || !prev || prev.deleted || !isObj(was) || !isObj(payload)) return null;
  const t = msOf(at);
  const ft = Object.assign({}, prev.ft || null);
  let moved = false;
  Object.keys(was).concat(Object.keys(payload)).forEach(k => {
    if (canon(was[k]) !== canon(payload[k])) { ft[k] = t; moved = true; }
  });
  if (!moved) return null;
  const out = { ft: ft, fb: prev.ft ? (prev.fb || 0) : msOf(prev.updated_at) };
  const L = LISTS[type];
  let gone = prev.gone ? Object.assign({}, prev.gone) : null;
  if (L && Array.isArray(was[L.field])) {
    const still = {};
    (Array.isArray(payload[L.field]) ? payload[L.field] : []).forEach(x => { if (x && x[L.id] != null) still[x[L.id]] = 1; });
    was[L.field].forEach(x => {
      if (x && x[L.id] != null && !still[x[L.id]]) { gone = gone || {}; gone[x[L.id]] = t; }
    });
  }
  if (gone) out.gone = gone;
  return out;
}

/* Two live versions of one row, a field at a time. null when the whole-row
   rule applies: a deleted side, a type kept whole, no field times on either
   side, or a payload that is not an object. */
function combine(a, b) {
  if (a.deleted || b.deleted || WHOLE_ROW[a.type]) return null;
  if (!a.ft && !b.ft) return null;
  if (!isObj(a.payload) || !isObj(b.payload)) return null;
  const ta = msOf(a.updated_at), tb = msOf(b.updated_at);
  /* A tie is settled by content, so both devices settle it the same way and
     end up holding the same row. */
  const newer = ta !== tb ? (ta > tb ? a : b) : (canon(a.payload) >= canon(b.payload) ? a : b);
  /* The newer field wins. At the same millisecond, a side that edited the field
     beats a side that only carries it from before its first edit; the smoke
     check that makes and edits a row inside one millisecond found this. */
  const named = (r, k) => !!(r.ft && r.ft[k] != null);
  const pick = k => {
    const x = fieldTime(a, k), y = fieldTime(b, k);
    if (x !== y) return x > y ? a : b;
    if (named(a, k) !== named(b, k)) return named(a, k) ? a : b;
    return newer;
  };
  const keys = {};
  [a, b].forEach(r => Object.keys(r.payload).concat(Object.keys(r.ft || {})).forEach(k => { keys[k] = 1; }));
  const payload = {}, ft = {};
  Object.keys(keys).forEach(k => {
    const win = pick(k);
    if (own(win.payload, k)) payload[k] = win.payload[k];
    ft[k] = Math.max(fieldTime(a, k), fieldTime(b, k));
  });
  let gone = null;
  [a, b].forEach(r => {
    if (r.gone) Object.keys(r.gone).forEach(id => { gone = gone || {}; gone[id] = Math.max(gone[id] || 0, r.gone[id]); });
  });
  const L = LISTS[a.type];
  if (L && (Array.isArray(a.payload[L.field]) || Array.isArray(b.payload[L.field]))) {
    const win = pick(L.field), lose = win === a ? b : a, byId = {}, loose = [];
    [lose, win].forEach(r => (Array.isArray(r.payload[L.field]) ? r.payload[L.field] : []).forEach(x => {
      if (x && x[L.id] != null) byId[x[L.id]] = x;
      else if (r === win) loose.push(x);
    }));
    payload[L.field] = Object.keys(byId)
      .filter(id => !(gone && gone[id] != null))
      .map(id => byId[id])
      .sort((x, y) => (x[L.id] > y[L.id] ? 1 : x[L.id] < y[L.id] ? -1 : 0))
      .concat(loose);
  }
  const out = Object.assign({}, newer, {
    payload: payload, ft: ft,
    fb: Math.max(a.ft ? (a.fb || 0) : ta, b.ft ? (b.fb || 0) : tb),
  });
  if (gone) out.gone = gone; else delete out.gone;
  return out;
}
const sameRow = (x, y) =>
  canon([x.payload, x.ft || null, x.fb || 0, x.gone || null, x.updated_at]) ===
  canon([y.payload, y.ft || null, y.fb || 0, y.gone || null, y.updated_at]);

/* Does `r` replace `prev`, when the two are versions of one row kept whole?

   The newer time wins. At the SAME time the answer used to be "keep what you
   have", which makes it depend on arrival order: two pages hearing the same
   two versions in a different order each kept a different one, and whichever
   wrote last put its answer in the shared storage. later() stops one writer
   ever making a tie, but two tabs or two devices really can write one row in
   the same millisecond, so a tie is decided by the rows themselves. A deletion
   beats a live row. Between two live rows, the same content comparison
   combine() settles its ties with. Every page and every device reaches the same
   answer whichever order the rows came in. Used by merge, by the read-back from
   IndexedDB, and by the date repair: every place a stored row can lose. */
function wins(r, prev) {
  if (!prev) return true;
  if (r.updated_at !== prev.updated_at) return r.updated_at > prev.updated_at;
  if (!!r.deleted !== !!prev.deleted) return !!r.deleted;
  if (r.deleted) return false;
  /* The same write, read back: every open meets each row twice, once in
     each half, at the same time with the same content. The snapshot says so
     in one stringify; the canonical form costs a key sort per object, and
     was 200ms of every open on a phone (2026-10-02). Equal never wins. */
  if (snap(prev.id) !== undefined && serial[prev.id] === JSON.stringify(r.payload)) return false;
  return canon(r.payload) > canon(prev.payload);
}

/* What each row's payload looked like the last time it was written.

   The "identical write is not a write" check used to compare against
   rows[id].payload, which sounds right and is not: get() hands out the stored
   object itself, so the universal read-modify-write —

       const t = TARGETS();      // the live stored object
       t.kcal = 2000;            // mutates the row in place
       S.set('targets', t);      // compares equal to itself

   — mutated the row in memory, compared it against the mutation, found no
   change, and never wrote to storage. Everything worked for the whole session
   and was gone on reopening. That is how a sheet URL and a calorie target both
   quietly refused to save.

   Comparing against a snapshot taken at write time cannot be fooled that way,
   because the snapshot is a string and nothing can reach in and alter it. */
const serial = {};
/* In Main Menu.exe the rows are the program's (NATIVE.md) and come in through
   Rec.take with their own text. The snapshot is made from it the first time a
   row is about to change, since nearly none ever is. */
const texts = {};
function snap(id) {
  if (serial[id] === undefined && texts[id] !== undefined) {
    serial[id] = JSON.stringify(JSON.parse(texts[id]).payload); delete texts[id];
  }
  return serial[id];
}

/* Roughly the largest row worth putting in a 5MB drawer. Past this it lives in
   IndexedDB only and arrives on the second pass — which is invisible unless it
   is the very first thing on screen. */
const LS_MAX = 64 * 1024;

function write(r) {
  keep(r);
  serial[r.id] = JSON.stringify(r.payload);
  if (g.mbNative) return;      /* nothing is stored here: the program keeps the row */
  idbPush(r, false);
  const j = JSON.stringify(r);
  /* A row too big for the fast half is not an error and must not look like
     one: IndexedDB has it, and this drawer is only ever a head start. */
  if (j.length > LS_MAX) { try { Store.del(PREFIX + r.id); } catch (e) {} return; }
  try { Store.set(PREFIX + r.id, j); }
  catch (e) {
    /* Out of room in the fast half. With IndexedDB behind it that is survivable
       — say so once and carry on rather than telling the app the write failed. */
    if (IDB.available) { try { Store.del(PREFIX + r.id); } catch (e2) {} return; }
    console.warn('[records] storage full', e); Rec.onfull && Rec.onfull(e);
    lostRows(1);
  }
}

/* ── news from another page is already old (2027-01-02) ──

   A page that writes a row puts it in the fast half itself and then tells the
   others, who hear it a moment later. In that moment the row can be written
   again: one page edits a set, a second deletes it, and a third, hearing the
   edit last, wrote the edit back over the delete. It put that right when the
   news of the delete came, but a page opened in between read the set as alive.
   So a row heard from a neighbour is checked against the stored copy first,
   and where that is newer it is the one taken. An edit that joins a field at a
   time still counts, so both are merged, oldest first. Only heard rows pay for
   the look; a save never does. */
function caughtUp(list) {
  const out = [];
  (list || []).forEach(r => {
    let s = null;
    try {
      const j = r && r.id && r.type ? Store.get(PREFIX + r.id) : null;
      /* nearly always the very write being told of */
      if (j && (j.indexOf('"updated_at":"' + r.updated_at + '"') < 0 || (!r.deleted && j.indexOf('"deleted":true') > 0))) s = JSON.parse(j);
    } catch (e) {}
    if (!s || s.id !== r.id || !wins(s, r)) { out.push(r); return; }
    if (combine(s, r)) out.push(r);
    out.push(s);
  });
  return out;
}

/* Callers get their own copy. A store that hands out live internal references
   is one aliasing bug away from losing data, and the payloads here are small
   enough that the clone costs nothing worth measuring. */
const copy = v => (v == null || typeof v !== 'object') ? v : JSON.parse(JSON.stringify(v));
/* ── THE REDRAW GATE ──
   Tom, 2026-11-29: "a lot of our visual issues come from things ending up
   redrawing a million times a second". Every app redraws from Rec.on, so the
   rule lives here, once, for all of them:
   • a write this page makes on its own (a tap) still answers at once, so the
     screen agrees with the finger in the same frame; more writes in the same
     run of code wait for the next frame, as one;
   • rows arriving from elsewhere (another tab, LIVE SYNC, a re-read) and any
     write made WHILE an app is answering are gathered and handed over at most
     once a frame. A redraw that writes, and so asks for another redraw, was a
     tight loop that froze the page; now it is one frame at a time, and the
     tripwire below names it;
   • a hidden page (a background tab, a minimised window) is handed its rows
     once a second, not every frame; it catches up the moment it shows. */
let gateRows = null, gateAll = false, gateOn = false, depth = 0;
function deliver(list) {
  trip(list);
  depth++;
  try { subs.slice().forEach(f => { try { f(list); } catch (e) { console.warn('[records]', e); } }); }
  finally { depth--; }
}
function gateRun() {
  if (!gateOn) return;
  gateOn = false;
  const all = gateAll, got = gateRows;
  gateAll = false; gateRows = null;
  if (all) deliver([]);
  if (got) { const by = Object.create(null); got.forEach(r => { by[r.id] = r; }); deliver(Object.keys(by).map(k => by[k])); }
}
function gate(list) {
  if (!list.length) gateAll = true; else (gateRows || (gateRows = [])).push.apply(gateRows, list);
  if (gateOn) return;
  gateOn = true;
  let hidden = false;
  try { hidden = !!g.document.hidden; } catch (e) {}
  setTimeout(gateRun, hidden ? 1000 : 100);
  if (!hidden && raf0) { try { raf0.call(g, gateRun); } catch (e) {} }
}
try { g.document.addEventListener('visibilitychange', () => { if (!g.document.hidden) gateRun(); }); } catch (e) {}

/* ── THE TRIPWIRE ──
   Counts, per page, how often the apps were told to redraw, how often a
   frame loop ran, and how many pieces of the screen were thrown away and
   rebuilt. Past a limit it says so in the console, once a minute, naming the
   page and what set it off. Rec.gate holds the counts for a sweep to read:
   Rec.gate.report() in the console, or read Rec.gate.trips. Nothing is
   stored or sent anywhere. */
const LIM = { tells: 20, frames: 50, swaps: 400 };
const G = { tells: 0, frames: 0, swaps: 0, loopSecs: 0, trips: [], sec: { tells: 0, frames: 0, swaps: 0, types: {} }, worst: { tells: 0, frames: 0, swaps: 0 } };
let lastSay = 0;
function trip(list) {
  G.tells++; G.sec.tells++;
  if (!list.length) G.sec.types['(re-read)'] = 1;
  else list.slice(0, 50).forEach(r => { if (r && r.type) G.sec.types[r.type] = 1; });
}
const raf0 = g.requestAnimationFrame;
try {
  if (raf0) g.requestAnimationFrame = function (fn) { return raf0.call(g, function (t) { G.frames++; G.sec.frames++; fn(t); }); };
} catch (e) {}
function watchSwaps() {
  try {
    const d = g.document;
    if (!g.MutationObserver || !d.body) return;
    new g.MutationObserver(ms => { for (let i = 0; i < ms.length; i++) { const n = ms[i].addedNodes.length; if (n) { G.swaps += n; G.sec.swaps += n; } } })
      .observe(d.body, { childList: true, subtree: true });
  } catch (e) {}
}
try { if (g.document.body) watchSwaps(); else g.document.addEventListener('DOMContentLoaded', watchSwaps); } catch (e) {}
function page() {
  try { return (g.document.title || g.location.pathname.split('/').slice(-2, -1)[0] || 'page').trim(); } catch (e) { return 'page'; }
}
setInterval(() => {
  const s = G.sec, why = [];
  ['tells', 'frames', 'swaps'].forEach(k => { if (s[k] > G.worst[k]) G.worst[k] = s[k]; });
  G.loopSecs = s.frames >= LIM.frames ? G.loopSecs + 1 : 0;
  if (s.tells > LIM.tells) why.push(s.tells + ' redraws from the store (' + Object.keys(s.types).join(', ') + ')');
  if (G.loopSecs >= 30 && G.loopSecs % 30 === 0) why.push('a frame loop running for ' + G.loopSecs + ' s');
  if (s.swaps > LIM.swaps) why.push(s.swaps + ' pieces of the screen rebuilt');
  if (why.length) {
    const t = { at: new Date().toISOString(), page: page(), hidden: !!(g.document && g.document.hidden), why: why };
    G.trips.push(t); if (G.trips.length > 50) G.trips.shift();
    if (Date.now() - lastSay > 60000) { lastSay = Date.now(); console.warn('[redraw tripwire] ' + t.page + ': ' + why.join('; ') + ' in one second'); }
  }
  G.sec = { tells: 0, frames: 0, swaps: 0, types: {} };
}, 1000);
G.limits = LIM;
G.report = () => ({ page: page(), worst: G.worst, totals: { tells: G.tells, frames: G.frames, swaps: G.swaps }, trips: G.trips.slice() });

/* A tap's write answers at once, but only the first write in one run of
   code: an app that saves 50 rows in a loop (BLOCK and WEALTH on open,
   measured 2026-11-29 at 59 and 54 redraws in one second) gets the first
   at once and the other 49 as one redraw on the next frame. */
let burst = false;
function announce(list, local) {
  if (local && !depth && !burst) {
    burst = true;
    Promise.resolve().then(() => { burst = false; });
    deliver(list);
  } else gate(list);
  if (local && bc) { try { bc.postMessage({ mb: 1, rows: list }); } catch (e) {} }
  if (local && (!list.length || !channelOk())) poke();
}
/* On a served address the channel reaches every page and frame of the
   origin and carries the rows themselves, so a poke on top of it only made
   each neighbour re-read the whole store: both halves, and all twelve
   thousand sets wherever they were in. Measured 2026-10-02 at a phone's
   speed: 660ms on the home screen for every write in any app it held, and
   BLOCK writes on every redraw. The poke stays for a folder open, where the
   channel may not cross frames, and for a write with no rows to carry (a
   wipe), which only a re-read can show. */
function channelOk() {
  try { return !!bc && /^https?:$/.test(g.location.protocol); } catch (e) { return false; }
}

/* ── neighbours, when there is no channel ──

   BroadcastChannel reaches every tab and frame on a served origin, and that is
   the whole story on localhost or on hosting. Opened straight from a folder it
   is not: a file:// page can be its own opaque origin, in which case the
   channel is a private line to itself, and the storage event does not reliably
   cross frames either. So a write in STATUS would land, and the home screen
   sitting around it would go on showing the old number until it was reloaded.

   postMessage has never needed the origins to match. A write pokes the frame
   above and any frames below, and each hop passes it on once so a sibling
   hears about it too. Nothing is sent but the poke: the storage underneath is
   shared, so a neighbour re-reads it for itself rather than being handed rows
   by whoever happens to be talking. A page that cannot be trusted with the
   store cannot be trusted to describe it either.

   Debounced, because it has to survive an import. Twelve thousand sets going
   in one Rec.set at a time is twelve thousand announcements, and a reload
   re-parses every row in storage — undebounced that is minutes of work to say
   one thing. The trailing edge says it once, after the burst. */
let pokeT = null, readT = null;
function send(msg, skip) {
  try { if (g.parent && g.parent !== g && g.parent !== skip) g.parent.postMessage(msg, '*'); } catch (e) {}
  try {
    const fr = g.document ? g.document.querySelectorAll('iframe') : [];
    for (let i = 0; i < fr.length; i++) {
      try { const w = fr[i].contentWindow; if (w && w !== skip) w.postMessage(msg, '*'); } catch (e) {}
    }
  } catch (e) {}
}
function poke() {
  if (pokeT) return;
  pokeT = setTimeout(() => { pokeT = null; send({ mb: 1, poke: 1 }); }, 150);
}

/* ── a date is YYYY-MM-DD, and nothing else ──

   `date` is half of every row's id, so anything else in that slot is not a
   badly formatted date — it is a different row. Two ids for one fact is the
   one failure this store exists to prevent.

   It got in through the Google Sheet. A date cell comes back from Apps Script
   as a Date object, `toISOString()` turned it into "2026-08-20T16:00:00.000Z",
   and the pull wrote that in as the date. Same task, same key, second row —
   and because the ISO string sorts AFTER the plain date it belongs to, the
   copy stayed invisible on its own day and then showed up alongside the
   original from the next day on. That is the STATUS journal doubling up
   carried tasks in future dates.

   Both ends are fixed in io.js. This is for the rows already written, and it
   runs at load because there is no other moment that covers every app.

   The timestamp is read back in LOCAL time, not sliced to its first ten
   characters. Apps Script converted the sheet's local midnight to UTC, so
   "2026-08-20T16:00:00.000Z" is the 21st in Manila and slicing it would file
   the row a day early — trading a duplicate for a quietly wrong date, which is
   worse. Where the two rows collide the newer `updated_at` wins, which is the
   same rule a merge already follows. */
const DATE_OK = /^\d{4}-\d{2}-\d{2}$/;
const pad2 = n => String(n).padStart(2, '0');
function localDate(ms) {
  const d = new Date(ms);
  return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
}
/* ── a row whose id names another type (2026-11-16) ──

   A row's id is built from its type, date and key, and `byType` files it
   under `type`. 769 of a COACH client's rows reached the PC's store as
   `local|cset|...` typed `set` (and `cex` as `exercise`, `csession`,
   `cexcat`), with the client's prefix gone from the key: exactly the copies
   TRAIN's `?client=` adapter hands out (`back()` in train/index.html), which
   keep the client's id and wear TRAIN's type. `Rec.all('set')` then counted
   253 client sets as Tom's. They arrived whole while the store came up with
   nearly nothing in it (14 to 16 Nov: Local Storage recreated, IndexedDB
   failing on a full disk), so nothing stood in their way.

   `merge` now refuses such a row (`fits`). This puts back any that are
   already stored: the type is read off the id, and the key off the id too
   when the id says one with a prefix the key has lost, but only when the
   result rebuilds the id exactly; anything else is left alone. It is a
   write, stamped now, so it reaches live sync and the copies elsewhere. */
/* the first test answers for every ordinary row without splitting its id: this
   runs on every row of every open */
const fits = r => {
  const id = String(r.id), i = id.indexOf('|');
  return (i > 0 && id.startsWith(r.type + '|', i + 1)) || id.split('|')[1] === clean(r.type);
};
let misfits = 0;
function repairTypes(only) {
  const fixed = [];
  for (const id in only || rows) {
    const r = rows[id];
    if (!r || fits(r)) continue;
    const p = String(id).split('|');
    if (p.length !== 4 || p[0] !== USER || p[2] !== clean(r.date || '')) continue;
    const ck = clean(r.key);
    let key = r.key;
    if (p[3] !== ck) {
      if (!(p[3].length > ck.length + 1 && p[3].slice(-(ck.length + 1)) === '-' + ck)) continue;
      key = p[3].slice(0, p[3].length - ck.length - 1) + '|' + (r.key == null ? '' : r.key);
    }
    if (rowId(p[1], r.date, key) !== id) continue;
    const t = now();
    const out = Object.assign({}, r, { type: p[1], key: key, updated_at: t > r.updated_at ? t : r.updated_at });
    write(out);
    fixed.push(out);
  }
  if (fixed.length) {
    console.warn('[records] put back the type of ' + fixed.length + ' row(s) whose id named another');
    announce(fixed, true);
  }
  return fixed.length;
}

/* `only`, an object of ids, looks at the rows just read instead of all of them */
function repairDates(only) {
  repairTypes(only);
  const bad = [];
  for (const id in only || rows) { const r = rows[id]; if (r && r.date && !DATE_OK.test(r.date)) bad.push(r); }
  if (!bad.length) return 0;
  let fixed = 0;
  bad.forEach(r => {
    const ms = Date.parse(r.date);
    /* unparseable is left exactly where it is — a row nobody can interpret is
       still a row, and guessing at it would lose it for good */
    if (!isFinite(ms)) return;
    const to = rowId(r.type, localDate(ms), r.key);
    drop(r.id); Store.del(PREFIX + r.id); delete serial[r.id];
    const have = rows[to];
    if (have && !wins(r, have)) { fixed++; return; }
    write(Object.assign({}, r, { id: to, date: localDate(ms) }));
    fixed++;
  });
  if (fixed) console.warn('[records] repaired ' + fixed + ' row(s) with a malformed date');
  return fixed;
}

let fastSize = 0;
function loadFast() {
  fastSize = 0;
  Store.keys().forEach(k => {
    /* a type kept out of the open is read when something asks (lazyLoad) */
    if (lazyKey(k)) return;
    try {
      const j = Store.get(k) || '';
      fastSize += k.length + j.length;
      const r = JSON.parse(j); if (r && r.id) { keep(r); serial[r.id] = JSON.stringify(r.payload); }
    }
    catch (e) { console.warn('[records] unreadable row', k); }
  });
}

/* ── room in the fast half ──

   Found 2026-09-24 in Main Menu.exe: twelve thousand TRAIN sets and the rest
   of the suite had filled localStorage to the last byte. The store survived
   that, because write() falls back to IndexedDB, but nothing else on the
   page could write a single key, and Google sign-in tests for exactly that
   before it opens: "web storage must be enabled".

   So once IndexedDB has answered, the fast half is trimmed back under
   FAST_TO whenever it is past FAST_MAX: the oldest-dated rows first, undated
   rows and settings never, and only a row IndexedDB holds at the same or a
   newer time. A trimmed row is exactly a big row: missing from the first
   paint, there a few milliseconds later. */
const FAST_MAX = 3500000, FAST_TO = 3000000;
/* "Written always" was only true from the day IndexedDB arrived: a row
   written before then, or brought in by a merge, sits in the fast half alone.
   Main Menu.exe held 65 rows in IndexedDB against 17,655 in localStorage. So
   before trimming, every row IndexedDB lacks or holds older is copied in, and
   the trim waits for that transaction to COMPLETE, never just to start. */
function makeRoom(idbList, max, to) {
  max = max == null ? FAST_MAX : max;
  if (fastSize <= max) return Promise.resolve(0);
  const held = Object.create(null);
  (idbList || []).forEach(r => { if (r && r.id) held[r.id] = r.updated_at || ''; });
  const missing = [];
  Store.keys().forEach(k => {
    if (lazyKey(k)) return;           /* lazyLoad moves those itself */
    const r = rows[k.slice(PREFIX.length)];
    if (r && (held[r.id] == null || held[r.id] < r.updated_at)) missing.push(r);
  });
  if (!missing.length) return Promise.resolve(trimFast(idbList, max, to));
  return IDB.put(missing).then(() => IDB.all()).then(list => trimFast(list, max, to))
    .catch(e => { console.warn('[records] could not copy rows into indexeddb; nothing trimmed', e); return 0; });
}
function trimFast(idbList, max, to) {
  max = max == null ? FAST_MAX : max; to = to == null ? FAST_TO : to;
  if (fastSize <= max) return 0;
  const held = Object.create(null);
  (idbList || []).forEach(r => { if (r && r.id) held[r.id] = r.updated_at || ''; });
  const cands = [];
  Store.keys().forEach(k => {
    const id = k.slice(PREFIX.length), r = rows[id];
    if (!r || !r.date || r.type === 'setting' || held[id] == null) return;
    cands.push([r.date, k, id]);
  });
  cands.sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0);
  let freed = 0, n = 0;
  for (let i = 0; i < cands.length && fastSize > to; i++) {
    const k = cands[i][1], id = cands[i][2];
    try {
      const j = Store.get(k);
      if (j == null) continue;
      const at = (JSON.parse(j) || {}).updated_at || '';
      if (held[id] < at) continue;          /* this copy is newer than IndexedDB's: keep it */
      Store.del(k);
      fastSize -= k.length + j.length; freed += k.length + j.length; n++;
    } catch (e) {}
  }
  if (n) console.warn('[records] fast half was full; moved ' + n + ' old row(s), ' + freed + ' chars, to IndexedDB only');
  return n;
}

/* ── a little room, now (2026-12-30) ──
   A full fast half refuses every other key too, and mobile.js needs one as
   the page goes to the back: where he was, and what he had typed. An iPhone
   counts its 5 MB differently from the count above, so it can be full with no
   trim ever due. So the oldest-dated rows IndexedDB is known to hold are
   noted after boot, and `Rec.spare(n)` lets go of enough of them, there and
   then. The same rule as the trim: never a copy newer than IndexedDB's. */
let spares = [];
function noteSpares(list) {
  if (fastSize < 2000000) return;
  const held = Object.create(null), c = [];
  (list || []).forEach(r => { if (r && r.id && r.date && r.type !== 'setting') held[r.id] = r; });
  Store.keys().forEach(k => { const r = held[k.slice(PREFIX.length)]; if (r) c.push([r.date, k, r.updated_at || '']); });
  c.sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0);
  spares = c.slice(0, 200);
}
function spare(n) {
  let freed = 0;
  while (freed < n && spares.length) {
    const c = spares.shift();
    try {
      const j = Store.get(c[1]);
      if (j == null || ((JSON.parse(j) || {}).updated_at || '') > c[2]) continue;
      Store.del(c[1]);
      freed += c[1].length + j.length; fastSize -= c[1].length + j.length;
    } catch (e) {}
  }
  return freed;
}

/* The big half, straight after. Merged rather than assigned, so anything the
   app has already written in the meantime keeps its place by updated_at.

   It does not get to hold the page hostage. An IndexedDB open has been watched
   going unanswered for minutes (root brief, foundation item 1), and an app
   waiting on Rec.ready shows nothing for that long. So after IDBWAIT the
   waiting stops: ready fires on what localStorage had, and the big rows still
   merge in whenever the browser does answer, announced like any other change.
   Writes are unaffected — they queue on the same open and land when it does. */
const IDBWAIT = 2500;
let idbSlow = false, baseDone = false;
/* ── the whole store, not just ready (2026-11-16) ──

   Rec.ready fires after IDBWAIT on localStorage alone when IndexedDB is slow,
   and that is right for a first paint and wrong for anything that must see
   every row. On 2026-11-16 the desktop programs (STATUS.exe, SPEAK.exe, Main
   Menu.exe, Backup.exe) shared one store and IndexedDB took longer than that
   to answer the backup page; the page waited ten quiet seconds for live sync
   and saved the fast half: 4,700 rows of 26,000, every set and most dated rows
   absent. Nothing was lost, the file was just short.

   `Rec.whole()` resolves once IndexedDB has really answered: the big half, and
   every kept-out type something has asked for (it starts none itself, so call
   Rec.need first for those). {ok: true} then, or {ok: false, why} when
   IndexedDB failed outright, in which case what is in memory is all this page
   will ever have. A device with no IndexedDB at all is whole on localStorage. */
let bigState = 0, bigWhy = '';          /* 0 waiting, 1 answered, -1 failed */
const wholeQ = [];
function checkWhole() {
  for (const t in LZ) {
    const z = LZ[t];
    if (z.big && z.landQ) { const l = z.landQ; z.landQ = null; l.forEach(f => f(z.big === 1)); }
  }
  if (!wholeQ.length) return;
  if (bigState === 0) return;
  let ok = bigState === 1, why = bigWhy;
  for (const t in LZ) {
    const z = LZ[t];
    if (!z.big) return;
    if (z.big < 0) { ok = false; why = why || z.bigWhy || ('indexeddb could not read ' + t); }
  }
  const q = wholeQ.splice(0);
  q.forEach(f => { try { f({ ok: ok, why: ok ? '' : why }); } catch (e) { console.warn('[records]', e); } });
}
function bigSettled(state, why) {
  if (bigState !== 1) { bigState = state; if (state < 0) bigWhy = why || 'indexeddb failed'; }
  checkWhole();
}
function hydrate() {
  if (!IDB.available) { bigSettled(1); baseIn(); return; }
  let settled = false;
  const slow = setTimeout(() => {
    if (settled) return;
    idbSlow = true;
    console.warn('[records] indexeddb has not answered in ' + IDBWAIT + 'ms; carrying on with localStorage, and big rows will merge in when it does');
    baseIn();
  }, IDBWAIT);
  /* everything but the types kept out of the open (KEPT OUT, below) */
  firstLook().then(() => READS ? IDB.only(Object.keys(READS).map(t => [lazyLo(t), lazyHi(t)])) : IDB.allBut(lazyRanges())).then(list => {
    settled = true; clearTimeout(slow);
    const late = idbSlow;                  /* ready went out without this: say it is in */
    idbSlow = false; bigState = 1;
    let changed = 0;
    const fresh = Object.create(null);     /* what localStorage had was looked over as it loaded */
    (list || []).forEach(r => {
      if (!r || !r.id) return;
      const prev = rows[r.id];
      if (!wins(r, prev)) return;
      keep(r); serial[r.id] = JSON.stringify(r.payload); changed++; fresh[r.id] = 1;
    });
    if (changed) repairDates(fresh);
    if (changed || late) announce([], false);
    try { makeRoom(list).then(putBack); } catch (e) { console.warn('[records] trim', e); }
    setTimeout(() => { try { noteSpares(list); } catch (e) {} list = null; }, 2000);
    baseIn();
    bigSettled(1);
  }).catch(e => {
    settled = true; clearTimeout(slow);
    if (bigState !== 1) bigState = -1;     /* answered, badly; bigSettled below says why */
    if (idbSlow) announce([], false);
    idbSlow = false;
    console.warn('[records] indexeddb unavailable, localStorage only', e);
    baseIn();
    bigSettled(-1, 'indexeddb unavailable: ' + ((e && (e.message || e.name)) || 'no reason given'));
  });
}
let baseGo = null;
const baseP = new Promise(res => { baseGo = res; });
function baseIn() { baseDone = true; maybeReady(); baseGo(); }
/* Rec.ready fires once the big half has answered AND every kept-out type
   something asked for before then has arrived, so an app that read sets while
   it booted gets them by ready, as it always did. */
function maybeReady() {
  if (!baseDone) return;
  for (const t in LZ) if (LZ[t].state === 1 && LZ[t].early) return;
  hydrated = true; flushReady();
}

/* ══════════════ KEPT OUT OF THE OPEN (2026-09-30) ══════════════

   Tom's Galaxy A10 is slow on every open. His TRAIN sets were 12,561 of
   18,317 rows and 3.1M of the 4.69M characters every open read and parsed
   before anything drew, on every app, including the ones that never show a
   set. And localStorage stops near 5M characters, so the sets were also
   what was filling it.

   So a LAZY type is not read at boot. It is read from IndexedDB, by its own
   id range, the first time anything touches it: a Rec.all, a get, a count,
   an export, Rec.need(type), or an app declaring it owns the type (TRAIN).
   Something that touched it before Rec.ready makes ready wait for it, so an
   app that reads sets while it boots sees them by ready exactly as before;
   something that touches it later gets what is in memory at once and an
   announcement when the rest arrives, which every app already redraws on.

   New rows of the type are still written to BOTH halves, so a set logged a
   second before the phone kills the tab is not lost to the 60ms IndexedDB
   queue. Each load then moves the fast half's copies out once IndexedDB
   holds them at the same time or newer (moveOut). A device whose IndexedDB
   does not answer keeps them in localStorage, read at load as before.

   What cannot wait for the rows, waits for this: a delete or a patch of a
   row of a type not loaded yet is queued and done when it arrives (a patch
   of a row nobody has read would otherwise replace fields it never saw),
   and a row merged in from outside (sync, a restore, the sheet) is held and
   merged when the type arrives, so it is compared with the stored copy
   rather than taken on trust. A row another page just wrote (the channel,
   the storage event) is already stored, so a page not holding the type
   simply ignores it. `Rec.need()` is how anything that must see every row,
   a backup, live sync, the sheet, waits. */
const LAZY = { set: 1, tclip: 2, smodel: 2 };
/* 2 is DEVICE ONLY (2026-11-30): SPEAK's recordings and shadow clips, each
   past 64KB so live sync never carries one. On the PC they were 45 of the
   58 MB in the store (43 rows), and every app read and parsed all of them on
   every open, so each desktop program held 123 MB and HOME's Rec.ready took
   3.5 s at a phone's speed. They are read only when asked for BY NAME (SPEAK
   declares them, a Rec.get of one) or by a whole-store Rec.need() (a backup,
   a restore); a sweep of "every kept-out type" (export, newerThan, types,
   stats with no types, live sync's Rec.need(Rec.lazySync)) leaves them out. */
const LZ = Object.create(null);     /* type -> { state: 1 loading, 2 in; early; q: [waiting work]; p } */
let missN = 0;                      /* reads that found a kept-out type not in yet */
const lazyTypes = () => Object.keys(LAZY).sort();
const lazyLo = t => USER + '|' + t + '|';
const lazyHi = t => USER + '|' + t + '}';
const lazyRanges = () => lazyTypes().map(t => [lazyLo(t), lazyHi(t)]);
const LAZY_KEYS = lazyTypes().map(t => PREFIX + lazyLo(t));
const keyType = k => k.slice(PREFIX.length).split('|', 2)[1];

/* ── A PAGE'S OWN LIST (2026-12-29) ──

   Tom: "I've asked for STATUS to speed up several times this past year, and it
   works initially, and then eventually it gets bogged down again." Every open
   of every app read every row of every OTHER app (COACH's clients, BLOCK's
   plans, ARC's banks), so each thing the suite learned to store made STATUS
   slower. A page may now say, before this file loads, which types it reads:

     <script>window.MB_READS = ['note', 'ev', ...];</script>

   Then only those are read at the open. Every other type, including one
   invented next year, behaves like a kept-out type: read by its own range the
   first time something asks for it by name, and all of them (`restLoad`, one
   type at a time so a tap gets in between) for anything that must see every
   row: Rec.need(), live sync's Rec.need(Rec.lazySync), an export. Unlike LAZY,
   the fast half's copies stay where they are, because the app that owns the
   type paints from them. A page with no list is exactly as before.
   `Rec.strays()` names types read that the list leaves out; _review.html fails
   on one, because a stray draws late. */
const READS = (() => {
  let l = null;
  try { l = g.MB_READS; } catch (e) {}
  if (!l || !l.length || !g.IDBKeyRange) return null;
  const m = Object.create(null);
  m.setting = 1;
  [].concat(l).forEach(t => { if (!LAZY[t]) m[t] = 1; });
  return m;
})();
/* `window.MB_LATER`: types the page does show but may show a moment later.
   Read when first asked for, never holding up Rec.ready, and never a stray. */
const LATER = Object.create(null);
try { [].concat(g.MB_LATER || []).forEach(t => { LATER[t] = 1; }); } catch (e) {}
const STRAY = Object.create(null);

/* ── WHAT A PAGE SHOWS FIRST (2026-12-29) ──

   Tom: "why does COACH have to load my actual clients after a short while?
   Why not locally saved?" They were saved. But a write that finds the fast
   half full keeps its row in IndexedDB alone, and nothing ever put it back,
   so on his iPad the ten client rows sat behind every row of every app: the
   page painted at 0.5 s and the clients came at 6.7 s. A page may name the
   rows its first screen is made of, beside MB_READS:

     window.MB_FIRST = { cperson: 0, cset: 42 };

   0 is the whole type, for a small undated one. It is put back in the fast
   half whenever it is missing there, in the order named, so the next open
   paints it at once. A number is that many days back, read from IndexedDB on
   its own before the big read, and announced as soon as it is in. */
const FIRST = (() => {
  let l = null;
  try { l = g.MB_FIRST; } catch (e) {}
  return l && typeof l === 'object' && g.IDBKeyRange ? l : null;
})();
/* ── A WINDOW ON A KEPT-OUT TYPE (2026-12-31) ──

   Tom: "Train just took 10 seconds to open on my phone". His iPhone had
   painted at 0.2 s and then read 13,700 sets, and 18,000 rows of every other
   app, before Rec.ready. STATUS, which names its types, was ready in 1.6 s on
   the same phone in the same minute.

   A number of days in MB_FIRST for a LAZY type opens a window on it: those
   days stay in the fast half, so the first paint has them, and Rec.ready
   waits for them and not for the rest. The rest comes in behind, in pages, a
   tap getting in between, and Rec.need(type) or Rec.loaded(type) says when.
   So an open costs what the window holds, however long the log gets.
   Until then a read of the type is only its window: a page must not write
   anything worked out from the whole of it, or call a gap "none". */
const winFrom = Object.create(null);      /* type -> the first day of its window */
if (FIRST) for (const t in FIRST) if (LAZY[t] && FIRST[t]) winFrom[t] = localDate(Date.now() - FIRST[t] * 864e5);
const windowed = t => winFrom[t] !== undefined;
/* `local|<type>|<date>|<key>`, with or without the storage prefix */
const inWindow = id => { const p = id.split('|'); return windowed(p[1]) && p[2] >= winFrom[p[1]]; };
let looked = false;
function firstLook() {
  if (!FIRST || looked) return Promise.resolve();
  looked = true;
  return IDB.only(Object.keys(FIRST).map(t =>
    [lazyLo(t) + (FIRST[t] ? localDate(Date.now() - FIRST[t] * 864e5) : ''), lazyHi(t)])).then(list => {
    const fresh = Object.create(null);
    let n = 0;
    list.forEach(r => {
      if (!r || !r.id || !wins(r, rows[r.id])) return;
      keep(r); serial[r.id] = JSON.stringify(r.payload); fresh[r.id] = 1; n++;
    });
    if (n) { repairDates(fresh); announce([], false); }
    /* the next open paints the window from the fast half */
    setTimeout(() => { try { putWindow(); } catch (e) {} }, 1500);
  }).catch(e => { console.warn('[records] first look', e); });
}
function putWindow() {
  for (const t in winFrom) {
    const ids = idsOf(t).filter(inWindow).sort().reverse();       /* newest first, if there is only room for some */
    for (let i = 0; i < ids.length; i++) {
      const k = PREFIX + ids[i], j = JSON.stringify(rows[ids[i]]);
      if (j.length > LS_MAX || Store.get(k) != null) continue;
      try { Store.set(k, j); }
      catch (e) {
        if (!spare(100000)) return;
        try { Store.set(k, j); } catch (e2) { return; }
      }
      fastSize += k.length + j.length;
    }
  }
}
/* never a reason to fail: a fast half still full leaves the row where it is */
function putBack() {
  if (!FIRST) return;
  for (const t in FIRST) {
    if (FIRST[t]) continue;
    const ids = idsOf(t);
    for (let i = 0; i < ids.length; i++) {
      const r = rows[ids[i]], k = PREFIX + ids[i];
      if (!alive(r) || Store.get(k) != null) continue;
      const j = JSON.stringify(r);
      if (j.length > LS_MAX) continue;
      try { Store.set(k, j); fastSize += k.length + j.length; } catch (e) { return; }
    }
  }
}
let restP = null, restIn = false;
const pageOut = t => !!READS && !READS[t] && !LAZY[t];
const isOut = t => !!LAZY[t] || (pageOut(t) && !restIn);
function restLoad() {
  if (!READS) return Promise.resolve();
  if (restP) return restP;
  const z = LZ['*'] = { state: 1, early: false, q: [], big: 0 };
  const byT = Object.create(null);
  Store.keys().forEach(k => { const t = keyType(k); if (pageOut(t)) (byT[t] || (byT[t] = [])).push(k); });
  const first = Promise.all(Object.keys(winFrom).map(t => lazyLoad(t)));
  const run = list => list.filter(pageOut).reduce((p, t) => p.then(() => lazyLoad(t, byT[t] || [])), first);
  restP = new Promise(res => {
    const fin = big => {
      const late = restIn;
      restIn = true; z.state = 2;
      if (big) { z.big = big; if (big < 0) z.bigWhy = 'indexeddb could not list its types'; }
      res();
      if (late) announce([], false); else roomAfterRest();
      checkWhole();
    };
    const inLs = Object.keys(byT);
    if (!IDB.available) { run(inLs).then(() => fin(1)); return; }
    let settled = false;
    const slow = setTimeout(() => { if (!settled) run(inLs).then(() => { if (!restIn) fin(0); }); }, IDBWAIT);
    IDB.types().then(
      types => { settled = true; clearTimeout(slow); return run(inLs.concat(types.filter(t => !byT[t]))).then(() => fin(1)); },
      () => { settled = true; clearTimeout(slow); return run(inLs).then(() => fin(-1)); });
  });
  return restP;
}
/* the fast half's size is only known once every type has been read */
function roomAfterRest() {
  if (fastSize <= FAST_MAX || !IDB.available) return;
  IDB.allBut(lazyRanges()).then(list => makeRoom(list)).then(putBack).catch(e => console.warn('[records] trim', e));
}
function lazyKey(k) {
  if (READS && pageOut(keyType(k))) return true;
  for (let i = 0; i < LAZY_KEYS.length; i++) if (k.indexOf(LAZY_KEYS[i]) === 0) return !(FIRST && inWindow(k));
  return false;
}
/* read from IndexedDB for certain, or given up on: `loaded` is also true after
   2.5 silent seconds */
const settledIn = t => loaded(t) && (!isOut(t) || !!LZ[t].big);
const loaded = t => !isOut(t) || !!(LZ[t] && LZ[t].state === 2);
/* a read of a type: start loading it if it is kept out */
function touch(t) {
  if (pageOut(t) && !LATER[t]) STRAY[t] = 1;
  if (!isOut(t)) return;
  if (!LZ[t]) lazyLoad(t);
  LZ[t].asked = true;
  if (LZ[t].state !== 2) { missN++; if (!hydrated && !LATER[t] && !windowed(t)) LZ[t].early = true; }
}
const syncTypes = () => lazyTypes().filter(t => LAZY[t] === 1);
function touchAll(types) {
  if (types && types.length) { types.forEach(touch); return; }
  syncTypes().forEach(touch); restLoad();
}

/* `keys` is given by restLoad only: that type's fast-half keys, already found */
function lazyLoad(type, keys) {
  if (LZ[type]) return LZ[type].p;
  const z = LZ[type] = { state: 1, early: !hydrated && !keys && !LATER[type] && !windowed(type), q: [], p: null, big: 0, asked: !keys };
  z.p = new Promise(res => { z.res = res; });
  lazyRead(type, z, keys);
  return z.p;
}
/* read one kept-out type: the fast half's copies first (a device that has
   not moved them out yet, and rows written since), then IndexedDB's range */
function lazyRead(type, z, keys) {
  /* a type kept out of this page alone stays in the fast half, and tells the
     page nothing unless the page asked for it */
  const own = !LAZY[type], tell = () => { if (!own || z.asked) announce([], false); };
  const pre = PREFIX + lazyLo(type), inLs = Object.create(null), seen = Object.create(null);
  let changed = 0;
  (keys || Store.keys()).forEach(k => {
    if (k.indexOf(pre) !== 0) return;
    try {
      const j = Store.get(k) || '';
      if (own) fastSize += k.length + j.length;
      const r = JSON.parse(j);
      if (!r || !r.id) return;
      inLs[r.id] = r.updated_at || '';
      seen[r.id] = 1;
      if (wins(r, rows[r.id])) { keep(r); serial[r.id] = JSON.stringify(r.payload); changed++; }
    } catch (e) { console.warn('[records] unreadable row', k); }
  });
  const done = () => {
    if (changed) repairDates(seen);
    if (z.state === 2) { drain(); if (changed) tell(); return; }
    if (!own) TIME.lazy[type] = clock();
    z.state = 2;
    drain();
    z.res();
    tell();
    maybeReady();
  };
  /* Work held for rows not read yet. When the 2.5 s ran out before IndexedDB
     answered, a delete or a patch of a row still not here goes on waiting:
     done now the delete would do nothing, and the patch would write a row of
     only the changed field over the stored one (2026-12-31). */
  const drain = () => {
    const q = z.q; z.q = [];
    const merging = [], near = [];
    q.forEach(w => {
      try {
        if (w[0] === 'merge') (w[2] ? near : merging).push(w[1]);
        else if (w[0] === 'del') Rec.del(w[1], w[2], w[3]);
        else if (w[0] === 'patch') Rec.patch(w[1], w[2], w[3], w[4]);
      } catch (e) { console.warn('[records] held work', e); }
    });
    if (merging.length) Rec.merge(merging);
    if (near.length) Rec.merge(near, 'bc');
  };
  if (!IDB.available) { z.big = 1; done(); checkWhole(); return; }
  let settled = false, slow = null;
  /* counted from the last page that came, so a long log on a slow phone is
     not mistaken for a store that has stopped answering */
  const waitOn = () => {
    clearTimeout(slow);
    slow = setTimeout(() => {
      if (settled) return;
      console.warn('[records] indexeddb has not answered for ' + type + ' in ' + IDBWAIT + 'ms; carrying on with what localStorage had');
      done();
    }, IDBWAIT);
  };
  if (!windowed(type)) waitOn();
  /* On a page with its own list the read is cut into pages and its costly
     half, one stringify a row, is done as each page lands. The rows still go
     in all at once below, so nothing ever sees part of a type. */
  const js = Object.create(null);
  const got = () => {
    if (!READS) return IDB.range(lazyLo(type), lazyHi(type));
    const all = [];
    return IDB.pages(lazyLo(type), lazyHi(type), windowed(type) ? 500 : 1000, l => {
      waitOn();
      l.forEach(r => { if (r && r.id) { js[r.id] = JSON.stringify(r.payload); all.push(r); } });
    }).then(() => all);
  };
  /* a windowed type's rest stands behind everything the first screen needs */
  (windowed(type) && z.state !== 2 ? baseP.then(() => { waitOn(); return got(); }) : got()).then(list => {
    settled = true; clearTimeout(slow);
    const held = Object.create(null);
    (list || []).forEach(r => {
      if (!r || !r.id) return;
      held[r.id] = r.updated_at || '';
      seen[r.id] = 1;
      if (wins(r, rows[r.id])) { keep(r); serial[r.id] = js[r.id] || JSON.stringify(r.payload); changed++; }
    });
    if (!own) moveOut(inLs, held);
    z.big = 1; done(); checkWhole();
  }).catch(e => {
    settled = true; clearTimeout(slow);
    console.warn('[records] indexeddb unavailable for ' + type + ', localStorage only', e);
    if (z.big !== 1) { z.big = -1; z.bigWhy = 'indexeddb could not read ' + type + ': ' + ((e && (e.message || e.name)) || 'no reason given'); }
    done();
    checkWhole();
  });
}
/* The fast half's copies of a kept-out type go once IndexedDB holds them at
   the same time or newer. One IndexedDB lacks, or holds older, is put there
   first, and its fast-half copy goes only once that put has completed.
   What goes is the copy there NOW, never the one read when the load began: a
   set deleted or changed while it ran had its new copy thrown out, and until
   IndexedDB caught up a page opening then found the old set alive (caught in
   Safari's engine, 2027-01-02). */
function moveOut(inLs, held) {
  const put = [], letGo = (id, at) => {
    if (inWindow(id)) return;
    try {
      const j = Store.get(PREFIX + id);
      if (j && (JSON.parse(j).updated_at || '') <= at) Store.del(PREFIX + id);
    } catch (e) {}
  };
  Object.keys(inLs).forEach(id => {
    if (held[id] != null && held[id] >= inLs[id]) letGo(id, held[id]);
    else if (rows[id]) put.push(rows[id]);
  });
  if (!put.length) return;
  IDB.put(put).then(() => put.forEach(r => letGo(r.id, r.updated_at))).catch(e => console.warn('[records] could not move rows into indexeddb; they stay in localStorage', e));
}

let readyQ = [];
function flushReady() {
  if (!TIME.ready) TIME.ready = clock();
  const q = readyQ; readyQ = []; q.forEach(f => { try { f(); } catch (e) { console.warn('[records]', e); } });
}

/* ── how long this open took (2026-09-30) ──
   Tom's Galaxy A10 is slow on every open and nobody had a number for it.
   `performance.now()` counts from the moment the page was asked for, so these
   are times since he tapped: `fast` is how long the fast half took to read,
   `boot` when this file was done, `ready` when Rec.ready fired, `lazy` when a
   type kept out of the open arrived, `drawn` when the app said its screen was
   up and usable (Rec.drawn, STATUS). `Rec.timing()` adds the first paint the
   browser itself recorded. report.js carries the figure to the device's row,
   and DATA says it in words. */
const clock = () => { try { return Math.round(g.performance.now()); } catch (e) { return 0; } };
const TIME = { fast: 0, boot: 0, ready: 0, drawn: 0, lazy: {} };

function load() {
  const t0 = clock();
  loadFast();
  TIME.fast = clock() - t0;
  repairDates();
  booted = true;
  TIME.boot = clock();
  hydrate();
}

const Rec = {
  USER: USER,

  /** how many rows this page could not save in either half */
  unkept() { return unkept; },
  /** rows `merge` refused because their id names another type (repairTypes) */
  misfits() { return misfits; },
  /** fn(count) on every row that could not be saved anywhere */
  onUnkept(fn) { if (typeof fn === 'function') unkeptFns.push(fn); },

  /** an app says who it is and which types it owns. Writing someone else's
      type still works — it warns, because one writer per fact is a discipline
      not a lock, and `tick` is deliberately shared by everyone. */
  declare(appId, types) {
    me = appId || 'app';
    (types || []).forEach(t => { owners[t] = appId; });
    /* the app that owns a kept-out type wants it on every open (TRAIN) */
    (types || []).forEach(t => { if (LAZY[t]) lazyLoad(t); });
    return Rec;
  },
  owner: t => owners[t] || null,
  shared: { tick: 1 },      /* the one type every app may write: one cell, one day, one fact */

  /** Fires once every row is in memory, IndexedDB included. An app that draws
      from the store on load should use this rather than running immediately,
      or a row too big for localStorage will be missing from its first paint. */
  ready(fn) {
    if (hydrated) { setTimeout(fn, 0); return; }
    readyQ.push(fn);
  },
  get hydrated() { return hydrated; },
  /** false only while IndexedDB has not answered at all. Rec.ready gives up
      waiting after IDBWAIT, so a screen deciding between "none" and "still
      loading" asks this, never `hydrated`. */
  get answered() { return bigState !== 0; },
  /** Resolves once IndexedDB has really answered for the big half and every
      kept-out type asked for so far: {ok: true}, or {ok: false, why} when it
      failed. Rec.ready may fire before this on a slow IndexedDB; anything that
      must see every row (a backup) waits on Rec.need() and then this. */
  whole() {
    return new Promise(res => { wholeQ.push(res); checkWhole(); });
  },
  /** true when every page on this origin hears each write's rows through
      the channel: a served address with BroadcastChannel. A page's own poke
      to its neighbours is then only needed for a write with no rows. */
  get channel() { return channelOk(); },
  /** Resolves once these kept-out types are in memory, and the rest of the
      store too: a string, a list, or nothing for every kept-out type. For
      anything that must see every row (a backup, live sync, the sheet). A
      type that is not kept out is always in by Rec.ready. */
  need(types) {
    const ask = types == null ? lazyTypes().concat('*') : [].concat(types);
    const want = ask.filter(t => t !== '*' && isOut(t));
    want.forEach(t => lazyLoad(t));
    const rest = ask.indexOf('*') >= 0 ? restLoad() : null;
    return new Promise(res => Rec.ready(() => Promise.all(want.map(t => LZ[t].p).concat(rest)).then(() => res())));
  },
  /** is this type in memory yet: always, unless it is kept out of the open */
  loaded(type) { return loaded(type); },
  /** the first day of the window MB_FIRST opens on a kept-out type while the
      rest of it is still coming in; '' once it is all here, or with none */
  windowOf(type) { return windowed(type) && !(LZ[type] && LZ[type].state === 2 && LZ[type].big === 1) ? winFrom[type] : ''; },
  /** starts a kept-out type's load and says true once IndexedDB has really
      handed over all of it, false when it could not. Rec.need answers after
      2.5 silent seconds with what there is; this one does not guess */
  landed(type) {
    if (!isOut(type)) return Rec.whole().then(r => r.ok);
    lazyLoad(type);
    const z = LZ[type];
    return z.big ? Promise.resolve(z.big === 1) : new Promise(res => { (z.landQ || (z.landQ = [])).push(res); checkWhole(); });
  },
  /** the types kept out of the open */
  get lazy() { return lazyTypes(); },
  /** the kept-out types live sync carries: every one but the device-only recordings */
  get lazySync() { return syncTypes().concat(READS ? ['*'] : []); },
  /** types this page read that its own list, MB_READS, leaves out; [] with no list */
  strays() { return Object.keys(STRAY).sort(); },
  /** How many reads so far found a kept-out type not in yet. A screen can
      compare it before and after drawing something, and draw a placeholder
      rather than an empty answer; the rows' arrival is announced. */
  missed() { return missN; },
  /** Resolves when every write queued for IndexedDB so far has landed. */
  saved() { Rec.flush(); return lastPut.then(() => true, () => false); },
  /** the app's screen is up and can be used; the first call counts */
  drawn() { if (!TIME.drawn) TIME.drawn = clock(); },
  /** How long this open took, in ms since the page was asked for: `paint`
      (the first thing drawn, as the browser saw it), `ready`, `fast` (the
      fast half's read), `boot` and `lazy` {type: ms}. A figure not reached
      yet is 0. */
  timing() {
    let paint = 0;
    try {
      const p = (g.performance.getEntriesByType('paint') || []).filter(e => e.name === 'first-contentful-paint')[0];
      if (p) paint = Math.round(p.startTime);
    } catch (e) {}
    return { paint: paint, ready: TIME.ready, fast: TIME.fast, boot: TIME.boot, drawn: TIME.drawn, lazy: Object.assign({}, TIME.lazy) };
  },
  gate: G,
  /** run any redraw the gate is holding, now; for tests and for a page that must draw before it is shown */
  settle() { gateRun(); return Rec; },
  on(f) { subs.push(f); return () => { const i = subs.indexOf(f); if (i > -1) subs.splice(i, 1); }; },

  /** Write starter rows: whatever `fn` writes loses to anything a person set,
      here or on another device. STARTERS, above, says why. */
  seed(fn) {
    seeding++;
    try { return fn(); } finally { seeding--; }
  },

  /* ── writing ── */
  set(type, date, key, payload) {
    if (owners[type] && owners[type] !== me && !Rec.shared[type])
      console.warn('[records] ' + me + ' is writing ' + type + ', which ' + owners[type] + ' owns');
    /* A whole payload given is safe before a kept-out type is in: it is the
       newest version of the row, and wins against the stored one when that
       arrives. Start the load all the same. */
    if (isOut(type) && !LZ[type]) lazyLoad(type);
    const id = rowId(type, date, key), prev = rows[id];
    /* a starter never brings back something deleted */
    if (seeding && prev && prev.deleted) return null;
    const r = {
      id: id, user_id: USER, type: type, date: date || null, key: String(key),
      payload: payload, updated_at: later(prev), deleted: false,
      by: me,
    };
    /* an identical write is not a write — this is what keeps updated_at honest
       and stops a repaint loop from touching every row it renders */
    if (prev && !prev.deleted && snap(id) === JSON.stringify(payload)) return prev;
    /* an edit remembers which fields it changed, and when */
    let was = null;
    try { was = snap(id) != null ? JSON.parse(serial[id]) : null; } catch (e) {}
    const times = stampFields(prev, was, type, payload, r.updated_at);
    if (times) Object.assign(r, times);
    write(r); announce([r], true);
    return r;
  },
  del(type, date, key) {
    /* the row may be stored and simply not read yet: delete it once it is */
    const id = rowId(type, date, key), prev = rows[id];
    if (!settledIn(type) && !prev) { touch(type); LZ[type].q.push(['del', type, date, key]); return null; }
    if (!prev || prev.deleted) return null;
    const r = Object.assign({}, prev, { payload: null, deleted: true, updated_at: later(prev), by: me });
    write(r); announce([r], true);
    return r;
  },
  /** Change some fields of a row and keep every other one.

      Rec.set replaces the whole payload, which is how STATUS once dropped the
      calcium PORTION had written: it rebuilt the row from the fields it knew.
      This reads the row, changes only what it is given, and writes it back.

      `changes` is {field: value}. A dotted name reaches into a nested object,
      so {'base.ca': 120} changes the calcium and leaves the rest of `base`.
      A value of undefined removes the field. A row that does not exist yet is
      made from the changes. Changing nothing writes nothing. */
  patch(type, date, key, changes) {
    /* a patch of a row not read yet would replace every field it never saw */
    if (!settledIn(type) && !rows[rowId(type, date, key)]) { touch(type); LZ[type].q.push(['patch', type, date, key, copy(changes)]); return null; }
    const was = Rec.get(type, date, key);
    const cur = (was && typeof was === 'object' && !Array.isArray(was)) ? was : {};
    Object.keys(changes || {}).forEach(path => {
      const bits = path.split('.');
      let o = cur;
      for (let i = 0; i < bits.length - 1; i++) {
        const v = o[bits[i]];
        if (!v || typeof v !== 'object' || Array.isArray(v)) o[bits[i]] = {};
        o = o[bits[i]];
      }
      const last = bits[bits.length - 1];
      if (changes[path] === undefined) delete o[last]; else o[last] = changes[path];
    });
    return Rec.set(type, date, key, cur);
  },
  /** the app that declared itself on this page, for anything writing on its behalf */
  get appId() { return me; },
  /** names the brief uses */
  recSet(type, date, key, payload) { return Rec.set(type, date, key, payload); },
  recDel(type, date, key) { return Rec.del(type, date, key); },

  /* ── reading ── */
  get(type, date, key) { touch(type); const r = rows[rowId(type, date, key)]; return alive(r) ? copy(r.payload) : null; },
  /** the id a row with this type, date and key has, or would have. For an
      app merging rows it built itself with their own updated_at, so a
      second import of the same file is a comparison rather than a rewrite. */
  idOf(type, date, key) { return rowId(type, date, key); },
  has(type, date, key) { touch(type); return alive(rows[rowId(type, date, key)]); },
  row(type, date, key) { touch(type); const r = rows[rowId(type, date, key)]; return alive(r) ? r : null; },
  /** the tombstone of a row that was deleted, or null when it is alive or was
      never there. The mirror asks, so a line the sheet still carries for a
      row this device deleted is not mistaken for something new. */
  tombstone(type, date, key) { touch(type); const r = rows[rowId(type, date, key)]; return r && r.deleted ? r : null; },
  /** every tombstone of a type, or only the ones written after `since` */
  tombstones(type, since) {
    touch(type);
    const out = [], ids = idsOf(type);
    for (let i = 0; i < ids.length; i++) {
      const r = rows[ids[i]];
      if (!r.deleted) continue;
      if (since && !(r.updated_at > since)) continue;
      out.push(r);
    }
    return out;
  },

  /** every live row of a type, optionally narrowed by date or a date window */
  all(type, opt) {
    touch(type);
    opt = opt || {};
    const out = [], day = opt.date != null, ids = day ? idsOn(type, opt.date) : orderOf(type);
    for (let i = !day && opt.from ? firstFrom(ids, opt.from) : 0; i < ids.length; i++) {
      const r = rows[ids[i]];
      if (!alive(r)) continue;
      if (day && r.date !== opt.date) continue;
      if (opt.from && (!r.date || r.date < opt.from)) continue;
      if (opt.to && (!r.date || r.date > opt.to)) { if (!day && r.date) break; continue; }
      out.push(r);
    }
    return day ? out.sort(placed) : out;
  },
  /** key → payload, for definition-shaped types (settings, activities, habits) */
  map(type, date) {
    const out = Object.create(null);
    Rec.all(type, { date: date }).forEach(r => out[r.key] = r.payload);
    return out;
  },
  keys(type, date) { return Rec.all(type, { date: date }).map(r => r.key); },
  count(type, date) { return Rec.all(type, { date: date }).length; },
  /** changes whenever a row of any of `types` does. An app that builds its own
      index from the store keeps the number and skips the work while it holds. */
  turn(types) { let s = ''; types.forEach(t => { touch(t); s += (turns[t] || 0) + '.'; }); return s; },

  /* ── settings: one type, namespaced per app, so nobody clobbers anybody ── */
  setting(app, key, val) {
    const k = app + '.' + key;
    /* Rec.get already copies, so a caller can mutate what it gets back and
       write it again without the change being mistaken for no change. */
    if (val === undefined) { const v = Rec.get('setting', null, k); return v == null ? null : v.v; }
    return Rec.set('setting', null, k, { v: val });
  },

  /* ── merging: the whole point of rows ── */
  /** idempotent by construction: same rows in twice changes nothing the second
      time, because the comparison is on the times, not on arrival */
  merge(incoming, via) {
    const changed = [];
    (via === 'bc' || via === 'storage' ? caughtUp(incoming) : incoming || []).forEach(r => {
      if (!r || !r.id || !r.type) return;
      /* An id that names another type is a copy dressed as something it is
         not (repairTypes, above). Filed under its `type` it would be read as
         that type's row; refused, the stored row it copies stands. */
      if (!fits(r)) { if (!misfits++) console.warn('[records] refused a row whose id names another type', r.id, r.type); return; }
      /* A kept-out type not in yet (KEPT OUT). A row another page on this
         device just wrote is stored already, so a page not holding the type
         lets it go; anything from outside waits for the stored copy. */
      if (!loaded(r.type)) {
        if ((via === 'bc' || via === 'storage') && !LZ[r.type]) return;
        if (!LZ[r.type]) lazyLoad(r.type);
        LZ[r.type].asked = true; LZ[r.type].q.push(['merge', r, via === 'bc' || via === 'storage']);
        return;
      }
      const prev = rows[r.id];
      /* two live versions with field times: a field at a time (FIELD TIMES) */
      const both = prev ? combine(prev, r) : null;
      if (both) {
        /* A row that is neither side's, but both joined, is new to both
           devices. It takes the time now, so it is sent on and the other
           device and the sheet get the joined version, not just half. */
        const joined = canon(both.payload);
        if (joined !== canon(prev.payload) && joined !== canon(r.payload)) {
          const t = now();
          if (t > both.updated_at) both.updated_at = t;
        }
        if (sameRow(both, prev)) return;
        write(both); changed.push(both);
        return;
      }
      if (!wins(r, prev)) return;
      write(r); changed.push(r);
    });
    if (changed.length) announce(changed, false);
    return changed.length;
  },
  /** rows out of the program's own store, `json[i]` the text of `list[i]`:
      nothing is compared, stored or announced. Only for a type not read yet. */
  take(list, json) {
    for (let i = 0; i < list.length; i++) {
      const r = list[i];
      if (!r || !r.id || !fits(r) || rows[r.id]) { if (r && r.id && rows[r.id]) Rec.merge([r]); continue; }
      keep(r); texts[r.id] = json[i];
    }
  },
  /** rows for backup. `types` narrows it to one app's own data. */
  export(types) {
    touchAll(types);
    const want = types && types.length ? types : Object.keys(byType);
    const out = [];
    want.forEach(type => idsOf(type).forEach(id => out.push(rows[id])));
    return out.sort((a, b) => a.id.localeCompare(b.id));
  },
  /** Is anything of these types written after `stamp`?

      The mirror's one question — "is this device still holding work the sheet
      has not got" — answered off the rows themselves. It used to be answered
      off a flag in memory, and a phone loses memory: the tab is frozen the
      moment it goes in a pocket and discarded soon after, so the flag went and
      the work stayed. The store already knows, and asking it cannot be lost.

      `export` would answer it too and costs a copy of every row and a sort to
      do it, which is not a thing to run every forty five seconds on a phone
      with twelve thousand sets on it. This allocates nothing and stops at the
      first row that qualifies, so the interesting answer is the fast one. */
  newerThan(types, stamp, keyPrefix) {
    touchAll(types);
    if (!stamp) return true;
    const want = types && types.length ? types : Object.keys(byType);
    for (let t = 0; t < want.length; t++) {
      const ids = idsOf(want[t]);
      for (let i = 0; i < ids.length; i++) {
        const r = rows[ids[i]];
        if (keyPrefix && String(r.key).indexOf(keyPrefix) !== 0) continue;
        if (r.updated_at > stamp) return true;
      }
    }
    return false;
  },
  types() {
    touchAll();
    const t = Object.create(null);
    Object.keys(byType).forEach(type => {
      const n = idsOf(type).filter(id => alive(rows[id])).length;
      if (n) t[type] = n;
    });
    return t;
  },
  stats() {
    touchAll();
    let live = 0, dead = 0, bytes = 0, big = 0;
    for (const id in rows) {
      alive(rows[id]) ? live++ : dead++;
      const j = JSON.stringify(rows[id]).length;
      bytes += j;
      if (j > LS_MAX) big++;
    }
    return {
      live: live, tombstones: dead, kb: Math.round(bytes / 102.4) / 10, types: Rec.types(),
      /* how many rows are too big for the fast half, and whether the big half
         is actually there to hold them */
      big: big, idb: IDB.available, hydrated: hydrated,
      /* true while ready has fired without the big half, because it was slow */
      idbSlow: idbSlow,
    };
  },
  /** re-read everything from storage. Frames on file:// share the storage but not
      always the change events, so a sibling can ask us to look again. */
  reload() {
    const had = restIn ? Object.keys(byType).filter(t => pageOut(t) && !LZ[t]) : [];
    const before = JSON.stringify(Object.keys(rows).map(k => rows[k].updated_at));
    /* A row too big for the fast half lives only in IndexedDB, and a write
       there waits 60ms for company. Dropping the picture inside that window
       and re-reading IndexedDB before the put has landed loses the row until
       the next page load, so what is queued goes first. The put is started
       before the read on the same connection, and the browser keeps them in
       that order. */
    Rec.flush();
    /* A kept-out type that is in stays in memory and is read again below,
       merged, so a redraw in between never sees it empty. */
    Object.keys(rows).forEach(id => { const z = LZ[rows[id].type]; if (!(z && z.state === 2)) drop(id); });
    loadFast();
    repairDates();
    /* The fast half alone is not the store any more, so a reload that stopped
       there would drop every row too big for it until the next page load.
       Re-reading IndexedDB is a merge, so it costs nothing when nothing moved. */
    hydrate();
    Object.keys(LZ).forEach(t => { if (t !== '*' && LZ[t].state === 2) lazyRead(t, LZ[t]); });
    had.forEach(t => lazyLoad(t));
    if (JSON.stringify(Object.keys(rows).map(k => rows[k].updated_at)) !== before) announce([], false);
    return Rec;
  },
  /** really remove rows of a type before a date — no tombstone, no trace.
      Only safe while everything is local; a tombstone is required once it syncs. */
  purge(type, beforeDate) {
    /* nothing purges a kept-out type today; if it ever does, it waits for it */
    if (!loaded(type)) { touch(type); LZ[type].p.then(() => Rec.purge(type, beforeDate)); return 0; }
    let n = 0;
    for (const id in rows) {
      const r = rows[id];
      if (r.type !== type || !r.date || r.date >= beforeDate) continue;
      drop(id); Store.del(PREFIX + id); idbPush(r, true); n++;
    }
    return n;
  },
  /** drop tombstones older than n days — safe only while nothing syncs */
  vacuum(days) {
    const cut = new Date(Date.now() - (days || 400) * 86400000).toISOString();
    let n = 0;
    for (const id in rows) {
      const r = rows[id];
      if (r.deleted && r.updated_at < cut) { drop(id); Store.del(PREFIX + id); idbPush(r, true); n++; }
    }
    return n;
  },
  /** wipe — everything, or just one app's types */
  clear(types) {
    let n = 0;
    const wipeAll = !types;
    for (const id in rows) {
      const r = rows[id];
      if (types && types.indexOf(r.type) === -1) continue;
      drop(id); Store.del(PREFIX + id);
      if (!wipeAll) idbPush(r, true);
      n++;
    }
    /* Wiping everything is one transaction rather than a queue of thousands of
       individual deletes. */
    (wipeAll ? [''] : types.map(t => t + '|')).forEach(p => { try { FILES.clear(p).catch(() => {}); } catch (e) {} });
    if (wipeAll && IDB.available) IDB.wipe().catch(e => console.warn('[records] indexeddb wipe failed', e));
    /* A kept-out type not read yet has rows in neither `rows` nor this loop:
       take its range out of both halves too, and drop any work held for it. */
    const outT = Object.create(null);
    lazyTypes().forEach(t => { outT[t] = 1; });
    if (READS) (wipeAll ? Store.keys().map(keyType) : types).forEach(t => { if (pageOut(t)) outT[t] = 1; });
    Object.keys(outT).forEach(t => {
      if (!wipeAll && types.indexOf(t) === -1) return;
      Store.keys().forEach(k => { if (k.indexOf(PREFIX + lazyLo(t)) === 0) { try { Store.del(k); n++; } catch (e) {} } });
      if (LZ[t]) LZ[t].q = [];
      if (!wipeAll && IDB.available) IDB.delRange(lazyLo(t), lazyHi(t)).catch(e => console.warn('[records] indexeddb delete failed', e));
    });
    announce([], true);
    return n;
  },
  /** Push the queued IndexedDB writes immediately instead of on the next turn.
      For `beforeunload`, where the 60ms debounce would never fire. The write is
      still asynchronous — a browser is not obliged to finish it — but starting
      the transaction before the page goes is the most that can be done, and
      everything written more than a moment ago is already safely down. */
  flush() {
    if (idbT) { clearTimeout(idbT); idbT = null; }
    const list = Object.keys(idbQ).map(k => idbQ[k]);
    const gone = Object.keys(idbGone);
    Object.keys(idbQ).forEach(k => delete idbQ[k]);
    Object.keys(idbGone).forEach(k => delete idbGone[k]);
    if (!list.length && !gone.length) return 0;
    lastPut = IDB.put(list, gone).catch(e => console.warn('[records] flush failed', e));
    return list.length + gone.length;
  },

  /** normalise any row whose date is not YYYY-MM-DD. Runs at load; exposed so
      a restore or a sheet pull can run it again over what it just brought in. */
  repairDates() { const k = repairDates(); if (k) announce([], true); return k; },
  /** files too big to be rows, by name: put, get, del, names, clear */
  files: FILES,
  _rows: rows,
  /* for _smoke.html: measure the fast half again and trim it to `to` chars
     once past `max`. Resolves with how many rows left it. */
  _trim(max, to) {
    fastSize = Store.keys().reduce((n, k) => n + k.length + (Store.get(k) || '').length, 0);
    return IDB.all().then(list => makeRoom(list, max, to));
  },
  get _fastSize() { return fastSize; },
  /* let go of `n` characters of old fast copies IndexedDB also holds */
  spare(n) { return spare(n); },
};

/* other tabs and frames on this origin are the same store — one channel, and
   an incoming row is merged, never blindly trusted */
try {
  bc = new BroadcastChannel(CH);
  bc.onmessage = e => { const m = e.data; if (m && m.mb === 1 && m.rows) Rec.merge(m.rows, 'bc'); };
} catch (e) {}
/* a second window that predates BroadcastChannel support still syncs on write */
g.addEventListener('storage', e => {
  if (!e.key || e.key.indexOf(PREFIX) !== 0) return;
  try { const r = JSON.parse(e.newValue); if (r && r.id) Rec.merge([r], 'storage'); } catch (err) {}
});
/* a poke from a neighbour: look at storage again, then pass it on once. The
   relay flag is what stops two frames poking each other forever. */
g.addEventListener('message', e => {
  const m = e.data;
  if (!m || m.mb !== 1 || !m.poke) return;
  if (!readT) readT = setTimeout(() => { readT = null; Rec.reload(); }, 60);
  if (!m.relay) send({ mb: 1, poke: 1, relay: 1 }, e.source);
});

load();
g.Rec = g.Records = Rec;
})(window);
