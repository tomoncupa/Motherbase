/* ══════════════════════ MOTHERBASE · MOBILE ══════════════════════
   The layer that makes a page stop feeling like a page.

   Everything in here exists to remove one specific tell — the small
   giveaways that say "you are looking at a website on a phone" rather than
   "you are using an app". The tells, and what fixes each:

     the grey flash when you tap something      → tap highlight off, real press state
     the quarter-second pause before a tap lands → touch-action:manipulation
     the whole page zooming when you tap a field → inputs never under 16px
     the page bouncing past its own top          → overscroll contained
     the keyboard covering the field you're in   → visualViewport, live --kb
     a dialog landing in the middle of the screen→ bottom sheets, dragged away
     the back gesture leaving the app entirely   → a back stack overlays sit on
     content jammed under the notch              → safe-area insets, everywhere
     nothing happening when you press            → haptics, sound, instant state

   Load it and it works. There is nothing to call and nothing to configure:

     <scr'+'ipt src="../shared/mobile.js"></scr'+'ipt>

   (the tag is split in that comment on purpose — a literal closing script tag
   inside inline code ends the script element, even inside a comment.)

   What you can call, when you want more than the defaults:

     Mobile.sheet({title, body, actions})   a real bottom sheet, drag to dismiss
     Mobile.actions('TITLE', [...])         the contextual menu, from the bottom
     Mobile.feedback('tick')                haptic + sound, one call, both platforms
     Mobile.field(input, 'decimal')         the right keyboard, the right return key
     Mobile.form(container)                 Next through the fields, Done on the last
     Mobile.swipe(row, {left:{...}})        swipe a row to act on it
     Mobile.trap(closeFn)                   system back closes your thing, not the app
     Mobile.drag(ev, {start,move,drop,tap,cancel})  a drag that always ends once

   Honest about the platform: iPhone Safari has no vibration API, so haptics
   are Android-only. That is why every shared component pairs a haptic with a
   sound cue — the feedback lands on both, just through different senses.
*/
(function (g) {
'use strict';

const doc = document, root = doc.documentElement;
const UA = navigator.userAgent || '';

/* ── what we are running on ────────────────────────────────────────────── */
const ios = /iP(hone|ad|od)/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1);
const android = /Android/.test(UA);
const touch = (matchMedia && matchMedia('(pointer:coarse)').matches) || navigator.maxTouchPoints > 0;
const standalone = navigator.standalone === true || (matchMedia && matchMedia('(display-mode:standalone)').matches);
const reduced = () => cfg.motion === false || !!(matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches);

/* Sheets, not centred dialogs, whenever a thumb is driving and the screen is
   narrow enough that a centred box would have nowhere to sit. A tablet in
   landscape gets the desktop treatment, which is correct. */
const compact = () => innerWidth <= 640;
const sheetish = () => compact() || (touch && innerWidth <= 900);

/* ── settings ──
   Read straight from localStorage on purpose, the same way day.js does:
   Records depends on this file being up, not the other way round. */
const KEY = 'mb.mobile';
let cfg = { haptics: true };
try { Object.assign(cfg, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) {} };

/* ── the base stylesheet ──
   Written only in tokens, each with a fallback, so it looks right whether or
   not skins.js has painted the page yet. */
function base() {
  if (doc.getElementById('mb-mobile-css')) return;
  const s = doc.createElement('style'); s.id = 'mb-mobile-css';
  s.textContent = `
:root{--kb:0px}

/* The tap highlight is the single loudest "this is a web page" signal. */
*{-webkit-tap-highlight-color:transparent}
html{-webkit-text-size-adjust:100%;text-size-adjust:100%}

/* No 300ms wait for a possible double-tap, and no double-tap zoom on things
   you are meant to press. Anything that sets its own touch-action — a canvas,
   a map — wins, because those selectors are more specific than these. */
a,button,label,select,summary,[role=button],[role=tab],[role=switch]{touch-action:manipulation}
button,[role=button],[role=tab]{-webkit-user-select:none;user-select:none}

/* The page itself must not rubber-band past its own edges. Scrollable regions
   inside it keep their momentum and stop their scroll from escaping upward. */
body{overscroll-behavior-y:none}
.mb-scroll{overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}

/* 44px of hit area without 44px of ink. The pseudo-element is centred on the
   control and does not affect layout, so a 24px checkbox stays a 24px
   checkbox and still catches a thumb. */
@media (pointer:coarse){
  .mb-tap{position:relative}
  .mb-tap::after{content:'';position:absolute;top:50%;left:50%;
    transform:translate(-50%,-50%);width:max(100%,var(--tap,44px));height:max(100%,var(--tap,44px))}
  /* Safari zooms the whole page when you focus a field under 16px. Nothing
     says "website" faster. */
  input,select,textarea{font-size:max(16px,1em)}
  /* A scrollbar is a mouse affordance. */
  .mb-scroll{scrollbar-width:none}
  .mb-scroll::-webkit-scrollbar{width:0;height:0}
}

/* Press feedback. Set the moment a finger lands, dropped if the finger moves
   — so starting a scroll on a button does not look like pressing it. */
.mb-press{transition:transform var(--dur-tap,90ms) var(--ease-out,ease),
  background-color var(--dur-tap,90ms) linear,opacity var(--dur-tap,90ms) linear}
/* scale and not transform, so a control its app has placed with a
   transform stays where it is while it is held. --mb-k is worked out from its
   size when the finger lands (wirePress). */
[data-press]{scale:var(--mb-k,.965)}
.mb-press.flat[data-press]{scale:none;background-color:var(--surface-3,#1a2430)}
.mb-press.lift[data-press]{scale:none;box-shadow:var(--e-1)}

/* ── what a hold does, made visible (2026-10-06) ──
   A hold opened a menu and nothing on the row said so. \`.mb-dots\` is the
   button Mobile.hold adds when asked (opts.dots), opening the same menu; and
   \`.mb-grip\` is the mark on a row a hold picks up to move. Both quiet. */
.mb-dots{flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;
  position:relative;z-index:1;
  width:32px;height:32px;padding:0;margin:0;border:0;border-radius:var(--radius-sm,4px);
  background:none;color:var(--text-muted,#5b6d80);font:inherit;line-height:1;cursor:pointer}
.mb-dots:hover{color:var(--text-1,#dbe7f0)}
.mb-dots svg{display:block}
.mb-grip{display:block;flex:0 0 auto;width:7px;height:13px;color:var(--text-muted,#5b6d80);opacity:.75;
  pointer-events:none;
  background:radial-gradient(circle,currentColor 1.1px,transparent 1.5px) 0 0/3.5px 4.33px}

/* Keyboard is up: anything that says so can lift itself clear. */
.mb-kbpad{padding-bottom:calc(var(--kb) + var(--safe-b,0px))}

/* While something is over the page, the page underneath does not scroll.
   overflow:hidden and not position:fixed on purpose — fixed reflows a flex
   body and loses the scroll position, which shows as a jump. */
.mb-locked{overflow:hidden}

/* The button. Defined here, in the lowest layer, so there is exactly one of
   it — ui.js styles nothing that this file already styles. */
.mb-btn{min-height:var(--tap,44px);padding:0 var(--s-4,16px);cursor:pointer;
  border:1px solid var(--border-strong,#2b3a4d);border-radius:var(--radius-md,10px);
  background:var(--surface-2,#131b26);color:var(--text-2,#7f93a8);
  font-family:var(--font-display,system-ui);font-size:var(--f-1,12px);
  font-weight:var(--w-bold,700);letter-spacing:var(--track-cap,.18em)}
.mb-btn.go{background:var(--accent,#7ee8fa);border-color:var(--accent,#7ee8fa);
  color:var(--accent-fg,#04212a);box-shadow:var(--e-1)}
.mb-btn.bad{border-color:var(--danger,#ff6b81);color:var(--danger,#ff6b81)}
.mb-btn.quiet{border-color:transparent;background:none}
.mb-btn:disabled{opacity:.45;cursor:default}
.mb-btn:focus-visible{outline:2px solid var(--focus,#7ee8fa);outline-offset:2px}
/* Hover is a mouse idea. On a touch screen it sticks after a tap and looks
   broken, so it only exists where there is a real pointer. */
@media (hover:hover) and (pointer:fine){
  .mb-btn:hover{color:var(--text-1,#dbe7f0);border-color:var(--text-muted,#5b6d80)}
  .mb-btn.go:hover{background:var(--accent-hover,#7ee8fa)}
  .mb-act:hover{background:var(--surface-3,#1a2430)}
  .mb-x:hover{color:var(--text-1,#dbe7f0)}
}

/* ── the sheet ── */
.mb-veil{position:fixed;inset:0;z-index:8900;background:var(--overlay,rgba(4,7,11,.72));
  opacity:0;transition:opacity var(--dur-med,240ms) var(--ease-out,ease);
  -webkit-backdrop-filter:blur(2px);backdrop-filter:blur(2px)}
.mb-veil.on{opacity:1}
.mb-sheet{position:fixed;left:0;right:0;bottom:0;z-index:8901;
  display:flex;flex-direction:column;max-height:min(92vh,var(--mb-h,92vh));
  /* vh on an iPhone is the screen with Safari's toolbars hidden, so 92vh runs
     under them. svh is the screen as it actually is; older browsers keep the
     line above. Found by TRAIN. */
  max-height:min(92svh,var(--mb-h,92svh));
  margin:0 auto;width:100%;max-width:var(--mb-w,560px);
  background:var(--surface-1,#0e141d);color:var(--text-1,#dbe7f0);
  border-top:1px solid var(--border-strong,#2b3a4d);
  border-radius:var(--radius-sheet,20px) var(--radius-sheet,20px) 0 0;
  box-shadow:var(--e-5,0 20px 40px rgba(0,0,0,.4));
  font-family:var(--font-body,system-ui);font-size:var(--f-2,14px);
  padding-bottom:calc(var(--safe-b,0px) + var(--kb));
  transform:translateY(100%);
  transition:transform var(--dur-sheet,360ms) var(--ease-sheet,cubic-bezier(.32,.72,0,1))}
.mb-sheet.on{transform:translateY(0)}
/* put back where it was (keepPlace), so it does not rise again */
.mb-placing .mb-sheet,.mb-placing .mb-veil{transition:none}
/* On a wide screen the same component becomes a centred card. One dialog,
   two shapes — never two different dialogs to keep in step. */
.mb-sheet.wide{position:fixed;top:50%;bottom:auto;left:50%;right:auto;
  transform:translate(-50%,-46%) scale(.98);opacity:0;
  width:min(var(--mb-w,560px),94vw);border-radius:var(--radius-lg,16px);
  border:1px solid var(--border-strong,#2b3a4d);padding-bottom:0;
  transition:transform var(--dur-med,240ms) var(--ease-out,ease),opacity var(--dur-med,240ms)}
.mb-sheet.wide.on{transform:translate(-50%,-50%) scale(1);opacity:1}
.mb-grab{flex:0 0 auto;padding:10px 0 4px;display:flex;justify-content:center;
  touch-action:none;cursor:grab}
.mb-grab i{width:38px;height:4px;border-radius:var(--radius-full,999px);
  background:var(--border-strong,#2b3a4d);display:block}
.mb-sheet.wide .mb-grab{display:none}
.mb-sheet-head{flex:0 0 auto;display:flex;align-items:center;gap:var(--s-2,8px);
  padding:var(--s-2,8px) var(--s-4,16px) var(--s-3,12px);touch-action:none}
.mb-sheet.wide .mb-sheet-head{padding-top:var(--s-4,16px);touch-action:auto}
.mb-sheet-head h3{margin:0;flex:1;min-width:0;font-family:var(--font-display,system-ui);
  font-size:var(--f-1,12px);font-weight:var(--w-bold,700);letter-spacing:var(--track-cap,.18em);
  color:var(--text-muted,#5b6d80)}
/* Thirty-two pixels of ink and a whole finger of target. Close is the control
   most often missed, because it sits in the corner where a thumb is least
   accurate, and it measured 32x32 -- twelve short of the minimum. Growing the
   circle would make it shout; growing only the reach costs nothing on screen. */
.mb-x{position:relative;flex:0 0 auto;width:32px;height:32px;border:0;border-radius:var(--radius-full,999px);
  background:var(--surface-2,#131b26);color:var(--text-2,#7f93a8);
  font-size:var(--f-2,14px);line-height:1;cursor:pointer}
.mb-x svg{display:block;margin:auto}
.mb-x::after{content:'';position:absolute;left:50%;top:50%;
  width:var(--tap,44px);height:var(--tap,44px);transform:translate(-50%,-50%)}
.mb-sheet-body{padding:0 var(--s-4,16px);line-height:var(--lh-body,1.6);min-height:0;flex:1 1 auto}
.mb-sheet-body>p{margin:0 0 var(--s-3,12px);color:var(--text-2,#7f93a8)}
.mb-sheet-foot{flex:0 0 auto;display:flex;gap:var(--s-2,8px);
  padding:var(--s-3,12px) var(--s-4,16px) var(--s-4,16px)}
.mb-sheet-foot .mb-btn{flex:1}
.mb-sheet.wide .mb-sheet-foot{justify-content:flex-end}
.mb-sheet.wide .mb-sheet-foot .mb-btn{flex:0 0 auto;min-width:104px}

/* ── the action list, used by menus and by pickers ── */
.mb-acts{display:flex;flex-direction:column;gap:var(--s-1,4px)}
.mb-act{display:flex;align-items:center;gap:var(--s-3,12px);width:100%;text-align:left;
  min-height:var(--tap,44px);padding:var(--s-3,12px) var(--s-3,12px);border:0;cursor:pointer;
  border-radius:var(--radius-md,10px);background:var(--surface-2,#131b26);
  color:var(--text-1,#dbe7f0);font:inherit;font-size:var(--f-3,16px)}
.mb-act .ic{flex:0 0 auto;width:22px;text-align:center;color:var(--accent,#7ee8fa)}
.mb-act .t{flex:1;min-width:0}
.mb-act .t small{display:block;color:var(--text-muted,#5b6d80);font-size:var(--f-1,12px);
  line-height:1.45;margin-top:2px}
.mb-act.bad{color:var(--danger,#ff6b81)}
.mb-act.on{color:var(--accent,#7ee8fa)}
.mb-act.on::after{content:'✓';margin-left:auto;flex:0 0 auto}

/* ── swipe actions behind a row ──
   The wrapper holds the corners so the action revealed behind the row is not
   a square poking out from under a rounded one. Give it its own radius if the
   row it wraps has a different one. */
.mb-swipe{position:relative;overflow:hidden;touch-action:pan-y;
  border-radius:var(--radius-md,10px)}
.mb-swipe>.mb-swipe-face{position:relative;z-index:1;background:inherit;
  transition:transform var(--dur-med,240ms) var(--ease-out,ease)}
.mb-swipe>.mb-swipe-back{position:absolute;inset:0;display:flex;align-items:stretch;z-index:0}
.mb-swipe>.mb-swipe-back button{border:0;cursor:pointer;font:inherit;
  font-family:var(--font-display,system-ui);font-size:var(--f-1,12px);
  letter-spacing:var(--track-cap,.18em);color:#fff;padding:0 var(--s-5,24px);min-width:92px}
.mb-swipe>.mb-swipe-back .r{margin-left:auto}

@media (prefers-reduced-motion:reduce){
  .mb-veil,.mb-sheet,.mb-press,.mb-swipe>.mb-swipe-face{transition:none!important}
  .mb-sheet{transform:none}
  [data-press]{scale:none;opacity:.7}
}
/* the same, asked for in Settings (Motion off) */
.mb-still :is(.mb-veil,.mb-sheet,.mb-press,.mb-swipe-face,.mb-toast,.mb-seg i.ind,.mb-sw,.mb-sw i){transition:none!important}
.mb-still [data-press]{scale:none;opacity:.7}
`;
  /* Going from one app's page to another's is a short cross-fade rather than
     a white blink: the browser keeps the old page up until the new one has
     drawn. Same site only, and a browser without it does what it always did. */
  if (cfg.motion !== false) s.textContent += `
@media (prefers-reduced-motion:no-preference){
  @view-transition{navigation:auto}
  ::view-transition{pointer-events:none}
  ::view-transition-old(root){animation-duration:120ms}
  ::view-transition-new(root){animation-duration:200ms}
}
`;
  doc.head.appendChild(s);
}

/* ── the shell ──
   Runs once. Everything here is inert on a desktop browser. */
function chrome() {
  /* viewport-fit=cover is what lets env(safe-area-inset-*) return anything
     other than zero. Doing it here means an app gets safe areas by loading
     this file, without editing its head. */
  let vp = doc.querySelector('meta[name=viewport]');
  if (!vp) { vp = doc.createElement('meta'); vp.name = 'viewport'; doc.head.appendChild(vp); vp.content = 'width=device-width,initial-scale=1'; }
  if (!/viewport-fit/.test(vp.content)) vp.content = vp.content.replace(/\s*$/, '') + ',viewport-fit=cover';
  /* user-scalable=no is an accessibility failure and iOS ignores it anyway.
     Pinch zoom stays; the double-tap delay is handled by touch-action. */
  vp.content = vp.content.replace(/,?\s*user-scalable=no/g, '');

  if (ios && !doc.querySelector('meta[name="apple-mobile-web-app-capable"]')) {
    const m = doc.createElement('meta');
    m.name = 'apple-mobile-web-app-capable'; m.content = 'yes';
    doc.head.appendChild(m);
    const s = doc.createElement('meta');
    s.name = 'apple-mobile-web-app-status-bar-style'; s.content = 'black-translucent';
    doc.head.appendChild(s);
  }

  /* ── the icon on an iPhone's home screen ──
     Tom, 2026-09-15: "what about icons for the Home Screen on iOS". Add to
     Home Screen takes a PNG named by this link and nothing else: no SVG, no
     favicon, and without it iOS uses a screenshot of the page. The pictures
     live in shared/icons, one per app id, drawn from the master set at
     180px on the app's own plate colour (2026-09-15; redraw them the same
     way when a drawing changes). The app is what it declared to the store,
     or its folder before it has, and the home screen carries its own link.
     Only put in where the page has not said otherwise. Nothing here is a
     web app install: that needs a web address, and from a folder the link
     is simply unused. Done once the page has loaded, so the app has
     declared itself by then. */
  const here = (doc.currentScript && doc.currentScript.src) || '';
  const sharedDir = here.replace(/[^\/]*$/, '');
  const homeIcon = () => {
    const folder = (location.pathname.match(/\/([^\/]+)\/[^\/]*$/) || [])[1];
    const declared = g.Rec && g.Rec.appId && g.Rec.appId !== 'app' ? g.Rec.appId : '';
    const appId = declared || (folder && folder !== 'shared' && folder.indexOf('.') < 0 && folder.indexOf('%') < 0 ? folder : 'home');
    if (sharedDir && !doc.querySelector('link[rel="apple-touch-icon"]')) {
      /* in the theme already in force, if the theme got there first; skins.js
         moves it on every theme change after this */
      const S = g.Skins, cur = S && S.current;
      const th = cur && S.factory && S.factory(cur.id) ? cur.id + '/' : '';
      const l = doc.createElement('link');
      l.rel = 'apple-touch-icon';
      l.setAttribute('data-mb-app', appId); l.setAttribute('data-mb-dir', sharedDir);
      /* A new address every load. iOS keeps a home-screen icon by its
         address, so a redrawn picture at the old one never reaches a phone
         that saved it once. sw.js answers icons from the network whatever
         is on the end. */
      l.href = sharedDir + 'icons/' + th + appId + '.png?t=' + Date.now();
      doc.head.appendChild(l);
    }
    if (!doc.querySelector('meta[name="apple-mobile-web-app-title"]')) {
      const t = doc.createElement('meta');
      t.name = 'apple-mobile-web-app-title';
      t.content = (doc.title || appId).replace(/\s*[—–-].*$/, '').trim() || appId;
      doc.head.appendChild(t);
    }
  };
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', homeIcon); else homeIcon();

  root.classList.toggle('mb-ios', ios);
  root.classList.toggle('mb-android', android);
  root.classList.toggle('mb-touch', touch);
  root.classList.toggle('mb-standalone', !!standalone);

  /* iOS only fires :active when the document has a touch listener. One empty
     listener buys every :active rule in every app. */
  doc.addEventListener('touchstart', function () {}, { passive: true });
}

/* ── press state ──────────────────────────────────────────────────────────
   A finger that lands and then moves was starting a scroll, not pressing a
   button. Native lists behave exactly this way and it is very noticeable when
   an interface does not. */
let pressed = null, px = 0, py = 0;
/* Every control answers, since 2026-12-29. Only `.mb-press` did, and on that
   day's count that left all 98 of BLOCK's buttons, 39 of 50 on the home
   screen and 30 of 37 in STATUS dead under a finger. A thing with no button
   tag counts when its app gave it a press of its own (`onclick`) and it is
   no taller than a row, so a whole page listening for clicks never shrinks.
   `data-still` keeps a control out. */
const CONTROL = '.mb-press,button,[role=button],[role=tab],[role=switch],[role=checkbox],summary,a.mb-btn';
function controlAt(n) {
  for (let i = 0; n && n.closest && n !== doc.body && i < 6; i++, n = n.parentElement) {
    if (n.matches(CONTROL)) return n;
    if (n.matches('input,select,textarea,[contenteditable=true]')) return null;
    if (n.onclick && n.offsetHeight <= 120) return n;
  }
  return null;
}
/* Down in the same frame, back up on a curve: the finger must be answered
   now, the letting go may take its time. Runs on the compositor and ends. */
function dropPress() {
  const t = pressed;
  if (!t) return;
  pressed = null;
  const k = t.style.getPropertyValue('--mb-k');
  t.removeAttribute('data-press');
  t.style.removeProperty('--mb-k');
  if (!t.getAttribute('style')) t.removeAttribute('style');
  if (!k || !t.animate || t.matches('.flat,.lift') || reduced() || doc.hidden) return;
  const ms = Math.min(parseFloat(getComputedStyle(root).getPropertyValue('--dur-med')) || 0, 200);
  if (ms) try { t.animate([{ scale: k }, { scale: 1 }], { duration: ms, easing: 'cubic-bezier(.2,0,0,1)' }); } catch (e) {}
}
function wirePress() {
  addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    dropPress();
    const t = controlAt(e.target);
    if (!t || t.disabled || t.closest('[data-still],[aria-disabled=true]')) return;
    /* about 3px in from each side whatever the size: a 44px button gives 7%,
       a row across the page under 1% */
    const k = Math.max(.93, 1 - 6 / Math.max(1, t.offsetWidth));
    if (!t.matches('.flat,.lift')) t.style.setProperty('--mb-k', k.toFixed(3));
    pressed = t; px = e.clientX; py = e.clientY; t.setAttribute('data-press', '');
  }, { passive: true });
  addEventListener('pointerup', dropPress, { passive: true });
  addEventListener('pointercancel', dropPress, { passive: true });
  addEventListener('pointermove', e => {
    if (pressed && Math.abs(e.clientY - py) + Math.abs(e.clientX - px) > 10) dropPress();
  }, { passive: true });
  addEventListener('scroll', dropPress, { passive: true, capture: true });
}

