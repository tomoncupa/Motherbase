/* The rules of STATUS's desktop strip: what the last line is, what Play does,
   what the clock reads, where he is in his flow.

   Moved out of status/index.html on 2026-12-29, when the strip was built a
   second time as a Windows program (desktop/native). STATUS and that program
   both ask this file, so the two cannot disagree. No drawing in here and no
   document: it runs in a page and in the C# program alike.

   Needs records.js, day.js and journal.js; flow.js for the flow chip. */
(function (g) {
'use strict';
if (g.Strip) return;

const R = () => g.Rec, D = () => g.Day, J = () => g.Journal;
const said = (k, d) => { const v = R().setting('status', k); return v == null ? d : v; };

/* ── the last thing he wrote ──
   Whenever it was. A strip showing only today's bullets would be empty
   every morning, which is exactly when he opens it. */
function last() {
  const today = D().today();
  let best = null;
  R().all('note').forEach(r => {
    const p = r.payload;
    if (!p || !p.text || p.cancelled) return;
    /* Made for him by another app (ARC's practice, WEALTH's bills, the
       morning brief's items), not written by him: opening one of those apps
       must not swap his line out or restart the time. */
    if (p.src === 'arc' || p.src === 'wealth' || p.src === 'brief' || J().fed(p)) return;
    /* A todo dated for next Tuesday is not the last thing he wrote, it is a
       thing he decided not to think about yet. Tom, 2026-09-17. */
    if (p.kind === 'todo' && p.due && p.due > today) return;
    if (!best || (p.t || 0) > (best.payload.t || 0)) best = r;
  });
  return best;
}
/** when a line was written, in words: "3:10pm", or "3:10pm · Yesterday" */
function when(row) {
  const p = row && row.payload;
  if (!p || !p.t) return '';
  const w = new Date(p.t);
  const s = J().clockLabel(String(w.getHours()).padStart(2, '0') + ':' + String(w.getMinutes()).padStart(2, '0'));
  return row.date === D().today() ? s : s + ' · ' + D().label(row.date);
}

/* ── the clock ── */
/** the line being timed now, the newest if there are two */
function running() {
  let run = null;
  R().all('note').forEach(r => {
    const p = r.payload;
    if (p && p.run && !p.dur && !p.cancelled && (!run || p.run > run.payload.run)) run = r;
  });
  return run;
}
/** Is anything being timed, a cancelled line included: what Stop would stop */
const anyRunning = () => R().all('note').some(r => r.payload && r.payload.run && !r.payload.dur);
/** after midnight and before his hours start: still last night */
function smallHours(now) {
  const from = +said('desk.from', g.Strip.FROM) || 0;
  return from > 0 && now.getHours() < from;
}
/** What the clock counts from, and why: {t, text, idle}. Tom, 2026-10-18:
    "Disable the automatic time tracking." It runs only for a line he pressed
    Play on; `desk.autoclock` 1 brings back counting from the last line. */
function clock() {
  if (said('desk.autoclock', 0) !== 1) {
    const r = running();
    return r ? { t: r.payload.run, text: 'Tracking ' + r.payload.text, idle: false }
             : { t: 0, text: 'Nothing tracked. Press Track on a line to time it', idle: true };
  }
  const l = last(), today = D().today();
  const on = l && l.payload.t && (l.date === today ||
    (l.date === D().shift(today, -1) && smallHours(new Date())));
  return on ? { t: l.payload.t, text: 'Since ' + l.payload.text, idle: false }
            : { t: 0, text: 'Nothing written yet today', idle: true };
}
/** 3725000 ms reads 1:02:05 */
function clockText(ms) {
  const s = Math.max(0, Math.floor(ms / 1000)), p = n => String(n).padStart(2, '0');
  return Math.floor(s / 3600) + ':' + p(Math.floor(s / 60) % 60) + ':' + p(s % 60);
}

/* Tom, 2026-12-02: "I wrote it just now but I set the time to 1 hour ago, so
   when I press play I want it to start from there." Track runs from the
   line's own time when that is set and already past on its day, else from
   now. A time later than now (or a future day) is a plan, so it runs from now. */
function runFrom(date, at) {
  const m = /^(\d{1,2}):(\d{2})/.exec(String(at || ''));
  if (!m || !date) return Date.now();
  const d = new Date(date + 'T00:00:00');
  d.setHours(+m[1], +m[2], 0, 0);
  const ms = d.getTime();
  return isFinite(ms) && ms <= Date.now() ? ms : Date.now();
}
function stop() {
  R().all('note').forEach(r => {
    const p = r.payload;
    if (!p || !p.run || p.dur) return;
    R().patch('note', r.date, r.key, { dur: Math.max(1, Math.round((Date.now() - p.run) / 60000)), run: undefined });
    J().publishNotes(r.date, 'status');
  });
}

/* ── writing ── */
const kind = () => { const k = said('desk.doingKind', 'entry'); return J().KINDS.some(x => x.id === k) ? k : 'entry'; };
/** the words in the empty box */
function ask() {
  const v = String(said('desk.ask', '') || '').trim();
  return (v && v !== 'What are you doing?') ? v : 'Bullet entry';
}
/* STATUS's `addNote`: a new entry or event ends whatever was being timed */
function note(date, k, text, extra) {
  if (k === 'entry' || k === 'event') stop();
  return J().add(date, k, text, extra, 'status');
}
/** Enter: the words become a line at this minute */
function write(text) {
  text = String(text || '').trim();
  return text ? note(D().today(), kind(), text, { now: true }) : null;
}
/** With the box empty and nothing running, Play starts the last line, from
    its own time: an entry or event not already timed. */
function startable(l) {
  l = l === undefined ? last() : l;
  if (!l) return null;
  const p = l.payload;
  if ((p.kind || 'entry') !== 'entry' && p.kind !== 'event') return null;
  if (p.dur || p.run || p.done) return null;
  return l.date > D().today() ? null : l;
}
/** what Play is right now, for its picture and its words */
function playIs(typed, l) {
  if (typed) return { does: 'write', words: 'Write this and start the clock' };
  if (anyRunning()) return { does: 'stop', words: 'Stop the clock' };
  const s = startable(l);
  if (!s) return { does: '', words: 'Write this and start the clock' };
  return { does: 'time', words: 'Time ' + s.payload.text + (s.payload.at ? ' from ' + J().clockLabel(s.payload.at) : ' from now') };
}
/** Play pressed. Answers what it did: write, stop, time or '' */
function play(text) {
  text = String(text || '').trim();
  if (!text) {
    if (anyRunning()) { stop(); return 'stop'; }
    const s = startable();
    if (!s) return '';
    R().patch('note', s.date, s.key, { run: runFrom(s.date, s.payload.at) });
    J().publishNotes(s.date, 'status');
    return 'time';
  }
  stop();
  const today = D().today(), k = kind() === 'todo' ? 'entry' : kind();
  note(today, k, text, { now: true, run: runFrom(today, J().readLine(text, today).at) });
  return 'write';
}

/* ── the flow chip ── rules: shared/flow.js ── */
/** the flow BLOCK has open, else the first */
function flowId() {
  if (!g.Flow) return null;
  const o = R().setting('block', 'flowOpen') || {}, all = g.Flow.list();
  return (all.find(f => f.id === o.fid) || all[0] || {}).id || null;
}
/** where he is and the ways out: {id, name, kind, at, head, ways: [{box, arrow, name, kind, label, sug, slept}]} */
function flow() {
  const F = g.Flow, id = flowId();
  if (!id) return null;
  const h = F.here(id);
  if (!h) return null;
  const at = h.box || (h.free ? { name: h.free.free, kind: '' } : null);
  const sug = F.suggest(id);
  const ways = (h.box || h.free ? h.ways.map(w => [w.to, w.id ? w : null]) : h.start ? [[h.start, null]] : [])
    .map(([b, a]) => {
      const s = !!(a && sug && sug.arrow.id === a.id);
      return { box: b.id, arrow: a ? a.id : null, name: b.name, kind: b.kind, label: (a && a.label) || '',
               sug: s, slept: s ? 'Slept ' + F.hours(sug.hours) : '' };
    });
  const on = at || h.start;
  return {
    id: id, name: on ? (at ? on.name : 'Start ' + on.name) : '', kind: on ? on.kind : '', at: at ? at.name : '',
    head: h.box ? 'At ' + h.box.name + '. Next:' : h.free ? h.free.free + ', off the flow. Ways back:' : 'Start the flow at:',
    ways: ways,
  };
}

g.Strip = {
  FROM: 8,      /* STATUS's DESK_DEF.from, the hour his day starts unless he set one */
  last: last, when: when, running: running, anyRunning: anyRunning, clock: clock, clockText: clockText,
  smallHours: smallHours, runFrom: runFrom, stop: stop, kind: kind, ask: ask, note: note, write: write,
  startable: startable, playIs: playIs, play: play, flowId: flowId, flow: flow,
};
})(typeof window !== 'undefined' ? window : this);
