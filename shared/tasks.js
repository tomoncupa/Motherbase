/* ══════════════════════════════════════════════════════════════════════
   MOTHERBASE · TASKS
   What to do about a long list of todos, in one place for QUESTS, BLOCK,
   STATUS and the home screen (Tom, 2026-12-19, "all" of the QUESTS plan).
   His store that day: 605 open, 417 of his own with no date, none due that
   week, and eight daily quests set on 24 Nov never ticked once.

   proof(rep todo, day)   a repeating todo his own data answers, ticked for
                          him: Steps at its target, protein at its target, a
                          workout, SPEAK takes, a block or measure of the same
                          name. `auto` on the row: none, read off its words;
                          'off', never; {kind, id, n}, his pick.
   run()                  proves today and yesterday, and writes the ticks.
                          The done copy's key comes from the todo and the day,
                          so two devices make one copy, and one he took back
                          (a tombstone, or unticked) is never made again.
   shelf()                the keys on the Someday shelf: no date, and nothing
                          done to it for 90 days. Not a
                          P1, a main quest's, a repeat or another app's. A
                          family of subtasks shelves together or not at all.
                          `some: 1` puts one there by hand, `seen` (a day)
                          brings one back. Nothing is written by shelving.
   five(sunday)           the five offered back that week.
   three(day)             {picked, offer}: what he accepted for that day
                          (`pick` on the row), and what to suggest next.
   section(x), parent(x)  Todoist's section and parent, or his own move
                          (`sec: {v, was}`, which gives way when Todoist
                          itself moves the task).
   ══════════════════════════════════════════════════════════════════════ */