/* ── haptics ──
   Android and desktop Chrome have the Vibration API. iPhone Safari does not,
   and no amount of wishing changes that. Callers should use feedback(), which
   plays a sound cue as well, so the response lands on both platforms.

   A browser refuses to vibrate until the page has been touched at least once,
   and complains in the console every time it refuses. So we wait for the
   first real gesture, exactly as sound.js waits to be allowed to make noise. */
let touched = false;
addEventListener('pointerdown', () => { touched = true; }, { once: true, capture: true });
addEventListener('keydown', () => { touched = true; }, { once: true, capture: true });
const BUZZ = {
  nav: 4,
  tick: 8, untick: 8, select: 6, toggle: 12, open: 6, close: 6,
  success: [10, 40, 18], complete: [12, 40, 12, 40, 24],
  warn: [16, 60, 16], error: [22, 60, 22, 60, 22], heavy: 22,
};
/* which sound cue goes with which moment — the vocabulary is sound.js's */
const CUE = {
  nav: 'blip',
  tick: 'tick', untick: 'untick', select: 'drop', toggle: 'tick', open: 'open',
  close: 'close', success: 'done', complete: 'complete', warn: 'error', error: 'error', heavy: 'drop',
};

/* ── the back stack ───────────────────────────────────────────────────────
   Android's back gesture and iOS's edge swipe both mean "go back one step".
   Without this they mean "leave the app", which is a terrible thing to happen
   because you wanted to close a sheet. Each overlay pushes a history entry
   and pops it when it closes, so the stack always matches what is on screen. */
