/* ══════════════ TODOIST SYNC ══════════════
   quest/CLAUDE.md, "Todoist sync". Tom, 2026-10-29: his Todoist tasks come in
   as todos, and a tick, a new date or a delete made in the suite (QUESTS,
   STATUS, LOG or the home screen, which all tick the same row) goes back.
   Todos typed in the suite stay in it. One call to Todoist's sync endpoint
   reads every open task, project and section.

   Moved out of QUESTS on 2026-11-16. It ran only while QUESTS was open, and
   no signed-in device had opened QUESTS since 11-10, so six tasks deleted in
   Todoist on 11-12 stayed open in STATUS for four days. STATUS is always open
   (the desktop widget, the iPhone app), so it runs this too. `mb-todoist` in
   navigator.locks keeps one runner per browser.

   The row is keyed `td-<todoist id>` and dated the day Todoist says it was
   added, so every device makes the same row. `td` on it is what Todoist said
   last time: a field that differs from `td` was changed here, a Todoist
   field that differs from `td` was changed there, and nothing is lost that
   QUESTS cannot show yet (section, description, parent).

   The key is the setting `todoist.key`, not `quest.*`: the sheet takes every
   `quest.*` setting (shared/io.js), and a key does not belong on a sheet. It
   rides live sync, so pasting it once reaches every signed-in device.

   TodoistSync.start({ app, draw }) runs it on Rec.ready, on coming back to
   the page, every five minutes, and 8 s after a write to a `td-` row. `app`
   names who publishes the day's notes; `draw` redraws after a run. */