(function (g) {
  'use strict';
  if (g.Tasks) return;
  const AGE = 90, WEEKLY = 5, THREE = 3;
  /* todos another app makes and keeps: never shelved, never suggested */
  const MACHINE = { wealth: 1, arc: 1, goals: 1, woop: 1, loadout: 1 };
  const D = () => g.Day, J = () => g.Journal, R = () => g.Rec;
  const slug = s => String(s || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
  const todos = () => R().all('note').filter(r => r.payload && r.payload.kind === 'todo' && !r.payload.cancelled)
    .map(r => Object.assign({ key: r.key, date: r.date }, r.payload));
  const due = x => J().dueNow(x, x.date);
  const local = t => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

  /* ── sections and subtasks ── */
  function section(x) {
    const td = x.td || {}, his = td.proj === (x.proj || '') ? td.secName || '' : '';
    return x.sec && typeof x.sec === 'object' && (x.sec.was || '') === (td.secName || '') && (x.sec.proj || '') === (x.proj || '') ? x.sec.v || '' : his;
  }
  const toSection = (x, name) => ({ sec: { v: name || '', was: (x.td || {}).secName || '', proj: x.proj || '' } });
  /* `up` is the task a subtask was made under here; `td.parent` is Todoist's */
  const parent = x => x.up || (x.td && x.td.parent ? 'td-' + x.td.parent : '');
  /* His order by hand, over anything never placed (quests.js, drop): `pos`
     in a list, `dpos` on the day it was given for and no other. */
  const placed = (m, n) => m && n ? m - n : m ? -1 : n ? 1 : 0;
  const hand = (a, b) => placed(a.pos, b.pos);
  const dayN = x => { if (!x.dpos || !x.dpos.d) return 0; const d = J().dueNow(x, x.date); return !d || d === x.dpos.d ? x.dpos.n : 0; };
  const handDay = (a, b) => placed(dayN(a), dayN(b));
  /* Todoist's own order, kept by the sync in one setting; a section made here goes last */
  function sectionRank(list) {
    const ord = R().setting('todoist', 'secs') || {}, rank = {};
    list.forEach(x => {
      const s = section(x), id = (x.td || {}).sec, o = id && ord[id] != null && s === x.td.secName ? +ord[id] : 9999;
      if (rank[s] == null || o < rank[s]) rank[s] = o;
    });
    return (a, b) => (a ? 1 : 0) - (b ? 1 : 0) || (rank[a] - rank[b]) || a.localeCompare(b);
  }

  /* ── the Someday shelf ── */
  function touched(x) {
    let d = x.date || '';
    if (x.t && local(x.t) > d) d = local(x.t);
    if (x.seen && x.seen > d) d = x.seen;
    (Array.isArray(x.moved) ? x.moved : []).forEach(m => { if (m && m.to > d) d = m.to; });
    return d;
  }
  function stale(x, t) {
    if (x.some === 1) return true;
    if (x.rep || (x.td && x.td.rec) || MACHINE[x.src] || x.aim || x.pri === 1 || x.stage === 'doing') return false;
    if (due(x)) return false;
    const last = touched(x);
    return !!last && D().diff(t, last) >= AGE;
  }
  function shelf(list) {
    const t = D().today(), open = (list || todos()).filter(x => !x.done && !J().fed(x)), by = {}, on = {};
    open.forEach(x => { by[x.key] = x; });
    const root = x => { let r = x, n = 0; while (by[parent(r)] && n++ < 20) r = by[parent(r)]; return r.key; };
    const fam = {};
    open.forEach(x => { const k = root(x); (fam[k] = fam[k] || []).push(x); });
    Object.keys(fam).forEach(k => {
      if (by[k].some === 1 || fam[k].every(x => stale(x, t))) fam[k].forEach(x => { on[x.key] = 1; });
    });
    return on;
  }
  const family = (key, list) => {
    const out = [key];
    for (let i = 0; i < out.length; i++) list.forEach(x => { if (!x.done && parent(x) === out[i] && out.indexOf(x.key) < 0) out.push(x.key); });
    return out;
  };
  const sunday = () => { const t = D().today(); return D().shift(t, -D().dow(t)); };
  /* least lately asked first, then priority, then newest */
  function five(list, on) {
    list = list || todos(); on = on || shelf(list);
    const s = sunday(), seen = R().all('note').filter(r => r.payload && r.payload.asked === s).length;
    const by = {}; list.forEach(x => { by[x.key] = x; });
    return list.filter(x => on[x.key] && x.asked !== s && !(on[parent(x)] && by[parent(x)]))
      .sort((a, b) => String(a.asked || '').localeCompare(String(b.asked || '')) || (a.pri || 4) - (b.pri || 4) || (b.t || 0) - (a.t || 0))
      .slice(0, Math.max(0, WEEKLY - seen));
  }

  /* ── three for a day ── */
  function three(day, skip) {
    const all = todos().filter(x => !J().fed(x)), on = shelf(all), kids = {};
    all.forEach(x => { if (!x.done && parent(x)) kids[parent(x)] = 1; });
    const picked = all.filter(x => x.pick === day && (x.done ? true : due(x) === day));
    const aims = g.Goals ? g.Goals.aims().map(a => a.key) : [], of = x => (g.Goals ? g.Goals.of(x) : x.aim) || '';
    const pool = all.filter(x => !x.done && x.pick !== day && !on[x.key] && !kids[x.key] && !x.rep && !(x.td && x.td.rec) &&
      !MACHINE[x.src] && !(due(x) && due(x) > day) && !(skip && skip[x.key]));
    const rank = x => { const d = due(x); return (x.stage === 'doing' ? -8 : 0) + (x.pri || 4) * 2 + (d === day ? -3 : d ? -1 : 0); };
    pool.sort((a, b) => rank(a) - rank(b) || (b.t || 0) - (a.t || 0));
    /* one for each main quest first, then the best of the rest */
    const first = [];
    aims.forEach(k => { if (!picked.some(x => of(x) === k)) { const x = pool.find(x => of(x) === k); if (x) first.push(x); } });
    const offer = first.concat(pool.filter(x => first.indexOf(x) < 0));
    return { picked: picked, offer: offer.slice(0, Math.max(0, THREE - picked.length)), more: offer.length };
  }
  const pickFor = (x, day) => ({ due: day, pick: day, moved: J().movedAfter(x, x.date, day, D().today()) });

  /* ── a quest his data answers ── */
  const FIELDS = () => Object.entries(R().map('field') || {}).filter(e => e[1] && e[1].on !== 0 && e[1].label)
    .map(e => Object.assign({}, e[1], { id: e[1].id || e[0] }));
  const numIn = s => { const m = /(\d[\d,]*(?:\.\d+)?)\s*(k)?\b/i.exec(s); return m ? +m[1].replace(/,/g, '') * (m[2] ? 1000 : 1) : 0; };
  function guess(text) {
    const s = String(text || '').trim(), bare = slug(s.replace(/\d[\d,.]*\s*k?\b/gi, ' ')), n = numIn(s);
    if (!bare) return null;
    if (/^speak-takes?$/.test(bare)) return { kind: 'take', n: n || 1 };
    if (/^(hit-)?protein(-target|-goal)?$/.test(bare) || /^g-(of-)?protein$/.test(bare)) return n ? { kind: 'protein', n: n } : { kind: 'protein' };
    if (/^(train|training|work-?out|gym|lift|lift-weights)$/.test(bare)) return { kind: 'train' };
    const f = FIELDS().find(f => slug(f.label) === bare) ||
      (/^(weigh-in|weigh-myself|log-weight|log-my-weight)$/.test(bare) ? FIELDS().find(f => f.id === 'weight') : null);
    if (f) return n ? { kind: 'ev', id: f.id, n: n } : { kind: 'ev', id: f.id };
    const act = Object.entries(R().map('activity') || {}).find(e => e[1] && e[1].cat !== 'journal' && slug(e[1].name) === slug(s));
    return act ? { kind: 'tick', id: act[0] } : null;
  }
  const rule = x => !x.rep || x.auto === 'off' ? null : x.auto && x.auto.kind ? x.auto : guess(x.text);
  const reading = (f, day) => {
    const e = ((R().get('ev', day, f.id) || {}).e || []).map(x => +x.v).filter(v => isFinite(v) && (f.id !== 'weight' || v > 0));
    if (!e.length) return null;
    if (f.agg === 'sum' || f.measure === 'amount') return e.reduce((a, b) => a + b, 0);
    return e[e.length - 1];
  };
  const goalOf = r => {
    if (r.n) return +r.n;
    if (r.kind === 'protein') { const T = R().setting('status', 'targets') || {}; return +T.p || 175; }
    if (r.kind === 'ev') { const f = FIELDS().find(f => f.id === r.id); return f && f.dir !== 'lte' ? +f.target || 0 : 0; }
    return 0;
  };
  /** what answers it, in words: "Steps at 10,000" */
  function says(r) {
    if (!r) return '';
    const n = goalOf(r), N = n.toLocaleString('en-US');
    if (r.kind === 'ev') { const f = FIELDS().find(f => f.id === r.id); return f ? f.label + (n ? ' at ' + N : ' logged') : ''; }
    if (r.kind === 'protein') return 'protein at ' + N + 'g';
    if (r.kind === 'train') return 'a workout in TRAIN';
    if (r.kind === 'take') return n > 1 ? N + ' takes in SPEAK' : 'a take in SPEAK';
    if (r.kind === 'tick') return 'its tick in BLOCK';
    return '';
  }
  function proof(x, day) {
    const r = rule(x);
    if (!r) return false;
    const n = goalOf(r);
    if (r.kind === 'ev') {
      const f = FIELDS().find(f => f.id === r.id), v = f ? reading(f, day) : null;
      return v != null && (f.measure === 'check' ? v > 0 : v >= n);
    }
    if (r.kind === 'protein') return n > 0 && R().all('meal', { date: day }).reduce((a, m) => a + (+((m.payload || {}).p) || 0), 0) >= n;
    if (r.kind === 'train') return !!R().get('session', day, '') ||
      ((!R().loaded || R().loaded('set')) && R().all('set', { date: day }).some(s => s.payload && (!s.payload.plan || s.payload.done)));
    if (r.kind === 'take') return R().all('take', { date: day }).filter(t => (t.payload || {}).drill !== 'warm').length >= Math.max(1, n);
    if (r.kind === 'tick') return R().all('tick', { date: day }).some(t => (t.key === r.id || String(t.key).indexOf(r.id + '.') === 0) && (t.payload || {}).qty !== 0);
    return false;
  }
  function run(src) {
    const t = D().today(), out = [];
    let dead = null;
    todos().filter(x => x.rep && !x.done && rule(x)).forEach(x0 => {
      [D().shift(t, -1), t].forEach(day => {
        const x = Object.assign({ key: x0.key, date: x0.date }, R().get('note', x0.date, x0.key) || {});
        const own = x.due === undefined ? x.date : x.due;
        if (x.done || x.cancelled || !own || own > day || (x.made && x.made > day) || J().dueNow(x, x.date, day) !== day) return;
        const copy = x.key + '-p' + day;
        if (R().get('note', day, copy)) return;
        if (!dead) { dead = {}; R().tombstones('note').forEach(r => { dead[r.key] = 1; }); }
        if (dead[copy] || !proof(x, day)) return;
        if (J().tick(x.date, x.key, { day: day, copyKey: copy, proof: says(rule(x)), src: src || R().appId })) out.push(copy);
      });
    });
    return out;
  }
  let timer = null, on = false;
  function start(src) {
    if (on || g.MB_DEMO) return;
    on = true;
    const soon = () => { clearTimeout(timer); timer = setTimeout(() => { try { run(src); } catch (e) { console.warn('[tasks]', e); } }, 1500); };
    const WATCH = { note: 1, ev: 1, meal: 1, session: 1, set: 1, take: 1, tick: 1, field: 1 };
    R().ready(() => { soon(); R().on(list => { if (!list || !list.length || list.some(r => r && WATCH[r.type])) soon(); }); });
  }

  g.Tasks = {
    AGE: AGE, MACHINE: MACHINE, todos: todos, due: due,
    section: section, toSection: toSection, sectionRank: sectionRank, parent: parent, hand: hand, handDay: handDay, family: family,
    shelf: shelf, touched: touched, five: five, sunday: sunday, three: three, pickFor: pickFor,
    guess: guess, rule: rule, says: says, proof: proof, run: run, start: start, fields: FIELDS,
  };
})(typeof window !== 'undefined' ? window : this);