const traps = [];
let popping = false, ignore = 0;
/* Closing one thing and opening the next in the same tap is the normal case:
   a menu row closes the menu and opens a screen. The close's history.back()
   lands a moment later, so a push made in between is the entry it takes, and
   the next close then steps off the page. TRAIN's Menu, Training Routines,
   LOG ALL went back to the home screen that way (2026-09-25). So a trap made
   while a back is on its way owes its push until that back has landed. */
let owed = [], owedTimer = 0;
function payOwed() {
  clearTimeout(owedTimer); owedTimer = 0;
  const list = owed; owed = [];
  list.forEach(rec => {
    if (traps.indexOf(rec) < 0) return;
    try { history.pushState({ mb: traps.indexOf(rec) + 1 }, ''); rec.pushed = true; } catch (e) {}
  });
}
addEventListener('popstate', () => {
  if (ignore > 0) { ignore--; if (!ignore && owed.length) payOwed(); return; }
  const t = traps.pop();
  if (!t) return;
  popping = true;
  try { t.fn(); } finally { popping = false; }
});

/* ── keyboard ─────────────────────────────────────────────────────────────
   --kb is the number of pixels the keyboard is covering, live. Anything that
   must stay visible adds it to its own bottom padding. 60px of threshold
   keeps a collapsing URL bar from being mistaken for a keyboard. */
function wireKeyboard() {
  const vv = g.visualViewport;
  if (!vv) return;
  let raf = 0, woke = false;
  const inBox = () => { const a = doc.activeElement; return !!a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable); };
  const sync = () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      const kb = Math.max(0, Math.round(innerHeight - vv.height - vv.offsetTop));
      /* no box has the caret, so there is no keyboard, whatever the numbers
         left over from before he minimized the app say */
      const up = kb > 60 && !(woke && !inBox());
      root.style.setProperty('--kb', (up ? kb : 0) + 'px');
      root.classList.toggle('mb-kb', up);
    });
  };
  vv.addEventListener('resize', () => { woke = false; sync(); });
  vv.addEventListener('scroll', sync);
  sync();

  /* ── coming back (2026-12-30) ──
     Minimized with the keyboard up, the box is left (ui.js commitFocused) and
     the keyboard goes while nothing is listening: no resize is told, so the
     screen kept its gap for a keyboard that was not there, and the page could
     stay pushed up under the top of the screen. Measured again on the way
     back, twice, because the window settles a moment after it is shown. */
  const back = () => {
    if (doc.visibilityState === 'hidden') return;
    [0, 350].forEach(ms => setTimeout(() => {
      if (inBox()) { sync(); return; }
      woke = true;
      sync();
      const s = doc.scrollingElement;
      if (s && s.scrollTop && s.scrollHeight - s.clientHeight <= 1) s.scrollTop = 0;
      else if (s && s.scrollTop && getComputedStyle(doc.body).overflowY === 'hidden') s.scrollTop = 0;
    }, ms));
  };
  doc.addEventListener('visibilitychange', back);
  g.addEventListener('pageshow', back);

  /* A field that opens the keyboard should not then be under it. */
  doc.addEventListener('focusin', e => {
    const t = e.target;
    if (!t || !/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
    setTimeout(() => {
      try { t.scrollIntoView({ block: 'center', behavior: reduced() ? 'auto' : 'smooth' }); } catch (x) { }
    }, 260);
  });
}

/* ── fields ───────────────────────────────────────────────────────────────
   type=number is a trap on a phone: it shows spinners, refuses half-typed
   values, and hands back an empty string for anything it dislikes. text plus
   inputmode gives the numeric keypad and keeps the characters. */
const KINDS = {
  text:     { type: 'text', autocapitalize: 'sentences', enterkeyhint: 'done' },
  name:     { type: 'text', autocapitalize: 'words', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'done' },
  number:   { type: 'text', inputmode: 'numeric', pattern: '[0-9]*', autocorrect: 'off', autocapitalize: 'none', enterkeyhint: 'done' },
  decimal:  { type: 'text', inputmode: 'decimal', pattern: '[0-9.]*', autocorrect: 'off', autocapitalize: 'none', enterkeyhint: 'done' },
  money:    { type: 'text', inputmode: 'decimal', pattern: '[0-9.]*', autocorrect: 'off', autocapitalize: 'none', enterkeyhint: 'done' },
  search:   { type: 'search', inputmode: 'search', autocorrect: 'off', autocapitalize: 'none', enterkeyhint: 'search' },
  email:    { type: 'email', inputmode: 'email', autocomplete: 'email', autocorrect: 'off', autocapitalize: 'none', enterkeyhint: 'done' },
  tel:      { type: 'tel', inputmode: 'tel', autocomplete: 'tel', enterkeyhint: 'done' },
  url:      { type: 'url', inputmode: 'url', autocorrect: 'off', autocapitalize: 'none', enterkeyhint: 'go' },
  date:     { type: 'date' },
  time:     { type: 'time' },
  note:     { autocapitalize: 'sentences', enterkeyhint: 'enter' },
};

/* Nested sheets are allowed, so the lock counts rather than toggles. */
let locks = 0;
/* every sheet that is up, bottom first, for the place (keepPlace) */
const SHEETS = [];
function lock() { if (locks++ === 0) root.classList.add('mb-locked'); }
function unlock() { if (--locks <= 0) { locks = 0; root.classList.remove('mb-locked'); } }

