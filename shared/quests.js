/* ══════════════════════════════════════════════════════════════════════
   MOTHERBASE · QUESTS
   What QUESTS says and does, with no drawing and no document in it.

   Out of quest/index.html since 2026-12-30, when Main Menu.exe began drawing
   QUESTS itself (Tom, 2026-12-24: "Everything, apps included"). The page and
   the program both ask this file, so a line typed in either is read the same
   way and a todo stands in the same list. Change a rule here, never in one of
   the two.

   parse(line, ignore)   the words, and the day, time, priority, project,
                         labels, goal and repeat read out of them
   view(id, day)         one screen: {title, sub, groups: [{id, title, items}]}
   counts(), tagsInUse() the numbers and labels down the side
   save(x, patch)        change a todo, merged into its row
   add(p)                a new one, from what `parse` read
   shelf()               the Someday shelf, read again; the lists use the
                         last one read, so ask before drawing
   ══════════════════════════════════════════════════════════════════════ */
(function (g) {
'use strict';
const Day = g.Day, Journal = g.Journal, Tasks = g.Tasks;
const S = { get: (k, d) => { const v = g.Rec.setting('quest', k); return v == null ? d : v; } };
const MONS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/* "Dec 30", written out here: the engine in the Windows programs has no
   month names of its own */
const monDay = s => { const p = partsOf(s); return MONS[p.m] + ' ' + p.d; };

/* ══════════════ DATES ══════════════
   Everything is a plain calendar date through day.js, so "today" here is the
   same today as every other app's.                                          */
const nowHHMM = () => { const n = new Date(); return String(n.getHours()).padStart(2, '0') + ':' + String(n.getMinutes()).padStart(2, '0'); };
const pad = n => String(n).padStart(2, '0');
const T = () => Day.today();
const ymd = (y, m, d) => y + '-' + pad(m + 1) + '-' + pad(d);
const partsOf = s => { const a = s.split('-').map(Number); return { y: a[0], m: a[1] - 1, d: a[2] }; };
const lastDay = (y, m) => new Date(y, m + 1, 0).getDate();
const asDate = s => { const p = partsOf(s); return new Date(p.y, p.m, p.d, 12); };
function addMonths(s, n, dom) {
  const p = partsOf(s), t = new Date(p.y, p.m + n, 1);
  return ymd(t.getFullYear(), t.getMonth(), Math.min(dom || p.d, lastDay(t.getFullYear(), t.getMonth())));
}
function nextDow(from, dow, orSame) {
  for (let i = orSame ? 0 : 1; i <= 7; i++) { const d = Day.shift(from, i); if (Day.dow(d) === dow) return d; }
  return from;
}
const weekStart = s => Day.shift(s, -((Day.dow(s) + 6) % 7));
const DOWN = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };
const MONN = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
const DAYNAME = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const ordinal = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');

function clock12(v) {
  if (!v) return '';
  const a = v.split(':').map(Number), h = a[0], m = a[1];
  return (h % 12 || 12) + (m ? ':' + pad(m) : '') + ' ' + (h < 12 ? 'AM' : 'PM');
}
/* Todoist's words for a day: Today, Tomorrow, the weekday inside a week, and a
   short date after that. The year only when it is not this one. */
function dayWord(s) {
  const n = Day.diff(s, T());
  if (n === 0) return 'Today';
  if (n === 1) return 'Tomorrow';
  if (n === -1) return 'Yesterday';
  if (n > 1 && n < 7) return DAYNAME[Day.dow(s)];
  const same = partsOf(s).y === partsOf(T()).y;
  return monDay(s) + (same ? '' : ', ' + partsOf(s).y);
}
const whenLabel = (due, at) => due ? dayWord(due) + (at ? ' ' + clock12(at) : '') : (at ? clock12(at) : '');

/* ══════════════ REPEATS ══════════════
   `rep` is {unit, every, days, dom, from, txt}. `from` is the first due date,
   so "every 2 weeks" keeps its own rhythm rather than drifting to whenever
   it was ticked.                                                            */
/* When a repeat comes round next is Journal.occursAfter in shared/journal.js,
   which STATUS and the home screen use to tick one. */
function occursAfter(rep, anchor, after) { return Journal.occursAfter(rep, anchor, after); }
/* The first round on or after today. */
const firstDue = rep => occursAfter(rep, T(), Day.shift(T(), -1));
function repLabel(rep) {
  if (!rep) return '';
  const n = rep.every || 1;
  if (rep.unit === 'weekday') return 'Every weekday';
  if (rep.unit === 'day') return n === 1 ? 'Every day' : 'Every ' + n + ' days';
  if (rep.unit === 'week') {
    const on = rep.days && rep.days.length ? ' on ' + rep.days.map(d => DAYNAME[d].slice(0, 3)).join(', ') : '';
    return (n === 1 ? 'Every week' : 'Every ' + n + ' weeks') + on;
  }
  if (rep.unit === 'month') return (n === 1 ? 'Every month' : 'Every ' + n + ' months') + (rep.dom ? ' on the ' + ordinal(rep.dom) : '');
  if (rep.unit === 'year') return n === 1 ? 'Every year' : 'Every ' + n + ' years';
  return '';
}

const hm = m => pad(Math.floor(m / 60) % 24) + ':' + pad(m % 60);

/* ══════════════ READING A LINE ══════════════
   Tom, 2026-09-14: dates read ANYWHERE in the line, like Todoist. What keeps
   that from eating his words is that every piece read is highlighted as he
   types and shown as a chip, and the chip's cross hands those words back.
   `ignore` is the list of phrases handed back.

   "tom" is never tomorrow. It is his name.                                  */
const DOW_SRC = 'sun(?:day)?|mon(?:day)?|tue(?:s|sday)?|wed(?:nesday)?|thu(?:r|rs|rsday)?|fri(?:day)?|sat(?:urday)?';
const MON_SRC = 'jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?';
const ON = '(?:(?:on|by|due)\\s+)?';
const dowIn = w => DOWN[w.slice(0, 3).toLowerCase()];
/* a date with no year that has already gone this year means next year's */
function dayMonth(m, d, y) {
  const t = partsOf(T());
  if (d < 1 || d > 31 || m < 0 || m > 11) return null;
  let yy = y ? (y < 100 ? 2000 + y : y) : t.y;
  let s = ymd(yy, m, Math.min(d, lastDay(yy, m)));
  if (!y && s < T()) { yy++; s = ymd(yy, m, Math.min(d, lastDay(yy, m))); }
  return s;
}
const RULES = [
  { kind: 'rep', src: 'every\\s+other\\s+(?:day|week|month|year)|every\\s+\\d+\\s+(?:days?|weeks?|months?|years?)|every\\s+weekday|every\\s+(?:day|week|month|year)|every\\s+\\d{1,2}(?:st|nd|rd|th)|every\\s+(?:' + DOW_SRC + ')(?:(?:\\s*(?:,|and|&)\\s*|\\s+)(?:' + DOW_SRC + '))*|every\\s+(?:morning|night|evening)|each\\s+day|everyday|daily|weekly|monthly|yearly|annually',
    fn: w => {
      const s = w.toLowerCase().replace(/\s+/g, ' ');
      const unitOf = u => u.replace(/s$/, '');
      let m;
      /* "everyday" as one word, "each day", "every morning": Tom typed three
         daily quests as "Protein Everyday" on 2026-11-24 and none repeated */
      if (s === 'daily' || s === 'every day' || s === 'everyday' || s === 'each day' || /^every (morning|night|evening)$/.test(s)) return { unit: 'day', every: 1 };
      if (s === 'weekly' || s === 'every week') return { unit: 'week', every: 1 };
      if (s === 'monthly' || s === 'every month') return { unit: 'month', every: 1 };
      if (s === 'yearly' || s === 'annually' || s === 'every year') return { unit: 'year', every: 1 };
      if (s === 'every weekday') return { unit: 'weekday', every: 1 };
      if ((m = s.match(/^every other (\w+)$/))) return { unit: m[1], every: 2 };
      if ((m = s.match(/^every (\d+) (\w+)$/))) return { unit: unitOf(m[2]), every: Math.max(1, +m[1]) };
      if ((m = s.match(/^every (\d{1,2})(?:st|nd|rd|th)$/))) return +m[1] >= 1 && +m[1] <= 31 ? { unit: 'month', every: 1, dom: +m[1] } : null;
      const days = (s.match(new RegExp(DOW_SRC, 'g')) || []).map(dowIn).filter(d => d != null);
      return days.length ? { unit: 'week', every: 1, days: days.filter((d, i) => days.indexOf(d) === i).sort() } : null;
    } },
  { kind: 'date', src: ON + '(?:today|tod)', fn: () => T() },
  { kind: 'date', src: ON + '(?:tomorrow|tmrw|tmr)', fn: () => Day.shift(T(), 1) },
  { kind: 'date', src: ON + '(?:this\\s+)?weekend', fn: () => nextDow(T(), 6, true) },
  { kind: 'date', src: 'next\\s+week', fn: () => Day.shift(weekStart(T()), 7) },
  { kind: 'date', src: 'next\\s+month', fn: () => addMonths(T(), 1, 1) },
  { kind: 'date', src: 'in\\s+(?:\\d+|an?)\\s+(?:days?|weeks?|months?)',
    fn: w => {
      const m = w.toLowerCase().match(/in\s+(\d+|an?)\s+(day|week|month)/);
      const n = /^\d/.test(m[1]) ? +m[1] : 1;
      return m[2] === 'day' ? Day.shift(T(), n) : m[2] === 'week' ? Day.shift(T(), 7 * n) : addMonths(T(), n);
    } },
  { kind: 'date', src: ON + '(?:(?:next|this)\\s+)?(?:' + DOW_SRC + ')',
    fn: w => {
      const s = w.toLowerCase(), dow = dowIn(s.replace(/^(?:(?:on|by|due)\s+)?(?:(?:next|this)\s+)?/, ''));
      if (dow == null) return null;
      if (/\bthis\s/.test(s)) return nextDow(T(), dow, true);
      const plain = nextDow(T(), dow, false);
      return /\bnext\s/.test(s) && weekStart(plain) === weekStart(T()) ? Day.shift(plain, 7) : plain;
    } },
  { kind: 'date', src: ON + '(?:' + MON_SRC + ')\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?(?:,?\\s+\\d{4})?',
    fn: w => {
      const m = w.toLowerCase().match(/([a-z]{3})[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s+(\d{4}))?$/);
      return m && MONN[m[1]] != null ? dayMonth(MONN[m[1]], +m[2], m[3] ? +m[3] : 0) : null;
    } },
  { kind: 'date', src: ON + '\\d{1,2}(?:st|nd|rd|th)?\\s+(?:' + MON_SRC + ')(?:,?\\s+\\d{4})?',
    fn: w => {
      const m = w.toLowerCase().match(/(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]{3})[a-z]*(?:,?\s+(\d{4}))?$/);
      return m && MONN[m[2]] != null ? dayMonth(MONN[m[2]], +m[1], m[3] ? +m[3] : 0) : null;
    } },
  { kind: 'date', src: ON + '\\d{1,2}\\/\\d{1,2}(?:\\/\\d{2,4})?',
    fn: w => {
      const m = w.match(/(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?$/);
      return m ? dayMonth(+m[1] - 1, +m[2], m[3] ? +m[3] : 0) : null;
    } },
  /* A range: "2-4:30", "9-11am", "from 7 to 9", and since 2026-09-18 a bare
     "8-11" too (Tom: "We don't track reps with bullets anyway"). On a todo it
     becomes the start and the end. */
  { kind: 'time', src: '(?:(?:at|from)\\s+)?\\d{1,2}(?::\\d{2})?\\s*(?:am|pm)?\\s*(?:-|–|to)\\s*\\d{1,2}(?::\\d{2})?\\s*(?:am|pm)?',
    fn: (w, out) => {
      const m = w.toLowerCase().match(/^(?:(at|from)\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\s*(?:-|–|to)\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/);
      if (!m) return null;
      const smm = m[3] ? +m[3] : 0, eh = +m[5], emm = m[6] ? +m[6] : 0;
      let s = clockMins(+m[2], smm, m[4] || m[7] || null, out.due);
      if (s == null) return null;
      if (!m[4] && m[7]) {
        const e0 = clockMins(eh, emm, m[7]);
        if (e0 != null && s > e0) s = clockMins(+m[2], smm, m[7] === 'pm' ? 'am' : 'pm');
      }
      /* the end is the first time that clock comes round after the start */
      let e = m[7] ? clockMins(eh, emm, m[7]) : (eh > 23 || emm > 59 ? null : eh * 60 + emm);
      if (e == null) return null;
      if (e <= s) e += (e + 720 > s) ? 720 : 1440;
      return { at: hm(s), dur: e - s };
    } },
  { kind: 'time', src: '(?:at\\s+|@\\s*)?\\d{1,2}(?::\\d{2})?\\s*(?:am|pm)',
    fn: w => {
      const m = w.toLowerCase().match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)$/);
      let h = +m[1]; const mm = m[2] ? +m[2] : 0;
      if (h < 1 || h > 12 || mm > 59) return null;
      if (m[3] === 'pm' && h < 12) h += 12;
      if (m[3] === 'am' && h === 12) h = 0;
      return pad(h) + ':' + pad(mm);
    } },
  { kind: 'time', src: '(?:at\\s+|@\\s*)?\\d{1,2}:\\d{2}',
    fn: (w, out) => {
      const m = w.match(/(\d{1,2}):(\d{2})$/);
      const v = clockMins(+m[1], +m[2], null, out.due);
      return v == null ? null : hm(v);
    } },
  /* "at 8": a bare hour after "at", read by clockMins. */
  { kind: 'time', src: '(?:at|@)\\s*\\d{1,2}',
    fn: (w, out) => { const h = +w.match(/(\d{1,2})$/)[1]; if (h < 1 || h > 12) return null; return hm(clockMins(h, 0, null, out.due)); } },
  { kind: 'time', src: '(?:at\\s+)?(?:noon|midday)', fn: () => '12:00' },
  { kind: 'pri', src: 'p[1-4]', fn: w => { const n = +w.slice(1); return n === 4 ? 0 : n; } },
  { kind: 'proj', src: '#[^\\s#]+', fn: w => w.slice(1).replace(/[.,;:!?)]+$/, '') || null },
  /* ── @tag ──
     Todoist's labels. A todo has ONE project and ANY NUMBER of tags, which is
     the whole difference between the two: a project is where a job lives, a
     tag is a condition it needs. #house is where "fix the tap" belongs; @phone
     and @15min are what has to be true before you can do it.

     It sits after the time rules on purpose, so "@8" is still eight o'clock,
     which is what it has always meant here. A tag therefore cannot be only
     digits, and that is a fair trade: nobody labels a task @8. */
  /* ^name: the goal this todo serves (2026-10-27). Only a goal that exists
     is read; any other ^word stays words. */
  { kind: 'aim', src: '\\^[^\\s^]+', fn: w => { const a = aimByTag(slug(w.slice(1))); return a ? a.key : null; } },
  { kind: 'tag', src: '@[^\\s@]+', fn: w => w.slice(1).replace(/[.,;:!?)]+$/, '') || null },
];
/* A clock as minutes past midnight. Tom, 2026-09-14: "at 8 on 7:55AM means
   8AM, past that then it means 8PM." With no am or pm, on today (or no date
   yet, which becomes today), it is the next time that clock comes round; once
   both have gone it stays the evening one rather than moving the day. On any
   other day there is no now to go by, so STATUS's rule stands: 1 to 6 is the
   afternoon. 12 is noon. */
