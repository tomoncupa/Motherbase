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
const Rec = g.Rec, Day = g.Day, Journal = g.Journal, Tasks = g.Tasks;
const S = { get: (k, d) => { const v = Rec.setting('quest', k); return v == null ? d : v; } };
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
      else if (rule.kind === 'proj') { out.proj = slug(v); out.projName = v; if (!out.proj) { taken.pop(); spans.pop(); continue; } }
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
const wordsOf = k => { const r = Rec.all('note').find(r => r.key === k); return r && r.payload ? r.payload.text : ''; };
const quests = () => Rec.all('note')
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

const projects = () => Object.entries(Rec.map('project'))
  .map(e => Object.assign({ key: e[0] }, e[1])).sort((a, b) => (a.ord || 0) - (b.ord || 0));
const projName = k => { const p = k && Rec.get('project', null, k); return p ? p.name : (k || ''); };
function ensureProject(key, name) {
  if (!key || Rec.get('project', null, key)) return;
  const n = projects().length;
  Rec.set('project', null, key, { name: name || key, slot: (n % 6) + 1, ord: n });
}

/* ══════════════ MAIN QUESTS, as a todo names one ══════════════ */
const aims = () => Object.entries(Rec.map('aim'))
  .map(e => Object.assign({ key: e[0] }, e[1]))
  .sort((a, b) => (a.ord || 0) - (b.ord || 0) || String(a.made || '').localeCompare(String(b.made || '')));
const openAims = () => aims().filter(a => !a.state);
const aimByTag = t => openAims().find(a => a.tag === t) || null;
const aimName = k => { const a = k && Rec.get('aim', null, k); return a ? a.tag : ''; };
/* A todo serves a goal if it says so, or if its project does. */
const aimOf = x => x.aim || (x.proj && (Rec.get('project', null, x.proj) || {}).aim) || '';

/* ══════════════ WRITING ══════════════ */
/* Every change re-reads the row and merges into it (root brief, many
   writers): STATUS keeps fields this app never shows, and a rebuilt payload
   would drop them. */
function saveRow(x, patch) {
  const cur = Rec.get('note', x.date, x.key) || Journal.bare(x);
  /* Rescheduled to a later day: it stays as > on the day it sat on and the
     day it was moved from, and not on the days it skips (Tom, 2026-09-14).
     Journal.movedAfter, the rule Move to tomorrow uses. */
  if (patch.due && !cur.done && patch.due > T() && patch.due !== dueOf(Object.assign({ date: x.date }, cur)))
    patch = Object.assign({}, patch, { moved: Journal.movedAfter(cur, x.date, patch.due, T()) });
  if (patch.proj) ensureProject(patch.proj, patch.projName);
  const next = Object.assign({}, cur, patch);
  delete next.projName;
  Rec.set('note', x.date, x.key, next);
  Journal.publishNotes(x.date, 'quest');
}

/* The suite's one creator in shared/journal.js (2026-09-18), with the words
   already read by QUESTS's own reader, plus the fields QUESTS adds. */