/* ── the sheet ─────────────────────────────────────────────────────────── */
function sheet(o) {
  base(); o = o || {};
  const wide = o.wide != null ? o.wide : !sheetish();

  const veil = doc.createElement('div'); veil.className = 'mb-veil';
  const panel = doc.createElement('div'); panel.className = 'mb-sheet' + (wide ? ' wide' : '');
  panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true');
  if (o.width) panel.style.setProperty('--mb-w', o.width + 'px');

  const grab = doc.createElement('div'); grab.className = 'mb-grab';
  grab.appendChild(doc.createElement('i'));
  panel.appendChild(grab);

  const head = doc.createElement('div'); head.className = 'mb-sheet-head';
  const h3 = doc.createElement('h3'); h3.textContent = o.title || '';
  head.appendChild(h3);
  if (o.dismissable !== false) {
    const x = doc.createElement('button');
    x.className = 'mb-x mb-press mb-tap'; x.type = 'button';
    x.setAttribute('aria-label', 'Close');
    /* A character is not an icon: the cross was a font glyph, 37px of ink in
       a 30px button on TRAIN (2026-10-22, the overflow check). */
    x.innerHTML = (g.Icons && g.Icons.svg && g.Icons.svg('close', { size: 16 })) || '✕';
    x.onclick = () => handle.close();
    head.appendChild(x);
  }
  panel.appendChild(head);

  const body = doc.createElement('div'); body.className = 'mb-sheet-body mb-scroll';
  panel.appendChild(body);

  let closed = false, release = null;
  const handle = {
    /* `box` is the name every existing caller uses for the outer element.
       Both names point at the same node — renaming it would break them. */
    body: body, panel: panel, box: panel, veil: veil, wide: wide,
    /* what would open this sheet again, or null (Mobile.placed) */
    place: o.place || PLACING,
    close(v) {
      if (closed) return; closed = true;
      const at = SHEETS.indexOf(handle);
      if (at >= 0) SHEETS.splice(at, 1);
      if (release) release();
      veil.classList.remove('on');
      panel.classList.remove('on');
      const bye = () => { veil.remove(); panel.remove(); };
      reduced() ? bye() : setTimeout(bye, 320);
      doc.removeEventListener('keydown', onKey);
      unlock();
      if (g.Sfx) g.Sfx.play('close');
      if (o.onClose) o.onClose(v);
    },
  };

  if (typeof o.body === 'function') o.body(body, handle);
  else if (o.body != null) body.innerHTML = o.body;

  if (o.actions && o.actions.length) {
    const foot = doc.createElement('div'); foot.className = 'mb-sheet-foot';
    o.actions.forEach(a => {
      const b = doc.createElement('button');
      b.type = 'button';
      b.className = 'mb-btn mb-press mb-tap' + (a.kind ? ' ' + a.kind : '');
      b.textContent = a.label;
      b.onclick = () => {
        Mobile.haptic(a.kind === 'bad' ? 'warn' : 'select');
        const r = a.fn ? a.fn(handle) : undefined;
        if (r !== false) handle.close(a.value);
      };
      foot.appendChild(b);
    });
    panel.appendChild(foot);
  }

  function onKey(e) {
    if (e.key === 'Escape' && o.dismissable !== false) { e.stopPropagation(); handle.close(); }
    if (e.key === 'Enter' && o.enter && !/TEXTAREA/.test(e.target.tagName)) { e.preventDefault(); o.enter(handle); }
  }
  doc.addEventListener('keydown', onKey);

  if (o.dismissable !== false) veil.onclick = () => handle.close();
  /* Dragging on the backdrop must not scroll whatever is behind it. */
  veil.addEventListener('touchmove', e => e.preventDefault(), { passive: false });

  doc.body.appendChild(veil);
  doc.body.appendChild(panel);
  SHEETS.push(handle);
  lock();
  if (o.dismissable !== false) release = Mobile.trap(() => handle.close());
  if (!wide) dragToDismiss(panel, veil, body, () => handle.close());

  /* Force the layout to settle, then flip the class in the same tick. Doing
     this on requestAnimationFrame looks equivalent and is not: a backgrounded
     or throttled tab never runs the frame, and the sheet stays off screen for
     good. Reading offsetHeight is synchronous and always happens. */
  void panel.offsetHeight;
  veil.classList.add('on'); panel.classList.add('on');
  if (g.Sfx) g.Sfx.play('open');
  /* Never steal focus into a field on a phone — that throws the keyboard up
     over the sheet the instant it opens. o.focus asks for it explicitly.
     Asked for, it focuses NOW as well, while the tap that opened the sheet
     is still being handled, which is the only focus iOS answers with a
     keyboard; the later one survives the sheet's rise. */
  if (o.focus) {
    const f = body.querySelector('input,textarea,select');
    if (f) { try { f.focus({ preventScroll: true }); } catch (e) {} }
    setTimeout(() => { const f2 = body.querySelector('input,textarea,select'); if (f2) f2.focus(); }, 380);
  }
  return handle;
}

/* Drag the sheet down to put it away. Starts on the grab handle or the title
   bar, or anywhere in the body once the body is scrolled to its top — which
   is what every native sheet does and what a thumb expects. */
function dragToDismiss(panel, veil, scroller, close) {
  let dragging = false, y0 = 0, dy = 0, vy = 0, lastY = 0, lastT = 0, h = 0;

  const begin = y => {
    dragging = true; y0 = lastY = y; dy = vy = 0;
    h = panel.offsetHeight || 400;
    panel.style.transition = 'none';
  };
  const move = y => {
    const raw = y - y0;
    dy = raw > 0 ? raw : raw / 4;             /* upward gets resistance, not travel */
    const now = performance.now();
    if (now > lastT) { vy = (y - lastY) / (now - lastT); lastT = now; lastY = y; }
    panel.style.transform = 'translateY(' + dy + 'px)';
    veil.style.opacity = String(Math.max(0, 1 - dy / h));
  };
  const end = () => {
    if (!dragging) return;
    dragging = false;
    panel.style.transition = '';
    veil.style.opacity = '';
    /* Either far enough, or fast enough. Flicking a sheet away should work
       even when it has barely moved. */
    if (dy > h * 0.28 || vy > 0.65) { panel.style.transform = ''; close(); }
    else { panel.style.transform = ''; }
  };

  /* pointer events on the handle and the title bar */
  let id = null;
  const onDown = e => {
    if (id !== null) return;
    id = e.pointerId; begin(e.clientY);
    try { panel.setPointerCapture(id); } catch (x) {}
  };
  panel.addEventListener('pointerdown', e => {
    if (!e.target.closest('.mb-grab,.mb-sheet-head')) return;
    if (e.target.closest('button')) return;
    onDown(e);
  });
  panel.addEventListener('pointermove', e => { if (e.pointerId === id && dragging) move(e.clientY); });
  const up = e => { if (e.pointerId === id) { id = null; end(); } };
  panel.addEventListener('pointerup', up);
  panel.addEventListener('pointercancel', up);

  /* touch path for the body, only while it is already at the top */
  let ty = 0, armed = false;
  scroller.addEventListener('touchstart', e => {
    armed = scroller.scrollTop <= 0 && e.touches.length === 1;
    ty = e.touches[0].clientY;
  }, { passive: true });
  scroller.addEventListener('touchmove', e => {
    if (!armed || id !== null) return;
    const y = e.touches[0].clientY;
    if (!dragging) {
      if (y - ty < 8) { if (y - ty < -4) armed = false; return; }
      begin(ty);
    }
    e.preventDefault();                       /* we are driving now, not the scroller */
    move(y);
  }, { passive: false });
  scroller.addEventListener('touchend', () => { armed = false; end(); }, { passive: true });
  scroller.addEventListener('touchcancel', () => { armed = false; end(); }, { passive: true });
}

/* ── swipe a row ───────────────────────────────────────────────────────── */
/* == hold to open a menu ==================================================
   Two gestures start identically and must not be confused:

     a SHORT hold (~500ms) opens a contextual menu — "what can I do with this?"
     a LONG hold (~900ms) picks the thing up to move it — "put this elsewhere"

   They are separated by time on purpose, because separating them by anything
   else means guessing at intent. 500ms is roughly the platform convention for
   a context menu and is comfortably longer than a slow tap.

   A hold that has fired must not also fire the click underneath it, or opening
   the menu about a thing also toggles that thing. That is what the capture
   listener below is for.

   On a desktop the same call wires right-click, because that is what
   right-click has always meant — one call, both surfaces. */