function clockMins(h, mm, ap, due) {
  if (h > 23 || mm > 59) return null;
  if (ap) {
    if (h < 1 || h > 12) return null;
    if (ap === 'pm' && h < 12) h += 12;
    if (ap === 'am' && h === 12) h = 0;
    return h * 60 + mm;
  }
  if (h === 0 || h >= 12) return h * 60 + mm;
  if (!due || due === T()) {
    const n = new Date();
    return n.getHours() * 60 + n.getMinutes() <= h * 60 + mm ? h * 60 + mm : (h + 12) * 60 + mm;
  }
  return (h <= 6 ? h + 12 : h) * 60 + mm;
}

const slug = s => String(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');

function parseQuest(raw, ignore) {
  const text = String(raw || ''), ig = (ignore || []).map(s => s.toLowerCase());
  const taken = [], spans = [], out = { text: '', due: null, at: null, dur: null, pri: null, proj: null, projName: null, tags: [], rep: null, aim: null, spans: spans };
  const free = (a, b) => !taken.some(t => a < t[1] && b > t[0]);
  RULES.forEach(rule => {
    /* the kind a rule reads is not always the field it fills */
    const field = { date: 'due', time: 'at' }[rule.kind] || rule.kind;
    const already = out[field];
    if (already != null) return;
    const re = new RegExp('(^|[\\s,(])(' + rule.src + ')(?=$|[\\s,.;!?)])', 'giu');
    let m;
    while ((m = re.exec(text))) {
      const start = m.index + m[1].length, word = m[2], end = start + word.length;
      if (re.lastIndex <= m.index) re.lastIndex = m.index + 1;
      if (ig.indexOf(word.toLowerCase()) > -1 || !free(start, end)) continue;
      const v = rule.fn(word, out);
      if (v == null || v === '') continue;
      taken.push([start, end]);
      spans.push({ start: start, end: end, kind: rule.kind, word: word });
      if (rule.kind === 'time' && typeof v === 'object') { out.at = v.at; out.dur = v.dur; }
      else if (rule.kind === 'date' || rule.kind === 'time') out[field] = v;
      else if (rule.kind === 'proj') { const pj = projBy(slug(v)); out.proj = pj ? pj.key : slug(v); out.projName = pj ? pj.name : v; if (!out.proj) { taken.pop(); spans.pop(); continue; } }
      /* Every one of them, in the order typed, and never the same twice. */
      else if (rule.kind === 'tag') {
        const t2 = slug(v);
        if (!t2) { taken.pop(); spans.pop(); continue; }
        if (out.tags.indexOf(t2) < 0) out.tags.push(t2);
      }
      else if (rule.kind === 'rep') out.rep = Object.assign(v, { txt: word });
      else out[rule.kind] = v;
      /* A line has one date, one priority and one project, so every other rule
         takes the first it finds and stops. Labels are the exception and that
         is the point of them: @phone @15min is two conditions on one job, not
         a second attempt at naming one. */
      if (rule.kind !== 'tag') break;
    }
  });
  spans.sort((a, b) => a.start - b.start);
  let clean = '', at = 0;
  spans.forEach(s => { clean += text.slice(at, s.start); at = s.end; });
  clean = (clean + text.slice(at)).replace(/\s{2,}/g, ' ').replace(/\s+([,.;!?])/g, '$1').replace(/^[\s,]+|[\s,]+$/g, '');
  out.text = clean;
  if (out.rep) {
    if (!out.due) out.due = firstDue(out.rep);
    out.rep.from = out.due;
  }
  if (out.at && !out.due) out.due = T();
  return out;
}

/* ══════════════ THE TODOS ══════════════ */
/* one todo's words by its key, for a subtask shown away from its task */
const wordsOf = k => { const r = g.Rec.all('note').find(r => r.key === k); return r && r.payload ? r.payload.text : ''; };
const quests = () => g.Rec.all('note')
  .filter(r => r.payload && r.payload.kind === 'todo' && !r.payload.cancelled)
  .map(r => Object.assign({ key: r.key, date: r.date }, r.payload));
/* A row from before QUESTS has no `due`: it is due the day it was written,
   which is exactly where STATUS already shows it. `''` is No date. */
/* A daily one is due today, never weeks late (Journal.dueNow, 2026-12-19). */
const dueOf = x => Journal.dueNow(x, x.date);
/* His own todos: without the ones Claude writes for SPEAK, which have a view
   of their own (Journal.fed), and without the Someday shelf for the lists
   that hold undated todos (shared/tasks.js). */
const mine = () => quests().filter(x => x.done || !Journal.fed(x));
const fedOpen = () => quests().filter(x => !x.done && Journal.fed(x));
let SHELF = {};
const shelf = () => (SHELF = Tasks.shelf());
/* Todos moved away from a day, still shown on it as > at the bottom. Tom,
   2026-09-14: "Yes do that for QUESTS", the rule STATUS and LOG read from
   Journal.place in shared/journal.js. Not counted and not to be done there. */
const movedFrom = d => mine().filter(x => {
  const p = Journal.place({ key: x.key, date: x.date, payload: x }, d);
  return p && p.movedAway;
}).map(x => Object.assign({}, x, { movedAway: true }));
/* Where a todo came from. Tom, 2026-09-14: "Possible for QUEST to show where
   a task is from?" QUESTS stamps `src` on what it writes. A row from before
   the stamp is QUESTS's if it carries all three fields only QUESTS writes on
   creation, and STATUS's otherwise. LOG writes STATUS's payload, so a line
   added in LOG reads STATUS too. ARC writes a todo for a skill in training
   and for a review that is due (2026-09-16), stamped `arc`.

   WEALTH writes one per bill coming up, stamped `wealth`, and those were
   reading STATUS. The bug was not the missing name: it was that an app this
   list had never heard of was quietly called STATUS, so the next writer to
   arrive would have been mislabelled the same way and nothing would have
   said so. A src that is not in the table now names itself. */
const SRC_NAME = { quest: 'QUESTS', status: 'STATUS', block: 'BLOCK', arc: 'ARC', wealth: 'WEALTH', brief: 'BRIEF', todoist: 'TODOIST', goals: 'MAIN QUESTS' };
/* A row from before the stamp carries no src at all: QUESTS's if it has the
   three fields only QUESTS writes on creation, STATUS's otherwise. */
const srcOf = x => x.src || (('pri' in x && 'proj' in x && 'rep' in x) ? 'quest' : 'status');
const srcName = x => { const s = srcOf(x); return SRC_NAME[s] || String(s).toUpperCase(); };
const durTxt = m => (m >= 60 ? Math.floor(m / 60) + 'h' : '') + (m % 60 ? (m % 60) + (m >= 60 ? '' : 'm') : '');

const projects = () => Object.entries(g.Rec.map('project'))
  .map(e => Object.assign({ key: e[0] }, e[1])).sort((a, b) => (a.ord || 0) - (b.ord || 0));
/* the project a typed #name means: its key, or the name it goes by since */
const projBy = t => { const l = projects(); return l.find(p => p.key === t) || l.find(p => slug(p.name) === t) || null; };
const projName = k => { const p = k && g.Rec.get('project', null, k); return p ? p.name : (k || ''); };
function ensureProject(key, name) {
  if (!key || g.Rec.get('project', null, key)) return;
  const n = projects().length;
  g.Rec.set('project', null, key, { name: name || key, slot: (n % 6) + 1, ord: n });
}

/* ══════════════ MAIN QUESTS, as a todo names one ══════════════ */
const aims = () => Object.entries(g.Rec.map('aim'))
  .map(e => Object.assign({ key: e[0] }, e[1]))
  .sort((a, b) => (a.ord || 0) - (b.ord || 0) || String(a.made || '').localeCompare(String(b.made || '')));
const openAims = () => aims().filter(a => !a.state);
const aimByTag = t => openAims().find(a => a.tag === t) || null;
const aimName = k => { const a = k && g.Rec.get('aim', null, k); return a ? a.tag : ''; };
/* A todo serves a goal if it says so, or if its project does. */
const aimOf = x => x.aim || (x.proj && (g.Rec.get('project', null, x.proj) || {}).aim) || '';

/* ══════════════ WRITING ══════════════ */
/* Every change re-reads the row and merges into it (root brief, many
   writers): STATUS keeps fields this app never shows, and a rebuilt payload
   would drop them. */
function saveRow(x, patch) {
  const cur = g.Rec.get('note', x.date, x.key) || Journal.bare(x);
  /* Rescheduled to a later day: it stays as > on the day it sat on and the
     day it was moved from, and not on the days it skips (Tom, 2026-09-14).
     Journal.movedAfter, the rule Move to tomorrow uses. */
  if (patch.due && !cur.done && patch.due > T() && patch.due !== dueOf(Object.assign({ date: x.date }, cur)))
    patch = Object.assign({}, patch, { moved: Journal.movedAfter(cur, x.date, patch.due, T()) });
  if (patch.proj) ensureProject(patch.proj, patch.projName);
  const next = Object.assign({}, cur, patch);
  delete next.projName;
  g.Rec.set('note', x.date, x.key, next);
  Journal.publishNotes(x.date, 'quest');
}

/* The suite's one creator in shared/journal.js (2026-09-18), with the words
   already read by QUESTS's own reader, plus the fields QUESTS adds. */
/* Where a task serving a main quest belongs when nothing says: the project
   joined to that quest, else the one named in the quest's words ("Skool at
   100"), else the one all its other open tasks are in. '' when they disagree
   or there is none, which is the Inbox. Tom, 2027-01-01, of eight dailies the
   Todoist sync had left in its Inbox: "These should be in their own projects". */
function projOf(aim) {
  if (!aim) return '';
  const P = g.Rec.map('project') || {}, ks = Object.keys(P), words = '-' + slug((g.Rec.get('aim', null, aim) || {}).text || '') + '-';
  const own = ks.find(k => P[k].aim === aim) || ks.find(k => { const n = slug(P[k].name || k); return n.length > 3 && words.indexOf('-' + n + '-') > -1; });
  if (own) return own;
  const in_ = new Set(quests().filter(x => x.aim === aim && !x.done && !x.cancelled && !x.up && x.proj).map(x => x.proj));
  return in_.size === 1 ? Array.from(in_)[0] : '';
}
function addQuest(p) {
  const d = T();
  if (p.proj == null && p.aim && !p.up) p = Object.assign({}, p, { proj: projOf(p.aim) });
  if (p.proj) ensureProject(p.proj, p.projName);
  const ex = { parsed: true, src: 'quest', at: p.at || null, dur: p.dur || null,
    due: p.due || '', pri: p.pri || 0, proj: p.proj || '', rep: p.rep || null };
  if (p.tags && p.tags.length) ex.tags = p.tags;
  if (p.aim) ex.aim = p.aim;
  if (p.up) ex.up = p.up;
  if (p.sec) ex.sec = p.sec;
  const key = Journal.add(d, 'todo', p.text, ex, 'quest');
  return key;
}

/* A subtask of the task `d`,`k`: read like any line, in its task's project and
   section. No date unless one is typed. */
function addSub(d, k, text) {
  const x = g.Rec.get('note', d, k), o = compose(text, [], {}, { proj: x ? x.proj || '' : '', up: 1 });
  if (!x || !o.text) return '';
  o.up = k;
  const s = Tasks.section(x);
  if (s && o.proj === (x.proj || '')) o.sec = { v: s, was: '', proj: o.proj };
  return addQuest(o);
}
/* What changed, for the Undo line: [before, the task's words] */
function did(x, patch) {
  const n = Object.assign({}, x, patch), is = k => k in patch && JSON.stringify(patch[k] || 0) !== JSON.stringify(x[k] || 0);
  const l = [];
  if (is('text')) l.push('Renamed');
  if (('due' in patch && (patch.due || '') !== (dueOf(x) || '')) || is('at')) l.push(n.due || n.at ? 'Moved to ' + whenLabel(n.due, n.at) : 'No date');
  else if (is('rep')) l.push(n.rep ? 'Repeats' : 'Repeats no more');
  if (is('pri')) l.push(n.pri ? 'Priority ' + n.pri : 'No priority');
  if (is('proj')) l.push('Moved to ' + (n.proj ? '#' + (patch.projName || projName(n.proj)) : 'Inbox'));
  else if (is('sec')) l.push('Moved to ' + (Tasks.section(n) || 'No section'));
  if (is('tags')) l.push('Labels changed');
  if (is('desc')) l.push('Notes changed');
  if (is('aim')) l.push(n.aim ? 'Serves ' + aimName(n.aim) : 'Serves no main quest');
  return [(l.length > 1 ? 'Changed' : l[0] || 'Changed') + ': ', sayOf(n)];
}

/* ══════════════ VIEWS ══════════════ */
function sortQ(a, b) {
  /* a todo moved to another day sinks to the bottom of the day it left */
  if (!!a.movedAway !== !!b.movedAway) return a.movedAway ? 1 : -1;
  const pa = a.pri || 4, pb = b.pri || 4;
  if (pa !== pb) return pa - pb;
  const ta = a.at || '99', tb = b.at || '99';
  if (ta !== tb) return ta < tb ? -1 : 1;
  return (a.t || 0) - (b.t || 0);
}
/* One day in clock order, todos and BLOCK's blocks together: by start time,
   anything with no time after, and a todo moved away last of all. */
const clockOf = x => x.blk ? (x.blk.s != null ? x.blk.s : 9999) :
  (x.at ? +x.at.slice(0, 2) * 60 + +x.at.slice(3, 5) : 9999);
function sortDay(a, b) {
  if (!!a.movedAway !== !!b.movedAway) return a.movedAway ? 1 : -1;
  const ca = clockOf(a), cb = clockOf(b);
  if (ca !== cb) return ca - cb;
  if (a.blk || b.blk) return a.blk ? (b.blk ? 0 : 1) : -1;
  return Tasks.handDay(a, b) || sortQ(a, b);
}
/* ── put in order by hand ──
   A drag numbers the list it lands in: `dpos` {d, n} on that day, `pos`
   anywhere else. A time still beats the hand on a day, and a task that came
   after stands below the numbered ones, as in Todoist. */
const byHand = (a, b) => (!!a.movedAway !== !!b.movedAway ? 0 : Tasks.hand(a, b)) || sortQ(a, b);
const sortOf = grp => grp.over || grp.found || /^(three|later|done)$/.test(grp.id) ? sortQ : grp.day ? sortDay : byHand;
/* Where a dragged task may land, and what that writes. `v` is the view, `x`
   {d, k}, `id` the group, `before` the key it goes above ('' the end).
   Hands back {undo, say}, or null when nothing changes. */
const HAND = /^(today|upcoming|inbox|p:.*)$/;
const lands = grp => !(grp.over || grp.found || /^(three|later|done|blocks|earlier)$/.test(grp.id) || /^(f|sd):/.test(grp.id));
function drop(v, at, id, before) {
  const p = g.Rec.get('note', at.d, at.k), info = p && viewInfo(v, v === 'cal' ? id : ''), grp = info && info.groups.find(q => q.id === id);
  if (!grp || !lands(grp)) return null;
  const x = Object.assign({ key: at.k, date: at.d }, p), patch = {}, day = grp.day || '';
  if (day && dueOf(x) !== day) patch.due = day;
  else if (id === 'none' && dueOf(x)) { patch.due = ''; patch.at = null; patch.rep = null; }
  else if (id.indexOf('s:') === 0) {
    if (Tasks.section(x) !== id.slice(2)) Object.assign(patch, Tasks.toSection(x, id.slice(2)));
  }
  const was = [], keep = r => { if (!was.some(w => w[1] === r.key)) was.push([r.date, r.key, g.Rec.get('note', r.date, r.key)]); };
  if (Object.keys(patch).length) { keep(x); saveRow(x, patch); }
  if (HAND.test(v) && !(day && x.at)) {
    /* the list as it stands, without this one and its own subtasks */
    const L = grp.items.filter(q => !q.blk && !q.movedAway && !q.done && q.key !== x.key && !(day && q.at) && (day || !grp.items.some(o => o.key === Tasks.parent(q)))).sort(sortOf(grp));
    const i = before ? L.findIndex(q => q.key === before) : -1;
    L.splice(i < 0 ? L.length : i, 0, x);
    L.forEach((q, n) => {
      if (day ? q.dpos && q.dpos.d === day && q.dpos.n === n + 1 : q.pos === n + 1) return;
      keep(q);
      g.Rec.patch('note', q.date, q.key, day ? { dpos: { d: day, n: n + 1 } } : { pos: n + 1 });
    });
  }
  return was.length ? { undo: putBack(was), say: Object.keys(patch).length ? did(x, patch) : ['Moved: ', sayOf(x)] } : null;
}
/* the same onto a list down the side: a project, a label, Inbox or Today */
function dropOn(at, v) {
  const p = g.Rec.get('note', at.d, at.k), x = p && Object.assign({ key: at.k, date: at.d }, p), t = v.slice(2);
  if (!x) return null;
  const patch = v === 'today' ? { due: T() } : v === 'inbox' ? { proj: '' } : v.indexOf('p:') === 0 ? { proj: t }
    : v.indexOf('t:') === 0 ? { tags: (x.tags || []).filter(q => q !== t).concat(t) } : null;
  if (!patch) return null;
  const undo = putBack([[x.date, x.key, p]]), say = did(x, patch);
  saveRow(x, patch);
  return { undo: undo, say: say };
}
const putBack = was => () => was.forEach(w => { g.Rec.set('note', w[0], w[1], w[2]); Journal.publishNotes(w[0], 'quest'); });

/* ══════════════ SEARCH ══════════════
   Every task by any of its words, its notes, project, section and labels,
   with the open ones first. #project, @label, p1, today, overdue, "no date"
   and repeating narrow it, which is most of what Todoist's filters are for. */
let LOOK = '';
const look = q => { if (q != null) LOOK = String(q); return LOOK; };
function found() {
  const t = T(), low = s => String(s || '').toLowerCase(), tests = [];
  let q = low(LOOK).replace(/\bno date\b/g, () => { tests.push(x => !dueOf(x)); return ' '; });
  const words = q.split(/\s+/).filter(Boolean).filter(w => {
    const m = /^p([1-4])$/.exec(w);
    if (m) tests.push(x => (x.pri || 4) === +m[1]);
    else if (w === 'overdue') tests.push(x => dueOf(x) && dueOf(x) < t);
    else if (w === 'today') tests.push(x => dueOf(x) === t);
    else if (w === 'repeating') tests.push(x => !!repOf(x));
    else if (/^#./.test(w)) tests.push(x => (x.proj || '').indexOf(slug(w)) === 0 || slug(projName(x.proj)).indexOf(slug(w)) === 0);
    else if (/^@./.test(w)) tests.push(x => (x.tags || []).some(k => k.indexOf(slug(w)) === 0));
    else return true;
    return false;
  });
  if (!words.length && !tests.length) return [];
  const narrowed = !!tests.length;
  const hits = quests().filter(x => tests.every(f => f(x))).map(x => {
    const name = low(sayOf(x)), all = name + ' ' + low(descOf(x)) + ' ' + low(projName(x.proj)) + ' ' + low(Tasks.section(x)) + ' ' + (x.tags || []).join(' ');
    if (!words.every(w => all.indexOf(w) > -1)) return null;
    return { x: x, rank: words.every(w => name.indexOf(w) > -1) ? 0 : 1 };
  }).filter(Boolean);
  const open = hits.filter(h => !h.x.done).sort((a, b) => a.rank - b.rank || sortQ(a.x, b.x)).map(h => h.x);
  const done = narrowed && /overdue|today/.test(q) ? [] : hits.filter(h => h.x.done).sort((a, b) => a.rank - b.rank || String(b.x.doneOn || '').localeCompare(String(a.x.doneOn || ''))).map(h => h.x);
  const some = (l, n) => l.length > n ? 'first ' + n + ' of ' + l.length : '';
  return [{ id: 'open', title: 'Tasks', items: open.slice(0, 60), found: true, hint: some(open, 60) }, { id: 'was', title: 'Completed', items: done.slice(0, 20), found: true, quiet: true, hint: some(done, 20) }].filter(q2 => q2.items.length);
}
const dayTitle = s => monDay(s) +
  ' · ' + dayWord(s) + (Math.abs(Day.diff(s, T())) <= 1 ? ' · ' + DAYNAME[Day.dow(s)] : '');

/* Overdue first, then each dated day, then No date. */
function byDate(list) {
  const t = T(), out = [], over = list.filter(x => dueOf(x) && dueOf(x) < t);
  if (over.length) out.push({ id: 'over', title: 'Overdue', over: true, items: over });
  const days = {};
  list.filter(x => dueOf(x) && dueOf(x) >= t).forEach(x => (days[dueOf(x)] = days[dueOf(x)] || []).push(x));
  Object.keys(days).sort().forEach(d => out.push({ id: d, title: dayTitle(d), day: d, items: days[d] }));
  const none = list.filter(x => !dueOf(x));
  if (none.length) out.push({ id: 'none', title: 'No date', items: none });
  return out;
}

function onDay(d) {
  const all = mine();
  return all.filter(x => (!x.done && dueOf(x) === d) || (x.done && x.doneOn === d));
}
/* A list that holds undated todos, by section: late first, then each of
   Todoist's sections (or his own) in its order, or by day when it has none. */
function bySection(list) {
  if (!list.some(x => Tasks.section(x))) return byDate(list);
  const t = T(), over = list.filter(x => dueOf(x) && dueOf(x) < t), rest = list.filter(x => over.indexOf(x) < 0), by = {};
  rest.forEach(x => { const s = Tasks.section(x); (by[s] = by[s] || []).push(x); });
  return (over.length ? [{ id: 'over', title: 'Overdue', over: true, items: over }] : [])
    .concat(Object.keys(by).sort(Tasks.sectionRank(rest)).map(s => ({ id: 's:' + s, title: s || 'No section', items: by[s], tree: true })));
}
const treed = groups => groups.map(g => g.over ? g : Object.assign(g, { tree: true }));
/* ── what stands folded ──
   Tom, 2026-12-31: "quest has become a garbled overwhelming mess", with 39
   overdue tasks above the 16 for today. A fold is one line that says how many
   are in it; pressing it opens it for the rest of that day, on every device. */
const foldRow = () => { const f = S.get('fold', null); return f && typeof f === 'object' ? f : {}; };
const isOpen = id => foldRow()[id] === T();
function flip(id) {
  const t = T(), was = foldRow(), next = {};
  Object.keys(was).forEach(k => { if (was[k] === t && k !== id) next[k] = t; });
  if (was[id] !== t) next[id] = t;
  g.Rec.setting('quest', 'fold', next);
}
/* Overdue as one line on Today and Upcoming. What slipped yesterday is named
   on it, or a task missed last night is lost among November's. */
function late(items) {
  const y = Day.shift(T(), -1), n = items.filter(x => dueOf(x) === y).length;
  return { id: 'over', title: 'Overdue', over: true, items: items, fold: true, shut: !isOpen('over'), hint: n ? n + ' from yesterday' : '' };
}
/* `calDay` is the day open on the Calendar, if any */
function viewInfo(v, calDay) {
  const t = T(), all = mine(), open = all.filter(x => !x.done), live = open.filter(x => !SHELF[x.key]);
  if (v === 'board') return { title: 'Board', groups: [], due: '', proj: S.get('boardProj', ''), showProj: true };
  if (v === 'someday') {
    const by = {};
    open.filter(x => SHELF[x.key]).forEach(x => { (by[x.proj || ''] = by[x.proj || ''] || []).push(x); });
    return { title: 'Someday', due: '', proj: '', showProj: false,
      groups: Object.keys(by).sort((a, b) => by[b].length - by[a].length).map(k => ({ id: 'sd:' + k, title: k ? projName(k) : 'Inbox', items: by[k], tree: true })) };
  }
  if (v === 'speak') {
    const by = {}, name = { ask: 'Questions for you', shoot: 'Shoot', topic: 'Topics', other: 'Other topics', speaker: 'Speakers' };
    fedOpen().forEach(x => { const k = x.text.split(':')[0].toLowerCase(); (by[k] = by[k] || []).push(x); });
    return { title: 'For SPEAK', due: '', proj: '', showProj: false, fed: true,
      groups: Object.keys(name).filter(k => by[k]).map(k => ({ id: 'f:' + k, title: name[k], items: by[k] })) };
  }
  if (v === 'find') return { title: 'Search', groups: found(), due: '', proj: '', showProj: true, find: true, none: LOOK.trim() ? 'Nothing found' : 'Words, #project, @label, p1, today, overdue or no date' };
  if (v === 'cal') {
    const d = calDay || t;
    return { title: 'Calendar', sub: calDay ? dayTitle(d) : '', back: !!calDay,
      groups: calDay ? [{ id: d, title: dayTitle(d), day: d, items: onDay(d).concat(movedFrom(d)) }] : [],
      due: d, proj: '', showProj: true };
  }
  if (v === 'goals') return { title: 'Main quests', groups: [], due: '', proj: '', showProj: true };
  if (v === 'inbox') return { title: 'Inbox', groups: treed(byDate(live.filter(x => !x.proj))), due: '', proj: '', showProj: false, off: open.filter(x => !x.proj && SHELF[x.key]).length };
  if (v === 'upcoming') {
    const over = open.filter(x => dueOf(x) && dueOf(x) < t), groups = [];
    if (over.length) groups.push(late(over));
    for (let i = 0; i < 14; i++) {
      const d = Day.shift(t, i), items = open.filter(x => dueOf(x) === d).concat(movedFrom(d));
      if (items.length || i < 2) groups.push({ id: d, title: dayTitle(d), day: d, items: items });
    }
    const later = open.filter(x => dueOf(x) && dueOf(x) > Day.shift(t, 13));
    if (later.length) groups.push({ id: 'later', title: 'Later', items: later });
    return { title: 'Upcoming', groups: groups, due: t, proj: '', showProj: true };
  }
  if (v.indexOf('p:') === 0) {
    const k = v.slice(2);
    return { title: projName(k), hash: true, groups: treed(bySection(live.filter(x => x.proj === k))), due: '', proj: k, showProj: false,
      off: open.filter(x => x.proj === k && SHELF[x.key]).length };
  }
  if (v.indexOf('t:') === 0) {
    const tg = v.slice(2);
    return { title: tg, at: true, groups: byDate(live.filter(x => (x.tags || []).indexOf(tg) > -1)),
      due: '', proj: '', tag: tg, showProj: true };
  }
  /* the Today filter hides; it never changes a todo (Journal.filterShows) */
  const F = Journal.todayFilter(), shows = x => Journal.filterShows(x, F);
  const over0 = open.filter(x => dueOf(x) && dueOf(x) < t), now0 = open.filter(x => dueOf(x) === t);
  /* the three he picked for today in BLOCK's PLAN stand on top, filter or not */
  /* the day's one main quest step (Tasks.step), first and in no other group */
  const st = S.get('showAim', 1) !== 0 ? Tasks.step(t) : null;
  const three = all.filter(x => x.pick === t && !(st && x.key === st.x.key) && (x.done ? x.doneOn === t : dueOf(x) === t)), is3 = x => three.indexOf(x) > -1 || (st && x.key === st.x.key);
  const over = over0.filter(x => shows(x) && !is3(x)), now = now0.filter(x => shows(x) && !is3(x));
  const done = all.filter(x => x.done && x.doneOn === t && shows(x) && !is3(x));
  const groups = [];
  /* What BLOCK planned for today. Tom, 2026-09-14: "Daily tasks, and whats
     next from BLOCK is what QUEST is for." Read from BLOCK's published plan,
     never written. The one on now and the next five stand in the list; the
     rest of the day's wait under Later in BLOCK, or 47 blocks at breakfast
     stand above every task with no time. Tom, 2026-09-22: "QUEST should not group by source, instead
     in chronological order for the day", so the blocks sit among the todos.
     A block ticked or whose time has gone waits in Earlier today; a todo
     never does. */
  const plan = g.Fit ? g.Fit.plan(t) : g.Rec.get('plan', t, 'routine');
  const blks = S.get('showPlan', 1) !== 0 && plan ? plan.blocks || [] : [], next = nextBlock(blks.map(b => ({ blk: b })));
  const gone = b => { const s = blockOf(b, t, next); return s.on || s.past; };
  const still = blks.filter(b => !gone(b)).map(b => ({ blk: b })).sort(sortDay), ahead = still.slice(0, 6), rest = still.slice(6), was = blks.filter(gone).map(b => ({ blk: b }));
  /* `lead` is what the screen is for: the day itself, first, down the left of
     a wide window. Everything else stands beside it, or under it. */
  if (st) groups.push({ id: 'step', title: 'Today\u2019s main quest', step: true, swap: st.more && !st.done, lead: true, quest: st.quest, items: [all.find(x => x.key === st.x.key) || st.x] });
  if (three.length) groups.push({ id: 'three', title: 'Your three', items: three, lead: true });
  groups.push({ id: t, title: 'To do', day: t, mixed: true, lead: true, items: now.concat(ahead, movedFrom(t).filter(shows)),
    none: 'Nothing left for today' });
  if (rest.length) groups.push({ id: 'blocks', title: 'Later in BLOCK', day: t, mixed: true, items: rest, fold: true, shut: !isOpen('blocks') });
  if (over.length) groups.push(late(over));
  if (was.length) groups.push({ id: 'earlier', title: 'Earlier today', day: t, mixed: true, items: was, fold: true, shut: !isOpen('earlier') });
  if (done.length && S.get('showDone', 1) !== 0) groups.push({ id: 'done', title: 'Completed', items: done, quiet: true });
  return { title: 'Today', sub: DAYNAME[Day.dow(t)].slice(0, 3) + ', ' + monDay(t),
    groups: groups, due: t, proj: '', showProj: true,
    hidden: over0.filter(x => !is3(x)).length + now0.filter(x => !is3(x)).length - over.length - now.length, pool: over0.concat(now0) };
}
function counts() {
  const t = T(), open = mine().filter(x => !x.done), c = { inbox: 0, today: 0, upcoming: 0, someday: 0, speak: fedOpen().length };
  open.forEach(x => {
    const d = dueOf(x);
    if (SHELF[x.key]) { c.someday++; return; }
    if (d && d <= t) c.today++;
    if (!x.proj) c.inbox++;
    if (x.proj) c['p:' + x.proj] = (c['p:' + x.proj] || 0) + 1;
    (x.tags || []).forEach(t2 => { c['t:' + t2] = (c['t:' + t2] || 0) + 1; });
  });
  c.goals = openAims().length;
  return c;
}
/* Every tag in use, most-used first. Tags have no rows of their own: a tag is
   a word on a todo and nothing else, so the list is read from the todos rather
   than kept beside them, and a tag nobody uses any more simply stops being
   listed. Projects have rows because they carry a colour and an order; a tag
   carries neither. */
function tagsInUse() {
  const n = {};
  mine().filter(x => !x.done && !SHELF[x.key]).forEach(x => (x.tags || []).forEach(t2 => { n[t2] = (n[t2] || 0) + 1; }));
  return Object.keys(n).sort((a, b) => n[b] - n[a] || a.localeCompare(b));
}

/* ══════════════ WHAT A ROW SAYS ══════════════
   One line: the words, then what is worth knowing at a glance, quiet, on the
   right. The page and Main Menu.exe each draw the pieces. A piece has `k` what
   it is (link, tag, aim, proj, rep), `t` its words, `ic` an icon role and
   `mark` a # or @ before it (`slot` its theme colour). Everything else about
   a task (where it came from, its notes, what ticks it) is `full`, one press
   away. Tom, 2026-12-31. `grp` is the group it stands in: a row never repeats
   the day its heading already says. */
const LINKED = /\[((?:[^\[\]]|\[[^\[\]]*\])+)\]\((https?:\/\/[^\s)]+)\)/g;
/* a name written as [words](address), as Todoist's share button does, shows
   its words; the address is a piece beside it */
const sayOf = x => String(x.text || '').replace(LINKED, '$1').replace(/\*\*(.+?)\*\*/g, '$1');
/* and new words put back round the address they carried */
function relink(was, words) {
  let out = words;
  String(was.text || '').replace(LINKED, (all, w, u) => { out = out.indexOf(w) > -1 ? out.replace(w, () => all) : out + ' [' + hostOf(u) + '](' + u + ')'; });
  return out;
}
const webOf = x => { const m = new RegExp(LINKED.source).exec(String(x.text || '')); return m ? m[2] : ''; };
const hostOf = u => (/^https?:\/\/(?:www\.)?([^\/?#:]+)/i.exec(u) || [])[1] || u;
/* The notes as lines of runs: {h} a heading, {p} a point, `r` the runs, each
   {t, b bold, l its address}. A question Claude wrote for SPEAK is a block of
   JSON; only its words are read out. */
function noteLines(desc) {
  const src = String(desc || '').replace(/\r/g, '').replace(/```ask\s*([\s\S]*?)(```|$)/g, (m, j) => {
    try { const o = JSON.parse(j); return [o.context, o.why, (o.options || []).map(v => '- ' + (typeof v === 'string' ? v : v.label || v.text || '')).join('\n')].filter(Boolean).join('\n\n'); }
    catch (e) { return j; }
  }).replace(/^```.*$/gm, '');
  const runs = l => {
    const out = [], re = /\[((?:[^\[\]]|\[[^\[\]]*\])+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<>"']+)|\*\*([^*]+)\*\*/g;
    let i = 0, m;
    while ((m = re.exec(l))) {
      if (m.index > i) out.push({ t: l.slice(i, m.index) });
      out.push(m[4] ? { t: m[4], b: 1 } : { t: m[1] || m[3], l: m[2] || m[3] });
      i = re.lastIndex;
    }
    if (i < l.length) out.push({ t: l.slice(i) });
    return out;
  };
  return src.split('\n').map(l => l.trim()).filter(Boolean).map(l => {
    const m = /^(#+|[-*•])\s+(.*)$/.exec(l);
    return { h: !!m && m[1][0] === '#', p: !!m && m[1][0] !== '#', r: runs(m ? m[2] : l) };
  });
}
/* The first plain sentence of the notes: what the task is, for a name that
   does not say. Claude writes the notes, so cutting them at the sentence cuts
   nothing Tom wrote. */
function gistOf(x) {
  const l = noteLines(descOf(x)).find(l => !l.h);
  if (!l) return '';
  const s = l.r.map(r => r.t).join('').replace(/^what it is:\s*/i, '');
  let m = /^(.+?[.!?])(?:\s|$)/.exec(s), out = m ? m[1] : s;
  if (out.length > 90) { const c = /^(.{24,90}?)(?:\s[—–-]\s|[;:]\s|\s\()/.exec(out); if (c) out = c[1]; }
  return cap(out).replace(/\.$/, '');
}
/* its notes: his own words here, or what Todoist holds */
function descOf(x) { return x.desc != null ? String(x.desc) : (x.td || {}).desc || ''; }
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const repOf = x => x.rep ? repLabel(x.rep) : x.td && x.td.rec ? cap(x.td.rec) : '';
function rowOf(x, info, grp, isSub) {
  const facts = [], due = dueOf(x), g2 = grp || {}, web = webOf(x), r = repOf(x), ak = aimOf(x);
  if (web) facts.push({ k: 'link', t: hostOf(web), ic: 'link', link: web });
  /* every label but the one you are already standing in */
  (x.tags || []).forEach(t2 => { if (info.tag !== t2) facts.push({ k: 'tag', t: t2, mark: '@' }); });
  const am = g2.step && g2.quest ? { text: g2.quest } : ak && g.Rec.get('aim', null, ak);
  if (am) facts.push({ k: 'aim', t: am.text, ic: 'goal' });
  if (x.proj && info.showProj) facts.push({ k: 'proj', t: projName(x.proj), mark: '#', slot: (g.Rec.get('project', null, x.proj) || {}).slot || 1 });
  if (r) facts.push({ k: 'rep', t: r, ic: 'repeat' });
  const pa = !isSub && Tasks.parent(x), pt = pa && wordsOf(pa);
  return { say: sayOf(x), facts: facts, due: due || '',
    /* the day, unless the heading has said it; `late` where no heading says that either */
    date: due && !(g2.day === due) && !x.done ? whenLabel(due) : '', late: !!due && !x.done && due < T() && !g2.over,
    under: pt ? 'In: ' + sayOf({ text: pt }) : x.done && x.proof ? 'Ticked by ' + x.proof : x.done || info.fed ? '' : gistOf(x) };
}

/* ══════════════ ALL OF ONE TASK ══════════════
   Tom, 2026-12-31: "I should be able to open the task from the widget and get
   a full context view of the quest". What the task's own screen says, in
   QUESTS, from HOME, and in Main Menu.exe. Null when the row is gone. */
function full(date, key) {
  const p = g.Rec.get('note', date, key);
  if (!p) return null;
  const x = Object.assign({ key: key, date: date }, p), all = quests(), pa = Tasks.parent(x), up = pa && all.find(q => q.key === pa);
  const pj = x.proj ? g.Rec.get('project', null, x.proj) || {} : null, ak = aimOf(x), aim = ak && g.Rec.get('aim', null, ak);
  const w = x.t ? new Date(x.t) : null, said = d => d ? dayWord(d) : '';
  const one = q => ({ d: q.date, k: q.key, t: sayOf(q), done: !!q.done });
  return { d: date, k: key, desc: descOf(x), text: x.text || '', say: sayOf(x), web: webOf(x) || (/^https?:/.test(x.link || '') ? x.link : ''), done: !!x.done, pri: x.pri || 0,
    up: up ? one(up) : null, notes: noteLines(descOf(x)),
    kids: all.filter(q => Tasks.parent(q) === key).sort((a, b) => (a.done ? 1 : 0) - (b.done ? 1 : 0) || sortQ(a, b)).map(one),
    due: dueOf(x) || '', at: x.at || null, rep: x.rep || null, when: dueOf(x) || x.at ? whenLabel(dueOf(x), x.at) : '', late: !x.done && !!dueOf(x) && dueOf(x) < T(), again: repOf(x),
    proj: x.proj || '', projName: pj ? pj.name || x.proj : '', slot: pj ? pj.slot || 1 : 0, section: Tasks.section(x) || '',
    aim: x.aim || '', aimText: aim ? aim.text : '', tags: x.tags || [],
    auto: !x.done && x.rep ? Tasks.says(Tasks.rule(x)) : '',
    from: srcName(x) + (w ? ', ' + said(ymd(w.getFullYear(), w.getMonth(), w.getDate())) : ''), doneOn: x.done && x.doneOn ? said(x.doneOn) + (x.proof ? ', ticked by ' + x.proof : '') : '',
    todoist: x.td && x.td.id ? 'https://app.todoist.com/app/task/' + x.td.id : '' };
}
/* What it is set to, a line each, as `st` has it (what the screen has changed
   and not saved yet): `id` what a press changes, `web` an address it opens,
   `none` what stands where nothing is set. */
const setOf = x => ({ due: dueOf(x) || '', at: x.at || null, rep: x.rep || null, pri: x.pri || 0, proj: x.proj || '', projName: '', aim: x.aim || '', tags: (x.tags || []).slice(), desc: descOf(x) });
function factsOf(F, st) {
  const out = [], put = (label, t, more) => { if (t || (more && more.none)) out.push(Object.assign({ label: label, t: t || '' }, more)); };
  const pj = st.proj && g.Rec.get('project', null, st.proj), am = st.aim && g.Rec.get('aim', null, st.aim);
  put('Date', st.due || st.at ? whenLabel(st.due, st.at) : '', { id: 'date', none: 'No date' });
  put('Repeats', st.rep ? repLabel(st.rep) : F.rep ? '' : F.again);
  put('Priority', st.pri ? 'Priority ' + st.pri : '', { id: 'pri', none: 'None' });
  put('Project', st.proj ? st.projName || projName(st.proj) : '', { id: 'proj', none: 'Inbox', slot: st.proj ? (pj || {}).slot || 1 : 0 });
  if (st.proj === F.proj) put('Section', F.section);
  if (st.aim || openAims().length) put('Main quest', am ? am.text : !st.aim && F.aimText ? F.aimText + ' (from its project)' : '', { id: 'aim', none: 'None' });
  put('Labels', (st.tags || []).map(t => '@' + t).join(', '), { id: 'tags', none: 'None' });
  put('Ticks itself', cap(F.auto || ''));
  put('Done', F.doneOn);
  put('From', F.from);
  if (F.web) put('Link', F.web.replace(/^https?:\/\/(www\.)?/, ''), { web: F.web });
  if (F.todoist) put('Todoist', 'Open in Todoist', { web: F.todoist });
  return out;
}
/* A block of BLOCK's plan on day `d`: {on, now, past, meta}. A block with no
   start time is a real thing in BLOCK: a routine set to no set time, or an
   Every or Anytime habit. It has no clock, so it is never Now, never past,
   and never drawn at midnight. */
const nowMins = () => { const n = new Date(); return n.getHours() * 60 + n.getMinutes(); };
const nextBlock = items => { const mins = nowMins(); return items.map(x => x.blk).filter(b => b && b.s != null && b.s > mins).sort((a, b) => a.s - b.s)[0]; };
function blockOf(b, d, next) {
  const timed = b.s != null, s = b.s || 0, end = s + (b.dur || 0), today = d === T(), mins = nowMins();
  const on = !!(b.actId && g.Rec.has('tick', d, b.actId));
  const now = timed && today && mins >= s && mins < end, past = timed && today && mins >= end, meta = [];
  if (timed) meta.push({ t: clock12(hm(s)) + (b.dur ? ' to ' + clock12(hm(end)) : ''), ic: 'timer', cls: now ? 'soon' : '' });
  if (b.why) meta.push({ t: b.why });
  if (now) meta.push({ t: 'Now', cls: 'soon mk-dot' });
  else if (next === b) meta.push({ t: 'Next' });
  return { on, now, past: past && !on, meta };
}
/* What the add line would write. `picked` is what was chosen from its menus
   ({date: {due, at, rep}, pri, proj, aim}), and `at` the view it stands in,
   whose day and project a line takes when it names none. The words win. */
function compose(text, ignore, picked, at) {
  const p = parseQuest(text, ignore), set = picked || {}, view = at || {};
  const o = { text: p.text, due: p.due, at: p.at, dur: p.dur, pri: p.pri, proj: p.proj, projName: p.projName, rep: p.rep, tags: p.tags, p: p };
  if (o.due == null) {
    if (set.date) { o.due = set.date.due; o.at = o.at || set.date.at; o.rep = set.date.rep; }
    else o.due = o.at ? T() : (view.due || '');
  }
  if (o.pri == null) o.pri = set.pri || 0;
  o.aim = p.aim || (set.aim !== undefined ? set.aim : '');
  if (!o.proj) {
    if (set.proj !== undefined) { o.proj = set.proj ? set.proj.key : ''; o.projName = set.proj ? set.proj.name : ''; }
    else o.proj = view.proj || (view.up ? '' : projOf(o.aim));
  }
  return o;
}
/* A todo's new words, read like a new line: a day, time, priority or project
   typed in them wins over `st`, what the row holds or a menu picked. Null
   when no words are left. `was` is the todo as it stands: words he did not
   touch are not read again, or changing the day of "Weekly: content audit"
   would take Weekly off its name and make it repeat. */
function reworded(text, st, was) {
  /* labels and notes go in only when they are not what the row already says */
  const more = (patch, typed) => {
    const now = (was && was.tags) || [], tags = (st.tags || now).slice();
    (typed || []).forEach(t2 => { if (tags.indexOf(t2) < 0) tags.push(t2); });
    if (tags.join() !== now.join()) patch.tags = tags;
    if (st.desc != null && was && st.desc.trim() !== descOf(was).trim()) patch.desc = st.desc.trim();
    return patch;
  };
  if (was && text.trim() === sayOf(was).trim()) {
    const same = { due: st.due, at: st.at, rep: st.rep, pri: st.pri, proj: st.proj, aim: st.aim };
    if (st.projName) same.projName = st.projName;
    if (st.rep && !st.rep.from) same.rep = Object.assign({}, st.rep, { from: st.due });
    return more(same);
  }
  const p = parseQuest(text);
  if (!p.text) return null;
  const patch = { text: was ? relink(was, p.text) : p.text, due: st.due, at: st.at, rep: st.rep, pri: st.pri, proj: st.proj, aim: p.aim || st.aim };
  if (p.due) { patch.due = p.due; patch.at = p.at || null; patch.rep = p.rep || null; }
  else if (p.at) patch.at = p.at;
  if (p.at) patch.dur = p.dur || null;
  if (p.pri != null) patch.pri = p.pri;
  if (p.proj) { patch.proj = p.proj; patch.projName = p.projName; }
  else if (st.projName) patch.projName = st.projName;
  if (patch.rep && !patch.rep.from) patch.rep = Object.assign({}, patch.rep, { from: patch.due });
  return more(patch, p.tags);
}
/* ── what to offer while a line is typed ──
   The #project, @label or ^main quest the caret stands in, narrowed by what
   is typed so far: {from, to, items: [{put, t, mark, note, slot}], none}. A
   project of two words is picked, never spelt. Null when it stands in none. */
function suggest(text, caret, ignore) {
  const v = String(text || ''), at = caret == null ? v.length : caret, m = /(^|\s)([#@^])([^\s#@^]*)$/.exec(v.slice(0, at));
  if (!m) return null;
  const typed = slug(m[3]), starts = s => !typed || s.indexOf(typed) === 0, items = [];
  let none = '';
  if (m[2] === '#') {
    projects().filter(p => starts(p.key) || starts(slug(p.name)) || (typed && slug(p.name).indexOf('-' + typed) > -1)).slice(0, 8)
      .forEach(p => items.push({ put: p.key, t: p.name, mark: '#', slot: p.slot || 1 }));
    if (!items.length && typed) none = 'New project';
  } else if (m[2] === '@') {
    /* the labels in use, never one the line has already */
    const has = parseQuest(v, ignore).tags || [];
    tagsInUse().filter(t => has.indexOf(t) < 0 && starts(t)).slice(0, 8).forEach(t => items.push({ put: t, t: t, mark: '@' }));
    if (typed && tagsInUse().indexOf(typed) < 0) none = 'New label';
  } else {
    openAims().filter(a => starts(a.tag)).slice(0, 8).forEach(a => items.push({ put: a.tag, t: a.tag, mark: '^', note: hzOf(a.h).name }));
    if (!items.length) none = openAims().length ? 'No main quest starts ^' + typed : 'No main quests yet';
  }
  return items.length || none ? { from: at - m[3].length, to: at, items: items, none: none } : null;
}
/* ── what can be done to one task ──
   One list for QUESTS, the home screen and Main Menu: `menu` says what,
   `act` does it. No drawing. A line is {id, label, icon, rt, bad, items}:
   `items` are its choices, [{label, on, arg, slot}], and `arg` is what `act`
   is given. `open`, `date` {due, at, rep}, `tags` (the whole list) and `kid`
   (a subtask) need a picker or the task itself, which whoever draws opens. */
function menu(d, k) {
  const p = g.Rec.get('note', d, k); if (!p) return [];
  const x = Object.assign({}, p, { key: k, date: d }), out = [], n = x.pri || 0, live = !x.done && !x.cancelled && !x.movedAway;
  const put = (id, label, icon, o) => out.push(Object.assign({ id: id, label: label, icon: icon }, o));
  put('open', 'Open', 'edit');
  put('tick', x.done ? 'Mark not done' : 'Complete', 'done');
  put('date', 'Due date', 'calendar', { rt: dueOf(x) || x.at ? whenLabel(dueOf(x), x.at) : '' });
  put('pri', 'Priority', 'pin', { rt: n ? 'P' + n : '', items: [1, 2, 3, 0].map(v => ({ label: v ? 'Priority ' + v : 'No priority', on: v === n, arg: v })) });
  put('proj', 'Move to a project', 'rows', { rt: x.proj ? projName(x.proj) : 'Inbox', items: [{ label: 'Inbox', on: !x.proj, arg: '' }].concat(projects().map(q => ({ label: q.name, on: q.key === x.proj, arg: q.key, slot: q.slot || 1 }))) });
  const L = quests().filter(q => !q.done && (q.proj || '') === (x.proj || '')), at = Tasks.section(x) || '', secs = [...new Set(L.map(Tasks.section))].filter(Boolean).sort(Tasks.sectionRank(L));
  if (secs.length) put('sec', 'Section', 'rows', { rt: at || 'None', items: [{ label: 'No section', on: !at, arg: '' }].concat(secs.map(s => ({ label: s, on: s === at, arg: s }))) });
  put('tags', 'Labels', 'pin', { rt: (x.tags || []).map(t => '@' + t).join(' ') });
  if (x.aim || openAims().length) put('aim', 'Main quest', 'goal', { rt: x.aim ? aimName(x.aim) : '', items: [{ label: 'No main quest', on: !x.aim, arg: '' }].concat(openAims().map(a => ({ label: a.text, on: a.key === x.aim, arg: a.key }))) });
  if (!x.done) put('kid', 'Add a subtask', 'add');
  if (live && !x.rep && !(x.td && x.td.rec) && openAims().length) { const s = Tasks.step(T()); if (!s || s.x.key !== k) put('step', 'Make it today\u2019s main quest', 'goal'); }
  if (live) put('tom', 'Move to tomorrow', 'next');
  if (!x.done && !x.rep && !Journal.fed(x)) { const on = !!shelf()[k]; put('shelf', on ? 'Back on the list' : 'Put on the Someday shelf', 'shelf', { arg: on ? 0 : 1 }); }
  put('cancel', x.cancelled ? 'Put it back' : 'Cancel it', x.cancelled ? 'undo' : 'cancel', { arg: x.cancelled ? 0 : 1 });
  put('del', 'Delete', 'delete', { bad: true });
  return out;
}
/* one of those, done: {undo, say: [before, its words, after]}, or null */
function act(d, k, id, arg, src) {
  const p = g.Rec.get('note', d, k); if (!p) return null;
  const x = Object.assign({}, p, { key: k, date: d }), by = src || 'quest', back = putBack([[d, k, p]]), t = sayOf(x);
  const set = patch => { const say = did(x, patch); saveRow(x, patch); return { undo: back, say: say.concat('') }; };
  if (id === 'tick') {
    const r = Journal.tick(d, k, { day: T(), stamp: nowHHMM(), row: x, src: by });
    return r && { undo: r.undo, say: r.round ? ['Next: ', whenLabel(r.next, r.at), ''] : r.done ? ['Completed ', r.text, ''] : null };
  }
  if (id === 'date') return set(arg);
  if (id === 'pri' || id === 'proj' || id === 'tags' || id === 'aim') return set({ [id]: arg });
  if (id === 'sec') return set(Tasks.toSection(x, arg));
  if (id === 'text') { const q = reworded(arg, setOf(x), x); return q ? set(q) : null; }
  if (id === 'step') return Tasks.stepTo(d, k);
  if (id === 'tom') return { undo: Journal.moveToTomorrow(d, k, by), say: ['Moved to tomorrow: ', t, ''] };
  if (id === 'cancel') return { undo: Journal.cancel(d, k, !!arg, by), say: [arg ? 'Cancelled ' : 'Put back ', t, ''] };
  if (id === 'shelf') {
    g.Rec.patch('note', d, k, arg ? { some: 1, due: '', at: null } : { some: 0, seen: T() });
    Journal.publishNotes(d, by);
    return { undo: back, say: [arg ? 'On the Someday shelf: ' : 'Back on your list: ', t, ''] };
  }
  if (id === 'del') { g.Rec.del('note', d, k); Journal.publishNotes(d, by); return { undo: back, say: ['Deleted ', t, ''] }; }
  return null;
}
/* the keys, the ones Todoist uses: what `?` shows, in QUESTS and in Main Menu */
const KEYS = [['Q', 'Add a task'], ['/', 'Search'], ['J  K', 'Down, up the list'], ['Enter', 'Open the task'], ['E', 'Complete it'],
  ['T', 'Its date'], ['1  2  3  4', 'Its priority, 4 for none'], ['V', 'Move to a project'], ['L', 'Its labels'], ['S', 'Add a subtask'],
  ['Delete', 'Delete it'], ['Ctrl Z', 'Undo'], ['G then T  U  I', 'Today, Upcoming, Inbox'], ['?', 'These keys']];
/* The list down the side: {id, ic or mark, name, n} and {head} between. */
function side(at) {
  const c = counts(), out = [], nav = (id, ic, name, o) => out.push(Object.assign({ id, ic, name, n: c[id] || 0 }, o));
  nav('find', 'search', 'Search');
  nav('inbox', 'rows', 'Inbox'); nav('today', 'today', 'Today'); nav('upcoming', 'schedule', 'Upcoming');
  nav('cal', 'calendar', 'Calendar'); nav('goals', 'goal', 'Main quests'); nav('board', 'board', 'Board');
  if (c.someday || at === 'someday') nav('someday', 'shelf', 'Someday');
  if (c.speak || at === 'speak') nav('speak', 'speak', 'For SPEAK');
  const ps = projects(), ts = tagsInUse();
  if (ps.length) out.push({ head: 'Projects' });
  ps.forEach(p => nav('p:' + p.key, '', p.name, { mark: '#', slot: p.slot || 1 }));
  if (ts.length) out.push({ head: 'Labels' });
  ts.forEach(t2 => nav('t:' + t2, '', t2, { mark: '@' }));
  return out;
}
/* Todos under their own task: {x, depth, kids}, a task's own shown only
   while `open` says so. */
function tree(items, open) {
  const by = {}, kids = {}, top = [], out = [];
  items.forEach(x => { by[x.key] = x; });
  items.forEach(x => { const p = Tasks.parent(x); if (p && by[p]) (kids[p] = kids[p] || []).push(x); else top.push(x); });
  const put = (x, depth) => {
    const its = kids[x.key] || [];
    out.push({ x, depth, kids: its.length });
    if (open[x.key]) its.sort(byHand).forEach(k => put(k, depth + 1));
  };
  top.sort(byHand).forEach(x => put(x, 0));
  return out;
}

/* ══════════════ MAIN QUESTS, READ ══════════════ */
const HZ = [
  /* `one` is the name before a noun ("a 6 month goal"), `more` after Another */
  { id: '1m', name: '1 month', one: '1 month', more: 'month', months: 1, rev: 'week', every: 'every week' },
  { id: '3m', name: '3 months', one: '3 month', more: '3 months', months: 3, rev: 'month', every: 'every month' },
  { id: '6m', name: '6 months', one: '6 month', more: '6 months', months: 6, rev: 'month', every: 'every month' },
  { id: '1y', name: '1 year', one: '1 year', more: 'year', months: 12, rev: 'quarter', every: 'every quarter' },
  { id: '5y', name: '5 years', one: '5 year', more: '5 years', months: 60, rev: 'year', every: 'every year' },
  { id: '10y', name: '10 years', one: '10 year', more: '10 years', months: 120, rev: 'year', every: 'every year' },
];
const hzOf = id => HZ.find(h => h.id === id) || HZ[0];
/* What has moved on each goal: the newest linked todo finished, how many are
   still open, and how many days since anything was done (or since it was set). */
function aimWorkAll() {
  const w = {};
  aims().forEach(a => { w[a.key] = { last: null, open: 0 }; });
  quests().forEach(x => {
    const k = aimOf(x), o = w[k];
    if (!o) return;
    if (!x.done) o.open++;
    else if (x.doneOn && (!o.last || x.doneOn > o.last.doneOn)) o.last = x;
  });
  aims().forEach(a => { const o = w[a.key]; o.idle = Day.diff(T(), o.last ? o.last.doneOn : (a.made || T())); });
  return w;
}
const STALE = 14;
/* Today's one goal. The ones nothing has been done on for STALE days take
   turns first; with none of those, every open goal does. A turn is a day,
   counted from a fixed date, so it changes daily and needs nothing stored. */
function aimForToday() {
  const open = openAims();
  if (!open.length) return null;
  const w = aimWorkAll(), stale = open.filter(a => w[a.key].idle >= STALE);
  const pool = (stale.length ? stale : open).slice().sort((a, b) => a.key.localeCompare(b.key));
  return pool[Math.abs(Day.diff(T(), '2000-01-01')) % pool.length];
}
/* ── reviews ──
   1 month weekly, 6 months monthly, 1 year quarterly, 5 and 10 years yearly.
   One todo per rhythm per period, dated and due on the period's first day,
   keyed `aimrev-<rhythm>-<that day>`, so every device makes the same row and a
   deleted one stays deleted. Only for goals set before the period began, so a
   goal made today does not ask to be reviewed today. */
function periodStart(unit, d) {
  if (unit === 'week') return weekStart(d);
  if (unit === 'month') return d.slice(0, 8) + '01';
  if (unit === 'quarter') return d.slice(0, 5) + pad(Math.floor((+d.slice(5, 7) - 1) / 3) * 3 + 1) + '-01';
  return d.slice(0, 5) + '01-01';
}
function reviewTodos() {
  const t = T(), open = openAims(), due = {};
  HZ.forEach(h => {
    const s = periodStart(h.rev, t);
    if (!open.some(a => a.h === h.id && (a.made || t) < s)) return;
    (due[h.rev] = due[h.rev] || { s: s, hs: [] }).hs.push(h);
  });
  Object.keys(due).forEach(u => {
    const s = due[u].s, k = 'aimrev-' + u + '-' + s;
    if (g.Rec.get('note', s, k) || g.Rec.tombstone('note', s, k)) return;
    g.Rec.set('note', s, k, { kind: 'todo', src: 'goals', aimrev: u, t: Date.now(), made: s,
      text: 'Review your ' + due[u].hs.map(h => h.one).join(' and ') + ' main quests',
      at: null, dur: null, ord: g.Rec.all('note', { date: s }).length, done: 0, cancelled: 0,
      due: s, pri: 0, proj: null, rep: null });
    Journal.publishNotes(s, 'quest');
  });
}
/* The morning brief's action items as todos due that day, each written once:
   a deleted one stays deleted. `brief` is in the root brief's table. */
function briefTodos() {
  const t = T(), b = g.Rec.get('brief', t, '');
  if (!b || !Array.isArray(b.todo)) return;
  let wrote = 0;
  b.todo.forEach((it, i) => {
    const text = String((it && it.text) || it || '').trim();
    if (!text) return;
    const k = 'brief-' + t + '-' + i;
    if (g.Rec.get('note', t, k) || g.Rec.tombstone('note', t, k)) return;
    g.Rec.set('note', t, k, { kind: 'todo', src: 'brief', text: text, t: Date.now(), made: t,
      at: null, dur: null, ord: g.Rec.all('note', { date: t }).length, done: 0, cancelled: 0,
      due: t, pri: 0, proj: null, rep: null });
    wrote++;
  });
  if (wrote) Journal.publishNotes(t, 'quest');
}

g.Quests = {
  menu, act, addSub, did, sortOf, lands, drop, dropOn, look, suggest, KEYS, descOf, projBy,
  rowOf, full, setOf, factsOf, noteLines, gistOf, sayOf, isOpen, flip, nextBlock, blockOf, compose, reworded, side, tree,
  parse: parseQuest, view: viewInfo, save: saveRow, add: addQuest, shelf,
  nowHHMM, pad, T, ymd, partsOf, lastDay, asDate, addMonths, nextDow, weekStart, DOWN, DAYNAME,
  clock12, dayWord, whenLabel, firstDue, repLabel, hm, slug, wordsOf, quests, dueOf, mine,
  fedOpen, ordinal, srcOf, srcName, projects, projName, aims, openAims, aimByTag, aimName, aimOf, sortQ,
  sortDay, dayTitle, onDay, tagsInUse, counts,
  HZ, hzOf, aimWorkAll, STALE, aimForToday, periodStart, reviewTodos, briefTodos,
};
})(typeof window !== 'undefined' ? window : this);