function addQuest(p) {
  const d = T();
  if (p.proj) ensureProject(p.proj, p.projName);
  const ex = { parsed: true, src: 'quest', at: p.at || null, dur: p.dur || null,
    due: p.due || '', pri: p.pri || 0, proj: p.proj || '', rep: p.rep || null };
  if (p.tags && p.tags.length) ex.tags = p.tags;
  if (p.aim) ex.aim = p.aim;
  const key = Journal.add(d, 'todo', p.text, ex, 'quest');
  return key;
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
  return sortQ(a, b);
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
    if (over.length) groups.push({ id: 'over', title: 'Overdue', over: true, items: over });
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
  const three = all.filter(x => x.pick === t && (x.done ? x.doneOn === t : dueOf(x) === t)), is3 = x => three.indexOf(x) > -1;
  const over = over0.filter(shows), now = now0.filter(x => shows(x) && !is3(x));
  const done = all.filter(x => x.done && x.doneOn === t && shows(x) && !is3(x));
  const groups = [];
  if (three.length) groups.push({ id: 'three', title: 'Your three', items: three });
  if (over.length) groups.push({ id: 'over', title: 'Overdue', over: true, items: over });
  /* What BLOCK planned for today. Tom, 2026-09-14: "Daily tasks, and whats
     next from BLOCK is what QUEST is for." Read from BLOCK's published plan,
     never written. Tom, 2026-09-22: "QUEST should not group by source, instead
     in chronological order for the day", so the blocks sit among the todos. */
  const plan = g.Fit ? g.Fit.plan(t) : Rec.get('plan', t, 'routine');
  const blks = S.get('showPlan', 1) !== 0 && plan ? (plan.blocks || []).map(b => ({ blk: b })) : [];
  groups.push({ id: t, title: dayTitle(t), day: t, mixed: true, items: now.concat(blks, movedFrom(t).filter(shows)) });
  if (done.length && S.get('showDone', 1) !== 0) groups.push({ id: 'done', title: 'Completed', items: done, quiet: true });
  return { title: 'Today', sub: DAYNAME[Day.dow(t)].slice(0, 3) + ', ' + monDay(t),
    groups: groups, due: t, proj: '', showProj: true,
    hidden: over0.length + now0.filter(x => !is3(x)).length - over.length - now.length, pool: over0.concat(now0) };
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
   The small line under a todo's words, as pieces: `ic` an icon role, `mark`
   a # ^ or @ before the words (`slot` its theme colour), `cls` late, soon,
   src, pj or inp. The page and Main Menu.exe each draw the pieces. */
function metaOf(x, info, isSub) {
  const out = [], put = (t, o) => out.push(Object.assign({ t }, o)), due = dueOf(x);
  if (due) put(whenLabel(due), { ic: 'calendar', cls: !x.done && due < T() ? 'late' : due === T() ? 'soon' : '' });
  if (x.rep) put(repLabel(x.rep), { ic: 'repeat' });
  else if (x.td && x.td.rec) put(x.td.rec, { ic: 'repeat' });
  /* what ticks it, or what did (shared/tasks.js) */
  const pr = !x.done && x.rep ? Tasks.says(Tasks.rule(x)) : '';
  if (pr) put('Ticks itself: ' + pr, { ic: 'done' });
  if (x.done && x.proof) put('Ticked by ' + x.proof);
  const pa = !isSub && Tasks.parent(x), pt = pa && wordsOf(pa);
  if (pt) put('In: ' + pt, { cls: 'inp' });
  if (x.td && x.td.desc && !info.fed) put('Has notes');
  if (!info.fed) put(srcName(x), { cls: 'src' });
  const ak = aimOf(x);
  if (ak && aimName(ak)) put(aimName(ak), { cls: 'pj', mark: '^' });
  if (x.proj && info.showProj) put(projName(x.proj), { cls: 'pj', mark: '#', slot: (Rec.get('project', null, x.proj) || {}).slot || 1 });
  /* Every label the line carries, except the one you are already standing in:
     a list of @phone jobs does not need @phone written on each of them. */
  (x.tags || []).forEach(t2 => { if (info.tag !== t2) put(t2, { cls: 'pj', mark: '@' }); });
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
  const on = !!(b.actId && Rec.has('tick', d, b.actId));
  const now = timed && today && mins >= s && mins < end, past = timed && today && mins >= end, meta = [];
  if (timed) meta.push({ t: clock12(hm(s)) + (b.dur ? ' to ' + clock12(hm(end)) : ''), ic: 'timer', cls: now ? 'soon' : '' });
  if (b.why) meta.push({ t: b.why });
  if (now) meta.push({ t: 'Now', cls: 'soon mk-dot' });
  else if (next === b) meta.push({ t: 'Next' });
  meta.push({ t: 'BLOCK' + (b.lane ? ' \u00b7 ' + b.lane : ''), cls: 'src' });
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
    else o.proj = view.proj || '';
  }
  return o;
}
/* A todo's new words, read like a new line: a day, time, priority or project
   typed in them wins over `st`, what the row holds or a menu picked. Null
   when no words are left. */