function hold(el, fn, opts) {
  base();
  opts = opts || {};
  const delay = opts.delay || 500;
  let timer = null, sx = 0, sy = 0, fired = false, firedAt = 0, id = null;
  const cancel = () => { clearTimeout(timer); timer = null; id = null; };

  /* opts.dots: a visible ⋯ on the row opening the same menu, so the hold is
     a shortcut and never the only way in (DOCTRINE law 6). `true` puts it
     last in the row; a node puts it just before that node. Tom, 2026-10-06. */
  if (opts.dots) {
    /* a row that is itself a button cannot hold another one */
    const inBtn = el.tagName === 'BUTTON';
    const d = doc.createElement(inBtn ? 'span' : 'button');
    if (inBtn) {
      d.setAttribute('role', 'button'); d.tabIndex = 0;
      d.addEventListener('keydown', e => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault(); e.stopPropagation(); d.click();
      });
    } else d.type = 'button';
    d.className = 'mb-dots mb-tap nohold';
    d.setAttribute('aria-label', opts.dotsLabel || 'More');
    d.title = opts.dotsLabel || 'More';
    d.innerHTML = (g.Icons && g.Icons.svg && g.Icons.svg('menu', { size: 18 })) || '⋯';
    d.addEventListener('click', e => {
      e.preventDefault(); e.stopPropagation();
      const r = d.getBoundingClientRect();
      Mobile.feedback('select');
      fn({ type: 'dots', target: d, currentTarget: el, pointerType: 'dots',
           clientX: r.left, clientY: r.bottom, preventDefault() {}, stopPropagation() {} });
    });
    if (opts.dots.nodeType && opts.dots.parentNode === el) el.insertBefore(d, opts.dots);
    else el.appendChild(d);
  }

  el.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;  /* right-click has its own path */
    if (e.target.closest && e.target.closest('.mb-dots')) return;
    if (opts.skip && e.target.closest(opts.skip)) return;
    id = e.pointerId; sx = e.clientX; sy = e.clientY; fired = false; firedAt = 0;
    timer = setTimeout(() => {
      fired = true; firedAt = Date.now(); timer = null;
      /* The buzz is the only signal that the hold registered. Without it you
         cannot tell a working long-press from a dead one until the menu
         appears, by which point you have already held too long. */
      Mobile.haptic('heavy');
      fn(e);
    }, delay);
  }, { passive: true });

  /* Movement means this was a scroll or a drag, not a hold. */
  el.addEventListener('pointermove', e => {
    if (id === null || e.pointerId !== id) return;
    if (Math.abs(e.clientX - sx) + Math.abs(e.clientY - sy) > 10) cancel();
  }, { passive: true });

  el.addEventListener('pointerup', cancel, { passive: true });
  el.addEventListener('pointercancel', cancel, { passive: true });

  el.addEventListener('click', e => {
    if (!fired) return;
    fired = false;
    e.preventDefault(); e.stopPropagation();
  }, true);

  el.addEventListener('contextmenu', e => {
    if (opts.skip && e.target.closest(opts.skip)) return;
    e.preventDefault();
    /* Android Chrome raises its own contextmenu at the end of a long press,
       at about the same moment the timer above fires, so one hold opened the
       menu twice (a sheet on top of a sheet). A pointer still down, or a hold
       that has already fired, means the timer owns this one; a mouse's
       right-click never reached pointerdown (its button is not 0) and still
       lands here. */
    if (id !== null || (firedAt && Date.now() - firedAt < 700)) return;
    fn(e);
  });

  /* iOS puts its own callout (Copy / Look Up) over a long press on text, and
     nothing else suppresses it. */
  el.style.webkitTouchCallout = 'none';
  return el;
}


function swipe(row, opts) {
  base();
  opts = opts || {};
  const face = doc.createElement('div'); face.className = 'mb-swipe-face';
  while (row.firstChild) face.appendChild(row.firstChild);
  const back = doc.createElement('div'); back.className = 'mb-swipe-back';
  row.classList.add('mb-swipe');
  row.appendChild(back); row.appendChild(face);

  const make = (spec, side) => {
    const b = doc.createElement('button');
    b.type = 'button'; b.className = side; b.textContent = spec.label;
    b.style.background = spec.color || 'var(--danger,#ff6b81)';
    b.onclick = () => { reset(); Mobile.haptic('warn'); spec.fn && spec.fn(); };
    back.appendChild(b);
    return b;
  };
  const right = opts.right ? make(opts.right, 'r') : null;   /* revealed by swiping left */
  const left = opts.left ? make(opts.left, 'l') : null;
  const W = 96;

  /* `from` is where the row stood when the finger landed: 0, or a button's
     width when it is already open. A finger that lands on the button itself
     is a press, never a swipe (2026-12-28): lifting it used to slide the row
     shut before the click arrived, so the click hit the row instead of
     DELETE, always with Reduce Motion on and sometimes without. */
  let x0 = 0, dx = 0, from = 0, on = false, live = false, mine = false;
  const set = v => { face.style.transform = v ? 'translateX(' + v + 'px)' : ''; };
  const reset = () => { on = false; face.style.transition = ''; set(0); };

  row.addEventListener('touchstart', e => {
    mine = e.touches.length === 1 && !back.contains(e.target);
    if (!mine) return;
    from = !on ? 0 : face.style.transform.indexOf('-') > -1 ? -W : W;
    x0 = e.touches[0].clientX; dx = from; live = false;
    face.style.transition = 'none';
  }, { passive: true });
  row.addEventListener('touchmove', e => {
    if (!mine) return;
    const go = e.touches[0].clientX - x0;
    if (!live) { if (Math.abs(go) < 10) return; live = true; }
    dx = from + go;
    if (dx < 0 && !right) dx = dx / 5;
    if (dx > 0 && !left) dx = dx / 5;
    set(Math.max(-W * 1.4, Math.min(W * 1.4, dx)));
  }, { passive: true });
  const settle = () => {
    if (!mine) return;
    mine = false;
    face.style.transition = '';
    /* a tap on an open row puts it away */
    if (!live) dx = 0;
    if (dx < -W * .55 && right) { on = true; set(-W); Mobile.haptic('select'); }
    else if (dx > W * .55 && left) { on = true; set(W); Mobile.haptic('select'); }
    else reset();
    live = false;
  };
  row.addEventListener('touchend', settle, { passive: true });
  /* the browser took the finger for a scroll: still one ending */
  row.addEventListener('touchcancel', settle, { passive: true });

  /* one row open at a time, and a tap anywhere else puts it away. The
     listener lets go of itself once the row has left the page: a list that
     redraws on every tick was leaving one of these behind per row per draw. */
  const away = e => {
    if (!row.isConnected) { doc.removeEventListener('pointerdown', away); return; }
    if (on && !row.contains(e.target)) reset();
  };
  doc.addEventListener('pointerdown', away, { passive: true });
  return { reset: reset, face: face };
}

/* ── drag: one gesture, one named step, always one ending ─────────────────
   2026-11-16, after a sweep of the suite's drags. COACH's slot drag had
   learned to listen on the window and to hear a cancelled pointer; BLOCK,
   the home screen and FORGE had not, so a touch the browser took back, an
   Alt+Tab mid-drag or a redraw under the finger left a block lifted out of
   its lane, a ghost on the page, and the board refusing to redraw because
   it still thought something was being carried.

   Mobile.drag(ev, opts) is called from a pointerdown. It owns the gesture:
     opts.start(e, d)   the pointer moved past opts.slop (5px): a real drag
     opts.move(e, d)    every move after that
     opts.drop(e, d)    released while dragging
     opts.tap(e, d)     released without ever moving past the slop
     opts.cancel(e, d)  anything else: the browser cancelled the pointer, the
                        window lost focus or went hidden, Escape, a release
                        never heard (a move with no button down), a new drag,
                        a callback that threw, or Mobile.drag.cancel(). Put
                        back whatever start() lifted out. d.why says which.
   Exactly one of drop, tap or cancel runs, once, and every listener goes
   with it. d.state is the one word: pressed, dragging, then dropped, tapped
   or cancelled. Mobile.dragging() is the live drag's state or '', so a board
   asks one question before redrawing. Mobile.drag.log holds the last 20
   endings, for whoever is reading what happened. */
const DRAG_LOG = [];
let liveDrag = null;
function drag(ev, opts) {
  opts = opts || {};
  if (liveDrag) liveDrag.cancel('replaced');
  const slop = opts.slop == null ? 5 : opts.slop;
  const d = {
    state: 'pressed', why: '', id: ev.pointerId, type: ev.pointerType || 'mouse',
    x0: ev.clientX, y0: ev.clientY, x: ev.clientX, y: ev.clientY, at: Date.now(),
    cancel: why => end('cancelled', null, why || 'asked'),
  };
  const call = (fn, e) => {
    if (!fn) return true;
    try { fn(e, d); return true; } catch (er) {
      try { console.error('Mobile.drag', er); } catch (e2) {}
      return false;
    }
  };
  const mine = e => e.pointerId == null || d.id == null || e.pointerId === d.id;
  function onMove(e) {
    if (!mine(e)) return;
    /* a mouse with no button down means the release happened where we could
       not hear it; touch and pen report 0 on hover only, never mid-contact */
    if (d.type === 'mouse' && e.buttons === 0) return end('cancelled', e, 'lost');
    d.x = e.clientX; d.y = e.clientY;
    if (d.state === 'pressed') {
      if (Math.abs(d.x - d.x0) < slop && Math.abs(d.y - d.y0) < slop) return;
      d.state = 'dragging';
      if (!call(opts.start, e)) return end('cancelled', e, 'error');
      if (d.state !== 'dragging') return;
    }
    if (!call(opts.move, e)) end('cancelled', e, 'error');
  }
  function onUp(e) {
    if (!mine(e)) return;
    if (d.state === 'dragging') end('dropped', e, 'up');
    else end('tapped', e, 'up');
  }
  const onCancel = e => { if (mine(e)) end('cancelled', e, 'pointercancel'); };
  const onBlur = () => end('cancelled', null, 'blur');
  const onHidden = () => { if (doc.hidden) end('cancelled', null, 'hidden'); };
  const onKey = e => { if (e.key === 'Escape') { e.preventDefault(); end('cancelled', null, 'escape'); } };
  function end(state, e, why) {
    if (d.state !== 'pressed' && d.state !== 'dragging') return;
    const was = d.state;
    d.state = state; d.why = why;
    g.removeEventListener('pointermove', onMove);
    g.removeEventListener('pointerup', onUp);
    g.removeEventListener('pointercancel', onCancel);
    g.removeEventListener('blur', onBlur);
    doc.removeEventListener('visibilitychange', onHidden);
    g.removeEventListener('keydown', onKey, true);
    if (liveDrag === d) liveDrag = null;
    DRAG_LOG.push({ at: Date.now(), state: state, why: why, was: was, ms: Date.now() - d.at });
    if (DRAG_LOG.length > 20) DRAG_LOG.shift();
    if (state === 'dropped') { if (!call(opts.drop, e)) call(opts.cancel, e); }
    else if (state === 'tapped') call(opts.tap, e);
    else call(opts.cancel, e);
  }
  g.addEventListener('pointermove', onMove);
  g.addEventListener('pointerup', onUp);
  g.addEventListener('pointercancel', onCancel);
  g.addEventListener('blur', onBlur);
  doc.addEventListener('visibilitychange', onHidden);
  g.addEventListener('keydown', onKey, true);
  liveDrag = d;
  return d;
}
drag.log = DRAG_LOG;
drag.cancel = why => { if (liveDrag) liveDrag.cancel(why); };

