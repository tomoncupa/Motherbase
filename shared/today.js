/* The rules of HOME's TODAY card: what is on today, in what order, what is
   on now or next, what was missed, and what a tick writes.

   Moved out of index.html on 2026-12-30, when ROOM's wallpaper was built a
   second time as a Windows program (OUTER HEAVEN room-native, NATIVE.md). The
   home screen and that program both ask this file, so the two cannot
   disagree. No drawing in here and no document: it runs in a page and in a
   C# program alike.

   Needs records.js, day.js and journal.js. */
(function (g) {
'use strict';
if (g.Today) return;

const R = () => g.Rec, D = () => g.Day, J = () => g.Journal;
const toMin = s => +String(s).split(':')[0] * 60 + +String(s).split(':')[1];

/* Today's plan, read for today's date every time. The kernel's doc holds
   the plan for the day it was last built on, so after midnight, with
   nothing written since, TODAY drew yesterday's plan as missing. */
function plan(day) {
  day = day || D().today();
  /* the times fitted to when he got up and his plans (fit.js, 2026-12-30);
     a page without that file reads the plan as published */
  const p = g.Fit ? g.Fit.plan(day) : R().get('plan', day, 'routine');
  return p && p.date === day ? p : null;
}

/** Everything on a day, from BLOCK and the journal, in the order it happens.

    A block carries `s`, the minute of the day it starts. A bullet carries
    `at` as "HH:MM" if one was typed into it. Anything with neither sorts to
    the end rather than being given a fake midnight, and open todos lead that
    tail because a task with no time is still a task.

    Each item is plain data: a block names its tick (`act`), a todo its row
    (`date`, `key`), and `canTick` says whether there is anything to tick. */
function items(day) {
  day = day || D().today();
  const out = [];

  const p = plan(day);
  if (p) {
    (p.blocks || []).forEach(b => {
      out.push({
        kind: 'block', name: b.name, link: b.link || '', note: b.note || '', at: b.s == null ? null : b.s,
        dur: b.dur || 0, tag: b.lane || '', colour: b.color || '', done: !!(b.actId && R().has('tick', day, b.actId)),
        todo: false, canTick: !!b.actId, act: b.actId || '',
      });
    });
  }

  /* The same three rules STATUS uses, because a day that reads one way there
     and another way here is two different days.
       - written today
       - a task from before today, still open, which follows you forward
       - a task finished today, wherever it was written down
     Nothing is copied and nothing moves: this is a view over the rows. */
  R().all('note').forEach(r => {
    const n = r.payload;
    if (!n || n.cancelled) return;
    const isTodo = n.kind === 'todo';
    if (!J().onDay(r, day)) return;
    /* A line's clock is its start; a ticked todo with no start, when it was
       ticked. The time order STATUS and LOG use (Tom, 2026-09-14). */
    const clock = n.at || (isTodo && n.done ? n.doneAt : null) || null;
    const mins = clock ? toMin(clock) : null;
    /* A todo typed as a range ("Train 8-11") keeps its end in `by` and no
       length (journal.js, 2026-09-18), so its length is start to end; read
       as no length, it was late from its first minute. A tick writes its own
       `by` and keeps the typed one in `byWas`. */
    const end = isTodo && n.at ? (n.done ? n.byWas : (n.byAuto ? null : n.by)) : null;
    const span = end ? ((toMin(end) - toMin(n.at)) % 1440 + 1440) % 1440 : 0;
    out.push({
      kind: n.kind, name: n.text || '', link: n.link || '', at: mins,
      dur: n.dur || span || 0, tag: '', colour: '', done: !!n.done, todo: isTodo,
      /* Only a todo has something to tick. An entry is a record of a thing
         that already happened and there is nothing to say about it. */
      canTick: isTodo, date: r.date, key: r.key,
    });
  });

  return out.sort((a, b) => {
    /* Done sinks to the bottom. Tom, 2026-09-05: what is LEFT is what he
       needs to see. Nothing UNDONE is ever moved by this. */
    const d = x => x.done ? 1 : 0;
    if (d(a) !== d(b)) return d(a) - d(b);
    const at = x => x.at == null ? 1e9 : x.at;
    if (at(a) !== at(b)) return at(a) - at(b);
    /* Both untimed: an open task outranks a note about the past. */
    const rank = x => (x.todo && !x.done) ? 0 : 1;
    return rank(a) - rank(b);
  });
}

/* the minute of the day now, the clock every answer below is asked at */
const clock = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };

/* Only a row with a tick can be missed: an entry's time is when it happened,
   not a slot it ran past. */
const missed = (x, now) => !!x.canTick && !x.done && x.at != null && x.at + (x.dur || 0) < (now == null ? clock() : now);

/** What the band at the top says: running, owed, next, or nothing left.
    Something actually happening wins; then the earliest slot that passed
    still open (the one you dropped soonest is the one to pick back up);
    then the next with a time; then what is left with no clock. */
function nowNext(list, now) {
  now = now == null ? clock() : now;
  const open = list.filter(x => !x.done);
  if (!open.length) return list.length ? { state: 'done' } : null;
  const timed = open.filter(x => x.at != null);
  const running = timed.filter(x => x.at <= now && now < x.at + (x.dur || 0))[0];
  if (running) return { state: 'running', it: running, mins: running.at + running.dur - now };
  const behind = timed.filter(x => x.at + (x.dur || 0) <= now).sort((a, b) => a.at - b.at);
  if (behind.length) return { state: 'loose', it: behind[0], missed: behind.length };
  const next = timed.filter(x => x.at > now)[0];
  if (next) return { state: 'next', it: next, mins: next.at - now };
  return { state: 'loose', it: open.filter(x => x.at == null)[0] || open[0], missed: 0 };
}

/* "25m", "1h 10m": short enough to read at a glance */
function inWords(m) {
  m = Math.max(0, Math.round(m));
  if (m < 60) return m + 'm';
  return Math.floor(m / 60) + 'h' + (m % 60 ? ' ' + (m % 60) + 'm' : '');
}

/** Ticks or unticks one item, the way the card does: a block's tick row
    (LifeOS.done's write), a todo through Journal.tick. `src` names who. */
function tick(x, day, src) {
  day = day || D().today();
  if (!x || !x.canTick) return null;
  if (x.kind === 'block') {
    if (x.done) R().del('tick', day, x.act);
    else R().set('tick', day, x.act, { src: src || 'home' });
    return true;
  }
  return J().tick(x.date, x.key, { day: day, publish: false });
}

g.Today = { plan: plan, items: items, nowNext: nowNext, missed: missed, inWords: inWords, tick: tick, clock: clock };
})(typeof window !== 'undefined' ? window : this);