function reworded(text, st) {
  const p = parseQuest(text);
  if (!p.text) return null;
  const patch = { text: p.text, due: st.due, at: st.at, rep: st.rep, pri: st.pri, proj: st.proj, aim: p.aim || st.aim };
  if (p.due) { patch.due = p.due; patch.at = p.at || null; patch.rep = p.rep || null; }
  else if (p.at) patch.at = p.at;
  if (p.at) patch.dur = p.dur || null;
  if (p.pri != null) patch.pri = p.pri;
  if (p.proj) { patch.proj = p.proj; patch.projName = p.projName; }
  else if (st.projName) patch.projName = st.projName;
  if (patch.rep && !patch.rep.from) patch.rep = Object.assign({}, patch.rep, { from: patch.due });
  return patch;
}
/* The list down the side: {id, ic or mark, name, n} and {head} between. */
function side(at) {
  const c = counts(), out = [], nav = (id, ic, name, o) => out.push(Object.assign({ id, ic, name, n: c[id] || 0 }, o));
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
    if (open[x.key]) its.sort(sortQ).forEach(k => put(k, depth + 1));
  };
  top.sort(sortQ).forEach(x => put(x, 0));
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
    if (Rec.get('note', s, k) || Rec.tombstone('note', s, k)) return;
    Rec.set('note', s, k, { kind: 'todo', src: 'goals', aimrev: u, t: Date.now(), made: s,
      text: 'Review your ' + due[u].hs.map(h => h.one).join(' and ') + ' main quests',
      at: null, dur: null, ord: Rec.all('note', { date: s }).length, done: 0, cancelled: 0,
      due: s, pri: 0, proj: null, rep: null });
    Journal.publishNotes(s, 'quest');
  });
}
/* The morning brief's action items as todos due that day, each written once:
   a deleted one stays deleted. `brief` is in the root brief's table. */
function briefTodos() {
  const t = T(), b = Rec.get('brief', t, '');
  if (!b || !Array.isArray(b.todo)) return;
  let wrote = 0;
  b.todo.forEach((it, i) => {
    const text = String((it && it.text) || it || '').trim();
    if (!text) return;
    const k = 'brief-' + t + '-' + i;
    if (Rec.get('note', t, k) || Rec.tombstone('note', t, k)) return;
    Rec.set('note', t, k, { kind: 'todo', src: 'brief', text: text, t: Date.now(), made: t,
      at: null, dur: null, ord: Rec.all('note', { date: t }).length, done: 0, cancelled: 0,
      due: t, pri: 0, proj: null, rep: null });
    wrote++;
  });
  if (wrote) Journal.publishNotes(t, 'quest');
}

g.Quests = {
  metaOf, nextBlock, blockOf, compose, reworded, side, tree,
  parse: parseQuest, view: viewInfo, save: saveRow, add: addQuest, shelf,
  nowHHMM, pad, T, ymd, partsOf, lastDay, asDate, addMonths, nextDow, weekStart, DOWN, DAYNAME,
  clock12, dayWord, whenLabel, firstDue, repLabel, hm, slug, wordsOf, quests, dueOf, mine,
  fedOpen, ordinal, srcOf, srcName, projects, projName, aims, openAims, aimByTag, aimName, aimOf, sortQ,
  sortDay, dayTitle, onDay, tagsInUse, counts,
  HZ, hzOf, aimWorkAll, STALE, aimForToday, periodStart, reviewTodos, briefTodos,
};
})(typeof window !== 'undefined' ? window : this);