/* ── the API ───────────────────────────────────────────────────────────── */
const Mobile = {
  ios: ios, android: android, touch: touch, standalone: !!standalone,
  compact: compact, sheetish: sheetish, reduced: reduced,
  KINDS: KINDS,

  get haptics() { return cfg.haptics !== false; },
  setHaptics(on) { cfg.haptics = !!on; save(); return Mobile; },
  /** Settings, Motion. Off is off for the whole suite on this device; a
      phone set to reduce motion is off whatever this says. */
  get motion() { return cfg.motion !== false; },
  setMotion(on) { cfg.motion = !!on; save(); root.classList.toggle('mb-still', !on); return Mobile; },

  /** vibrate, where the platform has it. Returns whether anything happened. */
  haptic(kind) {
    if (cfg.haptics === false || !touched) return false;
    const p = BUZZ[kind] || BUZZ.tick;
    try { return navigator.vibrate ? navigator.vibrate(p) !== false : false; } catch (e) { return false; }
  },

  /** the one every component calls: buzz where there is a motor, sound
      everywhere, so an iPhone and a Pixel both answer the tap. */
  feedback(kind, opts) {
    Mobile.haptic(kind);
    if (g.Sfx && CUE[kind]) g.Sfx.play(CUE[kind], opts);
    if (g.Motion && (kind === 'tick' || kind === 'success' || kind === 'complete')) g.Motion.pop();
    return Mobile;
  },

  /** the system back gesture closes this, instead of leaving the app.
      Returns a release function to call when you close it yourself. */
  trap(fn) {
    const rec = { fn: fn, pushed: false };
    traps.push(rec);
    if (ignore > 0) {
      owed.push(rec);
      /* a back that never lands would leave this with no entry at all */
      if (!owedTimer) owedTimer = setTimeout(() => { ignore = 0; payOwed(); }, 1000);
    } else {
      try { history.pushState({ mb: traps.length }, ''); rec.pushed = true; } catch (e) {}
    }
    return function release() {
      const i = traps.indexOf(rec);
      if (i < 0) return;
      const wasTop = i === traps.length - 1;
      traps.splice(i, 1);
      /* closed before its push was paid: there is no entry to unwind */
      if (!rec.pushed) { owed = owed.filter(r => r !== rec); return; }
      /* Only unwind history for the entry actually on top, and only when the
         close did not already come from a popstate. */
      if (wasTop && !popping) { ignore++; try { history.back(); } catch (e) {} }
    };
  },

  sheet: sheet,
  swipe: swipe,
  /** hold to open a contextual menu; right-click does the same with a mouse.
      opts.delay raises the threshold — use ~900 for pick-up-to-move, so the
      two gestures stay tellable apart. opts.skip is a selector for children
      that should keep their own behaviour. */
  hold: hold,
  /** carry something with a pointer; see "drag" above for the callbacks.
      Always ends in exactly one of drop, tap or cancel. */
  drag: drag,
  /** the live drag's step ('pressed' or 'dragging'), or '' when none */
  dragging() { return liveDrag ? liveDrag.state : ''; },

  /** the contextual menu, as a sheet on a phone.
      items: [{label, note, icon, kind:'bad', on:true, fn}] or '-' */
  actions(title, items, opts) {
    opts = opts || {};
    return sheet({
      title: title, width: opts.width || 460, dismissable: true,
      body: (b, h) => {
        const list = doc.createElement('div'); list.className = 'mb-acts';
        (items || []).forEach(it => {
          if (it === '-') { const hr = doc.createElement('hr'); hr.style.cssText = 'border:0;border-top:1px solid var(--border);margin:6px 2px'; return list.appendChild(hr); }
          const b2 = doc.createElement('button');
          b2.type = 'button';
          b2.className = 'mb-act mb-press flat' + (it.kind ? ' ' + it.kind : '') + (it.on ? ' on' : '');
          b2.innerHTML = (it.icon ? '<span class="ic">' + it.icon + '</span>' : '') +
            '<span class="t">' + String(it.label).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])) +
            (it.note ? '<small>' + String(it.note).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])) + '</small>' : '') + '</span>';
          /* The item runs INSIDE the tap, never on a timer. iOS raises the
             keyboard only for a focus() made while the tap is still being
             handled, so an item that opens a typing box (Count, Change
             amount, Rename) showed a caret and no keyboard while this waited
             60ms (2026-09-30). Opening a sheet as this one closes is safe:
             Mobile.trap holds the new entry until this close's back lands. */
          b2.onclick = () => { Mobile.feedback('select'); h.close(); if (it.fn) it.fn(); };
          list.appendChild(b2);
        });
        b.appendChild(list);
      },
      actions: opts.cancel === false ? null : [{ label: opts.cancelLabel || 'CANCEL' }],
    });
  },

  /** the right keyboard and the right return key for one field */
  field(input, kind, opts) {
    const k = KINDS[kind] || KINDS.text;
    Object.keys(k).forEach(a => {
      if (a === 'type' && input.tagName === 'TEXTAREA') return;
      input.setAttribute(a, k[a]);
    });
    if (opts && opts.enter) input.setAttribute('enterkeyhint', opts.enter);
    if (opts && opts.placeholder) input.placeholder = opts.placeholder;
    if (opts && opts.autocomplete) input.setAttribute('autocomplete', opts.autocomplete);
    return input;
  },

  /** Next moves down the fields, Done on the last one closes the keyboard.
      Without this, Enter reloads a form or does nothing, which is the most
      website-like thing a phone app can do. */
  form(container, onDone) {
    const fields = [].slice.call(container.querySelectorAll('input:not([type=hidden]),textarea,select'))
      .filter(f => !f.disabled && f.type !== 'button');
    fields.forEach((f, i) => {
      const last = i === fields.length - 1;
      if (f.tagName !== 'TEXTAREA' && !f.getAttribute('enterkeyhint')) {
        f.setAttribute('enterkeyhint', last ? 'done' : 'next');
      }
      f.addEventListener('keydown', e => {
        if (e.key !== 'Enter' || f.tagName === 'TEXTAREA') return;
        e.preventDefault();
        if (last) { f.blur(); onDone && onDone(); }
        else fields[i + 1].focus();
      });
    });
    return fields;
  },

  /** make anything feel pressable: press state, hit area, feedback, action */
  /* ── a redraw keeps every scroll place ──
     Tom, 2026-12-19: "Forge is changing my scroll location when I click
     things, this should never happen anywhere." An app that redraws from
     Rec empties a box and fills it again, and the box that scrolled comes
     back at the top. `Mobile.keepScroll(root, key, fn)` notes every
     scrolled box under `root`, `root` itself and the boxes around it, runs the
     draw, and puts each back by a name that survives the redraw: its id, or
     its nearest [data-key]/[data-day]/[data-tab] holder and its class, and
     its place among boxes of that name. `key` names what is on screen (the
     tab, the program): when it changes, nothing is put back, as on a new
     page. */
  keepScroll(root, key, fn) {
    if (!root) return fn();
    var marks = Mobile._scrollMarks || (Mobile._scrollMarks = new WeakMap());
    var last = marks.get(root), same = last === key;
    function names(list) {
      var count = {}, out = [];
      list.forEach(function (el) {
        var n;
        if (el === document.scrollingElement) n = 'page';
        else if (el.id) n = '#' + el.id;
        else {
          var h = el.closest('[data-key],[data-day],[data-tab]');
          n = (h && h !== el ? (h.dataset.key || h.dataset.day || h.dataset.tab) + '>' : '') + el.tagName + '.' + String(el.className || '').split(' ')[0];
        }
        count[n] = (count[n] || 0) + 1;
        out.push(n + '#' + count[n]);
      });
      return out;
    }
    function scrollers() {
      var up = [];
      for (var p = root.parentElement; p; p = p.parentElement) up.push(p);
      var l = [document.scrollingElement].concat(up, [root], Array.prototype.slice.call(root.querySelectorAll('*')));
      var had = new Set();
      return l.filter(function (el) { return el && !had.has(el) && had.add(el) && (el.scrollTop || el.scrollLeft || el.scrollHeight > el.clientHeight); });
    }
    var was = {};
    if (same) {
      var a = scrollers(), an = names(a);
      a.forEach(function (el, i) { if (el.scrollTop || el.scrollLeft) was[an[i]] = [el.scrollTop, el.scrollLeft]; });
    }
    var r = fn();
    marks.set(root, key);
    if (same) {
      var b = scrollers(), bn = names(b);
      b.forEach(function (el, i) {
        var w = was[bn[i]];
        if (!w) return;
        if (el.scrollTop !== w[0]) el.scrollTop = w[0];
        if (el.scrollLeft !== w[1]) el.scrollLeft = w[1];
      });
    }
    return r;
  },
  /* ── where he was, on this device (2026-12-29) ──
     Tom: "minimize for a few minutes and we're already losing place". An
     iPhone drops a minimized page from memory, so coming back is a new open
     and anything held only in memory is gone. An app hands its place here as
     it goes to the back and asks for it as it opens. This device's alone: it
     is no record, so it is never a row and never synced.
     `placeGet` answers null once the place is older than `maxAge`. */
  /* A phone's localStorage can be full, and a full one refused the place and
     said nothing. So it asks the store to let go of a little (Rec.spare), and
     failing that keeps it in the tab's own storage, which outlives a page the
     phone dropped. The newer of the two is the one read. */
  placeSet(id, v) {
    var k = 'mb.place.' + id;
    if (v == null) {
      [0, 1].forEach(function (i) { try { (i ? sessionStorage : localStorage).removeItem(k); } catch (e) {} });
      return;
    }
    var j = JSON.stringify({ at: Date.now(), v: v });
    try { localStorage.setItem(k, j); return; } catch (e) {}
    try { if (g.Rec && Rec.spare && Rec.spare(j.length * 4 + 4000)) { localStorage.setItem(k, j); return; } } catch (e) {}
    try { sessionStorage.setItem(k, j); } catch (e) {}
  },
  placeGet(id, maxAge) {
    var p = null;
    [0, 1].forEach(function (i) {
      try {
        var q = JSON.parse((i ? sessionStorage : localStorage).getItem('mb.place.' + id) || 'null');
        if (q && (!p || q.at > p.at)) p = q;
      } catch (e) {}
    });
    var age = p ? Date.now() - p.at : -1;
    return p && p.v && age >= 0 && age <= (maxAge || Mobile.PLACE_MS) ? p.v : null;
  },
  PLACE_MS: 2 * 3600000,
  keepPlace: keepPlace,
  placed: placed,
  placing: () => PLACING,
  pressable(el, fn, kind) {
    el.classList.add('mb-press', 'mb-tap');
    if (fn) el.addEventListener('click', e => { Mobile.feedback(kind || 'select'); fn(e); });
    return el;
  },
};

