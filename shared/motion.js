/* ══════════════════════ MOTHERBASE · MOTION ══════════════════════
   What moves when something happens, for every app at once.

   Tom, 2026-12-29: "it still doesn't feel like an app system ... definitely
   motion effects and feedback things", then "Let Apple be the guiding".
   The rules are tom-context DESIGN.md, Motion. In short: motion says what
   happened, it is brief, it is never waited for, and a key press never
   animates.

   Four things, none of which an app has to ask for:

     • RISE   a new tab's screen rises 8px into place, so a tab is a move and
              not a blink.
     • SLIDE  a row that is ticked, added or removed: the rows around it slide
              to their new places instead of jumping there.
     • POP    the tick box pressed grows and settles as it fills.
     • NUDGE  a failure's message shakes once, sideways.

   The press itself is not here: it has to answer in the same frame, so it is
   in mobile.js, which fetches this file once the page is up. Nothing on
   screen waits for this file and a page without it only loses the movement.

   What it costs: nothing at rest. No loop, no timer, no observer. It wakes on
   a press, measures at most one list of 80 rows, and lets the browser's own
   compositor run the rest.

   An app that wants its screen named, where #main, #view or #stage is not it,
   puts `data-screen` on it. `data-still` on anything keeps it out of all this.
*/
(function (g) {
'use strict';
if (g.Motion) return;
const doc = g.document, root = doc.documentElement;
const ROWS = 80;                      /* a longer list is redrawn as it always was */

/** a theme's own tempo, in ms. A theme with none (Arcade, Minecraft) is 0 and
    nothing here moves. */
function tempo(name, most) {
  const v = getComputedStyle(root).getPropertyValue(name).trim();
  const n = parseFloat(v) * (/ms$/.test(v) || !/s$/.test(v) ? 1 : 1000);
  return isFinite(n) ? Math.min(n, most) : 0;
}
const ease = () => getComputedStyle(root).getPropertyValue('--ease-out').trim() || 'ease-out';
const still = () => doc.hidden || !g.Mobile || Mobile.reduced();

/** Run one animation that can never strand what it moves. An animation in a
    page that is not being drawn sits on its first frame for good, so a timer
    takes it off whatever happened. */
function play(el, frames, opts) {
  if (!el || !el.animate || !opts.duration) return null;
  let a;
  try { a = el.animate(frames, Object.assign({ easing: ease(), fill: 'backwards' }, opts)); }
  catch (e) { return null; }             /* a theme's curve this browser cannot read */
  a.id = 'mb-motion';
  setTimeout(() => { try { a.cancel(); } catch (e) {} }, opts.duration + (opts.delay || 0) + 80);
  return a;
}
const moving = el => !!(el.getAnimations && el.getAnimations().length);

/* ── RISE ── */
const BARS = '#nav,#tabs,#side,nav,[role=tablist],[data-tabs]';
const INSIDE = '.mb-sheet,.mb-menu,.mb-toast,.mb-card,[data-still]';
/* first of these that is showing, in this order: BLOCK and QUESTS hold their
   bars inside #app, so the smaller boxes are asked for first */
const SCREENS = ['[data-screen]', '#stage', '#view', '#main', 'main', '#board'];
function screen() {
  for (let i = 0; i < SCREENS.length; i++) {
    const s = doc.querySelector(SCREENS[i]);
    if (s && s.offsetWidth && s.offsetHeight) return s;
  }
  return null;
}
/* which tab is lit, by its words without the count beside them */
function lit(bar) {
  const on = bar && bar.querySelector('.on,[aria-selected=true],[aria-current=page]');
  return on ? (on.dataset.tab || on.dataset.v || on.dataset.t || on.textContent.replace(/[\d\s]+/g, ' ').trim() || on.title || on.getAttribute('aria-label') || '') : '';
}
const find = bar => bar.isConnected ? bar : (bar.id ? doc.getElementById(bar.id) : null);
function rise(box) {
  const ms = tempo('--dur-med', 220);
  box = box || screen();
  if (!box || !ms || still() || moving(box)) return;
  let n = 0;
  for (let i = 0; i < box.children.length && n < 6; i++) {
    const c = box.children[i];
    if (!c.offsetHeight || c.closest('[data-still]') || moving(c)) continue;
    const p = getComputedStyle(c).position;
    if (p === 'fixed' || p === 'sticky') continue;
    /* `translate`, not `transform`: a card already moved by its own
       transform keeps it */
    play(c, [{ opacity: 0, translate: '0 8px' }, { opacity: 1, translate: '0 0' }], { duration: ms, delay: n * 16 });
    n++;
  }
}

/* ── SLIDE ──
   The list the press was in, found from the press itself: the nearest box
   whose children are two or more of the same kind. Remembered, so a choice
   made in that row's menu a moment later still knows which list to watch. */
const kind = el => el.tagName + '.' + (typeof el.className === 'string' ? el.className.split(' ')[0] : '');
function listOf(el) {
  for (let i = 0; el && el.parentElement && el !== doc.body && i < 8; i++, el = el.parentElement) {
    const p = el.parentElement, k = kind(el);
    if (el.tagName === 'BUTTON' || el.tagName === 'TD' || el.tagName === 'svg' || el.offsetHeight > 240) continue;
    /* a row is wide: side by side things are a bar, not a list */
    if (el.offsetWidth < p.clientWidth * .6) continue;
    let n = 0;
    for (let c = p.firstElementChild; c && n < 2; c = c.nextElementSibling) if (kind(c) === k) n++;
    if (n > 1 || /row|line|item/i.test(k)) return { box: p, kind: k };
  }
  return null;
}
/* the same box after a redraw has replaced it: its id, or its place among
   boxes of its kind */
function address(l) {
  const b = l.box;
  if (b.id) return () => doc.getElementById(b.id);
  const c = typeof b.className === 'string' && b.className.split(' ')[0];
  if (!c) return () => b.isConnected ? b : null;
  const at = [].indexOf.call(doc.getElementsByClassName(c), b);
  return () => b.isConnected ? b : (doc.getElementsByClassName(c)[at] || null);
}
function places(box, k) {
  if (box.childElementCount > ROWS) return null;
  const top = box.getBoundingClientRect().top - box.scrollTop, seen = {}, out = new Map();
  for (let c = box.firstElementChild; c; c = c.nextElementSibling) {
    if (!c.offsetHeight) continue;
    let id = kind(c) + '|' + c.textContent.slice(0, 80);
    seen[id] = (seen[id] || 0) + 1;
    id += '|' + seen[id];
    out.set(id, { el: c, y: c.getBoundingClientRect().top - top });
  }
  return out;
}
let lastList = null;
function slide(w) {
  const box = w.where();
  if (!box) return true;
  const now = places(box, w.kind);
  if (!now) return true;
  let changed = now.size !== w.was.size;
  if (!changed) now.forEach((r, id) => { const o = w.was.get(id); if (!o || Math.abs(o.y - r.y) > 1) changed = true; });
  if (!changed) return false;
  const ms = tempo('--dur-med', 240), more = now.size > w.was.size;
  if (!ms) return true;
  now.forEach((r, id) => {
    const o = w.was.get(id);
    if (moving(r.el) || r.el.closest('[data-still]')) return;
    if (o) {
      const d = o.y - r.y;
      if (Math.abs(d) > 1 && Math.abs(d) < innerHeight) play(r.el, [{ translate: '0 ' + d + 'px' }, { translate: '0 0' }], { duration: ms });
    } else if (more) play(r.el, [{ opacity: 0, translate: '0 -6px' }, { opacity: 1, translate: '0 0' }], { duration: ms });
  });
  return true;
}

/* ── one press ──
   Looked at before the app's own handler runs, and again once it has. A
   redraw can be in the handler or a frame or two behind it (Rec's gate), so
   it looks for four frames and then lets go. */
addEventListener('click', e => {
  if (!e.isTrusted && !g.MB_MOTION_TEST) return;
  if (!e.detail && !g.MB_MOTION_TEST) return;         /* a key, not a finger or a mouse */
  const t = e.target;
  if (!t || !t.closest || still()) return;
  const bar = t.closest(BARS), jobs = [];
  if (bar && !bar.closest(INSIDE)) {
    const was = lit(bar);
    jobs.push(() => {
      const b = find(bar), now = b ? lit(b) : was;
      if (now === was) return false;
      rise(); return true;
    });
  } else {
    const l = t.closest('.mb-sheet,.mb-menu,.mb-toast') ? (listOf(t) || lastList) : (lastList = listOf(t));
    const box = l && address(l)();
    const was = box && places(box, l.kind);
    if (was) { const w = { where: address({ box: box }), kind: l.kind, was: was }; jobs.push(() => slide(w)); }
  }
  if (!jobs.length) return;
  let left = 4;
  const look = () => { for (let i = jobs.length; i--;) if (jobs[i]()) jobs.splice(i, 1); if (jobs.length && --left) requestAnimationFrame(look); };
  /* the timer puts this frame's look after any redraw the handler asked for */
  setTimeout(() => requestAnimationFrame(look), 0);
}, true);

/* ── POP ── what is under the finger once the app has redrawn */
let at = null;
addEventListener('pointerdown', e => { at = { x: e.clientX, y: e.clientY, t: Date.now() }; }, { capture: true, passive: true });
function pop() {
  if (!at || Date.now() - at.t > 900 || still()) return;
  const p = at, ms = tempo('--dur-slow', 300);
  if (!ms) return;
  setTimeout(() => requestAnimationFrame(() => {
    const hit = doc.elementFromPoint(p.x, p.y);
    const b = hit && hit.closest('button,[role=button],[role=checkbox],label,.chk');
    if (!b || b.offsetWidth > 64 || b.offsetHeight > 64) return;
    play(b, [{ scale: 1 }, { scale: 1.22, offset: .35 }, { scale: 1 }], { duration: ms });
  }), 0);
}

/* ── NUDGE ── */
function nudge(el) {
  if (still() || !tempo('--dur-med', 1)) return;
  play(el, [0, -7, 6, -4, 2, 0].map(x => ({ translate: x + 'px 0' })), { duration: 280, easing: 'ease-out' });
}

g.Motion = { play: play, rise: rise, pop: pop, nudge: nudge, still: still };
})(window);
