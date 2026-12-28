/* A food's servings, and the guess for one typed with no numbers.

   Moved out of status/index.html on 2026-12-29, when the native desk
   (desktop/native) took over sending waiting meals to Claude. STATUS and that
   program both ask this file: what is asked, what an answer writes and which
   serving a food opens on are the same in each. No drawing and no document.

   Needs records.js. The program that runs Claude is desktop/FoodGuess.cs. */
(function (g) {
'use strict';
if (g.Food) return;

const R = () => g.Rec;
const num = (v, d) => { const n = parseFloat(v); return isFinite(n) ? n : (d == null ? null : d); };
const r1 = n => Math.round(n * 10) / 10;
const NUTS = ['p', 'c', 'f', 'kcal', 'na', 'k', 'ca', 'caff'];
/* a food's id is its key, whatever its payload says */
const foods = () => { const m = R().map('food'); for (const k in m) m[k].id = k; return m; };

function serves(fd) {
  const out = [{ label: '1 serving (' + r1(num(fd.base.amt, 1)) + ' ' + (fd.base.unit || '') + ')', mult: 1 }];
  const u = String(fd.base.unit || '').toLowerCase();
  if ((u === 'g' || u === 'ml') && fd.base.amt > 0) out.push({ label: '100 ' + u, mult: 100 / fd.base.amt });
  (fd.serves || []).forEach(s => out.push(s));
  return out;
}
function star(fd) {
  const d = fd && fd.def;
  if (!d) return null;
  const list = serves(fd), gp = gramsPer(fd);
  if (num(d.g) > 0) return gp ? { mode: 'grams', si: 0, mult: d.g / gp, sv: { label: gramText({ v: d.g, u: gramWord(fd) }), mult: d.g / gp } } : null;
  if (d.sv === '') return { mode: 'serve', si: 0, mult: list[0].mult, sv: list[0] };
  const i = list.findIndex((s, j) => j > 0 && s.label === d.sv && fd.serves && fd.serves.indexOf(s) >= 0);
  return i > 0 ? { mode: 'serve', si: i, mult: list[i].mult, sv: list[i] } : null;
}
/* the serving a food is logged at with no one asking: the star, else the old default */
function dflt(fd) {
  const st = star(fd);
  if (st) return st.sv;
  const list = serves(fd);
  return list[Math.min(fd.dflt || 0, list.length - 1)];
}
const weighed = fd => /^(g|ml)$/i.test(String((fd && fd.base && fd.base.unit) || '').trim());
const gramWord = fd => /^ml$/i.test(String((fd && fd.base && fd.base.unit) || '').trim()) ? 'ml' : 'g';
function gramsPer(fd) {
  if (!fd || !fd.base) return null;
  const amt = num(fd.base.amt, 0) || 0;
  if (weighed(fd)) return amt > 0 ? amt : null;
  const wt = num(fd.base.wt, 0) || 0;
  return wt > 0 && amt > 0 ? amt * wt : null;
}
const gramText = g => g ? (g.v >= 100 ? Math.round(g.v) : r1(g.v)) + ' ' + g.u : '';

function scale(fd, mult) {
  const o = { mult: mult };
  NUTS.forEach(n => { o[n] = (num(fd.base[n], 0) || 0) * mult; });
  o.price = (num(fd.base.price, 0) || 0) * mult;
  o.amt = (num(fd.base.amt, 0) || 0) * mult;
  return o;
}

/* meals logged by name and never made a food: the latest numbers for each */
function oneOffs() {
  const by = Object.create(null);
  R().all('meal').forEach(r => {
    const m = r.payload;
    if (!m || m.food || !m.name) return;          /* a real food is not a one-off */
    if (m.gs) return;                             /* nor a guess: typed again, it is guessed again */
    const k = String(m.name).trim().toLowerCase();
    if (!k) return;
    const seen = by[k];
    if (!seen || (m.t || 0) > (seen.t || 0)) {
      /* null is not known, so last time's blank comes back blank */
      by[k] = { key: k, name: m.name, kcal: num(m.kcal), p: num(m.p), c: num(m.c), f: num(m.f), t: m.t || 0, n: seen ? seen.n : 0 };
    }
    by[k].n = (by[k].n || 0) + 1;
  });
  return Object.values(by).sort((a, b) => (b.n - a.n) || (b.t - a.t));
}

/* ══ the guess ══
   A meal waiting carries `gs: 'wait'`; status/index.html, GUESSED FOOD, has
   the whole story. ask() is what to send and null when nothing waits, back()
   writes an answer and says how many meals it filled, stamp() puts the learned
   correction (the setting status.guessFactor) on every guess. */
function drop(m) { ['gs', 'lo', 'hi', 'gserve', 'gwhy', 'err', 'g0', 'gf'].forEach(k => { delete m[k]; }); return m; }
function shot(r) {
  const id = r.payload && r.payload.shot;
  if (!id) return null;
  return R().all('shot').map(x => x.key === id ? x.payload : null).filter(p => p && p.img)[0] || null;
}
function waiting() {
  return R().all('meal').filter(r => r.payload && r.payload.gs === 'wait' && (r.payload.name || r.payload.shot) && r.date)
    .sort((a, b) => (b.payload.t || 0) - (a.payload.t || 0)).slice(0, 12);
}
function ask() {
  /* a photo row waits until its picture has arrived on this device, and at
     most four pictures go in one ask */
  let pics = 0;
  const rows = waiting().filter(r => {
    if (!r.payload.shot) return true;
    if (pics >= 4 || !shot(r)) return false;
    pics++; return true;
  });
  if (!rows.length) return null;
  /* his own figures for any name sharing a word with what is asked, so the
     same food reads the same twice */
  const words = new Set();
  rows.forEach(r => String(r.payload.name || '').toLowerCase().split(/[^a-z0-9ñ]+/).forEach(w => { if (w.length > 2) words.add(w); }));
  const hits = n => String(n || '').toLowerCase().split(/[^a-z0-9ñ]+/).some(w => words.has(w));
  const known = [];
  Object.values(foods()).filter(f => hits(f.name + ' ' + (f.brand || ''))).slice(0, 15).forEach(f => {
    const sv = dflt(f);
    const o = scale(f, sv ? sv.mult : 1);
    if (num(o.kcal) != null) known.push('- ' + f.name + (f.brand ? ' (' + f.brand + ')' : '') + ', ' + (sv ? sv.label || 'one serving' : 'one serving') + ': ' + Math.round(num(o.kcal)) + ' kcal');
  });
  R().all('meal').forEach(r => {
    const m = r.payload || {};
    if (m.gs === 'claude' && hits(m.name) && known.length < 30)
      known.push('- ' + m.name + ': ' + Math.round(num(m.kcal, 0)) + ' kcal (your own earlier guess' + (m.gserve ? ', ' + m.gserve : '') + ')');
  });
  oneOffs().filter(o => hits(o.name) && o.kcal != null).slice(0, 10)
    .forEach(o => known.push('- ' + o.name + ': ' + Math.round(o.kcal) + ' kcal (typed by him)'));
  const images = [];
  const items = rows.map(r => {
    let what = '"' + (r.payload.name || '') + '"';
    if (r.payload.shot) {
      const file = 'photo-' + (images.length + 1) + '.jpg';
      images.push({ name: file, data: String(shot(r).img).replace(/^data:[^,]*,/, '') });
      what = 'the food in the photo ' + file + (r.payload.name ? ', which he called "' + r.payload.name + '"' : '');
    }
    return '- key ' + r.date + '|' + r.key + ': ' + what + (r.payload.at ? ', eaten at ' + r.payload.at : '') + ' on ' + r.date;
  });
  /* Tom, 2026-11-16: "it's a lot safer to err initially on the side of the
     higher range", since most people logging want to lose fat. Said here in
     the page rather than STATUS.exe, so it ships without a new program. */
  const prompt = 'Lean high. Most people logging food here want to lose fat, and people under-count what they eat, so a guess too low hides a surplus while one too high costs little. Make kcal the upper part of your range, about three quarters of the way from lo to hi, with the macros to match; keep lo and hi honest.\n\n' +
    'Estimate these:\n' + items.join('\n') +
    (known.length ? '\n\nHis earlier figures for similar names:\n' + known.join('\n') : '') +
    (images.length ? '\n\nRead each photo file in this folder with the Read tool before answering. From a photo, judge the portion against the plate, hand, cup or pack, count the pieces, read any brand, shop or label, and add a "name" field: what the food is, in a few plain words.' : '');
  return { prompt: prompt, images: images, keys: rows.map(r => r.date + '|' + r.key) };
}
function back(text) {
  let list = null;
  const t = String(text || ''), a = t.indexOf('['), b = t.lastIndexOf(']');
  try { list = JSON.parse(t.slice(a, b + 1)); } catch (e) { list = null; }
  if (!Array.isArray(list)) return 0;
  let n = 0;
  list.forEach(g => {
    const bits = String(g && g.key || '').split('|');
    if (bits.length < 2) return;
    const date = bits[0], key = bits.slice(1).join('|');
    const cur = R().get('meal', date, key);
    const k = Math.round(num(g.kcal));
    if (!cur || cur.gs !== 'wait' || !(k > 0)) return;
    const lo = Math.round(num(g.lo, k)), hi = Math.round(num(g.hi, k));
    const ch = { gs: 'claude', kcal: k, lo: Math.min(lo, k), hi: Math.max(hi, k),
      err: Math.round(Math.max(0, hi - lo) / 2 / k * 100) / 100 };
    ['p', 'c', 'f'].forEach(m => { const v = num(g[m]); if (v != null) ch[m] = Math.round(v); });
    if (g.serve) ch.gserve = String(g.serve).slice(0, 60);
    if (g.why) ch.gwhy = String(g.why).slice(0, 200);
    if (g.name && !cur.name) ch.name = String(g.name).slice(0, 80);
    R().patch('meal', date, key, ch);
    n++;
  });
  return n;
}
function stamp(g) {
  let n = 0;
  R().all('meal').forEach(r => {
    const m = r.payload || {};
    if (m.gs !== 'claude') return;
    if (num(m.gf, 1) === g && (m.g0 || g === 1)) return;
    const o = m.g0 || { k: m.kcal, lo: m.lo, hi: m.hi, p: m.p, c: m.c, f: m.f };
    const sc = v => v == null ? v : Math.round(v * g);
    R().patch('meal', r.date, r.key, { g0: o, gf: g, kcal: sc(o.k), lo: sc(o.lo), hi: sc(o.hi), p: sc(o.p), c: sc(o.c), f: sc(o.f) });
    n++;
  });
  return n;
}

g.Food = {
  NUTS: NUTS, serves: serves, star: star, dflt: dflt, weighed: weighed, gramWord: gramWord, gramsPer: gramsPer,
  gramText: gramText, scale: scale, oneOffs: oneOffs,
  guess: { drop: drop, shot: shot, waiting: waiting, ask: ask, back: back, stamp: stamp },
};
})(typeof window !== 'undefined' ? window : this);