/* ══════════════ KEEPING HIS PLACE (2026-12-30) ══════════════
   Tom: "minimize for a few minutes and we're already losing place and getting
   wonky when we reopen". An iPhone throws a minimized page away, so coming
   back is a fresh open. TRAIN and COACH kept their place since 2026-12-29;
   this is one part every phone app uses.

     const PLACE = Mobile.keepPlace({
       id: APP.id,
       get: () => ({ tab: TAB }),         what is on screen, plain JSON
       put: s => { TAB = s.tab; },        put back BEFORE the first draw; also
                                          handed how old it is, and false drops it
       sheets: { note: { fn: a => noteSheet(a), chips: 1 } },
     });
     noteSheet = Mobile.placed('note', noteSheet);
     Rec.ready(() => { draw(); PLACE.settle(); });

   `put` runs at once, so the first paint is already the right screen and the
   open is no slower. `settle`, once the rows are in, puts back the scroll,
   the open sheet and what was typed. Kept two hours, the same day, on this
   device only, and only in the page he opened, never in a frame. `off` turns
   it off (a widget window); `skip` starts fresh and still keeps the place from
   here on, for an address that asked for a screen of its own.

   A SHEET comes back when `Mobile.placed` wrapped what opens it: the name and
   the arguments are remembered, so they must be plain JSON (a sheet handed a
   callback is left alone). `fresh(args)` may swap old rows for today's, or
   answer null to leave it shut. Boxes he typed in are filled again, all boxes
   when `all` says so (a new thing, with nothing underneath to overwrite), and
   with `chips` the lit chip of each row is pressed. Only give `chips` to a
   sheet whose chips choose: one that saves on a press would save.

   A box on the page itself keeps its half-typed words with `data-draft="name"`.
   Only a box that is empty when nothing is being written. */
let PLACING = null;
function placed(name, fn) {
  return function () {
    const a = [].slice.call(arguments), was = PLACING;
    let ok = true;
    a.forEach(x => { if (typeof x === 'function' || (x && x.nodeType)) ok = false; });
    PLACING = ok ? { n: name, a: a } : null;
    try { return fn.apply(this, a); } finally { PLACING = was; }
  };
}
const BOXES = 'input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=range]):not([type=button]),textarea,select';
const ROWS = '.seg,.chips,.mb-seg,.mb-chips';
const typedIn = new WeakSet();
['input', 'change'].forEach(k => doc.addEventListener(k, e => { if (e.target && e.target.nodeType === 1) typedIn.add(e.target); }, true));
const litOf = row => [].slice.call(row.querySelectorAll('button')).findIndex(b => b.classList.contains('on'));
function say(el, v) {
  if (el.value === v) return;
  el.value = v;
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
}
function sheetNote(h, how) {
  const all = how.all && (how.all === true || how.all === 1 || how.all.apply(null, h.place.a));
  return {
    n: h.place.n, a: h.place.a, y: h.body.scrollTop,
    f: [].map.call(h.panel.querySelectorAll(BOXES), el => all || typedIn.has(el) ? el.value : null),
    c: how.chips ? [].map.call(h.panel.querySelectorAll(ROWS), litOf) : null,
  };
}
function sheetFill(h, s) {
  (s.c || []).forEach((lit, i) => {
    const row = h.panel.querySelectorAll(ROWS)[i];     /* asked for each time: a press may redraw the rest */
    if (!row || lit < 0 || litOf(row) === lit) return;
    const b = row.querySelectorAll('button')[lit];
    if (b) b.click();
  });
  (s.f || []).forEach((v, i) => {
    if (v == null) return;
    const el = h.panel.querySelectorAll(BOXES)[i];
    if (el) say(el, v);
  });
  h.body.scrollTop = s.y || 0;
}
function keepPlace(o) {
  const none = { settle() {}, save() {}, back: null };
  let top = false;
  try { top = g.top === g; } catch (e) {}
  if ((!top && !o.frame) || o.off) return none;
  const today = () => g.Day && Day.today ? Day.today() : new Date().toDateString();
  const boxes = () => [].concat(o.scroll == null ? 'main' : o.scroll);
  const now = () => { try { return JSON.parse(JSON.stringify(o.get ? o.get() : {})); } catch (e) { return {}; } };
  const sheets = o.sheets || {};
  let p = o.skip ? null : Mobile.placeGet(o.id, o.maxAge), live = false, touched = false, was = '';
  if (p && p.today !== today()) p = null;
  if (p && o.put) { try { if (o.put(p.s || {}, Date.now() - p.t, p) === false) p = null; } catch (e) { console.warn('[place]', e); p = null; } }

  function save() {
    if (!live) return;                    /* a page still opening has no place yet */
    const v = { today: today(), t: Date.now(), s: now(), y: {}, d: {}, h: null };
    boxes().forEach(q => { const el = doc.querySelector(q); if (el && el.scrollTop) v.y[q] = el.scrollTop; });
    doc.querySelectorAll('[data-draft]').forEach(el => { if (el.value && el.value.trim()) v.d[el.dataset.draft] = el.value; });
    for (let i = SHEETS.length - 1; i >= 0 && !v.h; i--) {
      const h = SHEETS[i], how = h.place && sheets[h.place.n];
      if (how) v.h = sheetNote(h, how);
    }
    Mobile.placeSet(o.id, v);
  }
  doc.addEventListener('visibilitychange', () => { if (doc.visibilityState === 'hidden') save(); });
  g.addEventListener('pagehide', save);
  ['pointerdown', 'wheel', 'keydown', 'touchstart'].forEach(k =>
    g.addEventListener(k, () => { touched = true; }, { capture: true, passive: true }));

  const drafts = () => {
    if (!p || !p.d) return;
    for (const n in p.d) {
      const el = doc.querySelector('[data-draft="' + n + '"]');
      if (el && !el.value) say(el, p.d[n]);
      if (el) delete p.d[n];
    }
  };
  /* The page can be too short to scroll that far until the last rows land, and
     a draw can put it back at the top: tried for three seconds after the store
     is in, and never once he has touched the page or gone somewhere else. */
  function scrollTo(ends) {
    if (!p || touched || JSON.stringify(now()) !== was) return;
    let far = false;
    boxes().forEach(q => {
      const el = doc.querySelector(q), y = p.y && p.y[q];
      if (!el || !y) return;
      if (Math.abs(el.scrollTop - y) > 1) el.scrollTop = y;
      if (Math.abs(el.scrollTop - y) > 1) far = true;
    });
    const t = ends ? ends - Date.now() : 1;
    if (t > 0 && (far || !live || t > 2400)) setTimeout(() => scrollTo(ends || (live ? Date.now() + 3000 : 0)), 100);
  }
  if (p) setTimeout(() => { was = JSON.stringify(now()); drafts(); scrollTo(0); }, 0);

  function settle() {
    if (live) return;
    live = true;
    if (!p) return;
    if (!was) was = JSON.stringify(now());
    drafts();
    const s = p.h, how = s && sheets[s.n];
    if (!how || SHEETS.length) return;
    try {
      const a = how.fresh ? how.fresh(s.a.slice()) : s.a;
      if (!a) return;
      root.classList.add('mb-placing');   /* it was already up: no rise */
      placed(s.n, how.fn).apply(null, a);
      const h = SHEETS[SHEETS.length - 1];
      if (h && h.place && h.place.n === s.n) sheetFill(h, s);
    } catch (e) { console.warn('[place]', e); }
    setTimeout(() => root.classList.remove('mb-placing'), 60);
  }
  setTimeout(settle, 6000);               /* a store that never answers */
  return { settle: settle, save: save, back: p && p.s };
}
/* Something here would be lost to a reload he did not ask for. */
function midThing() {
  if (SHEETS.length) return true;
  const a = doc.activeElement;
  if (a && /^(INPUT|TEXTAREA)$/.test(a.tagName) && a.value) return true;
  return [].some.call(doc.querySelectorAll('[data-draft]'), el => el.value && el.value.trim());
}

/* ── the offline cache ──
   Opened from a folder the suite never needed a connection. Opened from an
   address it needed one every time, just to fetch the page, and with no
   signal the browser drew a blank page. Seen on two phones on 2026-09-16.

   sw.js at the top of the suite is the cache itself and carries the long
   version of why it can never go stale. This is only the line that turns it
   on. It lives here because every app already loads this file, so no app had
   to be edited and a new app gets it for nothing.

   Three things it refuses to do:
     · From a folder, nothing. A cache like this only runs on a real address,
       which is exactly the case that does not need one.
     · Inside a frame, nothing. _review.html drives every app in frames, and a
       thing that watches must not also change what it is watching.
     · With ?nosw=1 on the address, it takes itself off again. That is the
       message to send if this ever misbehaves on a phone nobody here holds. */