(function (g) {
  'use strict';
  if (g.TodoistSync) return;
  const API = 'https://api.todoist.com/api/v1/';
  const KEY_RE = /^td-([A-Za-z0-9]+)$/;
  const FIELDS = ['text', 'pri', 'proj', 'tags', 'due', 'at'];
  const RES = JSON.stringify(['items', 'projects', 'sections']);
  /* Tasks asked about one by one in a run, the ones that left the open list.
     Rows already settled here never count against it. */
  const ASK = 20;
  const pad = n => String(n).padStart(2, '0');
  const slug = s => String(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
  const T = () => Day.today();
  const key = () => String(Rec.setting('todoist', 'key') || '').trim();
  const st = { busy: false, at: 0, n: 0, err: '', quiet: false };
  const opt = { app: 'quest', draw: null };
  let last = 0, soonT = null, uid = 0;
  /* Same CONTENT, whatever order the keys came in and whether an empty list,
     empty object or null was kept at all. Live sync's database hands a row
     back with its keys sorted and its empty lists and nulls gone (root brief,
     Known traps), so a whole-payload JSON.stringify never matched a row that
     had been through it once. From 2026-11-16 05:34 every pass, in every
     STATUS, rewrote all 461 Todoist rows; each write redrew every open app and
     went round live sync to the other STATUS, which wrote them all again. The
     desktop programs' page sat at a full core and 5 GB, and IndexedDB stopped
     answering anything else on that store. */
  const canon = x => {
    if (x == null) return null;
    if (Array.isArray(x)) return x.length ? x.map(canon) : null;
    if (typeof x === 'object') {
      const o = {};
      Object.keys(x).sort().forEach(k => { const v = canon(x[k]); if (v !== null) o[k] = v; });
      return Object.keys(o).length ? o : null;
    }
    return x;
  };
  const same = (a, b) => JSON.stringify(canon(a)) === JSON.stringify(canon(b));
  const localYmd = t => t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate());
  const say = () => { const b = document.getElementById('td-state'); if (b) b.textContent = line(); };

  /* A Todoist project becomes a QUESTS project of the same name. */
  function ensureProject(k, name) {
    if (!k || Rec.get('project', null, k)) return;
    const n = Object.keys(Rec.map('project')).length;
    Rec.set('project', null, k, { name: name || k, slot: (n % 6) + 1, ord: n });
  }

  function call(path, body) {
    const o = { method: body ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + key() } };
    if (body) {
      o.headers['Content-Type'] = 'application/x-www-form-urlencoded';
      o.body = new URLSearchParams(body).toString();
    }
    return fetch(API + path, o).then(r => {
      if (r.status === 401 || r.status === 403) throw new Error('key');
      if (r.status === 404) return null;
      if (!r.ok) throw new Error('http ' + r.status);
      return r.json();
    });
  }
  /* How much of what changes here goes back: '' ticks, dates and deletes only
     (Tom's 1A, 2026-10-29), 'edits' also names, priority, project, section,
     labels, notes and subtasks, 'all' also every new task typed from the day
     it was chosen (`backAt`). Picked in QUESTS' settings. */
  const back = () => String(Rec.setting('todoist', 'back') || '');
  function setBack(v) {
    Rec.setting('todoist', 'back', v);
    if (v === 'all') Rec.setting('todoist', 'backAt', Date.now());
    run(true);
  }
  const descOf = p => p.desc != null ? String(p.desc) : (p.td && p.td.desc) || '';
  const read = () => call('sync', { sync_token: '*', resource_types: RES });

  /* Todoist's due: a date, a floating date and time, or a fixed one ending
     in Z. `raw` is kept as sent, for the recurring check in push. */
  function dueParts(d) {
    if (!d || !d.date) return { due: '', at: null, raw: '', rec: '' };
    const s = String(d.date);
    let due = s.slice(0, 10), at = null;
    if (s.length > 10) {
      if (/(Z|[+-]\d\d:?\d\d)$/.test(s)) { const t = new Date(s); due = localYmd(t); at = pad(t.getHours()) + ':' + pad(t.getMinutes()); }
      else at = s.slice(11, 16);
    }
    return { due: due, at: at, raw: s, rec: d.is_recurring ? String(d.string || '') : '' };
  }

  /* a repeat as Todoist reads one, or '' */
  const everyOf = p => { const t = p.rep && (p.rep.txt || (g.Quests && g.Quests.repLabel(p.rep))); return t ? t + (p.at ? ' at ' + p.at : '') : ''; };
  const byId = l => { const o = {}; (l || []).forEach(q => { o[q.id] = q; }); return o; };

  /* What a Todoist task says, in QUESTS's fields, and the `td` to keep.
     Todoist numbers priority backwards: 4 is p1. Its Inbox is QUESTS's Inbox,
     which is no project (Tom, 3A). */
  function said(it, P, SEC) {
    const d = dueParts(it.due), p = P[it.project_id], s = SEC[it.section_id];
    const proj = p && !p.inbox_project ? slug(p.name) : '';
    const row = {
      text: String(it.content || ''), pri: it.priority > 1 ? 5 - it.priority : 0, proj: proj,
      tags: (it.labels || []).map(slug).filter(Boolean), due: d.due, at: d.at,
    };
    const td = Object.assign({}, row, {
      id: it.id, raw: d.raw, rec: d.rec, done: 0, projId: it.project_id || '',
      sec: it.section_id || '', secName: s ? s.name : '', parent: it.parent_id || '',
      desc: it.description || '', labels: it.labels || [],
    });
    return { row: row, td: td, projName: p ? p.name : '' };
  }

  /* Every Todoist row here, alive or deleted, found by its key on any date
     (root brief, Known traps: look on every date, and the tombstone too). */
  function index() {
    const rows = {}, tombs = {};
    Rec.all('note').forEach(r => { const m = KEY_RE.exec(r.key); if (m) rows[m[1]] = r; });
    Rec.tombstones('note').forEach(r => { const m = KEY_RE.exec(r.key); if (m && !rows[m[1]]) tombs[m[1]] = r; });
    return { rows: rows, tombs: tombs };
  }
  const days = new Set();
  function put(r, payload) { Rec.set('note', r.date, r.key, payload); days.add(r.date); }

  /* A recurring task closed here has done a round, as Journal.tick does for
     QUESTS's own repeats: a finished copy on the day it was done, `of`
     pointing back, and the todo open again. The copy's key comes from the
     round's due date, so two devices finishing one round make one copy. */
  function round(r) {
    const p = Rec.get('note', r.date, r.key);
    if (!p) return;
    const d = p.doneOn || T();
    Rec.set('note', d, r.key + '-r' + String(p.td.due || d), Object.assign({}, p, {
      done: 1, doneOn: d, due: p.td.due || d, of: r.key, td: null, rep: null, t: Date.now(), made: d,
    }));
    days.add(d);
    put(r, Object.assign({}, p, { done: 0, doneAt: null, doneOn: null, by: p.byWas || null, byWas: null, byAuto: 0 }));
  }

  /* What changed here goes to Todoist: a tick, an untick, a new date or time,
     a delete. The rest goes only as far as `back` says.
     A recurring task is closed only while Todoist still has it on the date
     this device last saw, or two devices would each move it on a round. */
  async function push(data) {
    const live = {};
    (data.items || []).forEach(it => { if (!it.checked && !it.is_deleted) live[it.id] = it; });
    const ix = index(), cmds = [], after = {};
    const add = (type, args, fn, id) => {
      const u = id || 'mb' + Date.now().toString(36) + (uid++).toString(36) + Math.random().toString(36).slice(2, 6);
      cmds.push({ type: type, uuid: u, args: args });
      after[u] = fn;
    };
    /* One name for one round, whoever sends it. Two devices hearing a tick at
       once both still see the old date, and both closed it: on 2026-12-31 the
       page and the strip did a second apart, and a monthly task skipped a
       month. Todoist runs a command with a uuid it has had only once. */
    const roundId = (id, td) => 'mbdone-' + id + '-' + td.raw + '-' + T();
    const setTd = (r, ch) => () => {
      const p = Rec.get('note', r.date, r.key);
      if (p) put(r, Object.assign({}, p, { td: Object.assign({}, p.td, ch) }));
    };
    const doneSince = r => Rec.all('note').some(q => q.payload && q.payload.of === r.key && q.payload.done && (q.payload.t || 0) > (r.payload.repTd.t || 0));
    /* the names Todoist knows things by, from the slugs kept here */
    const pid = {}, inbox = (data.projects || []).find(q => q.inbox_project) || {}, tagName = {};
    (data.projects || []).forEach(q => { if (!q.is_deleted && !q.is_archived && !q.inbox_project) pid[slug(q.name)] = q.id; });
    (data.items || []).forEach(it => (it.labels || []).forEach(l => { tagName[slug(l)] = l; }));
    /* A project or section Todoist has not got is made there first, in the
       same send: its uuid stands for its id until Todoist answers with one.
       It is named so that it comes back under the key it has here. */
    const fresh = {}, make = (type, u, args) => { if (!fresh[u]) { fresh[u] = 1; cmds.push({ type: type, uuid: u, temp_id: u, args: args }); after[u] = () => {}; } return u; };
    const projId = k => {
      if (!k) return inbox.id || '';
      if (pid[k]) return pid[k];
      const n = (Rec.get('project', null, k) || {}).name || k;
      return make('project_add', 'mbproj-' + k, { name: slug(n) === k ? n : k });
    };
    const secId = (proj, name) => {
      if (!name) return '';
      const s = (data.sections || []).find(q => q.project_id === proj && q.name === name && !q.is_deleted && !q.is_archived);
      return s ? s.id : make('section_add', 'mbsec-' + proj + '-' + slug(name), { name: name, project_id: proj });
    };
    const labels = p => (p.tags || []).map(t => tagName[t] || t), pri = p => p.pri ? 5 - p.pri : 1;
    /* A field Todoist changed too keeps Todoist's: only one still as this
       device last saw it there is sent. */
    function edits(id, r, p, td, it) {
      const seen = td, up = {}, ch = {}, still = said(it, byId(data.projects), byId(data.sections));
      const go = (k, was, now) => !same(was, now) && same(was, k === 'desc' ? still.td.desc : still.row[k]);
      if (go('text', seen.text, p.text) && p.text) { up.content = p.text; ch.text = p.text; }
      if (go('pri', seen.pri || 0, p.pri || 0)) { up.priority = pri(p); ch.pri = p.pri || 0; }
      if (go('tags', seen.tags, p.tags)) { up.labels = labels(p); ch.tags = p.tags || []; }
      if (go('desc', seen.desc || '', descOf(p))) { up.description = descOf(p); ch.desc = descOf(p); }
      if (Object.keys(up).length) add('item_update', Object.assign({ id: id }, up), setTd(r, ch));
      const every = everyOf(p), told = p.repTd || {};
      if (every ? told.s !== every : told.s) {
        const day = p.due || T();
        add('item_update', { id: id, due: every ? { string: every, lang: 'en' } : p.due ? { date: p.due + (p.at ? 'T' + p.at + ':00' : '') } : null }, () => {
          const q = Rec.get('note', r.date, r.key);
          if (q) put(r, Object.assign({}, q, { repTd: every ? { s: every, t: Date.now() } : null, td: Object.assign({}, q.td, { rec: every, due: day }) }));
        });
      }
      if (go('proj', seen.proj || '', p.proj || '')) {
        const to = projId(p.proj || '');
        if (to) add('item_move', { id: id, project_id: to }, map => setTd(r, { proj: p.proj || '', projId: map[to] || to, sec: '', secName: '' })());
      } else if (g.Tasks && p.sec && typeof p.sec === 'object' && (it.section_id || '') === (td.sec || '')) {
        const name = g.Tasks.section(p);
        if (name !== (td.secName || '')) {
          const to = secId(it.project_id, name);
          add('item_move', to ? { id: id, section_id: to } : { id: id, project_id: it.project_id }, map => setTd(r, { sec: map[to] || to, secName: name })());
        }
      }
    }
    /* Something typed here that Todoist has not got: a subtask of one of its
       tasks, or any new task when all of it goes. The command carries a uuid
       made from the row, so two devices sending it make one. */
    function isNew(r, live) {
      const p = r.payload;
      if (!p || p.kind !== 'todo' || p.done || p.cancelled || p.td || KEY_RE.test(r.key) || !p.text) return false;
      const up = KEY_RE.exec(p.up || '');
      if (up) return !!live[up[1]];
      if (back() !== 'all' || p.up) return false;
      /* `toTd`: an older one he said yes to. What an app wrote by itself (a
         bill due, the brief, a review) stays here. */
      return !!p.toTd || /^(quest|status|log|)$/.test(p.src || '') && !p.of && (p.t || 0) >= (+Rec.setting('todoist', 'backAt') || Infinity);
    }
    function made(r) {
      const p = r.payload, up = KEY_RE.exec(p.up || '');
      /* a line typed in STATUS or LOG says its project in its words, `#skool` */
      const tag = !up && !p.proj && (p.text.match(/(^|\s)#[^\s#]+/g) || []).find(w => pid[slug(w)]);
      const proj = up ? live[up[1]].project_id : tag ? pid[slug(tag)] : projId(p.proj || '');
      const text = tag && p.text.replace(tag, '').trim() || p.text;
      if (!proj) return;
      const args = { content: text, project_id: proj, priority: pri(p), labels: labels(p) }, day = p.due === undefined ? r.date : p.due;
      if (descOf(p)) args.description = descOf(p);
      if (up) args.parent_id = up[1];
      else { const s = g.Tasks ? secId(proj, g.Tasks.section(p)) : ''; if (s) args.section_id = s; }
      const every = everyOf(p);
      if (every) args.due = { string: every, lang: 'en' };
      else if (day) args.due = { date: day + (p.at ? 'T' + p.at + ':00' : '') };
      const u = 'mbnew-' + r.date + '-' + r.key;
      const took = (id, day2) => {
        const now = Rec.get('note', r.date, r.key);
        if (!id || !now) return;
        /* the row takes Todoist's key, and its own subtasks follow it. It
           stands on the day Todoist got it, the day another device files it
           under too, or the two would be two rows. */
        put({ date: day2, key: 'td-' + id }, Object.assign({}, now, { due: day || '', toTd: null, up: null, sec: null, desc: null, repTd: every ? { s: every, t: Date.now() } : null, td: { id: id, parent: args.parent_id || '', done: 0 } }));
        Rec.all('note').forEach(q => { if (q.payload && q.payload.up === r.key) put(q, Object.assign({}, q.payload, { up: 'td-' + id })); });
        Rec.del('note', r.date, r.key); days.add(r.date);
      };
      /* sent before and the answer lost: it is there with no row of its own */
      const twin = Object.keys(live).map(k => live[k]).find(q => !ix.rows[q.id] && !ix.tombs[q.id] && q.content === text && q.project_id === proj && (q.parent_id || '') === (args.parent_id || ''));
      if (twin) { took(twin.id, localYmd(new Date(Date.parse(twin.added_at) || Date.now()))); return; }
      cmds.push({ type: 'item_add', uuid: u, temp_id: u, args: args });
      after[u] = map => took(map[u], T());
    }
    Object.keys(ix.tombs).forEach(id => { if (live[id]) add('item_delete', { id: id }, () => {}); });
    Object.keys(ix.rows).forEach(id => {
      const r = ix.rows[id], p = r.payload, td = p.td, it = live[id];
      if (!td) return;
      if (p.cancelled) {
        /* cancelled here: finished there, a repeat for good */
        if (back() && !td.done && it) add('item_complete', { id: id }, setTd(r, { done: 1 }));
        return;
      }
      if (p.done && !td.done) {
        if (!it) return;
        if (td.rec) {
          if (String((it.due && it.due.date) || '') !== td.raw) { round(r); return; }
          add('item_close', { id: id }, () => round(r), roundId(id, td));
        } else add('item_close', { id: id }, setTd(r, { done: 1 }));
      } else if (!p.done && td.done) {
        add('item_uncomplete', { id: id }, setTd(r, { done: 0 }));
      } else if (!p.done && it && p.rep && p.repTd && (p.due || '') !== td.due && doneSince(r)) {
        /* a round of a repeat kept here (Journal.tick made its finished copy):
           finished there too, unless Todoist has already moved it on */
        if (String((it.due && it.due.date) || '') === td.raw) add('item_close', { id: id }, () => {
          const q = Rec.get('note', r.date, r.key);
          if (q) put(r, Object.assign({}, q, { repTd: Object.assign({}, q.repTd, { t: Date.now() }), td: Object.assign({}, q.td, { due: '?' }) }));
        }, roundId(id, td));
      /* `td.due` unset: just made there and not read back yet, so there is no
         date to compare, and sending one would take its repeat off */
      } else if (!p.done && it && td.due !== undefined && !(p.repTd && !p.rep) && ((p.due || '') !== td.due || (p.at || null) !== (td.at || null))) {
        const due = p.due ? Object.assign({ date: p.due + (p.at ? 'T' + p.at + ':00' : '') },
          td.rec ? { string: td.rec, is_recurring: true, lang: 'en' } : {}) : null;
        add('item_update', { id: id, due: due }, setTd(r, { due: p.due || '', at: p.at || null }));
      }
      if (back() && it && !p.done && !td.done) edits(id, r, p, td, it);
    });
    if (back()) Rec.all('note').forEach(r => { if (isNew(r, live)) made(r); });
    if (!cmds.length) return false;
    const res = await call('sync', { commands: JSON.stringify(cmds) });
    const ok = (res && res.sync_status) || {};
    cmds.forEach(c => { if (ok[c.uuid] === 'ok') after[c.uuid]((res && res.temp_id_mapping) || {}); });
    return true;
  }

  /* Whether this device has heard what the others did. A task another device
     already filed is a row here only once live sync has brought it, and until
     then it looks new: an iPhone woken after hours made every such row again,
     from Todoist's words alone, stamped newer, and the row it replaced lost
     everything Todoist does not hold (2027-01-02: that it was made in STATUS).
     So no new row is made until live sync is in. Not signed in, there is
     nothing to wait for; the Windows strip has no Cloud and hears all day. */
  let woke = 0, held = 0, startAt = 0;
  function caughtUp() {
    const C = g.Cloud, s = C && C.state ? C.state() : null;
    if (!s) return !startAt || Date.now() - startAt > 60000;
    return !s.on || !!(s.conn && s.loaded && Date.now() - woke > 8000);
  }

  /* What changed in Todoist comes here. A task that has left Todoist's open
     list was finished or deleted there; Todoist is asked which.
     Until 2026-11-16 the cap of 20 was taken before rows already settled
     (`td.done`) were skipped, and a ticked row is never in the open list
     again, so once 20 ticks had piled up no deleted task was ever asked
     about. Settled rows are left out first now. */
  async function apply(data) {
    const P = {}, SEC = {}, seen = {}, ix = index();
    let wait = false;
    (data.projects || []).forEach(p => { P[p.id] = p; });
    (data.sections || []).forEach(s => { SEC[s.id] = s; });
    /* the sections' order, for QUESTS's project lists: one setting, not a
       field on every row, which an older copy of this file would strip off */
    const secs = {};
    (data.sections || []).forEach(s => { if (!s.is_deleted && !s.is_archived) secs[s.id] = +s.section_order || 0; });
    if (!same(secs, Rec.setting('todoist', 'secs'))) Rec.setting('todoist', 'secs', secs);
    (data.items || []).forEach(it => {
      if (it.checked || it.is_deleted) return;
      seen[it.id] = 1;
      const f = said(it, P, SEC), r = ix.rows[it.id];
      if (f.row.proj) ensureProject(f.row.proj, f.projName);
      if (!r) {
        if (ix.tombs[it.id]) return;
        if (!caughtUp()) { wait = true; return; }
        const t = Date.parse(it.added_at) || Date.now(), d = localYmd(new Date(t));
        put({ date: d, key: 'td-' + it.id }, Object.assign({
          kind: 'todo', t: t, made: d, at: null, dur: null, ord: it.child_order || 0,
          done: 0, cancelled: 0, src: 'todoist', rep: null,
        }, f.row, { td: f.td }));
        return;
      }
      const p = r.payload, was = p.td || {}, next = Object.assign({}, p);
      FIELDS.forEach(k => { if (!same(was[k], f.row[k])) next[k] = f.row[k]; });
      if (was.done) Object.assign(next, { done: 0, doneAt: null, doneOn: null });
      /* a repeat set here keeps its own rule, which is what ticks it by itself,
         until Todoist's is changed there */
      if (next.repTd) {
        if (!f.td.rec) { if (next.repTd.got) Object.assign(next, { rep: null, repTd: null }); }
        else if (!next.repTd.got) next.repTd = Object.assign({}, next.repTd, { got: f.td.rec });
        else if (next.repTd.got !== f.td.rec) Object.assign(next, { rep: null, repTd: null });
      }
      /* notes kept here give way once Todoist has them, or has new ones */
      if (next.desc != null && (next.desc === f.td.desc || (was.desc || '') !== f.td.desc)) next.desc = null;
      next.td = Object.assign({}, f.td, { done: 0 });
      if (!same(next, p)) put(r, next);
    });
    /* asked again soon, three times at most; then the next ordinary run does */
    if (!wait) held = 0;
    else if (held++ < 3) { clearTimeout(soonT); soonT = setTimeout(() => run(true), 10000); }
    const gone = Object.keys(ix.rows).filter(id => !seen[id] && ix.rows[id].payload.td && !ix.rows[id].payload.td.done);
    let asked = 0;
    for (const id of gone) {
      const r = ix.rows[id], p = r.payload;
      if (p.done) { put(r, Object.assign({}, p, { td: Object.assign({}, p.td, { done: 1 }) })); continue; }
      if (asked++ >= ASK) continue;
      const it = await call('tasks/' + id);
      if (!it || it.is_deleted) { Rec.del('note', r.date, r.key); days.add(r.date); }
      else if (it.checked) {
        const t = Date.parse(it.completed_at) || Date.now(), d = localYmd(new Date(t));
        put(r, Object.assign({}, p, { done: 1, doneOn: d, doneAt: pad(new Date(t).getHours()) + ':' + pad(new Date(t).getMinutes()),
          byAuto: 1, td: Object.assign({}, p.td, { done: 1 }) }));
      }
    }
  }

  async function once() {
    st.busy = true; st.err = ''; say();
    try {
      let data = await read();
      st.quiet = true;
      if (await push(data)) data = await read();
      await apply(data);
      st.n = (data.items || []).filter(it => !it.checked && !it.is_deleted).length;
      st.at = Date.now();
    } catch (e) {
      st.err = e && e.message === 'key' ? 'key' : 'net';
    }
    st.quiet = false; st.busy = false; last = Date.now();
    days.forEach(d => g.Journal && Journal.publishNotes(d, opt.app)); days.clear();
    say();
    if (opt.draw) opt.draw();
  }

  /* One runner per browser at a time: the home screen frames QUESTS and
     STATUS too. Not in the demo, which is a made-up person. */
  function run(force) {
    if (!key() || st.busy || g.MB_DEMO) return Promise.resolve();
    if (!force && Date.now() - last < 45000) return Promise.resolve();
    if (navigator.locks && navigator.locks.request)
      return navigator.locks.request('mb-todoist', { ifAvailable: true }, l => l ? once() : null);
    return once();
  }
  /* A tick anywhere on a Todoist row goes a few seconds later, after the
     six-second Undo has had its chance. */
  function soon(list) {
    if (st.quiet || !key() || !(list || []).some(r => r && r.type === 'note' && (/^td-/.test(r.key) || back()))) return;
    clearTimeout(soonT);
    soonT = setTimeout(() => run(true), 8000);
  }
  function line() {
    if (!key()) return 'Not connected. Paste your key to bring your Todoist tasks in.';
    if (st.busy) return 'Syncing with Todoist.';
    if (st.err === 'key') return 'Todoist refused this key. Copy it again from Todoist.';
    if (st.err) return 'Could not reach Todoist. It tries again in 5 minutes.';
    if (!st.at) return 'Waiting to sync.';
    const m = Math.round((Date.now() - st.at) / 60000);
    return 'Synced ' + (m < 1 ? 'just now' : m + ' min ago') + '. ' + st.n + ' open tasks in Todoist.';
  }
  let started = false;
  function start(o) {
    Object.assign(opt, o || {});
    if (started || g.mbNative) return;   /* on the PC the STATUS strip does this, all day (NATIVE.md) */
    started = true; startAt = woke = Date.now();
    Rec.on(soon);
    Rec.ready(() => run(true));
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { woke = Date.now(); held = 0; run(); } });
    setInterval(() => run(), 300000);
  }
  g.TodoistSync = { back: back, setBack: setBack, _push: push, run: run, soon: soon, line: line, key: key, st: st, start: start, _said: said, _dueParts: dueParts, _apply: apply, _same: same };
})(typeof window !== 'undefined' ? window : this);