function offline() {
  var nav = g.navigator;
  var ok = nav && 'serviceWorker' in nav &&
    (g.location.protocol === 'https:' || g.location.hostname === 'localhost');
  if (/[?&]nosw=1/.test(g.location.search)) {
    if (ok) nav.serviceWorker.getRegistrations()
      .then(function (rs) { rs.forEach(function (r) { r.unregister(); }); })
      .catch(function () {});
    return;
  }
  if (!ok) return;
  /* ── an app opened inside the home screen ──
     2026-12-19. Tom opened the Main Menu and FORGE was 1.0.7 three days
     after 1.0.8 went out. Every app on the home screen is a FRAME, made when
     he first opens it, and the catch-up below asked only from the top page,
     1 second after the home screen loaded, before any app was opened. So an
     app frame took the kept copy, sw.js refreshed it for later, and nothing
     ever asked again. Now an app frame asks for itself, and reopens only
     itself. Only under the suite's own home screen: _review.html frames
     every app too, and a thing that watches must not change what it is
     watching. */
  if (g.top !== g) {
    var under = false;
    try { under = !!g.top.Mobile && !/\/_[^\/]*$/.test(g.top.location.pathname); } catch (e) {}
    var src = document.currentScript && document.currentScript.src;
    if (under && src && nav.serviceWorker.controller) catchUp(nav, src.replace(/shared\/mobile\.js.*$/, ''));
    return;
  }

  /* ?fresh=1 is what the home screen's LINKS widget puts on every address
     it hands out: it tells sw.js to fetch this open from the network rather
     than the phone's copy. It has done its job by the time this runs, so it
     comes off the address bar, and Add to Home Screen saves the plain
     address that opens at once. */
  if (/[?&]fresh=/.test(g.location.search)) {
    try {
      var u = new URL(g.location.href);
      u.searchParams.delete('fresh');
      g.history.replaceState(g.history.state, '', u.pathname + u.search + u.hash);
    } catch (e) {}
  }

  /* Where sw.js is, worked out from where THIS file is, so it is right at the
     root of the suite whatever folder the suite itself sits in and whichever
     app is asking. A guessed '/sw.js' would be wrong on GitHub Pages, where
     everything hangs off a repo name. */
  var me = document.currentScript && document.currentScript.src;
  if (!me) {
    var tags = document.getElementsByTagName('script');
    for (var i = 0; i < tags.length; i++) {
      if (/\/shared\/mobile\.js(\?|$)/.test(tags[i].src)) { me = tags[i].src; break; }
    }
  }
  if (!me) return;
  var root = me.replace(/shared\/mobile\.js.*$/, '');

  /* Said once per phone, on the open that first saves it. */
  var first = !nav.serviceWorker.controller;
  nav.serviceWorker.addEventListener('controllerchange', function () {
    if (!first) return;
    first = false;
    if (g.UI && g.UI.toast) g.UI.toast('saved on this phone. it opens now with no signal');
  });
  nav.serviceWorker.register(root + 'sw.js', { scope: root, updateViaCache: 'none' })
    .then(function (reg) { try { reg.update(); } catch (e) {} })
    .catch(function () {});
  catchUp(nav, root);
  wireReload(nav);
}

/* ── Ctrl+R and F5: one press, the newest copy ──
   Added 2026-11-16. Tom: "why can't we just press Control R to update". A
   plain reload is just another open to sw.js, which hands back the kept copy
   and fetches the new one for next time, so the first press showed the old
   code and the second the new. The key now reopens the TOP page with
   ?fresh=1, network first for every file for 20 seconds, frames included.
   It works inside STATUS.exe and Main Menu.exe too: a WebView2 with its own
   reload key switched off still hands the key to the page. Ctrl+Shift+R and
   Ctrl+F5 are left to the browser, which skips sw.js on those already. */
function wireReload(nav) {
  if (/\/_[^\/]*$/.test(g.location.pathname)) return;
  g.addEventListener('keydown', function (e) {
    var k = e.key;
    var key = (k === 'F5' && !e.ctrlKey && !e.shiftKey && !e.altKey) ||
      ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && (k === 'r' || k === 'R'));
    if (!key || !nav.serviceWorker.controller) return;
    e.preventDefault();
    var top = g;
    try { if (g.top !== g && g.top.location.href) top = g.top; } catch (x) {}
    var u = new URL(top.location.href);
    u.searchParams.set('fresh', '1');
    top.location.replace(u.href);
  }, true);
}

/* ── catching up: a page running older code than the hosted copy ──
   Added 2026-10-18. Tom's iPhone TRAIN ran 1.0.61 for three days while
   1.0.68 was live, and he hit a Copy Past Session fixed on the 15th. The
   phone's-copy-first rule promised one open late, and an iPhone home-screen
   app is mostly not opened at all: it is RESUMED, the same page from memory,
   and a resume fetches nothing.

   So the top page asks sw.js (`check`) once it has loaded, and again when it
   comes back after FRESH_GAP away: am I running old code? It names every
   file it loaded and when; sw.js answers with the ones whose kept copy has
   changed since, and the version on the network's copy of this page. If
   either says old, and he has not touched the page since it opened or came
   back, it reloads, onto the copies sw.js has just kept, and says "Updated to
   1.0.68".
   If he has touched it, nothing happens under his thumb: the newer copy is
   already kept, so the next open has it, and the next long resume asks again.

   The open stays as quick as it was: the first paint is still the phone's
   copy, and the reopen happens only on the first open after a push, before
   he has done anything. At most once a minute, so a server handing out two
   copies at once cannot loop it. Never on a page whose name starts with _,
   the review and smoke pages, which must not reload under their own run. */
var FRESH_GAP = 15 * 60000;
function versionNewer(a, b) {
  if (!a || !b) return false;
  var x = String(a).split('.').map(Number), y = String(b).split('.').map(Number);
  for (var i = 0; i < Math.max(x.length, y.length); i++) {
    var p = x[i] || 0, q = y[i] || 0;
    if (p !== q) return p > q;
  }
  return false;
}
function catchUp(nav, root) {
  if (/\/_[^\/]*$/.test(g.location.pathname)) return;
  var meta = document.querySelector('meta[name="mb-version"]');
  var mine = meta ? ((/^\s*([\d.]+)/.exec(meta.content || '') || [])[1] || '') : '';
  var touched = false, hiddenAt = 0, timer = null;
  function touch() { touched = true; }
  ['pointerdown', 'keydown'].forEach(function (k) { g.addEventListener(k, touch, { capture: true, passive: true }); });

  /* every file this page and its frames loaded, with when it was asked for */
  function loaded() {
    var out = [], seen = {};
    function add(u, t) {
      try { u = new URL(u, g.location.href); } catch (e) { return; }
      u.hash = ''; u.searchParams.delete('fresh'); u.searchParams.delete('t');
      u = u.href;
      if (seen[u] || u.indexOf(root) !== 0) return;
      seen[u] = 1; out.push({ u: u, t: Math.floor(t) });
    }
    (function from(w) {
      try {
        var P = w.performance, o = P.timeOrigin || (P.timing && P.timing.navigationStart) || Date.now();
        add(w.location.href, o);
        (P.getEntriesByType ? P.getEntriesByType('resource') : []).forEach(function (e) { add(e.name, o + e.startTime); });
        for (var i = 0; i < w.frames.length; i++) from(w.frames[i]);
      } catch (e) {}
    })(g);
    return out;
  }

  function check(refetch, why) {
    var sw = nav.serviceWorker.controller;
    if (!sw || typeof MessageChannel === 'undefined') return;
    var asked = Date.now(), ch = new MessageChannel();
    ch.port1.onmessage = function (e) {
      var d = e.data || {};
      var old = !!(d.ok && ((d.stale && d.stale.length) || versionNewer(d.v, mine)));
      Mobile.catchUp = { why: why, at: asked, old: old, v: d.v || '', mine: mine, stale: d.stale || [], touched: touched, took: Date.now() - asked };
      if (!old || touched || Date.now() - asked > 8000) return;
      /* a sheet up or a line half typed: the newer copy waits for the next open */
      if (midThing()) { Mobile.catchUp.held = 'in the middle of something'; return; }
      var last = 0;
      /* per page: the home screen and its app frames share one tab's store */
      var AT = 'mb.autoAt' + (g.top !== g ? ':' + g.location.pathname : '');
      try { last = +g.sessionStorage.getItem(AT) || 0; } catch (e) {}
      if (Date.now() - last < 60000) { Mobile.catchUp.held = 'once a minute'; return; }
      try {
        g.sessionStorage.setItem(AT, String(Date.now()));
        g.sessionStorage.setItem('mb.updated', 'auto');
        g.sessionStorage.setItem('mb.catchUp', JSON.stringify(Mobile.catchUp));
      } catch (e) {}
      Mobile.catchUp.reopened = true;
      try { if (g.UI && g.UI.commitFocused) g.UI.commitFocused(); } catch (e) {}
      /* An ordinary reload: sw.js has just kept every newer file, so the new
         code opens from the phone. Until 2026-12-30 this went out with
         ?fresh=1 and fetched all of it a second time, a slow open after
         every push. */
      g.location.reload();
    };
    try { sw.postMessage({ mb: 'check', page: g.location.href, files: loaded(), fetch: !!refetch }, [ch.port2]); } catch (e) {}
  }

  function soon() {
    clearTimeout(timer);
    timer = setTimeout(function () { check(false, 'open'); }, 1000);
  }
  if (document.readyState === 'complete') soon(); else g.addEventListener('load', soon);

  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') { hiddenAt = Date.now(); return; }
    var away = hiddenAt ? Date.now() - hiddenAt : 0;
    hiddenAt = 0;
    if (away >= Mobile.freshGap) { touched = false; check(true, 'resume'); }
  });
  /* back from the browser's page cache: a whole page restored, an open */
  g.addEventListener('pageshow', function (e) { if (e.persisted) { touched = false; check(true, 'restored'); } });
}

/* ── boot ── */
base();
if (cfg.motion === false) root.classList.add('mb-still');
chrome();
wirePress();
/* motion.js, once the page is up: nothing on screen needs it to open */
(function () {
  const me = doc.currentScript, src = me && me.src;
  if (!src) return;
  const add = () => { const s = doc.createElement('script'); s.src = src.replace(/mobile\.js/, 'motion.js'); s.async = true; doc.head.appendChild(s); };
  const soon = () => g.requestIdleCallback ? g.requestIdleCallback(add, { timeout: 3000 }) : setTimeout(add, 300);
  if (doc.readyState === 'complete') soon(); else g.addEventListener('load', soon, { once: true });
})();
wireKeyboard();
offline();

Mobile.freshGap = FRESH_GAP;
Mobile.versionNewer = versionNewer;
g.Mobile = Mobile;
})(window);
