/* ══════════════ DEMO (2026-09-30) ══════════════
   Tom: a link that opens the whole suite filled with a made-up person, for
   filming tours without his money or health on screen and for software
   clients to click through. Any page of the suite with ?demo=1 on its
   address; ?demo=0 or LEAVE DEMO ends it.

   This file loads first in every app, so this is where it happens, before a
   single line reads storage. Once on, for this browser tab only (the flag is
   in sessionStorage, which the tab's frames share):
     · localStorage is swapped for one of the demo's own: every key, rows
       too, lives in this tab's sessionStorage under an `mbdemo:` prefix, so
       the demo's store never touches the fast half Tom's rows live in, or
       its quota, and closing the tab ends it;
     · the store gets no IndexedDB (its rows are all in the tab), and every
       other database the suite opens gets the same prefix;
     · the BroadcastChannel and the storage event only carry the demo's own
       news, so none of Tom's rows can arrive in the demo and none of the
       demo's can leave it;
     · io.js fetches neither cloud.js nor report.js, and switches the sheet
       sync off: it never signs in and never syncs.
   shared/demo.js (the top page only) fills the store with a made-up person
   and draws the DEMO tab, whose LEAVE DEMO wipes all of it. */
(function (g) {
  'use strict';
  var FLAG = 'mb.demo', P = 'mbdemo:', WIPE = 'mb.demo.wipe';
  var ss = null, real = null;
  try { ss = g.sessionStorage; } catch (e) {}
  try { real = g.localStorage; } catch (e) {}
  if (!ss || !real) return;
  var q = /[?&]demo=([^&#]*)/.exec(g.location.search || '');
  try {
    if (q && /^(1|on|yes)$/i.test(q[1])) ss.setItem(FLAG, '1');
    if (q && /^(0|off|no)$/i.test(q[1])) { ss.removeItem(FLAG); real.setItem(WIPE, '1'); }
  } catch (e) {}
  var on = false;
  try { on = ss.getItem(FLAG) === '1'; } catch (e) {}
  var idb = g.indexedDB;
  /* A demo that was left: its store goes, while nothing holds it open. */
  if (!on) {
    try {
      var mine = [];
      for (var j = 0; j < ss.length; j++) { var k1 = ss.key(j); if (k1 && k1.indexOf(P) === 0) mine.push(k1); }
      mine.forEach(function (k) { ss.removeItem(k); });
      if (real.getItem(WIPE) !== '1') return;
      real.removeItem(WIPE);
      var gone = [];
      for (var i = 0; i < real.length; i++) { var k0 = real.key(i); if (k0 && k0.indexOf(P) === 0) gone.push(k0); }
      gone.forEach(function (k) { real.removeItem(k); });
      var names = ['motherbase', 'lifeos', 'arc', 'motherbase-form', 'mb.receipts.dir', 'motherbase-outbox', 'motherbase-files'];
      var drop = function (n) { try { idb.deleteDatabase(n); } catch (e) {} };
      if (idb && idb.databases) idb.databases().then(function (l) { (l || []).forEach(function (d) { if (d && d.name && d.name.indexOf(P) === 0) drop(d.name); }); }, function () {});
      if (idb) names.forEach(function (n) { drop(P + n); });
    } catch (e) {}
    return;
  }
  g.MB_DEMO = true;

  /* localStorage: every key, rows and the rest, in THIS TAB's sessionStorage
     under the prefix. The tab's frames share it, a reload keeps it, it has
     room of its own when localStorage is full, and it goes with the tab.
     The first version kept rows in page memory and counted on IndexedDB to
     carry them over the reload: WebKit took from six seconds to never to
     save them, and a Chrome whose IndexedDB was broken reloaded forever
     (2026-09-30). */
  var list = null;
  var keys = function () {
    if (list) return list;
    list = [];
    for (var i = 0; i < ss.length; i++) { var k = ss.key(i); if (k && k.indexOf(P) === 0) list.push(k.slice(P.length)); }
    return list;
  };
  var api = {
    getItem: function (k) { return ss.getItem(P + k); },
    setItem: function (k, v) { list = null; ss.setItem(P + k, String(v)); },
    removeItem: function (k) { list = null; ss.removeItem(P + k); },
    key: function (i) { var l = keys(); return i >= 0 && i < l.length ? l[i] : null; },
    clear: function () { keys().slice().forEach(function (k) { api.removeItem(k); }); },
  };
  var shim = new Proxy(api, {
    get: function (t, p) {
      if (p === 'length') return keys().length;
      if (typeof p !== 'string' || p in api) return api[p];
      var v = api.getItem(p); return v == null ? undefined : v;
    },
    set: function (t, p, v) { api.setItem(p, v); return true; },
    deleteProperty: function (t, p) { api.removeItem(p); return true; },
    has: function (t, p) { return p in api || p === 'length' || api.getItem(p) != null; },
    ownKeys: function () { return keys().slice(); },
    getOwnPropertyDescriptor: function (t, p) {
      if (typeof p !== 'string' || p in api) return Object.getOwnPropertyDescriptor(api, p);
      var v = api.getItem(p);
      return v == null ? undefined : { value: v, writable: true, enumerable: true, configurable: true };
    },
  });
  try { Object.defineProperty(g, 'localStorage', { value: shim, configurable: true }); }
  catch (e) { g.MB_DEMO_BROKEN = true; }

  /* IndexedDB: the demo's own databases. Not the store's: its rows are all
     in the tab (above), so records.js is told there is none and runs on the
     fast half alone. A row over 64KB, such as a photo, lasts until reload. */
  if (idb) {
    var open0 = idb.open.bind(idb), del0 = idb.deleteDatabase.bind(idb);
    try {
      idb.open = function (n, v) {
        if (n === 'motherbase') throw new Error('demo: the rows are kept in this tab');
        return v === undefined ? open0(P + n) : open0(P + n, v);
      };
      idb.deleteDatabase = function (n) { return del0(P + n); };
    } catch (e) { g.MB_DEMO_BROKEN = true; }
  }
  /* the channel between pages: the demo's own */
  var BC = g.BroadcastChannel;
  if (BC) {
    var Demo = function (name) { return new BC(P + name); };
    Demo.prototype = BC.prototype;
    g.BroadcastChannel = Demo;
  }
  /* the storage event: only the demo's keys, told as the app wrote them */
  var add0 = g.addEventListener, rem0 = g.removeEventListener, wraps = [];
  g.addEventListener = function (type, fn, opt) {
    if (type !== 'storage' || typeof fn !== 'function') return add0.call(this, type, fn, opt);
    var w = function (e) {
      if (!e || !e.key || e.key.indexOf(P) !== 0) return;
      list = null;
      fn.call(this, { type: 'storage', key: e.key.slice(P.length), newValue: e.newValue, oldValue: e.oldValue, url: e.url, storageArea: shim });
    };
    wraps.push([fn, w]);
    return add0.call(this, type, w, opt);
  };
  g.removeEventListener = function (type, fn, opt) {
    if (type === 'storage') for (var i = 0; i < wraps.length; i++) if (wraps[i][0] === fn) return rem0.call(this, type, wraps[i][1], opt);
    return rem0.call(this, type, fn, opt);
  };
  /* for shared/demo.js, which wipes the demo on the way out */
  g.MB_DEMO_REAL = { localStorage: real, sessionStorage: ss, prefix: P, flag: FLAG, wipe: WIPE };

  /* the made-up person and the DEMO tab, on the page itself and not in its frames */
  if (g.top === g) {
    /* what the first version left behind: its database and its keys */
    try {
      if (idb) del0(P + 'motherbase');
      var old = [];
      for (var n = 0; n < real.length; n++) { var k2 = real.key(n); if (k2 && k2.indexOf(P) === 0) old.push(k2); }
      old.forEach(function (k) { real.removeItem(k); });
    } catch (e) {}
    var me = g.document.currentScript && g.document.currentScript.src;
    if (me) {
      var t = g.document.createElement('script');
      t.src = me.replace(/skins\.js(\?[^#]*)?/, 'demo.js$1');
      (g.document.head || g.document.documentElement).appendChild(t);
    }
  }
})(window);
/* Universal skin engine. Shared by every app in the suite.
   Four colours in, ~30 semantic tokens out. Components read the tokens,
   never the raw colours, which is the single rule that keeps skins working.

   Usage:
     <script src="../shared/skins.js"></script>
     await Skins.load();          // fetches skins.json, falls back to built-ins
     Skins.apply('monarch');      // or Skins.apply(Skins.custom({bg,panel,accent,text}))
*/
(function(g){
'use strict';
/* ══════════ THE FACTORY THEMES, EMBEDDED ══════════
   This used to be one placeholder theme, and that was a real bug rather than a
   detail. skins.js FETCHES skins.json, and a page opened straight off the disk
   cannot fetch anything — the browser blocks it — so load() fell through to
   this list. Every app opened from a folder has offered exactly one theme
   called "Status Window" for as long as skins.json has existed, which is the
   whole library missing with no error to explain it.

   The themes live here now, so they are present before any network is
   involved. Over http skins.json still wins, so editing that file and
   reloading behaves exactly as before.

   GENERATED — do not hand-edit between the markers. Edit shared/skins.json and
   run `py -3 tools/embed-skins.py`. It is not a build step: nothing has to run
   for the suite to work, and _smoke.html fails if the two ever drift. */
/*SKINS-START*/const FALLBACK={"fields":[["bg","Canvas background"],["panel","Card fill"],["line","Card border"],["ink","Text"],["mut","Secondary text"],["acc","Accent — buttons, selection"]],"note":"Every app reads this file. A skin is the THEME layer: structure, fonts, corners, border weight, depth, motion, texture, its own CSS, and the default colours. The COLOUR layer sits on top and is edited in the app (Settings > Look > Colours), saved per skin in localStorage 'suite_palettes' - it never touches this file. Apps add no theme CSS of their own; a theme brings its own in `css` and the app never knows.","ranks":{"A":"#5FE39B","B":"#4FD8E8","C":"#6C8CFF","D":"#C79BF0","E":"#FF9F6B","F":"#FF6B6B","S":"#F2C14E"},"rev":15,"schema":1,"skins":[{"base":{"accent":"#F0B323","bg":"#080B10","panel":"#0E141D","text":"#DBE7F0"},"css":"/* BLOCK - lifted straight out of block/index.html, which was never wearing a\n   theme at all: it loads day.js and records.js and nothing else, and every\n   colour in it is its own.\n\n   Its structure was already right. Fifteen variables, borders doing all the\n   separating, almost no shadow anywhere, six-pixel corners, and two fonts - a\n   squared one for labels and a plain one for reading. That is a theme, it was\n   just written inside one app where nothing else could reach it.\n\n   Measured rather than eyeballed: 6px is the corner in 37 places, borders are\n   1px #1e2a38, and exactly three elements in the whole app carry a shadow. */\n\nbody { letter-spacing: var(--track-body) }\n\n/* Flat depth removes the shadow, so the edge has to come from a line. That is\n   how BLOCK does it too: a hairline round everything and no lift at all. */\n.card, .mb-sheet, .mb-menu, .mb-toast {\n  background: var(--surface-1);\n  border: var(--border-width) solid var(--border);\n}\nheader {\n  background: var(--surface-1);\n  border-bottom: var(--border-width) solid var(--border);\n}\nheader .logo { font-family: var(--font-display); letter-spacing: var(--track-cap) }\n\nh2 {\n  font-family: var(--font-display);\n  color: var(--text-muted);\n  letter-spacing: var(--track-cap);\n}\n\n.item, .mb-input, .mb-sel {\n  background: var(--surface-2);\n  border: var(--border-width) solid var(--border);\n}\n.item .nm { font-family: var(--font-body) }\n\n.chk { border-color: var(--border-strong) }\n.chk.on { background: var(--accent); border-color: var(--accent); color: var(--accent-fg) }\n\n.stat { background: var(--surface-2); border: var(--border-width) solid var(--border) }\n.stat b { font-family: var(--font-display) }\n\nbutton.mb-btn, .mb-act, .mb-chip, .mb-x, .mb-opt {\n  font-family: var(--font-display);\n  letter-spacing: var(--track-cap);\n  background: var(--surface-2);\n  border: var(--border-width) solid var(--border);\n  color: var(--text-2);\n}\nbutton.mb-btn:hover, .mb-chip:hover { border-color: var(--border-strong); color: var(--text-1) }\n.mb-btn.go { border-color: var(--accent); color: var(--accent); background: var(--surface-2) }\n#fab { background: var(--accent); color: var(--accent-fg) }","depth":"flat","font":["Chakra+Petch:wght@500;600;700","IBM+Plex+Sans:wght@400;500;600"],"icon":{"cap":"round","join":"round","weight":1.6},"id":"block","material":"plate","mode":"dark","motion":{"ease":"cubic-bezier(.2,0,0,1)","fast":"120ms","med":"200ms","sheet":"320ms","slow":"300ms","tap":"0ms"},"name":"Block","overrides":{"--border":"#1E2A38","--border-strong":"#2B3A4D","--danger":"#FF6B81","--radius-lg":"6px","--success":"#6EE7A8","--surface-2":"#131B26","--surface-3":"#1B2634","--text-2":"#B8C9D8","--text-muted":"#7F93A8","--warn":"#FFB347"},"ramp":["#7EE8FA","#6EE7A8","#FFB347","#FF6B81","#A78BFA","#7F93A8"],"texture":{"body":"'IBM Plex Sans',system-ui,sans-serif","cut":"6px","display":"'Chakra Petch',system-ui,sans-serif","image":"none","size":"auto"},"track":{"body":"0","cap":".08em","tight":"0"},"weight":1},{"base":{"accent":"#6EE7FF","bg":"#0B0E14","panel":"#121826","text":"#FFFFFF"},"icon":{"cap":"round","join":"round","weight":1.75},"id":"ice","mode":"dark","name":"Ice","overrides":{"--border":"#22304A","--surface-2":"#0E1420","--text-2":"#E2E2E3","--text-muted":"#ACADAF"},"ramp":["#6EE7FF","#A78BFA","#FBBF24","#FB7185","#34D399","#94A3B8"],"texture":{"image":"radial-gradient(ellipse at 50% 40%,rgba(110,231,255,.05),transparent 60%)","size":"100% 100%"}},{"base":{"accent":"#4DD8FF","bg":"#05070D","panel":"#0B1220","text":"#FFFFFF"},"font":"Orbitron:wght@500;700","icon":{"cap":"square","join":"miter","weight":1.6},"id":"rpg","mode":"dark","name":"RPG","overrides":{"--border":"#1E3A5C","--surface-2":"#070D18","--text-2":"#E1E1E2","--text-muted":"#AAABAD"},"ramp":["#4DD8FF","#8F7BFF","#FFC24D","#FF6B8A","#3FE0A8","#8B97AF"],"texture":{"cut":"3px","display":"'Orbitron',system-ui,-apple-system,sans-serif","glow":true,"grid":"rgba(77,216,255,.035)","image":"radial-gradient(ellipse at 50% 40%,rgba(77,216,255,.06),transparent 60%),linear-gradient(rgba(77,216,255,.035) 1px,transparent 1px),linear-gradient(90deg,rgba(77,216,255,.035) 1px,transparent 1px)","size":"100% 100%,44px 44px,44px 44px"}},{"base":{"accent":"#F7F3E8","bg":"#1B2B23","panel":"#22352C","text":"#F2EFE4"},"font":"Gloria+Hallelujah","icon":{"cap":"round","join":"round","weight":2.2,"wobble":true},"id":"chalkboard","mode":"dark","name":"Chalkboard","overrides":{"--border":"#3A5245","--surface-2":"#16261F","--text-2":"#D8D7CD","--text-muted":"#A9ACA2"},"ramp":["#F7F3E8","#FFD9A0","#A8D8F0","#F0A8B8","#B8E0A8","#D0C8F0"],"texture":{"body":"'Gloria Hallelujah',system-ui,-apple-system,sans-serif","cut":"0px","display":"'Gloria Hallelujah',system-ui,-apple-system,sans-serif","dots":"rgba(255,255,255,.02)","image":"radial-gradient(rgba(255,255,255,.02) 1px,transparent 1.5px)","size":"7px 7px"}},{"base":{"accent":"#7FD4FF","bg":"#0A2540","panel":"#10304F","text":"#DCEBFF"},"font":"IBM+Plex+Mono:wght@400;600","icon":{"cap":"butt","join":"miter","weight":1.25},"id":"blueprint","mode":"dark","name":"Blueprint","overrides":{"--border":"#2A5A8C","--surface-2":"#0C2A47","--text-2":"#C3D3E8","--text-muted":"#95A8BE"},"ramp":["#E8F4FF","#7FD4FF","#B3E5FF","#9FC5E8","#D0E8FF","#86A8C8"],"texture":{"body":"'IBM Plex Mono',system-ui,-apple-system,sans-serif","cut":"2px","display":"'IBM Plex Mono',system-ui,-apple-system,sans-serif","grid":"rgba(127,212,255,.09)","image":"linear-gradient(rgba(127,212,255,.09) 1px,transparent 1px),linear-gradient(90deg,rgba(127,212,255,.09) 1px,transparent 1px),linear-gradient(rgba(127,212,255,.045) 1px,transparent 1px),linear-gradient(90deg,rgba(127,212,255,.045) 1px,transparent 1px)","size":"120px 120px,120px 120px,24px 24px,24px 24px"}},{"base":{"accent":"#3A4A9F","bg":"#F5F1E8","panel":"#FFFFFF","text":"#2B2A26"},"font":"Architects+Daughter","icon":{"cap":"round","join":"round","weight":1.9,"wobble":true},"id":"sketch","mode":"light","name":"Sketch","overrides":{"--border":"#C9C0B0","--surface-2":"#EFEAE0","--text-2":"#43423D","--text-muted":"#706E68"},"ramp":["#3A4A9F","#8F3B3B","#3F7A4E","#8A6D2F","#5B4A8A","#66655F"],"texture":{"body":"'Architects Daughter',system-ui,-apple-system,sans-serif","cut":"0px","display":"'Architects Daughter',system-ui,-apple-system,sans-serif","image":"none","size":"auto"}},{"base":{"accent":"#F4F1EA","bg":"#12151B","panel":"#181C24","text":"#F4F1EA"},"font":"Patrick+Hand","icon":{"cap":"round","join":"round","weight":2.3,"wobble":true},"id":"doodle","mode":"dark","name":"Doodle","overrides":{"--border":"#39414F","--surface-2":"#12151B","--text-2":"#D9D7D1","--text-muted":"#A7A6A4"},"ramp":["#F4F1EA","#FFD9A0","#9FD8F2","#F5A8B8","#B4E4A6","#CBC2F0"],"texture":{"body":"'Patrick Hand',system-ui,-apple-system,sans-serif","cut":"14px","display":"'Patrick Hand',system-ui,-apple-system,sans-serif","image":"none","size":"auto"}},{"base":{"accent":"#2A5C99","bg":"#CFDDEB","panel":"#FFFFFF","text":"#1C2128"},"css":"/* RUNE - an old desktop game client.\n\n   WHITE ON WHITE. The window, the rows, the slots and the buttons are all\n   white, separated by thin blue-grey hairlines rather than by tinted bands.\n   That is what makes the client look like a spreadsheet someone made pretty\n   rather than a game menu.\n\n   THE BLUE GRADIENT IS ONLY AT THE TOP. One strip, across the title bar, and\n   nowhere else. Blue appears again only on numbers, on the marker beside the\n   live row, and on a selected button.\n\n   THE FONT is small bold Arial. Not a bitmap face: the client renders normal\n   type small and heavy, which is why it stays crisp and readable at eleven\n   pixels. Arimo matches Arial's metrics and falls back to Arial itself, so\n   this theme's type is right even with no network. */\n\nbody { letter-spacing: var(--track-body) }\n\n/* ---- the one piece of blue ---- */\nheader {\n  background: linear-gradient(180deg, #7FA6CE 0%, #4E7FB4 48%, #3C6DA4 100%);\n  color: var(--surface-1);\n  border-bottom: var(--border-width) solid var(--accent);\n}\nheader .logo {\n  font-family: var(--font-display);\n  font-weight: var(--w-bold);\n  font-size: var(--f-3);\n  color: var(--surface-1);\n  letter-spacing: var(--track-cap);\n}\nheader .logo b { color: #CFE2F5 }\nheader .mb-btn {\n  background: var(--surface-1); color: var(--text-1);\n  border: var(--border-width) solid var(--accent);\n}\n\n/* ---- everything below is white ---- */\n.card, .mb-sheet, .mb-menu, .mb-toast {\n  background: var(--surface-1);\n  border: var(--border-width) solid var(--border);\n  box-shadow: none;\n}\n.mb-sheet-head {\n  background: linear-gradient(180deg, #7FA6CE, #3C6DA4);\n  color: var(--surface-1);\n  font-family: var(--font-display); font-weight: var(--w-bold);\n  border-bottom: var(--border-width) solid var(--accent);\n}\n.mb-sheet-head .mb-grab { background: rgba(255,255,255,.7) }\n\n/* A section heading is dark text on white over a hairline. No band, no fill. */\nh2 {\n  background: none;\n  border: 0;\n  border-bottom: var(--border-width) solid var(--border);\n  box-shadow: none;\n  font-family: var(--font-display);\n  font-weight: var(--w-bold);\n  color: var(--accent);\n  padding-bottom: var(--s-2);\n}\n\n/* A row is white with a hairline, and the only mark on it is the blue arrow. */\n.item {\n  background: var(--surface-1);\n  border: var(--border-width) solid var(--border);\n  box-shadow: none;\n}\n.item .nm { font-family: var(--font-body); color: var(--text-1) }\n.item.on .nm { color: var(--text-muted) }\n.item::before {\n  content: ''; width: 0; height: 0; flex: 0 0 auto; margin-right: -4px;\n  border-left: 6px solid transparent;\n  border-top: 4px solid transparent; border-bottom: 4px solid transparent;\n}\n.item.on::before { border-left-color: var(--accent) }\n\n.mb-input, .mb-sel, .mb-range {\n  background: var(--surface-1); color: var(--text-1);\n  border: var(--border-width) solid var(--border);\n  box-shadow: none; font-family: var(--font-body);\n}\n\n/* Buttons: white, hairline, and they invert to blue when they are on. */\nbutton.mb-btn, .mb-act, button.chk, .mb-chip, .mb-x, .mb-opt, #fab {\n  font-family: var(--font-display);\n  font-weight: var(--w-bold);\n  letter-spacing: var(--track-cap);\n  background: var(--surface-1);\n  color: var(--text-1);\n  border: var(--border-width) solid var(--border-strong);\n  border-radius: 0;\n  box-shadow: none;\n  transition: none;\n}\nbutton.mb-btn:active, .mb-act:active, button.chk:active,\n.mb-chip:active, .mb-x:active, #fab:active {\n  background: var(--accent); color: var(--surface-1);\n}\nbutton.chk.on { background: var(--accent); color: var(--surface-1); border-color: var(--accent) }\n\n/* The numbers are bold and blue on white, exactly as the stat panel is. */\n.stat {\n  background: var(--surface-1);\n  border: var(--border-width) solid var(--border);\n  box-shadow: none;\n}\n.stat b { font-family: var(--font-display); font-weight: var(--w-bold);\n  color: var(--accent) }\n.stat span { font-family: var(--font-body); color: var(--text-muted) }\n\n#fab { color: var(--accent); font-size: var(--f-5); border-color: var(--accent) }\n.mb-opt:hover, .mb-chip.on { background: var(--accent); color: var(--surface-1) }","depth":"flat","font":"Arimo:wght@400;700","icon":{"cap":"butt","join":"miter","weight":1.6},"id":"ragnarok","mode":"light","motion":{"ease":"linear","fast":"60ms","med":"100ms","sheet":"180ms","slow":"160ms","tap":"0ms"},"name":"Rune","overrides":{"--border":"#9FB6CC","--border-strong":"#5B7794","--surface-2":"#FFFFFF","--surface-3":"#FFFFFF","--text-2":"#28303A","--text-muted":"#5F6C7A"},"ramp":["#2A5C99","#A83B2B","#3B7A4C","#B08A26","#6A4E92","#5F6C7A"],"texture":{"body":"'Arimo',Arial,Helvetica,sans-serif","cut":"0px","display":"'Arimo',Arial,Helvetica,sans-serif","image":"none","size":"auto"},"track":{"body":"0","cap":".02em","tight":"0"},"weight":1},{"base":{"accent":"#7FE3FF","bg":"#050912","panel":"#0B1524","text":"#EAF6FF"},"css":"/* SYSTEM - a levelling-up status window. Light comes OFF the surfaces instead\n   of falling onto them, every frame is a hairline, and the corners are cut\n   with brackets rather than rounded. */\n\nbody { letter-spacing: var(--track-body) }\n\nheader {\n  background: transparent;\n  border-bottom: var(--border-width) solid var(--border);\n  box-shadow: 0 1px 0 rgba(127,227,255,.10);\n}\nheader .logo {\n  font-family: var(--font-display);\n  color: var(--text-1);\n  text-shadow: 0 0 14px var(--accent);\n}\nheader .logo b { color: var(--accent); text-shadow: 0 0 18px var(--accent) }\n\n/* A panel is a pane of lit glass, not a solid card. */\n.card, .mb-sheet, .mb-menu, .mb-toast {\n  position: relative;\n  background: linear-gradient(180deg, rgba(127,227,255,.05), rgba(127,227,255,.012));\n  border: var(--border-width) solid var(--border);\n  box-shadow: var(--e-1);\n}\n/* Bracket corners. Two pseudo-elements on opposite corners, no new markup. */\n.card::before, .card::after {\n  content: ''; position: absolute; width: 15px; height: 15px;\n  border: 2px solid var(--accent); pointer-events: none;\n}\n.card::before { top: -1px; left: -1px; border-right: 0; border-bottom: 0 }\n.card::after { bottom: -1px; right: -1px; border-left: 0; border-top: 0 }\n\nh2 {\n  font-family: var(--font-display);\n  color: var(--accent);\n  text-shadow: 0 0 12px var(--accent);\n  border-bottom: var(--border-width) solid var(--border);\n  padding-bottom: var(--s-2);\n}\n\n/* A row is a ruled line in a readout, not a filled pill. */\n.item { background: transparent; border-bottom: var(--border-width) solid var(--border) }\n.item.on .nm { color: var(--text-muted) }\n\n.chk { border-radius: 2px; border-color: var(--border-strong) }\n.chk.on { box-shadow: var(--e-2); border-color: var(--accent) }\n\n/* The numbers are the whole point of a status window, so they glow. */\n.stat { background: transparent; border: var(--border-width) solid var(--border) }\n.stat b { color: var(--text-1); text-shadow: 0 0 16px var(--accent) }\n\nbutton.mb-btn, .mb-act, .mb-chip, .mb-x, .mb-opt {\n  font-family: var(--font-display);\n  letter-spacing: var(--track-cap);\n  background: transparent;\n  color: var(--accent);\n  border: var(--border-width) solid var(--border-strong);\n}\nbutton.mb-btn:active, .mb-act:active { background: var(--accent); color: var(--accent-fg) }\n.mb-btn.go { background: var(--accent); color: var(--accent-fg); box-shadow: var(--e-2) }\n\n.mb-input, .mb-sel { background: rgba(127,227,255,.05); border-color: var(--border) }\n#fab { box-shadow: var(--e-3); border: var(--border-width) solid var(--accent) }","depth":"glow","font":"Rajdhani:wght@500;600;700","icon":{"cap":"round","join":"round","weight":1.4},"id":"system","mode":"dark","motion":{"ease":"cubic-bezier(.2,0,0,1)","fast":"90ms","med":"150ms","sheet":"260ms","slow":"240ms","tap":"0ms"},"name":"System","overrides":{"--border":"#1F4C6E","--border-strong":"#3A7FA8","--surface-2":"#0E1B2E","--surface-3":"#16293F","--text-2":"#CFE7F5","--text-muted":"#7C9BB2"},"ramp":["#7FE3FF","#6C8CFF","#C79BF0","#F2C14E","#5FE39B","#8B97AF"],"texture":{"cut":"2px","display":"'Rajdhani',system-ui,-apple-system,sans-serif","image":"radial-gradient(ellipse at 50% 28%,rgba(127,227,255,.11),transparent 62%),linear-gradient(rgba(127,227,255,.025) 1px,transparent 1px),linear-gradient(90deg,rgba(127,227,255,.025) 1px,transparent 1px)","size":"100% 100%,40px 40px,40px 40px"},"track":{"body":".01em","cap":".22em","tight":"0"},"weight":1},{"base":{"accent":"#E8B33C","bg":"#000000","panel":"#000000","text":"#F2CE6A"},"css":"/* MONARCH - black and gold. Nothing floats and almost nothing is filled: the\n   whole design is hairlines, capitals and empty space. */\n\nbody { letter-spacing: var(--track-body) }\n\nheader { background: var(--bg); border-bottom: var(--border-width) solid var(--accent) }\nheader .logo { font-family: var(--font-display); color: var(--accent) }\nheader .logo b { color: var(--text-2) }\n\n/* A card is a ruled box with a second line just inside it. */\n.card, .mb-sheet, .mb-menu, .mb-toast {\n  background: var(--bg);\n  border: var(--border-width) solid var(--accent);\n  box-shadow: inset 0 0 0 3px var(--bg), inset 0 0 0 4px var(--border);\n}\n\nh2 {\n  font-family: var(--font-display);\n  color: var(--accent);\n  border-bottom: var(--border-width) solid var(--border);\n  padding-bottom: var(--s-2);\n}\n\n.item { background: transparent; border-bottom: var(--border-width) solid var(--border) }\n.item.on .nm { color: var(--text-muted) }\n\n.chk { border-radius: 0; border-color: var(--accent) }\n.chk.on { background: var(--accent); color: var(--accent-fg) }\n\n.stat { background: transparent; border: var(--border-width) solid var(--border) }\n.stat b { font-family: var(--font-display); color: var(--accent) }\n\nbutton.mb-btn, .mb-act, .mb-chip, .mb-x, .mb-opt {\n  font-family: var(--font-display);\n  letter-spacing: var(--track-cap);\n  background: transparent;\n  color: var(--accent);\n  border: var(--border-width) solid var(--accent);\n  border-radius: 0;\n}\nbutton.mb-btn:active, .mb-act:active, .mb-chip:active,\n.mb-btn.go { background: var(--accent); color: var(--accent-fg) }\n\n.mb-input, .mb-sel { background: transparent; border-color: var(--border);\n  border-radius: 0; color: var(--text-1) }\n#fab { border-radius: 0; background: var(--accent); color: var(--accent-fg);\n  font-family: var(--font-display) }","depth":"flat","font":"Oswald:wght@400;600","icon":{"cap":"butt","join":"miter","weight":1.2},"id":"monarch","mode":"dark","motion":{"ease":"linear","fast":"80ms","med":"140ms","sheet":"240ms","slow":"220ms","tap":"0ms"},"name":"Monarch","overrides":{"--border":"#6E5416","--border-strong":"#E8B33C","--surface-2":"#0C0A05","--surface-3":"#161009","--text-2":"#DFB44E","--text-muted":"#907229"},"ramp":["#E8B33C","#F2CE6A","#C08A22","#8A6416","#F0DFA0","#6E5416"],"texture":{"cut":"0px","display":"'Oswald',system-ui,-apple-system,sans-serif","image":"none","size":"auto"},"track":{"body":".02em","cap":".18em","tight":"0"},"weight":1},{"base":{"accent":"#C9A227","bg":"#3F4447","panel":"#55595C","text":"#F4EFE2"},"css":"/* ORNATE - a grey plate in a gold frame, with a diamond on every rule. The\n   flourishes are pseudo-elements on things that already exist, so no app grows\n   a single new element. */\n\nbody { letter-spacing: var(--track-body) }\n\nheader { background: var(--surface-1); border-bottom: var(--border-width) solid var(--accent) }\nheader .logo { font-family: var(--font-display); color: var(--accent) }\nheader .logo b { color: var(--text-1) }\n\n.card, .mb-sheet, .mb-menu, .mb-toast {\n  position: relative;\n  background: var(--surface-1);\n  border: var(--border-width) solid var(--accent);\n  box-shadow: inset 0 0 0 4px var(--surface-1), inset 0 0 0 5px var(--border);\n}\n/* Gold corner flourishes on opposite corners, drawn rather than fetched. */\n.card::before, .card::after {\n  content: ''; position: absolute; width: 16px; height: 16px;\n  border: 2px solid var(--accent); pointer-events: none;\n}\n.card::before { top: 5px; left: 5px; border-right: 0; border-bottom: 0 }\n.card::after { bottom: 5px; right: 5px; border-left: 0; border-top: 0 }\n\n/* A heading is centred and ruled, and the rule is broken by a diamond. */\nh2 {\n  position: relative;\n  font-family: var(--font-display);\n  text-align: center;\n  color: var(--accent);\n  border-bottom: var(--border-width) solid var(--border);\n  padding-bottom: var(--s-2);\n}\nh2::after {\n  content: '\\25C6';\n  position: absolute; left: 50%; bottom: -7px; transform: translateX(-50%);\n  background: var(--surface-1);\n  color: var(--accent); font-size: 10px; line-height: 1;\n}\n\n.item { background: transparent; border-bottom: var(--border-width) solid var(--border) }\n.item.on .nm { color: var(--text-muted) }\n\n.chk { border-radius: 0; border-color: var(--accent) }\n.chk.on { background: var(--accent); color: var(--accent-fg) }\n\n.stat { background: transparent; border: var(--border-width) solid var(--border) }\n.stat b { font-family: var(--font-display); color: var(--accent) }\n\nbutton.mb-btn, .mb-act, .mb-chip, .mb-x, .mb-opt {\n  font-family: var(--font-display);\n  letter-spacing: var(--track-cap);\n  background: transparent;\n  color: var(--accent);\n  border: var(--border-width) solid var(--accent);\n  border-radius: 0;\n}\nbutton.mb-btn:active, .mb-act:active, .mb-btn.go {\n  background: var(--accent); color: var(--accent-fg);\n}\n.mb-input, .mb-sel { background: var(--surface-2); border-color: var(--border); border-radius: 0 }\n#fab { border-radius: 0; background: var(--accent); color: var(--accent-fg);\n  border: 2px solid var(--border-strong); font-family: var(--font-display) }","depth":"flat","font":"Cinzel:wght@400;600;700","icon":{"cap":"butt","join":"miter","weight":1.2},"id":"ornate","mode":"dark","motion":{"ease":"cubic-bezier(.2,0,0,1)","fast":"120ms","med":"200ms","sheet":"320ms","slow":"300ms","tap":"0ms"},"name":"Ornate","overrides":{"--border":"#8A7B3F","--border-strong":"#C9A227","--surface-2":"#4B5053","--surface-3":"#63686B","--text-2":"#E7E0CE","--text-muted":"#B3AC9A"},"ramp":["#C9A227","#E0C56A","#A8842A","#F4EFE2","#8A7B3F","#B3AC9A"],"texture":{"cut":"0px","display":"'Cinzel',Georgia,serif","image":"radial-gradient(ellipse at 50% 0%,rgba(255,255,255,.045),transparent 60%)","size":"100% 100%"},"track":{"body":".01em","cap":".16em","tight":"0"},"weight":1},{"base":{"accent":"#8FD0F5","bg":"#0A3D75","panel":"#0F4C8F","text":"#FFFFFF"},"css":"/* DECK - a presentation slide. A deep blue gradient, hairline rules, generous\n   capitals, and rows that band the way a table on a slide does. */\n\nbody { letter-spacing: var(--track-body) }\n\nheader { background: transparent; border-bottom: var(--border-width) solid var(--border) }\nheader .logo { font-family: var(--font-display); color: var(--text-1) }\nheader .logo b { color: var(--accent) }\n\n.card, .mb-sheet, .mb-menu, .mb-toast {\n  background: rgba(255,255,255,.055);\n  border: var(--border-width) solid var(--border);\n}\n\nh2 {\n  font-family: var(--font-display);\n  color: var(--text-1);\n  border-bottom: var(--border-width) solid var(--border);\n  padding-bottom: var(--s-2);\n}\n\n/* Banded rows. It has to work whether or not the row is wrapped for the swipe\n   gesture, so both shapes are named. */\n.item, .list > *:nth-child(odd) .item { background: rgba(255,255,255,.05) }\n.list > *:nth-child(even) .item, .item:nth-child(even) { background: rgba(255,255,255,.10) }\n.item.on .nm { color: var(--text-muted) }\n\n.chk { border-color: var(--border-strong) }\n.chk.on { background: var(--accent); color: var(--accent-fg); border-color: var(--accent) }\n\n.stat { background: rgba(255,255,255,.07); border: var(--border-width) solid var(--border) }\n.stat b { font-family: var(--font-display); color: var(--text-1) }\n\nbutton.mb-btn, .mb-act, .mb-chip, .mb-x, .mb-opt {\n  font-family: var(--font-display);\n  letter-spacing: var(--track-cap);\n  background: transparent;\n  color: var(--text-1);\n  border: var(--border-width) solid var(--border-strong);\n}\nbutton.mb-btn:active, .mb-act:active { background: rgba(255,255,255,.16) }\n.mb-btn.go { background: var(--accent); color: var(--accent-fg); border-color: var(--accent) }\n\n.mb-input, .mb-sel { background: rgba(255,255,255,.09); border-color: var(--border);\n  color: var(--text-1) }\n#fab { background: var(--accent); color: var(--accent-fg) }","depth":"flat","font":"Archivo:wght@400;500;700","icon":{"cap":"round","join":"round","weight":1.6},"id":"deck","mode":"dark","motion":{"ease":"cubic-bezier(.2,0,0,1)","fast":"140ms","med":"240ms","sheet":"380ms","slow":"360ms","tap":"0ms"},"name":"Deck","overrides":{"--border":"#3D80BC","--border-strong":"#8FD0F5","--surface-2":"#0D4784","--surface-3":"#1660A8","--text-2":"#DDEBF9","--text-muted":"#A6C6E2"},"ramp":["#8FD0F5","#FFFFFF","#4FA3DC","#C9E4F7","#2C6FA8","#A6C6E2"],"texture":{"cut":"3px","display":"'Archivo',system-ui,-apple-system,sans-serif","image":"radial-gradient(ellipse at 50% 12%,rgba(143,208,245,.20),transparent 58%),linear-gradient(160deg,rgba(255,255,255,.07),rgba(0,0,0,.20))","size":"100% 100%,100% 100%"},"track":{"body":"0","cap":".14em","tight":"0"},"weight":1},{"base":{"accent":"#F25C05","bg":"#141414","panel":"#1F1F1F","text":"#F5F5F5"},"css":"/* SLAB - everything is a solid rectangle of colour. No rounding, no shadow,\n   no gradient: separation comes from the blocks butting up against each other,\n   the way a tiled interface does. */\nbody { letter-spacing: var(--track-body) }\n\nheader { background: var(--accent); color: var(--accent-fg) }\nheader .logo { font-family: var(--font-display); color: var(--accent-fg) }\nheader .logo b { color: var(--accent-fg); opacity: .6 }\nheader .mb-btn { background: rgba(0,0,0,.22); color: var(--accent-fg); border: 0 }\n\n.card, .mb-sheet, .mb-menu, .mb-toast {\n  background: var(--surface-1); border: 0; border-left: 6px solid var(--accent);\n}\nh2 { font-family: var(--font-display); color: var(--text-1) }\n\n/* Rows are stacked blocks with a hairline of page showing between them. */\n.item { background: var(--surface-2); border: 0 }\n.item.on { background: var(--surface-3) }\n.chk { border-radius: 0; border-width: 3px }\n.chk.on { background: var(--accent); border-color: var(--accent); color: var(--accent-fg) }\n\n.stat { background: var(--surface-2); border: 0 }\n.stat b { font-family: var(--font-display) }\n.bars i { border-radius: 0 }\n\nbutton.mb-btn, .mb-act, .mb-chip, .mb-x, .mb-opt {\n  font-family: var(--font-display); letter-spacing: var(--track-cap);\n  background: var(--surface-3); color: var(--text-1); border: 0; border-radius: 0;\n}\n.mb-btn.go { background: var(--accent); color: var(--accent-fg) }\n.mb-input, .mb-sel { background: var(--surface-2); border: 0; border-radius: 0;\n  border-bottom: 3px solid var(--accent) }\n#fab { border-radius: 0; background: var(--accent); color: var(--accent-fg) }","depth":"flat","font":"Bungee","icon":{"cap":"butt","join":"miter","weight":2.4},"id":"slab","mode":"dark","motion":{"ease":"cubic-bezier(.2,0,0,1)","fast":"80ms","med":"130ms","sheet":"220ms","slow":"200ms","tap":"0ms"},"name":"Slab","overrides":{"--border":"#3D3D3D","--border-strong":"#5A5A5A","--surface-2":"#2A2A2A","--surface-3":"#363636","--text-2":"#E0E0E0","--text-muted":"#9A9A9A"},"ramp":["#F25C05","#0582CA","#F2B705","#04A777","#D62246","#8C8C8C"],"texture":{"cut":"0px","display":"'Bungee',system-ui,-apple-system,sans-serif","image":"none","size":"auto"},"track":{"body":"0","cap":".12em","tight":"-.02em"},"weight":0},{"base":{"accent":"#F5A623","bg":"#2E3134","panel":"#D01012","text":"#FFFFFF"},"css":"/* BRICK - seen from the side, the way blocks look on a shelf rather than on a\n   baseplate. Each surface is a block: a solid body with a lit top edge and a\n   dark seam underneath, and a row of studs poking UP off its top edge in its\n   own colour.\n\n   The studs sit on a pseudo-element placed above the element, so they occupy\n   the gap that already exists between rows rather than adding any. A theme\n   does not get to move things. */\n\nbody { letter-spacing: var(--track-body) }\n\n/* ---- the block body ---- */\nheader, .card, .item, .stat, button.mb-btn, .mb-act, .mb-chip, #fab,\n.mb-sheet, .mb-menu, .mb-toast {\n  position: relative;\n  border: 0;\n  box-shadow:\n    inset 0 3px 0 rgba(255,255,255,.34),      /* light along the top face */\n    inset 0 -5px 0 rgba(0,0,0,.26),           /* the seam underneath */\n    inset 3px 0 0 rgba(255,255,255,.12),\n    inset -3px 0 0 rgba(0,0,0,.14);\n}\n\n/* ---- the studs, off the top edge ---- */\nheader::before, .card::before, .item::before, .stat::before,\nbutton.mb-btn::before, .mb-act::before, #fab::before {\n  content: ''; position: absolute; left: 6px; right: 6px; top: -7px; height: 8px;\n  background-repeat: repeat-x; background-position: 0 0;\n  pointer-events: none;\n}\nheader::before { background-image: radial-gradient(ellipse 8px 7px at 12px 8px,rgba(0,0,0,.28) 0 99%,transparent 100%),radial-gradient(ellipse 7px 6px at 12px 7px,#8B0B0D 0 99%,transparent 100%),radial-gradient(ellipse 5px 3px at 11px 5px,rgba(255,255,255,.45) 0 99%,transparent 100%); background-size: 24px 8px }\n.card::before  { background-image: radial-gradient(ellipse 8px 7px at 12px 8px,rgba(0,0,0,.28) 0 99%,transparent 100%),radial-gradient(ellipse 7px 6px at 12px 7px,var(--surface-1) 0 99%,transparent 100%),radial-gradient(ellipse 5px 3px at 11px 5px,rgba(255,255,255,.45) 0 99%,transparent 100%); background-size: 24px 8px; opacity: 0 }\n.item::before  { background-image: radial-gradient(ellipse 8px 7px at 12px 8px,rgba(0,0,0,.28) 0 99%,transparent 100%),radial-gradient(ellipse 7px 6px at 12px 7px,var(--surface-2) 0 99%,transparent 100%),radial-gradient(ellipse 5px 3px at 11px 5px,rgba(255,255,255,.45) 0 99%,transparent 100%); background-size: 24px 8px }\n.stat::before  { background-image: radial-gradient(ellipse 8px 7px at 12px 8px,rgba(0,0,0,.28) 0 99%,transparent 100%),radial-gradient(ellipse 7px 6px at 12px 7px,var(--surface-3) 0 99%,transparent 100%),radial-gradient(ellipse 5px 3px at 11px 5px,rgba(255,255,255,.45) 0 99%,transparent 100%); background-size: 24px 8px }\nbutton.mb-btn::before, .mb-act::before { background-image: radial-gradient(ellipse 8px 7px at 12px 8px,rgba(0,0,0,.28) 0 99%,transparent 100%),radial-gradient(ellipse 7px 6px at 12px 7px,#F2C400 0 99%,transparent 100%),radial-gradient(ellipse 5px 3px at 11px 5px,rgba(255,255,255,.45) 0 99%,transparent 100%);\n  background-size: 24px 8px }\n#fab::before { background-image: radial-gradient(ellipse 8px 7px at 12px 8px,rgba(0,0,0,.28) 0 99%,transparent 100%),radial-gradient(ellipse 7px 6px at 12px 7px,var(--accent) 0 99%,transparent 100%),radial-gradient(ellipse 5px 3px at 11px 5px,rgba(255,255,255,.45) 0 99%,transparent 100%); background-size: 24px 8px }\n\n/* ---- which block is which colour ----\n   The raised token is the green brick and carries white words; the yellow\n   brick is the button, painted here by name, and carries dark ones. */\n/* --panel is not a token: the four base colours become --bg, --surface-1,\n   --accent and --text-1. Naming the wrong one silently paints nothing. */\n/* The header is the dark red brick: a word faded to .65 (STATUS's date)\n   reads on it, where on the bright red it measured 2.95. */\nheader { background: #8B0B0D; color: var(--text-1) }\nheader .logo { font-family: var(--font-display); color: var(--text-1);\n  text-shadow: 0 2px 0 rgba(0,0,0,.3) }\nheader .logo b { color: #F2C400 }\n\n/* The card is the shelf the blocks stand on: dark stone grey on a darker\n   baseplate, no studs of its own, or every block would be sitting in a field\n   of dots. Dark since 2026-10-22 (Tom, option a): white words read on the\n   page, the shelf and the red, blue and green bricks alike. */\n.card, .mb-sheet, .mb-menu, .mb-toast {\n  background: #595D60; color: var(--text-1);\n  box-shadow: inset 0 3px 0 rgba(255,255,255,.18), inset 0 -5px 0 rgba(0,0,0,.22);\n}\nh2 { font-family: var(--font-display); color: var(--text-1) }\n\n.item { background: var(--surface-2); color: var(--text-1) }\n.item .nm { color: var(--text-1); text-shadow: 0 1px 0 rgba(0,0,0,.35) }\n.item.on { background: var(--surface-3) }\n\n.chk { border: 3px solid rgba(0,0,0,.3); background: var(--text-1); color: transparent }\n.chk.on { background: #F2C400; border-color: rgba(0,0,0,.35); color: #1B1B1B }\n\n.stat { background: var(--surface-3); color: var(--text-1) }\n.stat b { font-family: var(--font-display); color: var(--text-1) }\n.stat span { color: var(--text-2) }\n.bars i { box-shadow: inset 0 3px 0 rgba(255,255,255,.3), inset 0 -4px 0 rgba(0,0,0,.22) }\n\nbutton.mb-btn, .mb-act, .mb-chip, .mb-x, .mb-opt {\n  font-family: var(--font-display); letter-spacing: var(--track-cap);\n  background: #F2C400; color: #1B1B1B;\n}\nbutton.mb-btn:active, .mb-act:active {\n  box-shadow: inset 0 4px 0 rgba(0,0,0,.24), inset 0 -2px 0 rgba(255,255,255,.2);\n  transform: translateY(2px);\n}\n.mb-btn.go { background: var(--surface-3); color: var(--text-1) }\n.mb-btn.go::before { background-image: radial-gradient(ellipse 8px 7px at 12px 8px,rgba(0,0,0,.28) 0 99%,transparent 100%),radial-gradient(ellipse 7px 6px at 12px 7px,var(--surface-3) 0 99%,transparent 100%),radial-gradient(ellipse 5px 3px at 11px 5px,rgba(255,255,255,.45) 0 99%,transparent 100%) }\n.mb-input, .mb-sel { background: var(--text-1); color: #1B1B1B; border: 0;\n  box-shadow: inset 0 3px 0 rgba(0,0,0,.16) }\n#fab { background: var(--accent); color: #1B1B1B }\n/* A quiet button has no brick, so its words are the page's. */\nbutton.mb-btn.quiet { color: var(--text-1); box-shadow: none }\nbutton.mb-btn.quiet::before { display: none }\n\n/* The dock sits on the baseplate. This theme's words are worked out to read\n   on the grey page, not on the red and blue bricks, so a dock on a brick was\n   dark grey on blue. */\nnav, #tabs { background: var(--bg) }\nnav button.on { background: var(--bg); box-shadow: inset 0 -3px 0 var(--accent) }\n","depth":"flat","font":"Fredoka:wght@500;600","icon":{"cap":"round","join":"round","weight":2.6},"id":"lego","mode":"dark","motion":{"ease":"cubic-bezier(.34,1.56,.64,1)","fast":"90ms","med":"150ms","sheet":"250ms","slow":"230ms","tap":"0ms"},"name":"Brick","overrides":{"--border":"#5A5F64","--border-strong":"#8A8F93","--surface-2":"#0055BF","--surface-3":"#237841","--text-2":"#FFFFFF","--text-muted":"#E4E4E4"},"ramp":["#D01012","#0055BF","#F2C400","#237841","#FF8C01","#8A8F93"],"texture":{"cut":"7px","display":"'Fredoka',system-ui,-apple-system,sans-serif","image":"linear-gradient(180deg,rgba(255,255,255,.16),rgba(0,0,0,.08))","size":"100% 100%"},"track":{"body":"0","cap":".08em","tight":"0"},"weight":0},{"base":{"accent":"#5D9C3E","bg":"#3E2F22","panel":"#6E6E6E","text":"#FFFFFF"},"css":"/* CRAFT - built out of blocks, and readable.\n\n   The blocks were right the first time and the reading was not: full-strength\n   texture noise sat directly behind the text, and cream on an orange plank is\n   not a contrast anybody wins. The textures are half as strong, the panels are\n   darker, and every piece of text is white with a hard one-pixel shadow, which\n   is what pixel games do and why its text stays readable over anything. */\n\nbody { image-rendering: pixelated; letter-spacing: var(--track-body) }\n\n/* Grass over dirt. */\nheader {\n  position: relative;\n  background-color: #5A4130;\n  background-image: repeating-linear-gradient(0deg,rgba(0,0,0,.09) 0 4px,rgba(255,255,255,.03) 4px 8px),repeating-linear-gradient(90deg,rgba(0,0,0,.07) 0 4px,rgba(255,255,255,.025) 4px 8px);\n  background-size: 8px 8px, 8px 8px;\n  border-bottom: 3px solid rgba(0,0,0,.5);\n  color: var(--text-1);\n}\nheader::before {\n  content: ''; position: absolute; left: 0; right: 0; top: 0; height: 10px;\n  background-color: var(--accent);\n  background-image: repeating-linear-gradient(90deg,rgba(0,0,0,.14) 0 4px,rgba(255,255,255,.1) 4px 8px);\n  background-size: 8px 8px;\n  box-shadow: 0 3px 0 rgba(0,0,0,.22);\n  pointer-events: none;\n}\nheader .logo { font-family: var(--font-display); font-size: var(--f-2);\n  color: var(--text-1); text-shadow: 2px 2px 0 #000000 }\nheader .logo b { color: #9BE85C }\n\n/* Stone, darkened so white text sits on it cleanly. */\n.card, .mb-sheet, .mb-menu, .mb-toast {\n  background-color: var(--surface-1);\n  background-image: repeating-linear-gradient(0deg,rgba(0,0,0,.07) 0 4px,rgba(255,255,255,.035) 4px 8px),repeating-linear-gradient(90deg,rgba(0,0,0,.06) 0 4px,rgba(255,255,255,.03) 4px 8px);\n  background-size: 8px 8px, 8px 8px;\n  border: 3px solid var(--border-strong);\n  box-shadow: inset 2px 2px 0 rgba(255,255,255,.2), inset -2px -2px 0 rgba(0,0,0,.34);\n  color: var(--text-1);\n}\nh2 { font-family: var(--font-display); font-size: var(--f-1); color: var(--text-1);\n  text-shadow: 2px 2px 0 #000000 }\n\n/* Dirt slots. */\n.item, .mb-input, .mb-sel {\n  background-color: var(--surface-2);\n  background-image: repeating-linear-gradient(0deg,rgba(0,0,0,.09) 0 4px,rgba(255,255,255,.03) 4px 8px),repeating-linear-gradient(90deg,rgba(0,0,0,.07) 0 4px,rgba(255,255,255,.025) 4px 8px);\n  background-size: 8px 8px, 8px 8px;\n  border: 2px solid #241A11;\n  box-shadow: inset 2px 2px 0 rgba(0,0,0,.3), inset -2px -2px 0 rgba(255,255,255,.12);\n  color: var(--text-1);\n}\n.item .nm { color: var(--text-1); text-shadow: 1px 1px 0 #000000 }\n.item.on .nm { color: #BFBFBF }\n\n.chk { border-radius: 0; border-width: 3px; border-color: var(--border-strong);\n  background: rgba(0,0,0,.25) }\n.chk.on { background: var(--accent); border-color: var(--border-strong); color: var(--text-1) }\n\n/* Planks, darkened, with white text over them. */\n.stat, button.mb-btn, .mb-act, .mb-chip, .mb-x, .mb-opt, #fab {\n  background-color: var(--surface-3);\n  background-image: repeating-linear-gradient(0deg,rgba(0,0,0,.10) 0 6px,rgba(255,255,255,.04) 6px 12px);\n  background-size: 12px 12px;\n  border: 2px solid #241A11; border-radius: 0;\n  color: var(--text-1);\n  box-shadow: inset 2px 2px 0 rgba(255,255,255,.16), inset -2px -2px 0 rgba(0,0,0,.34);\n  font-family: var(--font-display); font-size: var(--f-1); letter-spacing: 0;\n  text-shadow: 1px 1px 0 #000000;\n  transition: none;\n}\nbutton.mb-btn:active, .mb-act:active, #fab:active {\n  box-shadow: inset 2px 2px 0 rgba(0,0,0,.34), inset -2px -2px 0 rgba(255,255,255,.14);\n}\n.stat b { font-family: var(--font-display); font-size: var(--f-3); color: var(--text-1);\n  text-shadow: 2px 2px 0 #000000 }\n.stat span { color: #E4E4E4; text-shadow: 1px 1px 0 #000000 }\n#fab { background-color: var(--accent); background-image: none; font-size: var(--f-4) }\n.bars i { border-radius: 0; box-shadow: inset -2px -2px 0 rgba(0,0,0,.32) }","depth":"flat","font":"Press+Start+2P","icon":{"cap":"butt","join":"miter","weight":2.8},"iconPack":"pixel","id":"minecraft","mode":"dark","motion":{"ease":"linear","fast":"0ms","med":"0ms","sheet":"100ms","slow":"0ms","tap":"0ms"},"name":"Craft","overrides":{"--border":"#2A1E14","--border-strong":"#1F1F1F","--surface-2":"#4A3524","--surface-3":"#6E4F27","--text-2":"#F2F2F2","--text-muted":"#C8C8C8"},"ramp":["#5D9C3E","#A0763F","#8A8A8A","#B02E26","#3AB3DA","#F9C22E"],"texture":{"cut":"0px","display":"'Press Start 2P',system-ui,-apple-system,sans-serif","image":"repeating-linear-gradient(0deg,rgba(0,0,0,.09) 0 4px,rgba(255,255,255,.03) 4px 8px),repeating-linear-gradient(90deg,rgba(0,0,0,.07) 0 4px,rgba(255,255,255,.025) 4px 8px)","size":"8px 8px,8px 8px"},"track":{"body":"0","cap":"0","tight":"0"},"weight":3},{"base":{"accent":"#4C7F2E","bg":"#A0A0A0","panel":"#C6C6C6","text":"#252525"},"css":"/* CRAFT DAY - the inventory chrome only. Light grey stone plates with a hard dark\n   outline, lit on the top-left and shaded on the bottom-right, and absolutely\n   nothing rounded or smoothed anywhere. */\nbody { image-rendering: pixelated; letter-spacing: var(--track-body) }\n\nheader {\n  background: var(--surface-2);\n  border-bottom: 3px solid var(--border-strong);\n  box-shadow: inset 2px 2px 0 rgba(255,255,255,.55);\n}\nheader .logo { font-family: var(--font-display); font-size: var(--f-2);\n  color: var(--text-1); text-shadow: 2px 2px 0 rgba(0,0,0,.28) }\nheader .logo b { color: var(--accent) }\n\n.card, .mb-sheet, .mb-menu, .mb-toast {\n  background: var(--surface-1);\n  border: 3px solid var(--border-strong);\n  box-shadow: inset 2px 2px 0 rgba(255,255,255,.6), inset -2px -2px 0 rgba(0,0,0,.28);\n}\nh2 { font-family: var(--font-display); font-size: var(--f-2); color: var(--text-1);\n  text-shadow: 1px 1px 0 rgba(255,255,255,.5) }\n\n/* An inventory slot: pressed in, always. */\n.item, .mb-input, .mb-sel {\n  background: var(--surface-2);\n  border: 2px solid var(--border);\n  box-shadow: inset 2px 2px 0 rgba(0,0,0,.3), inset -2px -2px 0 rgba(255,255,255,.55);\n}\n.chk { border-radius: 0; border-width: 3px; border-color: var(--border-strong) }\n.chk.on { background: var(--accent); border-color: var(--border-strong); color: var(--accent-fg) }\n\n.stat { background: var(--surface-2);\n  box-shadow: inset 2px 2px 0 rgba(0,0,0,.3), inset -2px -2px 0 rgba(255,255,255,.55) }\n.stat b { font-family: var(--font-display); font-size: var(--f-3); color: var(--accent) }\n.bars i { border-radius: 0 }\n\nbutton.mb-btn, .mb-act, .mb-chip, .mb-x, .mb-opt, #fab {\n  font-family: var(--font-display); font-size: var(--f-2); letter-spacing: 0;\n  background: var(--surface-3); color: var(--text-1);\n  border: 2px solid var(--border-strong); border-radius: 0;\n  box-shadow: inset 2px 2px 0 rgba(255,255,255,.6), inset -2px -2px 0 rgba(0,0,0,.28);\n  transition: none;\n}\nbutton.mb-btn:active, .mb-act:active, #fab:active {\n  box-shadow: inset 2px 2px 0 rgba(0,0,0,.3), inset -2px -2px 0 rgba(255,255,255,.5);\n}\n#fab { background: var(--accent); color: var(--accent-fg); font-size: var(--f-4) }\n\n/* The dock sits on the page. The page is light stone too (2026-10-21), so\n   one dark word colour reads on the page, the plates and the slots alike. */\nnav, #tabs { background: var(--bg) }\nnav button.on { background: color-mix(in srgb, var(--accent) 14%, var(--bg)) }\n","depth":"flat","font":"VT323","icon":{"cap":"butt","join":"miter","weight":2.8},"id":"minecraft2","mode":"light","motion":{"ease":"linear","fast":"0ms","med":"0ms","sheet":"100ms","slow":"0ms","tap":"0ms"},"name":"Craft Day","overrides":{"--border":"#565656","--border-strong":"#373737","--surface-2":"#8B8B8B","--surface-3":"#D6D6D6","--text-2":"#2F2F2F","--text-muted":"#4F4F4F"},"ramp":["#4C7F2E","#7A5C3E","#8B8B8B","#B02E26","#3AB3DA","#F9C22E"],"texture":{"cut":"0px","display":"'VT323',ui-monospace,monospace","image":"repeating-linear-gradient(0deg,rgba(0,0,0,.05) 0 2px,transparent 2px 4px),repeating-linear-gradient(90deg,rgba(0,0,0,.05) 0 2px,transparent 2px 4px)","size":"4px 4px,4px 4px"},"track":{"body":"0","cap":"0","tight":"0"},"weight":3},{"base":{"accent":"#F8D858","bg":"#05060B","panel":"#0A1550","text":"#FFFFFF"},"css":"/* HERO - a command window. Solid navy, a thick white frame with a\n   second line inside it, white text, square corners, and nothing else at all.\n   The restraint is the look. */\nbody { letter-spacing: var(--track-body) }\n\nheader {\n  background: var(--surface-1);\n  border-bottom: 4px solid var(--text-1);\n  box-shadow: inset 0 0 0 2px var(--surface-1), inset 0 -8px 0 -6px var(--text-1);\n}\nheader .logo { font-family: var(--font-display); color: var(--text-1) }\nheader .logo b { color: var(--accent) }\n\n/* The signature: white frame, gap, white frame. */\n.card, .mb-sheet, .mb-menu, .mb-toast {\n  background: var(--surface-1);\n  border: 4px solid var(--text-1);\n  box-shadow: inset 0 0 0 2px var(--surface-1), inset 0 0 0 4px var(--text-1);\n}\nh2 { font-family: var(--font-display); color: var(--accent);\n  border-bottom: 2px solid var(--border); padding-bottom: var(--s-2) }\n\n.item { background: transparent; border: 0 }\n/* Selection is the pointing arrow, the way a command list works. */\n.item.on .nm { color: var(--text-2) }\n.item::before { content: ''; width: 0; height: 0; flex: 0 0 auto; margin-right: -6px;\n  border-left: 7px solid transparent; border-top: 5px solid transparent;\n  border-bottom: 5px solid transparent }\n.item.on::before { border-left-color: var(--accent) }\n\n.chk { border-radius: 0; border-width: 2px; border-color: var(--text-1) }\n.chk.on { background: var(--accent); border-color: var(--text-1); color: var(--accent-fg) }\n\n.stat { background: transparent; border: 2px solid var(--text-1) }\n.stat b { font-family: var(--font-display); color: var(--accent) }\n\nbutton.mb-btn, .mb-act, .mb-chip, .mb-x, .mb-opt, #fab {\n  font-family: var(--font-display); letter-spacing: var(--track-cap);\n  background: var(--surface-1); color: var(--text-1);\n  border: 2px solid var(--text-1); border-radius: 0;\n}\nbutton.mb-btn:active, .mb-act:active { background: var(--text-1); color: var(--surface-1) }\n.mb-btn.go { background: var(--accent); color: var(--accent-fg); border-color: var(--text-1) }\n.mb-input, .mb-sel { background: var(--surface-2); border: 2px solid var(--text-1);\n  border-radius: 0; color: var(--text-1) }\n#fab { background: var(--surface-1); color: var(--accent); border-radius: 0; border-width: 4px }","depth":"flat","font":"DotGothic16","icon":{"cap":"butt","join":"miter","weight":2.2},"id":"dragonquest","mode":"dark","motion":{"ease":"linear","fast":"0ms","med":"80ms","sheet":"140ms","slow":"120ms","tap":"0ms"},"name":"Hero","overrides":{"--border":"#3A4CA8","--border-strong":"#FFFFFF","--surface-2":"#0C1A63","--surface-3":"#142378","--text-2":"#E6E9FF","--text-muted":"#A9B2E0"},"ramp":["#F8D858","#FFFFFF","#5AC8F2","#F26D6D","#7BE38B","#A9B2E0"],"texture":{"cut":"0px","display":"'DotGothic16',system-ui,-apple-system,sans-serif","image":"none","size":"auto"},"track":{"body":".02em","cap":".12em","tight":"0"},"weight":4},{"base":{"accent":"#7FD4FF","bg":"#02040A","panel":"#071232","text":"#FFFFFF"},"css":"/* CRYSTAL - a console menu. Every panel is a translucent blue box graded\n   from near-black at the bottom to a lit blue at the top, edged with a thin\n   pale line, with white text that carries a hard shadow. */\nbody { letter-spacing: var(--track-body) }\n\nheader {\n  background: linear-gradient(180deg, var(--surface-3), var(--surface-1));\n  border-bottom: var(--border-width) solid var(--border-strong);\n}\nheader .logo { font-family: var(--font-display); color: var(--text-1);\n  text-shadow: 2px 2px 0 rgba(0,0,0,.7) }\nheader .logo b { color: var(--accent) }\n\n.card, .mb-sheet, .mb-menu, .mb-toast {\n  background: linear-gradient(180deg, var(--surface-3), var(--surface-1));\n  border: var(--border-width) solid var(--border-strong);\n  box-shadow: inset 0 0 0 1px rgba(0,0,0,.5);\n}\nh2 { font-family: var(--font-display); color: var(--text-1);\n  text-shadow: 2px 2px 0 rgba(0,0,0,.6);\n  border-bottom: var(--border-width) solid var(--border); padding-bottom: var(--s-2) }\n\n.item { background: transparent; border: 0 }\n.item .nm { text-shadow: 1px 1px 0 rgba(0,0,0,.6) }\n.item.on .nm { color: var(--accent) }\n/* the hand cursor, as a triangle on the live row */\n.item::before { content: ''; width: 0; height: 0; flex: 0 0 auto; margin-right: -4px;\n  border-left: 8px solid transparent; border-top: 5px solid transparent;\n  border-bottom: 5px solid transparent }\n.item.on::before { border-left-color: var(--accent) }\n\n.chk { border-color: var(--border-strong) }\n.chk.on { background: var(--accent); border-color: var(--accent); color: var(--accent-fg) }\n\n.stat { background: linear-gradient(180deg, var(--surface-3), var(--surface-1));\n  border: var(--border-width) solid var(--border) }\n.stat b { font-family: var(--font-display); color: var(--text-1);\n  text-shadow: 2px 2px 0 rgba(0,0,0,.6) }\n\nbutton.mb-btn, .mb-act, .mb-chip, .mb-x, .mb-opt {\n  font-family: var(--font-display); letter-spacing: var(--track-cap);\n  background: linear-gradient(180deg, var(--surface-3), var(--surface-1));\n  color: var(--text-1); border: var(--border-width) solid var(--border-strong);\n  text-shadow: 1px 1px 0 rgba(0,0,0,.6);\n}\nbutton.mb-btn:active, .mb-act:active { color: var(--accent) }\n.mb-btn.go { border-color: var(--accent); color: var(--accent) }\n.mb-input, .mb-sel { background: rgba(0,0,0,.35);\n  border: var(--border-width) solid var(--border-strong); color: var(--text-1) }\n#fab { background: linear-gradient(180deg, var(--surface-3), var(--surface-1));\n  color: var(--accent); border: 2px solid var(--border-strong) }","depth":"flat","font":"Jost:wght@400;500;600","icon":{"cap":"round","join":"round","weight":1.5},"id":"ffvii","mode":"dark","motion":{"ease":"cubic-bezier(.2,0,0,1)","fast":"100ms","med":"170ms","sheet":"280ms","slow":"260ms","tap":"0ms"},"name":"Crystal","overrides":{"--border":"#2A5490","--border-strong":"#AFC9E8","--surface-2":"#0A1A46","--surface-3":"#12306E","--text-2":"#DCE8F7","--text-muted":"#93AAC6"},"ramp":["#7FD4FF","#FFFFFF","#FFD86B","#8BE39B","#F291B8","#93AAC6"],"texture":{"cut":"4px","display":"'Jost',system-ui,-apple-system,sans-serif","image":"radial-gradient(ellipse at 50% 0%,rgba(127,212,255,.12),transparent 60%)","size":"100% 100%"},"track":{"body":"0","cap":".1em","tight":"0"},"weight":1},{"base":{"accent":"#B6FF00","bg":"#07070F","panel":"#11112A","text":"#EAFFD6"},"css":"","depth":"bevel","font":"VT323","iconPack":"pixel","id":"arcade","mode":"dark","motion":{"ease":"linear","fast":"0ms","med":"0ms","sheet":"120ms","slow":"0ms","tap":"0ms"},"name":"Arcade","overrides":{"--border":"#34347A","--border-strong":"#B6FF00","--surface-2":"#0B0B1D","--text-2":"#CBE8B2","--text-muted":"#8E9E7C"},"ramp":["#B6FF00","#FF3EA5","#00E5FF","#FFD400","#FF7A00","#8A5CFF"],"texture":{"body":"'VT323',ui-monospace,monospace","cut":"0px","display":"'VT323',ui-monospace,monospace","image":"repeating-linear-gradient(0deg,rgba(0,0,0,.16) 0 1px,transparent 1px 3px)","size":"auto"},"track":{"body":".02em","cap":".06em","tight":"0"},"weight":2},{"base":{"accent":"#D62828","bg":"#F3EEE4","panel":"#FFFDF7","text":"#141414"},"css":"","depth":"flat","font":["Playfair+Display:wght@400;700","Archivo:wght@400;500;700;900"],"iconPack":"engraved","id":"editorial","mode":"light","name":"Editorial","overrides":{"--border":"#D8CFBF","--border-strong":"#141414","--surface-2":"#EEE7DA","--text-2":"#3A3A3A","--text-muted":"#76726A"},"ramp":["#D62828","#141414","#E09F3E","#2A6F97","#8A8A8A","#9E2A2B"],"texture":{"body":"'Archivo',system-ui,sans-serif","cut":"0px","display":"'Playfair Display',Georgia,serif","image":"radial-gradient(rgba(255,255,255,.035) 1px,transparent 1.5px),radial-gradient(rgba(0,0,0,.035) 1px,transparent 1.5px)","size":"7px 7px,11px 11px"},"track":{"body":"0","cap":".24em","tight":"-.02em"},"weight":1},{"base":{"accent":"#24375A","bg":"#F6F3EC","panel":"#F6F3EC","text":"#1D1C1A"},"css":"/* DOT GRID - one page of a dotted notebook (Tom, 2026-12-01: \"a theme that\n   looks like a bullet journal. Simple and clean\").\n\n   NOTHING SITS ON A CARD. The page is one sheet of paper: the dots run under\n   everything, and ink does the separating, a rule under the header, a rule\n   under a heading, a hairline box round a tile. No fills, no shadows, no\n   pills.\n\n   A thing that sticks while the rest scrolls cannot be see-through, or the\n   words slide under it. It gets the paper and the dots instead, pinned to\n   the window so its dots sit exactly on the page's.\n\n   THE PEN. Headings in a pen hand (Kalam), reading text in a plain sans\n   (Karla), and one navy ink for the live thing: today, the picked tab, the\n   add button. Everything else is black ink. */\n\nheader,#nav,.heads,.agg,.dlist,.pages,.nwgo,.mb-sheet,.mb-menu{\n  background-color:var(--bg);background-image:var(--tex-image);background-size:var(--tex-size);background-attachment:fixed;box-shadow:none}\n.card,.mb-card,.mb-group,.isle,.jcard,.mb-bullet,.note-row,.jb,.hbtn,#datebar,.seg,\nmain,.cal,.col,.blk,.day,.hd,.xd,.row,.w{background-color:transparent!important;background-image:none!important;box-shadow:none!important}\n/* a sticky row is also a .row, so it takes its paper back after the rule above */\n.heads,.agg,.dlist,.pages{background-color:var(--bg)!important}\n.card,.mb-card{border:0;border-radius:0}\n\nheader{border-bottom:var(--border-width) solid var(--text-1)}\n#nav{border-top:var(--border-width) solid var(--text-1)}\n.mb-sheet{border-top:var(--border-width) solid var(--text-1)}\n.mb-menu{border:var(--border-width) solid var(--text-1)}\n\n.logo,h1,h2,.mo,.hd .lab,.blk .lab{font-family:var(--font-display);font-weight:var(--w-bold);letter-spacing:0}\n.logo b{color:var(--accent)}\nh2{border-bottom:var(--border-width) solid var(--text-1);padding-bottom:var(--s-2)}\n\n/* A box is drawn ON the dots, the way a pen follows the grid (Tom,\n   2026-12-02: \"I want the dot grid to align with our actual elements\").\n   A box carries its own dots, a quarter dot in each corner of a 20px cell,\n   and `round` stretches the cell a pixel or two so a whole number of them\n   fits. So a dot sits on every corner and the dots run evenly along every\n   edge, whatever size the box is, and its line runs through them. */\n.tile,.tile.aside,.mb-input{\n  background-color:var(--bg);\n  background-image:radial-gradient(circle at 0 0,#C6C4BE 1px,transparent 1.4px),radial-gradient(circle at 100% 0,#C6C4BE 1px,transparent 1.4px),radial-gradient(circle at 0 100%,#C6C4BE 1px,transparent 1.4px),radial-gradient(circle at 100% 100%,#C6C4BE 1px,transparent 1.4px);\n  background-size:var(--tex-size);background-repeat:round;background-origin:border-box;background-clip:border-box;box-shadow:none}\n.tile{border:var(--border-width) solid var(--border-strong);border-radius:0}\n.mb-input{border:var(--border-width) solid var(--border-strong);border-radius:0}\n\n/* Buttons are outlined in ink, never filled; the one filled button is the\n   accent's own. */\nbutton.mb-btn,.mb-act,.mb-x{background:transparent;border:var(--border-width) solid var(--text-1);border-radius:var(--radius-sm);box-shadow:none;color:var(--text-1)}\n.jb,.hbtn{border:0}\n\n/* Tabs are words; the picked one is underlined in ink. */\n.mb-seg{background:transparent;border:0;box-shadow:none}\n.mb-seg button{background:transparent;border-radius:0;box-shadow:none;color:var(--text-muted)}\n.mb-seg button.on,.mb-seg button[aria-pressed=true],.mb-seg button.sel{background:transparent;color:var(--text-1);box-shadow:inset 0 calc(-2 * var(--border-width)) 0 var(--text-1)}\n\n/* The bullets: a square box, and the marks in full ink. */\n.nm-box{border-radius:0;border:calc(1.5 * var(--border-width)) solid var(--text-1);background:transparent}\n.nm-ch{color:var(--text-1);font-weight:var(--w-bold)}\n.day.today .hd,.day.today .hd .lab{color:var(--accent)}\n\n/* THE JOURNAL IS WRITTEN ON THE GRID (Tom, 2026-12-02: \"lines being exactly\n   on the dots, and the todos squares taking up 4 dots, let the dots align to\n   follow this\"). The grid is 16px. A line of words is two cells tall, so a\n   row is three cells (8 + 32 + 8) and a wrapped one five; a todo's box is one\n   cell with a dot under each corner and its stroke run through them; the\n   rule under the heading runs through a row of dots. The journal card\n   carries its own dots, started where its rows start, so they follow the\n   rows and scroll with them. The page's dots are moved sideways to meet the\n   card's at phone width. */\nbody::after{background-position:12px 0}\n.jcard{background-color:var(--bg)!important;background-image:radial-gradient(circle,#C6C4BE 1px,transparent 1.4px)!important;background-size:16px 16px;background-position:0 8px}\n.jcard .jsort{height:36px;box-sizing:border-box;border-bottom:0;background:linear-gradient(var(--text-1),var(--text-1)) 0 31.5px/100% 1px no-repeat}\n.note-row.mb-bullet .tx{line-height:32px}\n.note-row.mb-bullet .tx *{line-height:1}\n.note-row.mb-bullet .k{height:32px}\n.note-row.mb-bullet .nm-box{width:17.5px;height:17.5px;box-sizing:border-box;flex:0 0 auto}\n","depth":"flat","font":["Kalam:wght@400;700","Karla:wght@400;500;700"],"icon":{"cap":"round","join":"round","weight":1.6},"id":"bujo","material":"flat","mode":"light","motion":{"ease":"ease-out","fast":"80ms","med":"140ms","sheet":"240ms","slow":"220ms","tap":"0ms"},"name":"Dot grid","overrides":{"--border":"#D6D0C3","--border-strong":"#1D1C1A","--surface-2":"#EEEAE0","--surface-3":"#F6F3EC","--text-2":"#3A3833","--text-muted":"#6B675E"},"ramp":["#24375A","#A23B2A","#3F6B4A","#9A7420","#5E4B7E","#6B675E"],"texture":{"body":"'Karla',system-ui,-apple-system,sans-serif","cut":"2px","display":"'Kalam','Karla',system-ui,sans-serif","image":"radial-gradient(circle,#C6C4BE 1px,transparent 1.4px)","size":"16px 16px"},"track":{"body":"0","cap":".02em","tight":"0"},"weight":1},{"base":{"accent":"#1A1A1A","bg":"#FBF8F1","panel":"#FBF8F1","text":"#1A1A1A"},"css":"/* BLANK PAGE - the original method on a plain page (Tom, 2026-12-01: \"a\n   theme that looks like a bullet journal. Simple and clean\").\n\n   NO GRID. Warm white, black ink, a book face throughout. Nothing is filled:\n   a list is just lines of ink. A tile keeps a hairline box round it, or a\n   number and its label float loose and stop reading as one thing (Tom,\n   2026-12-02: \"without the boxes makes the status island tiles hard to\n   read\").\n\n   THE ONLY COLOUR is a yellow highlighter stroke under the picked tab and\n   under today. It sits behind black words, so it never carries text of its\n   own colour. */\n\nheader,#nav,.heads,.agg,.dlist,.pages,.nwgo,.mb-sheet,.mb-menu{background-color:var(--bg);background-image:none;box-shadow:none}\n.card,.mb-card,.mb-group,.isle,.jcard,.mb-bullet,.note-row,.jb,.hbtn,#datebar,.seg,\nmain,.cal,.col,.blk,.day,.hd,.xd,.row,.w{background-color:transparent!important;background-image:none!important;box-shadow:none!important}\n/* a sticky row is also a .row, so it takes its paper back after the rule above */\n.heads,.agg,.dlist,.pages{background-color:var(--bg)!important}\n.card,.mb-card{border:0;border-radius:0}\n\nheader{border-bottom:var(--border-width) solid var(--border)}\n#nav{border-top:var(--border-width) solid var(--border)}\n.mb-sheet{border-top:var(--border-width) solid var(--text-1)}\n.mb-menu{border:var(--border-width) solid var(--text-1)}\n\n.logo,h1,h2,.mo{font-family:var(--font-display);font-weight:var(--w-body);font-style:italic;letter-spacing:0}\n.logo b{color:var(--text-1)}\n.hd .lab,.blk .lab{font-family:var(--font-display);font-variant:small-caps;letter-spacing:var(--track-cap)}\n\n.tile,.stat{background:var(--bg);border:var(--border-width) solid var(--border-strong);border-radius:0;box-shadow:none}\n\nbutton.mb-btn,.mb-act,.mb-x{background:transparent;border:var(--border-width) solid var(--border);border-radius:0;box-shadow:none;color:var(--text-1)}\n.jb,.hbtn{border:0}\n.mb-input{background:transparent;border:0;border-bottom:var(--border-width) solid var(--text-1);border-radius:0;box-shadow:none}\n\n.mb-seg{background:transparent;border:0;box-shadow:none}\n.mb-seg button{background:transparent;border-radius:0;box-shadow:none;color:var(--text-muted);font-family:var(--font-display)}\n.mb-seg button.on,.mb-seg button[aria-pressed=true],.mb-seg button.sel{color:var(--text-1);background:linear-gradient(transparent 55%,#F3E27A 55%,#F3E27A 88%,transparent 88%)}\n.day.today .hd .lab{background:linear-gradient(transparent 55%,#F3E27A 55%,#F3E27A 90%,transparent 90%)}\n\n.nm-box{border-radius:0;border:var(--border-width) solid var(--text-1);background:transparent}\n.nm-ch{color:var(--text-1)}\n","depth":"flat","font":"Newsreader:wght@400;500;700","icon":{"cap":"round","join":"round","weight":1.3},"id":"inkpage","material":"flat","mode":"light","motion":{"ease":"ease-out","fast":"80ms","med":"140ms","sheet":"240ms","slow":"220ms","tap":"0ms"},"name":"Blank page","overrides":{"--border":"#E2DCCD","--border-strong":"#8E887C","--surface-2":"#F3EFE5","--surface-3":"#FBF8F1","--text-2":"#383632","--text-muted":"#6F6A60"},"ramp":["#1A1A1A","#B0452E","#3E6E8E","#A07E1E","#6E5A8A","#8A857A"],"texture":{"body":"'Newsreader',Georgia,serif","cut":"0px","display":"'Newsreader',Georgia,serif","image":"none","size":"auto"},"track":{"body":"0","cap":".12em","tight":"-.01em"},"weight":1},{"base":{"accent":"#FF4FA3","bg":"#1A0838","panel":"#241046","text":"#FFF1F7"},"css":"/* SUNSET - a drive at dusk. The sky, the stars, the sun, the grid, the glass,\n   the chrome titles and the glowing numbers are STYLE's own controls. What\n   is left here is the pink and cyan edge light on the furniture. */\nheader{background:rgba(14,4,38,.55);border-bottom:1px solid rgba(255,79,163,.55);box-shadow:0 1px 0 rgba(52,224,255,.28),0 8px 30px rgba(255,79,163,.12)}\n.logo .wm{font-family:var(--font-display)}\n#nav{border-color:rgba(255,79,163,.5)}\n#nav button.on{background:rgba(255,79,163,.2);color:var(--text-1);box-shadow:0 0 14px rgba(255,79,163,.45)}\n.mb-card,.card{\n  border:1px solid rgba(255,79,163,.55);\n  box-shadow:inset 0 0 0 1px rgba(52,224,255,.10),0 0 26px rgba(255,79,163,.24),0 14px 40px rgba(0,0,0,.45)}\n.w:before{height:2px;background:linear-gradient(90deg,transparent,#34E0FF 30%,var(--accent) 70%,transparent)}\n.w-head,h2{font-family:var(--font-display);letter-spacing:.14em}\n.row.mb-plate,.item{background:rgba(255,255,255,.045);border:1px solid rgba(155,107,255,.38);box-shadow:inset 3px 0 0 var(--accent)}\n.stat{background:rgba(255,255,255,.05);border:1px solid rgba(52,224,255,.35)}\n.chk{border-color:#34E0FF;box-shadow:0 0 8px rgba(52,224,255,.5)}\n.hbtn,button.mb-btn{border:1px solid rgba(255,79,163,.6);background:rgba(14,4,38,.5);color:#FFE1F2}\n","depth":"glow","font":["Audiowide","Rajdhani:wght@500;600;700"],"glass":{"alpha":80,"blur":10,"tint":"#250B48"},"iconPack":"line","id":"sunset","material":"glass","mode":"dark","motion":{"ease":"cubic-bezier(.34,1.56,.64,1)","fast":"200ms","med":"320ms","sheet":"460ms","slow":"520ms","tap":"120ms"},"name":"Sunset","overrides":{"--border":"#5B2A86","--border-strong":"#FF4FA3","--surface-2":"#2B1250","--text-2":"#F3D6EA","--text-muted":"#BE9ACF"},"page":{"angle":180,"colors":["#0E0426","#1E0A45","#4B1266","#A42A7C","#FF6F7D","#FFB36B"],"kind":"gradient","stops":[0,38,62,80,92,100]},"ramp":["#FF4FA3","#34E0FF","#FFB547","#9B6BFF","#FF6B6B","#5CFFB0"],"scene":{"grid":{"color":"#FF5FBE","floor":"#140222","height":9,"opacity":0.75},"sun":{"bottom":21,"colors":["#FFF09A","#FFC25E","#FF7A6B","#FF3E9D"],"glow":"#FF4FA3","glowAlpha":0,"opacity":0.9,"size":44,"x":50}},"texture":{"body":"'Rajdhani',system-ui,sans-serif","cut":"12px","display":"'Audiowide',system-ui,sans-serif","image":"radial-gradient(1.3px 1.3px at 24px 36px,rgba(255,255,255,.95),transparent 70%),radial-gradient(1px 1px at 132px 88px,rgba(255,255,255,.7),transparent 70%),radial-gradient(1.6px 1.6px at 206px 150px,rgba(255,214,245,.85),transparent 70%)","size":"240px 200px,240px 200px,240px 200px"},"titles":{"colors":["#FFFFFF","#FFD6EF","#FF4FA3","#9B6BFF"],"kind":"gradient","numGlow":true,"stops":[0,48,55,100]},"track":{"body":".01em","cap":".16em","tight":"0"},"weight":1},{"base":{"accent":"#6C5CE7","bg":"#EEF0FF","panel":"#FFFFFF","text":"#26233A"},"css":"/* CLOUD - frosted glass over a pastel sky. The sky and the frost are STYLE's\n   own controls; what is left here is the white edges and the round dock. */\nheader{background:rgba(255,255,255,.42);border-bottom:1px solid rgba(255,255,255,.85);box-shadow:0 6px 24px rgba(108,92,231,.08)}\n.logo .wm{font-family:var(--font-display);font-weight:600;letter-spacing:.1em;color:var(--accent)}\n.logo .wm b{color:#FF7EB0}\n#nav{border:1px solid rgba(255,255,255,.95);border-radius:999px}\n#nav button{border-radius:999px}\n#nav button.on{background:var(--surface-1);color:var(--accent);box-shadow:0 4px 14px rgba(108,92,231,.2)}\n.mb-card,.card{\n  border:1px solid rgba(255,255,255,.9);\n  box-shadow:0 20px 44px rgba(108,92,231,.14),0 2px 6px rgba(108,92,231,.08),inset 0 1px 0 var(--surface-1)}\n.w:before{display:none}\n.w-head,h2{color:var(--accent);font-family:var(--font-display);font-weight:600;letter-spacing:.08em}\n.w-head .c{color:#FF6FA5}\n.row.mb-plate,.item{background:rgba(255,255,255,.7);border:1px solid rgba(255,255,255,.95);box-shadow:0 6px 16px rgba(108,92,231,.08);border-radius:18px}\n.stat{background:rgba(255,255,255,.75);border:0;border-radius:16px;box-shadow:0 6px 16px rgba(108,92,231,.1)}\n.stat b,.ring .num{font-family:var(--font-display);font-weight:600}\n.chk{border-radius:50%;border-color:#B7AEF5}\n.hbtn,button.mb-btn{border-radius:999px;background:rgba(255,255,255,.7);border:1px solid rgba(255,255,255,.95);box-shadow:0 4px 12px rgba(108,92,231,.12)}\n","depth":"soft","font":["Fredoka:wght@400;500;600","Nunito:wght@400;600;700;800"],"glass":{"alpha":57,"blur":26,"tint":"#FFFFFF"},"iconPack":"line","id":"cloud","mode":"light","motion":{"ease":"cubic-bezier(.34,1.56,.64,1)","fast":"200ms","med":"320ms","sheet":"460ms","slow":"520ms","tap":"120ms"},"name":"Cloud","overrides":{"--border":"#DCD8F5","--border-strong":"#6C5CE7","--surface-2":"#F4F2FF","--text-2":"#4A4665","--text-muted":"#8A86A6"},"page":{"kind":"mesh","spots":[{"c":"#FFCFE4","r":42,"x":10,"y":8},{"c":"#C4E4FF","r":40,"x":90,"y":6},{"c":"#C9F7E6","r":46,"x":82,"y":92},{"c":"#E3D5FF","r":44,"x":14,"y":90},{"c":"#FFF0D2","r":34,"x":52,"y":48}]},"ramp":["#6C5CE7","#FF7EB0","#2FBFA9","#FFA94D","#4F9DFF","#B98CFF"],"texture":{"body":"'Nunito',system-ui,sans-serif","cut":"24px","display":"'Fredoka',system-ui,sans-serif","image":"none","size":"auto"},"track":{"body":"0","cap":".08em","tight":"0"},"weight":1},{"base":{"accent":"#111111","bg":"#8ED1FF","panel":"#FFFFFF","text":"#111111"},"cards":{"colors":["#FFE45C","#FF9ECF","#A8F0C6","#FFFFFF","#FFB35C","#C9B6FF"],"kind":"cycle"},"css":"/* POP - stickers on a board. The dots, the hard shadows and the card colours\n   are STYLE's own controls; what is left here is the ink on the furniture. */\nheader{background:var(--surface-1);border-bottom:3px solid var(--text-1);box-shadow:0 4px 0 var(--text-1)}\n.logo .wm{font-family:var(--font-display);font-weight:900;letter-spacing:.06em;color:var(--text-1)}\n.logo .wm b{color:#FF4F9A}\n.logo .mark{color:#FF4F9A}\n#nav{background:var(--surface-1);border:3px solid var(--text-1);border-radius:12px;box-shadow:4px 4px 0 var(--text-1)}\n#nav button{color:var(--text-1);font-weight:800}\n#nav button.on{background:var(--text-1);color:var(--surface-1)}\n.w:before{display:none}\n.w-head,h2{color:var(--text-1);font-family:var(--font-display);font-weight:900;letter-spacing:.05em;border-bottom:3px solid var(--text-1)}\n.w-head .c{color:var(--text-1);background:var(--surface-1);border-radius:6px;box-shadow:0 0 0 4px var(--surface-1),0 0 0 6px var(--text-1)}\n.w-head .sub{color:var(--text-1);font-weight:700}\n.row.mb-plate,.item{background:var(--surface-1);border:2px solid var(--text-1);box-shadow:3px 3px 0 var(--text-1)}\n.row .t{color:var(--text-1);font-weight:700}\n.stat{background:var(--surface-1);border:2px solid var(--text-1);box-shadow:3px 3px 0 var(--text-1)}\n.stat b,.ring .num{font-family:var(--font-display);font-weight:900;color:var(--text-1)}\n.chk{border:2px solid var(--text-1);border-radius:6px;background:var(--surface-1)}\n.hbtn,button.mb-btn{background:var(--surface-1);border:3px solid var(--text-1);border-radius:10px;box-shadow:3px 3px 0 var(--text-1);color:var(--text-1);font-weight:800}\n","depth":"flat","font":"Archivo:wght@400;500;700;900","iconPack":"bold","id":"pop","mode":"light","motion":{"ease":"linear","fast":"60ms","med":"100ms","sheet":"180ms","slow":"160ms","tap":"0ms"},"name":"Pop","overrides":{"--border":"#111111","--border-strong":"#111111","--surface-2":"#FFFFFF","--surface-3":"#FFFFFF","--text-2":"#1E1E1E","--text-muted":"#3A3A3A"},"ramp":["#111111","#FF4F9A","#2F6BFF","#FF9F1C","#12B886","#8B5CF6"],"shadow":{"color":"#111111","kind":"hard","x":7,"y":7},"texture":{"body":"'Archivo',system-ui,sans-serif","cut":"14px","display":"'Archivo',system-ui,sans-serif","image":"radial-gradient(rgba(17,17,17,.16) 1.4px,transparent 1.8px)","size":"18px 18px"},"track":{"body":"0","cap":".06em","tight":"-.01em"},"weight":3},{"base":{"accent":"#262A40","bg":"#FAEDEE","panel":"#FFFFFF","text":"#262A40"},"cards":{"colors":["#CFCDF5","#FFFFFF","#FAD3B8","#DCE2AE","#FFFFFF","#F6C3CC"],"every":true,"kind":"cycle"},"css":"/* PASTEL - a calm health dashboard (Tom, 2027-01-01, from a video: \"a theme\n   more in line with this\"). A pink page, white and pastel cards, round\n   corners, big light numbers and near-black pills.\n\n   The page fill and the card colours are STYLE's own controls. What is left\n   here is the furniture: what sits ON a coloured card is a see-through white,\n   so the card's own colour comes through it and the words still read. */\nbody{letter-spacing:var(--track-body)}\nheader,#datebar{background:color-mix(in srgb,var(--bg) 82%,transparent);-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);border-bottom:0;box-shadow:none}\n#grid>.w>.w-head,#grid>.w.short>.w-head{box-shadow:none}\n.stat b,.ring .num,.num,.tile .vl,td{font-variant-numeric:tabular-nums}\n.logo,.logo .wm{font-family:var(--font-display);font-weight:500;letter-spacing:-.01em;color:var(--text-1)}\n.logo b,.logo .wm b{color:var(--info);font-weight:500}\n#nav{background:rgba(255,255,255,.95);border:0;border-radius:999px;box-shadow:0 2px 10px rgba(80,50,90,.06)}\n#nav button{border-radius:999px}\n#nav button.on{background:var(--accent);color:var(--accent-fg);box-shadow:none}\n\n.mb-card,.card{border:0;box-shadow:0 1px 2px rgba(80,50,90,.05),0 8px 24px rgba(80,50,90,.07)}\n.mb-sheet,.mb-menu,.mb-toast{background:var(--surface-1);border:0;box-shadow:0 12px 40px rgba(60,40,80,.18)}\n.w:before{display:none}\n.w-head,h2{font-family:var(--font-display);font-weight:500;letter-spacing:0;color:var(--text-1);border-bottom:0}\n\n.row.mb-plate,.item,.mb-plate{background:rgba(255,255,255,.62);border:0;box-shadow:none}\n.stat{background:rgba(255,255,255,.62);border:0;box-shadow:none}\n.stat b,.ring .num,.num{font-family:var(--font-display);font-weight:400;letter-spacing:-.02em;color:var(--text-1)}\n\nbutton.mb-btn,.hbtn,.mb-act,.mb-chip,.mb-x,.mb-opt{\n  font-family:var(--font-body);font-weight:500;letter-spacing:0;border-radius:999px;\n  background:var(--surface-1);color:var(--text-1);border:1px solid var(--border)}\nbutton.mb-btn.go,.mb-btn.go,.mb-chip.on,.mb-opt.on,#fab{background:var(--accent);color:var(--accent-fg);border-color:var(--accent)}\n.mb-input,.mb-sel{background:var(--surface-1);border:1px solid var(--border-strong);color:var(--text-1)}\n.mb-seg{border-radius:999px}\n.mb-seg button{border-radius:999px;font-weight:500;letter-spacing:0}\n.mb-seg button.on,.mb-seg button.sel,.mb-seg button[aria-pressed=true]{background:var(--accent);color:var(--accent-fg)}\n.chk{border-radius:50%;border-color:var(--text-muted);background:rgba(255,255,255,.7)}\n.chk.on{background:var(--accent);border-color:var(--accent);color:var(--accent-fg)}\n.tile .vl{font-weight:400;letter-spacing:-.02em}\nnav#nav button{opacity:1;color:var(--text-2)}\nnav#nav button.on{color:var(--accent-fg)}\n#tasks .mb-seg button.on{color:var(--text-1);background:var(--surface-1)}\n.c-w .blk .lab{opacity:1}\n.tile.todo{opacity:1}\n.tile.todo :is(.vl,.lb,.un){opacity:1;color:var(--text-muted)}\nheader .date{opacity:1}\nnav button.on :is(.mb-wht,.mb-wht *){stroke:var(--accent-fg)}\nnav button.on .mb-wht [fill=\"#E8EDF3\"]{fill:var(--accent-fg)}\nnav button.on .mb-art{filter:none}\n#empty .card{background:none;box-shadow:none}\n","depth":"soft","font":"Figtree:wght@400;500;700","iconPack":"line","id":"pastel","mode":"light","motion":{"ease":"cubic-bezier(.2,0,0,1)","fast":"160ms","med":"240ms","sheet":"400ms","slow":"360ms","tap":"100ms"},"name":"Pastel","overrides":{"--border":"#EFE1E5","--border-strong":"#8E7F90","--danger":"#A52645","--font-mono":"'Figtree',ui-monospace,monospace","--info":"#4A47A3","--success":"#35652A","--surface-2":"#FBF4F5","--surface-3":"#F3E8EC","--text-2":"#3F435C","--text-muted":"#5A5E77","--warn":"#87450F"},"page":{"kind":"mesh","spots":[{"c":"#F8CFC4","r":60,"x":0,"y":0},{"c":"#F9D9DF","r":60,"x":70,"y":0},{"c":"#F4E3F0","r":60,"x":100,"y":70}]},"ramp":["#6663C4","#B8506A","#6F7B2C","#B4622E","#3C6E8F","#5A5E77"],"texture":{"body":"'Figtree',system-ui,sans-serif","cut":"14px","display":"'Figtree',system-ui,sans-serif","image":"none","size":"auto"},"track":{"body":"0","cap":"0","tight":"-.02em"},"weight":1}],"source":"ARC mindmapper"};/*SKINS-END*/
/* The skin is chosen PER APP on purpose — ARC can be Monarch while BLOCK is
   Ice. `Skins.for('block')` before restore()/apply() scopes it; without it
   everything shares the old single key, exactly as before. */
let APP='';
/* Where this file is, so a theme's font is found beside it in any app. */
const HERE=((g.document&&g.document.currentScript&&g.document.currentScript.src)||'').replace(/[^/]*$/,'');
/* The families kept in shared/fonts (A5, 2026-10-05: offline a theme lost its
   look, because every face but two came from Google). Name to the stylesheet
   tools/fetch-fonts.py writes; Chakra Petch and Inter Tight are fonts.css. */
const LOCAL_FONTS={'Chakra Petch':'fonts','Inter Tight':'fonts','Orbitron':'orbitron','Rajdhani':'rajdhani',
  'Oswald':'oswald','Archivo':'archivo','Silkscreen':'silkscreen','Press Start 2P':'press-start-2p','VT323':'vt323',
  'IBM Plex Mono':'ibm-plex-mono','Space Mono':'space-mono','Gloria Hallelujah':'gloria-hallelujah',
  'Patrick Hand':'patrick-hand','Architects Daughter':'architects-daughter','Bebas Neue':'bebas-neue',
  'Playfair Display':'playfair-display','Cinzel':'cinzel','Audiowide':'audiowide','Fredoka':'fredoka',
  'Nunito':'nunito','IBM Plex Sans':'ibm-plex-sans','Arimo':'arimo','Jost':'jost','DotGothic16':'dotgothic16',
  'Bungee':'bungee','Kalam':'kalam','Karla':'karla','Newsreader':'newsreader','Figtree':'figtree'};
/* "Press+Start+2P" or "Archivo:wght@400;700" to the family's name */
const fontFamily=spec=>{try{return decodeURIComponent(String(spec).split(':')[0].replace(/\+/g,' ')).trim()}catch(e){return ''}};
const googleFont=spec=>'https://fonts.googleapis.com/css2?family='+String(spec).replace(/"/g,'')+'&display=swap';
/* this page's copy first, Google only if that will not load */
const fontHref=spec=>{const k=LOCAL_FONTS[fontFamily(spec)];return k&&HERE?HERE+'fonts/'+k+'.css':googleFont(spec)};
const KEY='suite_skin';
const PAL_KEY='suite_palettes';
let worn='',following=false;      /* the theme this page follows, see choose() */
const skinKey=()=>APP?KEY+'.'+APP:KEY;

const hex2rgb=h=>{h=String(h).replace('#','');if(h.length===3)h=h.split('').map(c=>c+c).join('');
  return[parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)]};
const rgb2hex=a=>'#'+a.map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('');
const mix=(a,b,t)=>{const x=hex2rgb(a),y=hex2rgb(b);return rgb2hex([0,1,2].map(i=>x[i]+(y[i]-x[i])*t))};
const lum=h=>{const c=hex2rgb(h).map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});
  return .2126*c[0]+.7152*c[1]+.0722*c[2]};

/* ── colours worked out from the theme ──────────────────────────────────
   A chart ramp used to be six hexes typed into every theme by hand, which is
   how you end up with a Lego chart in Ice's colours. These derive it.

   Hues step by 137.5 degrees - the angle a sunflower uses - because stepping
   by an even sixth gives you a rainbow, and a rainbow has two colours that sit
   next to each other and read as the same one. The golden angle spreads six
   hues about as far apart as six hues can get.

   Lightness and saturation are then pinned to whatever reads against the
   PAGE, so a chart on Monarch's black and a chart on Lego's grey are both
   legible without either theme saying anything about it. */
const rgb2hsl=h=>{const [r,g,b]=hex2rgb(h).map(v=>v/255);
  const mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;let hh=0;
  if(d){if(mx===r)hh=((g-b)/d+(g<b?6:0));else if(mx===g)hh=(b-r)/d+2;else hh=(r-g)/d+4;hh*=60}
  const l=(mx+mn)/2, ss=d?d/(1-Math.abs(2*l-1)):0;
  return[hh,ss,l]};
const hsl2rgb=(h,s,l)=>{h=((h%360)+360)%360;
  const c=(1-Math.abs(2*l-1))*s, x=c*(1-Math.abs((h/60)%2-1)), m=l-c/2;
  let r=0,g=0,b=0;
  if(h<60){r=c;g=x}else if(h<120){r=x;g=c}else if(h<180){g=c;b=x}
  else if(h<240){g=x;b=c}else if(h<300){r=x;b=c}else{r=c;b=x}
  return rgb2hex([(r+m)*255,(g+m)*255,(b+m)*255])};
function autoRamp(base){
  const [h,s0]=rgb2hsl(base.accent);
  const dark=lum(base.bg)<.5;
  /* one target lightness for the whole set, so no single series shouts */
  const L=dark?.63:.42;
  const S=Math.max(.42,Math.min(.72,s0||.55));
  const out=[];
  for(let i=0;i<6;i++){
    /* the last one is the neutral every chart needs for "everything else" */
    if(i===5){out.push(hsl2rgb(h,.08,dark?.62:.46));continue}
    out.push(hsl2rgb(h+137.5*i,S,L+(i%2?.05:-.03)));
  }
  return out;
}
const contrast=(a,b)=>{const l1=lum(a),l2=lum(b);return(Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05)};
const readable=bg=>contrast(bg,'#000000')>contrast(bg,'#ffffff')?'#000000':'#ffffff';

/* ── nothing unreadable leaves here ──
   A theme is a look, and a look is allowed to be strange. It is not allowed
   to be illegible. Four of the eighteen shipped colours that failed against
   their own page — Lego put its reading colour at 1.7 to 1 on its background,
   which made "calories left of 2,220" measure 1.02 and disappear.

   So every text colour is pushed away from what it sits on until it clears
   the ratio, and no further. Hue and saturation are untouched: only lightness
   moves, so a theme keeps its character and stops being a hazard. A theme
   that already passes is returned exactly as its author wrote it.

   Twelve steps of bisection lands within a thousandth, which is far finer
   than a colour can be seen. `nudged` records what had to move so STYLE can
   say so rather than silently correcting the author. */
function lift(fg,bg,need){
  if(contrast(fg,bg)>=need)return fg;
  /* Toward the end the text already leans to, unless that end cannot clear
     the ratio and the other can. Picking by the ground's lightness alone sent
     dark words on a mid grey to white, which measured 3.4 where black reached
     6.2: Craft Day's slots, 2026-10-21. */
  const near=lum(fg)<lum(bg)?'#000000':'#FFFFFF',far=near==='#000000'?'#FFFFFF':'#000000';
  const away=contrast(near,bg)>=need?near:contrast(far,bg)>=need?far
    :contrast(near,bg)>=contrast(far,bg)?near:far;
  if(contrast(away,bg)<need)return away;      /* nothing on this page can pass */
  let lo=0,hi=1;
  for(let i=0;i<12;i++){const m=(lo+hi)/2;
    if(contrast(mix(fg,away,m),bg)>=need)hi=m;else lo=m}
  return mix(fg,away,hi);
}

/* Text lands on four different things: the page, a card, a recessed row and a
   raised button face. It has to clear all four, so the biggest push wins and
   the colour is only ever moved once.

   Checking the page alone was not enough and the difference was not small.
   Sketch's secondary text measured 4.52 against its page and 4.25 against a
   tile, so the floor left it alone and thirteen elements on one screen still
   failed. */
/* For a mark that must clear several grounds at once: the smallest move
   toward black or toward white that clears every one of them, whichever
   moves the colour less. Neither end clears all: the end that comes closest. */
function liftEvery(fg,need,grounds){
  const worst=c=>Math.min.apply(null,grounds.map(g=>contrast(c,g)));
  if(!grounds.length||worst(fg)>=need)return fg;
  const ends=['#000000','#FFFFFF'].filter(e=>worst(e)>=need);
  if(!ends.length)return worst('#000000')>=worst('#FFFFFF')?'#000000':'#FFFFFF';
  let best=null;
  ends.forEach(e=>{let lo=0,hi=1;
    for(let i=0;i<12;i++){const m=(lo+hi)/2;if(worst(mix(fg,e,m))>=need)hi=m;else lo=m}
    const c=mix(fg,e,hi);if(!best||contrast(c,fg)<contrast(best,fg))best=c});
  return best;
}

function liftAll(fg,need,grounds){
  let out=fg;
  grounds.forEach(g=>{if(g&&/^#/.test(g)){const c=lift(fg,g,need);
    if(contrast(c,fg)>contrast(out,fg))out=c}});
  return out;
}

/* The semantic tokens. Two halves, and the split matters:

   COLOUR — derived from the four base colours, so a theme or a palette edit
   repaints them. Components read these, never a hex code.

   MEASUREMENT — spacing, type, depth, corners, touch, motion. Identical in
   every theme, because a theme changes what an app looks like, never how far
   apart things sit or how big a thumb target is.

   Add to either list only if a component genuinely cannot be built from what
   is already here. */
function tokens(base,cut,ranks,skin){
  const{bg,panel,accent,text}=base;
  const t={
    '--bg':bg,'--surface-1':panel,'--surface-2':mix(panel,text,.07),'--surface-3':mix(panel,text,.15),
    '--overlay':mix(bg,'#000000',.25),
    /* Secondary text used to sit 32% and 56% of the way toward the
        background, which is the textbook way to build hierarchy with colour.
        It also meant a label never looked white on a screen that is meant to
        look white. Pulled most of the way back: hierarchy now comes from size
        and weight, which it should have been doing more of anyway. */
    '--text-1':text,'--text-2':mix(text,bg,.12),'--text-muted':mix(text,bg,.34),'--text-inverse':bg,
    '--border':mix(panel,text,.13),'--border-strong':mix(panel,text,.28),'--focus':accent,
    '--accent':accent,'--accent-hover':mix(accent,text,.22),'--accent-fg':readable(accent),
    '--success':'#5FE39B','--warn':'#F2C14E','--danger':'#FF6B6B','--info':'#6C8CFF',
    '--data-1':accent,'--data-2':mix(accent,'#6C8CFF',.6),'--data-3':'#C79BF0',
    '--data-4':'#5FE39B','--data-5':'#F2C14E','--data-6':'#FF9F6B',
    '--radius-sm':'4px','--radius-md':'10px','--border-width':'1px','--cut':cut||'10px',
    '--font-display':"'Chakra Petch','Rajdhani',system-ui,sans-serif",
    '--font-body':"'Inter Tight','Inter',system-ui,-apple-system,sans-serif",
    '--font-mono':"'JetBrains Mono','SF Mono',ui-monospace,monospace",
    '--dur-fast':'140ms','--dur-slow':'420ms'
  };

  /* ══════════════ the measurement layer ══════════════
     Refactoring UI, chapters "Establish a spacing and sizing system" and
     "Establish a type scale". These are the same in every theme on purpose —
     a theme changes what an app looks like, never how far apart things sit.
     Nothing here reads a colour, so a palette edit cannot disturb it.        */

  /* No two steps are closer than about 25%, which is the whole point: at the
     small end four pixels is a third of the value, at the large end it is
     invisible. A linear scale gives you nothing to choose between.           */
  const SPACE=['4px','8px','12px','16px','24px','32px','48px','64px','96px','128px'];
  SPACE.forEach((v,i)=>{t['--s-'+(i+1)]=v});
  t['--gutter']='var(--s-4)';           /* the standard edge margin of a screen */

  /* Hand-picked, not modular: a ratio gives you 31.25px and no size between
     12 and 16, which is exactly the size you always end up wanting.          */
  const TYPE=['12px','14px','16px','18px','20px','24px','30px','36px','48px'];
  TYPE.forEach((v,i)=>{t['--f-'+(i+1)]=v});
  t['--lh-tight']='1.25';t['--lh-body']='1.6';t['--lh-loose']='1.75';
  /* Two weights is enough for interface work, and nothing under 400 —
     lighter text is a job for a softer colour, not a thinner stroke.         */
  t['--w-body']='500';t['--w-bold']='700';
  t['--track-cap']='.18em';t['--track-tight']='-.01em';

  /* Depth. Two parts each: a large soft cast from the light source, and a
     tight dark one for the ambient shadow trapped under the edge. The tight
     part fades as the element rises and is gone by the top of the ladder,
     because a thing far from the surface has no contact shadow left.         */
  const dark=lum(bg)<.5;
  const sh=a=>'rgba(0,0,0,'+Math.min(.92,+(a*(dark?2:1)).toFixed(3))+')';
  t['--e-1']='0 1px 3px '+sh(.12)+', 0 1px 2px '+sh(.24);
  t['--e-2']='0 3px 6px '+sh(.15)+', 0 2px 4px '+sh(.12);
  t['--e-3']='0 10px 20px '+sh(.15)+', 0 3px 6px '+sh(.10);
  t['--e-4']='0 15px 25px '+sh(.15)+', 0 5px 10px '+sh(.05);
  t['--e-5']='0 20px 40px '+sh(.20);
  /* A one-pixel lit edge along the top. Cheap, and it is what stops a card on
     a dark theme from reading as a flat rectangle. */
  t['--rim']=dark?'inset 0 1px 0 rgba(255,255,255,.055)':'inset 0 1px 0 rgba(255,255,255,.75)';

  /* Corners and the two sizes a phone needs that a desktop does not. */
  t['--radius-lg']='16px';t['--radius-full']='999px';t['--radius-sheet']='20px';

  /* Touch. 44 is the smallest square a thumb hits reliably; it is a hit area,
     not a visual size, so a small control can still look small.              */
  t['--tap']='44px';

  /* Safe areas as plain values, so no app writes env() itself and every app
     gets the notch, the Dynamic Island and the home indicator for free.      */
  t['--safe-t']='env(safe-area-inset-top,0px)';
  t['--safe-r']='env(safe-area-inset-right,0px)';
  t['--safe-b']='env(safe-area-inset-bottom,0px)';
  t['--safe-l']='env(safe-area-inset-left,0px)';

  /* Motion. Fast enough to feel like a response, never like a performance.
     The sheet curve is the one iOS uses: leaves quickly, lands softly.       */
  t['--dur-tap']='90ms';t['--dur-med']='240ms';t['--dur-sheet']='360ms';
  t['--ease-out']='cubic-bezier(.2,0,0,1)';
  t['--ease-in']='cubic-bezier(.4,0,1,1)';
  t['--ease-sheet']='cubic-bezier(.32,.72,0,1)';
  // Rank colours are deliberately fixed across every skin, so a letter grade
  // means the same thing wherever it appears.
  // ARC hand-picks a six-colour chart ramp per theme. If a skin supplies one, use it;
  // otherwise fall back to deriving from the accent.
  /* A theme may hand-pick six colours. If it does not, they are worked out
     from its accent and its page, which is almost always the better answer. */
  if(skin&&Array.isArray(skin.ramp))skin.ramp.slice(0,6).forEach((c,i)=>{t['--data-'+(i+1)]=c});
  else autoRamp(base).forEach((c,i)=>{t['--data-'+(i+1)]=c});
  // Explicit overrides win over anything derived.
  if(skin&&skin.overrides)Object.assign(t,skin.overrides);


  // Texture layer: fonts and corner shape per skin.
  if(skin&&skin.texture){const x=skin.texture;
    if(x.display)t['--font-display']=x.display;
    if(x.body)t['--font-body']=x.body;
    if(x.cut)t['--cut']=x.cut;
    // Texture as plain values, so no app writes theme-specific CSS.
    t['--tex-image']=x.image||'none';
    t['--tex-size']=x.size||'auto';}
  if(!t['--tex-image']){t['--tex-image']='none';t['--tex-size']='auto'}

  /* ══════════════ the feel layer ══════════════
     Everything above this point is identical in every theme. Everything below
     it a theme may change, and these are the levers that make one theme feel
     unlike another rather than merely look recoloured.

     Deliberately NOT here: the spacing scale and the 44px tap target. A theme
     may change how a box is drawn. It may never move a box or shrink a thumb
     target, because that is how a theme quietly becomes a layout bug you only
     find on a phone.                                                         */

  /* Corners. One number per theme and the whole family follows it.

     The ratios are picked so that cut:10 reproduces the old hardcoded values
     exactly — 4, 10, 16, 20 — which is the point: a theme that does not set
     `cut` renders precisely as it did before. Until now `--cut` was read by no
     file in the repo, so every theme's corner setting was dead. Chalkboard
     asked for square corners for months and got 16px cards.
     --radius-full stays a pill forever; a theme does not get to un-round an
     avatar or a toggle track.                                                */
  const cutPx = Math.max(0, parseFloat(t['--cut']) || 0);
  const rad = m => Math.round(cutPx * m) + 'px';
  t['--radius-sm'] = rad(.4);  t['--radius-md']    = rad(1);
  t['--radius-lg'] = rad(1.6); t['--radius-sheet'] = rad(2);
  t['--radius-full'] = '999px';

  /* Border weight. A 1px hairline and a 2px drawn line are different products.
     Also read by nothing until now, for the same reason.                     */
  /* `!= null`, not truthiness: weight 0 is a theme asking for NO border, and a
     falsy check silently handed it 1px instead. Blocks has been asking for
     zero and getting a hairline since the day it was written. */
  t['--border-width'] =
    (skin && skin.weight != null ? skin.weight : 1) + 'px';

  /* Depth — the strongest lever here. The same card in the same colours reads
     as glass, as paper, as a stamped metal plate or as a lit sign depending
     only on this. Every app already reads --e-1..5 and --rim, so a theme gets
     the whole suite repainted without any app changing a line.

     `plate` is measured from the PANEL, not the page. A bevel is drawn on the
     surface it sits on, and a theme can perfectly well hang light plates on a
     dark page — which is exactly what a game window does.                    */
  const darkPlate = lum(panel) < .5;
  const depth = (skin && skin.depth) || 'soft';
  if (depth === 'flat') {
    /* Nothing floats. Separation comes from fill and border alone, which is
       what a printed or a hand-drawn interface actually does.                */
    for (let i = 1; i <= 5; i++) t['--e-' + i] = 'none';
    t['--rim'] = 'none';
  } else if (depth === 'bevel') {
    /* A lit top-left edge and a shaded bottom-right one, drawn inside the box.
       This is the entire trick behind a 90s game panel: the surface is not
       hovering above the page, it is a plate with thickness.                 */
    const lit = darkPlate ? 'rgba(255,255,255,.30)' : 'rgba(255,255,255,.90)';
    const shd = darkPlate ? 'rgba(0,0,0,.62)'       : 'rgba(0,0,0,.38)';
    const bev = w => 'inset ' + w + 'px ' + w + 'px 0 ' + lit +
                   ', inset -' + w + 'px -' + w + 'px 0 ' + shd;
    t['--e-1'] = bev(1); t['--e-2'] = bev(1); t['--e-3'] = bev(2);
    t['--e-4'] = bev(2); t['--e-5'] = bev(2) + ', 0 6px 18px ' + sh(.30);
    t['--rim'] = 'none';
    /* The inverse, for anything that should read as pressed in rather than
       standing out: a button under the finger, an input well, a track.       */
    t['--bevel-in'] = 'inset 1px 1px 0 ' + shd + ', inset -1px -1px 0 ' + lit;
  } else if (depth === 'glow') {
    /* Light comes off the element instead of falling onto it. */
    const rgb = hex2rgb(accent).join(',');
    const glow = (a, b) => '0 0 ' + b + 'px rgba(' + rgb + ',' + a + ')';
    t['--e-1'] = glow(.14, 6);  t['--e-2'] = glow(.20, 12);
    t['--e-3'] = glow(.28, 22); t['--e-4'] = glow(.34, 34);
    t['--e-5'] = glow(.40, 48);
    t['--rim'] = 'inset 0 1px 0 rgba(255,255,255,.10)';
  }
  if (!t['--bevel-in']) t['--bevel-in'] = 'none';

  /* ══════════════ material ══════════════
     Tom, 2026-09-15, holding BLOCK's tinted rows up against the home screen:
     "contrast that to the flatness of everywhere else." BLOCK drew each block
     as a plate in its own colour: a gradient from the tint down to the card,
     a lit top edge, a border mixed from the tint, and a shadow under it. That
     was BLOCK's own CSS, so nothing else could wear it. It is a theme lever
     now, and every app gets it by drawing a card with these three:

       background: var(--plate);
       border: var(--border-width) solid var(--plate-edge);
       box-shadow: var(--plate-lift);

     The tint is `--c`, set on the element by the app (BLOCK's rows already
     carry one; a home widget carries its app's colour), and the accent when
     it carries none. Three materials: `flat` resolves to exactly what a card
     was before this existed, so a theme that says nothing changes nothing;
     `plate` is BLOCK's recipe; `glass` is a thinner tint with a lit rim, the
     look System paints by hand. Measured from BLOCK, not eyeballed: 26% and
     13% for the gradient, 40% for the edge, 62% for the top line, 22% for
     the contact shadow. */
  /* The tokens are the AMOUNTS, and the drawing is the `.mb-plate` rule in
     materialCSS below. They cannot be one thing: a token holding
     `var(--c)` is resolved where the token is declared, on the root, where
     there is no --c, so every plate came out in the accent whatever colour
     the element carried. That was watched on the home screen on 2026-09-15.
     A rule resolves --c on the element it lands on, which is the point. */
  /* Two surfaces, and which is which matters. Tom, 2026-09-15, on the first
     try: "the new material looks worse, still not the same as native BLOCK."
     It had tinted the whole card. BLOCK does the opposite: the card (its
     lane) is a dark translucent GLASS over the page's wash, solid at 75% at
     the top and 55% at the bottom, with a hairline; only the ROWS inside it
     are tinted PLATES. A plate is a small thing in its own colour. A card is
     the quiet glass it sits on. */
  const material = (skin && skin.material) || 'flat';
  /* The depth family's own shadow and rim, as one value that is never the
     word `none`: a shadow list holding `none` is thrown out whole by the
     browser, and on a flat-depth theme both tokens are `none`. */
  const soft = [t['--e-2'], t['--rim']].filter(v => v && v !== 'none').join(', ') || '0 0 0 transparent';
  const M = material === 'plate' ? { tint: 26, tint2: 13, edge: 40, rim: 62, under: 22, shadow: '0 4px 12px ' + sh(.18), solid1: 75, solid2: 55 }
    : material === 'glass' ? { tint: 12, tint2: 3, edge: 30, rim: 35, under: 0, shadow: '0 8px 24px ' + sh(.15), solid1: 60, solid2: 40 }
    /* flat: no tint anywhere and a solid card, so both are exactly as they
       were, with the depth family's own shadow and rim */
    : { tint: 0, tint2: 0, edge: 0, rim: 0, under: 0, shadow: soft, solid1: 100, solid2: 100 };
  t['--plate-tint'] = M.tint + '%'; t['--plate-tint-2'] = M.tint2 + '%';
  t['--plate-edge'] = M.edge + '%'; t['--plate-rim'] = M.rim + '%';
  t['--plate-under'] = M.under + '%'; t['--plate-shadow'] = M.shadow;
  t['--card-solid'] = M.solid1 + '%'; t['--card-solid-2'] = M.solid2 + '%'; t['--card-shadow'] = soft;
  t['--material'] = material;

  /* B4, 2026-10-05: a hard offset shadow, a sticker on a board. It replaces
     the depth family's shadows, at the theme's offset on a card and a little
     under half of it on a row, and never blurs. */
  const hard = skin && skin.shadow;
  if (hard && hard.kind === 'hard' && /^#[0-9a-f]{3,8}$/i.test(String(hard.color || '#000000'))) {
    const hx = isFinite(+hard.x) ? +hard.x : 6, hy = isFinite(+hard.y) ? +hard.y : 6, hc = hard.color || '#000000';
    const at = f => Math.round(hx * f) + 'px ' + Math.round(hy * f) + 'px 0 ' + hc;
    t['--e-1'] = at(.43); t['--e-2'] = at(.57); t['--e-3'] = at(1); t['--e-4'] = at(1); t['--e-5'] = at(1);
    /* never the word none: a shadow list holding it is thrown out whole */
    t['--card-shadow'] = at(1); t['--plate-shadow'] = at(.43); t['--rim'] = '0 0 0 transparent';
  }

  /* Letter spacing. On a short leash on purpose. This is the one lever that
     can quietly wreck a line of text at a width nobody happened to test, so a
     theme gets the two tokens it already had plus body, and no more.         */
  const tr = (skin && skin.track) || {};
  /* Clamped, not just documented. Letter spacing was the biggest reason the
     same button measured 73px in one theme and 124px in another: at .22em a
     six-letter label is a third wider than at zero. A theme may still set the
     tone; it may not stretch a control out of shape. */
  const capEm = (v, max) => {
    const n = parseFloat(v);
    if (!isFinite(n)) return v;
    const unit = String(v).trim().replace(/^[-+0-9.]+/, '') || '';
    const held = Math.max(-max, Math.min(max, n));
    return held === n ? v : (held + (unit || 'em'));
  };
  if (tr.cap   != null) t['--track-cap']   = capEm(tr.cap, .14);
  if (tr.tight != null) t['--track-tight'] = capEm(tr.tight, .05);
  t['--track-body'] = tr.body != null ? capEm(tr.body, .04) : '0';

  /* Motion. A theme sets its own tempo and curve: a 90s panel snaps because it
     has no transition to speak of, a hand-drawn theme can afford to be soft. */
  const mo = (skin && skin.motion) || {};
  ['tap', 'fast', 'med', 'slow', 'sheet'].forEach(k => {
    if (mo[k] != null) t['--dur-' + k] = mo[k];
  });
  if (mo.ease) t['--ease-out'] = mo.ease;

  /* Explicit overrides win over everything, including the feel layer, so a
     theme always has a last word on any single token. */
  if (skin && skin.overrides) Object.assign(t, skin.overrides);
  Object.entries(ranks||FALLBACK.ranks).forEach(([k,v])=>{t['--rank-'+k]=v});

  /* ══════════════ the contrast floor ══════════════
     Last of everything, so it catches a derived value, a feel-layer value and
     a hand-written override alike.

     Every text colour is pushed away from what it will sit on until it clears
     4.5, and no further. Only lightness moves; hue and saturation are left
     alone, so a theme keeps its character and stops being a hazard. A theme
     that already passes comes back exactly as its author wrote it, which is
     fourteen of the eighteen.

     Four grounds, not one. Text lands on the page, on a card, on a recessed
     row and on a raised button face, and checking only the page was not
     enough: Sketch's secondary text measured 4.52 against its page and 4.25
     against a tile, so the page-only version left it alone and thirteen
     elements on one screen still failed.

     The accent is floored to the reading ratio rather than the graphic one.
     It is a fill most of the time and a word some of the time, and the places
     it is a word — a logo, a live number, the active tab — are the places
     anyone looks first.

     ── what this cannot reach ──
     A theme may bring its own stylesheet, and five of them do. A colour
     painted there is painted on an element, not held in a token, so no amount
     of token arithmetic can see it. Those are reported by Skins.audit() and
     shown in STYLE rather than silently corrected, because the fix belongs in
     the theme.

     The chart ramp, the four meaning colours and the ranks are floored too,
     to 3 rather than 4.5, at the end (the marks block below). Every
     measurement passes through untouched. */
  const nudged=[];
  /* and, on a theme that colours every card, each of those colours and the
     page's own spots, since words land on them too */
  const tinted=skin&&skin.cards&&skin.cards.every===true
    ?(skin.cards.colors||[]).concat(((skin.page||{}).spots||[]).map(x=>x&&x.c),(skin.page||{}).colors||[]).filter(c=>/^#[0-9a-f]{6}$/i.test(String(c||''))):[];
  const GROUND=()=>[t['--bg'],t['--surface-1'],t['--surface-2'],t['--surface-3']].concat(tinted);
  const floorIt=(k,against,need)=>{
    const was=t[k];
    if(!/^#/.test(String(was)))return;
    const now=against==='ground'?liftAll(was,need,GROUND()):lift(was,t[against],need);
    if(now!==was){
      const had=against==='ground'
        ? Math.min.apply(null,GROUND().filter(g=>g&&/^#/.test(g)).map(g=>contrast(was,g)))
        : contrast(was,t[against]);
      t[k]=now;nudged.push({token:k,was:was,now:now,need:need,had:+had.toFixed(2)});
    }
  };
  floorIt('--text-1','ground',4.5);
  floorIt('--text-2','ground',4.5);
  floorIt('--text-muted','ground',4.5);
  floorIt('--accent','ground',4.5);
  floorIt('--accent-fg','--accent',4.5);
  floorIt('--focus','--bg',3);

  /* A surface that can hold no text at all. Not a matter of taste: if neither
     pure white nor pure black clears 4.5 on it, then nothing does, and every
     word printed there is unreadable whatever the text colour says. Minecraft
     2's recessed row was a mid grey exactly there.

     This is the only case where a background is moved rather than a word,
     because it is the only case where moving the word cannot work. It steps
     away from the reading colour by the smallest amount that clears. */
  ['--surface-1','--surface-2','--surface-3'].forEach(k=>{
    const was=t[k]; if(!/^#/.test(String(was)))return;
    if(contrast('#FFFFFF',was)>=4.5||contrast('#000000',was)>=4.5)return;
    const now=lift(was,t['--text-1'],4.5);
    if(now!==was){t[k]=now;
      nudged.push({token:k,was:was,now:now,need:4.5,
        had:+contrast(was,t['--text-1']).toFixed(2),deadEnd:true})}
  });

  /* Marks: the meaning colours, the chart ramp and the rank colours, floored
     to 3 to 1, the graphic ratio, on the same four grounds. Added 2026-10-22:
     LOG, QUESTS, STATUS and KITCHEN moved meaning off words and onto dots,
     lines and rings beside them, and on Craft Day those marks measured 1.0 to
     1.2 and vanished (--danger 1.06 on the page, --data-3 1.00 on a row).
     After the surfaces, so it measures the grounds as they finally are. Same
     rule as the words: only lightness moves, and a mark that already clears
     all four comes back exactly as written, which keeps Block untouched. */
  /* One push that clears all four at once, not the biggest of four pushes:
     on a theme whose grounds sit either side of a mark (Craft Day's greys,
     Craft's brown page under a grey card) the biggest push went one way and
     failed the ground on the other side. */
  const marks=['--success','--warn','--danger','--info','--data-1','--data-2','--data-3',
   '--data-4','--data-5','--data-6'].concat(Object.keys(t).filter(k=>/^--rank-/.test(k)));
  const grounds=GROUND().filter(g=>g&&/^#/.test(g));
  marks.forEach(k=>{const was=t[k];if(!/^#/.test(String(was)))return;
    const now=liftEvery(was,3,grounds);if(now===was)return;
    t[k]=now;nudged.push({token:k,was:was,now:now,need:3,
      had:+Math.min.apply(null,grounds.map(g=>contrast(was,g))).toFixed(2),mark:true})});
  if(nudged.length)t['--mb-nudged']=JSON.stringify(nudged);

  return t;
}

/* ══════════════ THE SCENE: what a theme draws behind every screen ══════════════
   A2 (2026-10-01) put the Pattern on one shared layer. B1 to B6 (2026-10-05,
   Tom: "Give STYLE real controls for those looks, so nobody needs CSS for
   them") add the rest of what Sunset, Cloud and Pop had to type in by hand:
   a page fill (a gradient or a mesh of soft spots), a sun and a horizon grid
   behind everything, glass, card colours that cycle, and titles and numbers
   that glow. Each is a field on the theme; this turns the fields into one
   stylesheet, `#skin-scene-css`, rewritten on every apply and put between
   the material and the theme's own CSS, so a theme's own CSS still wins.

   Two layers, both fixed, both under everything and never in the way of a
   tap: `body::before` is the page fill, the horizon grid and the sun, and
   `body::after` is the Pattern, above them. The body is its own stack, so
   both sit ON the body's background, never under it. Only a hex colour is
   ever written into the stylesheet; anything else in a field is ignored. */
const sceneHex=c=>/^#[0-9a-f]{3,8}$/i.test(String(c||''))?String(c):null;
const sceneNum=(v,lo,hi,d)=>{if(v==null||v==='')return d;v=+v;return isFinite(v)?Math.max(lo,Math.min(hi,v)):d};
const sceneSvg=svg=>'url("data:image/svg+xml,'+encodeURIComponent(svg)+'")';
/* B1: the page. A gradient of two to six colours at an angle, or a mesh of
   soft spots over the page colour. Sunset's sky has six stops, which is why
   a gradient takes six and not four. */
function scenePage(pg){
  if(!pg||!pg.kind)return [];
  if(pg.kind==='gradient'){
    const cs=(pg.colors||[]).map(sceneHex).filter(Boolean).slice(0,6);
    if(cs.length<2)return [];
    const st=Array.isArray(pg.stops)&&pg.stops.length===cs.length?pg.stops:cs.map((c,i)=>Math.round(i*100/(cs.length-1)));
    return [{img:'linear-gradient('+sceneNum(pg.angle,0,360,180)+'deg,'+cs.map((c,i)=>c+' '+sceneNum(st[i],0,100,0)+'%').join(',')+')',size:'100% 100%',pos:'0 0'}];
  }
  if(pg.kind==='mesh'){
    const sp=(pg.spots||[]).filter(x=>x&&sceneHex(x.c)).slice(0,5);
    if(!sp.length)return [];
    return sp.map(x=>{const r=sceneNum(x.r,10,90,44);
      return {img:'radial-gradient('+r+'% '+(r+4)+'% at '+sceneNum(x.x,0,100,50)+'% '+sceneNum(x.y,0,100,50)+'%,'+x.c+' 0%,transparent 100%)',size:'100% 100%',pos:'0 0'}})
      .concat([{img:'linear-gradient(var(--bg),var(--bg))',size:'100% 100%',pos:'0 0'}]);
  }
  return [];
}
/* B2: a striped disc on the horizon. Colours top to bottom, its middle
   `x` percent across, its bottom `bottom` vh above the screen's foot, `size`
   vh across, and a glow in its last colour unless it names one. */
function sceneSun(sun){
  if(!sun||sun.on===false)return null;
  const cs=(sun.colors||[]).map(sceneHex).filter(Boolean).slice(0,4);
  if(!cs.length)return null;
  const glow=sceneHex(sun.glow)||cs[cs.length-1],S=sceneNum(sun.size,10,90,44),X=sceneNum(sun.x,0,100,50),B=sceneNum(sun.bottom,0,90,21);
  const stops=cs.map((c,i)=>'<stop offset="'+(cs.length>1?Math.round(i*100/(cs.length-1)):0)+'%" stop-color="'+c+'"/>').join('');
  let bars='<rect x="0" y="0" width="100" height="50" fill="#fff"/>';
  for(let y=0;y<100;y+=4.2)if(y+2.6>50)bars+='<rect x="0" y="'+Math.max(50,y).toFixed(1)+'" width="100" height="'+(y+2.6-Math.max(50,y)).toFixed(1)+'" fill="#fff"/>';
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="-60 -60 220 220"><defs>'+
    '<linearGradient id="g" x1="0" y1="0" x2="0" y2="1">'+stops+'</linearGradient>'+
    '<mask id="m" maskUnits="userSpaceOnUse" x="-60" y="-60" width="220" height="220">'+bars+'</mask>'+
    '<filter id="f" x="-60" y="-60" width="220" height="220" filterUnits="userSpaceOnUse"><feDropShadow dx="0" dy="0" stdDeviation="4.8" flood-color="'+glow+'" flood-opacity="'+sceneNum(sun.glowAlpha,0,1,.55)+'"/></filter></defs>'+
    '<g mask="url(#m)" opacity="'+sceneNum(sun.opacity,0,1,.9)+'"><g filter="url(#f)"><circle cx="50" cy="50" r="50" fill="url(#g)"/></g></g></svg>';
  return {img:sceneSvg(svg),size:(S*2.2)+'vh '+(S*2.2)+'vh',
    pos:'calc('+X+'vw - '+(S*1.1)+'vh) calc(100vh - '+(B+S*1.6)+'vh)'};
}
/* B2: a floor in perspective, lines running to a point above it. `height`
   vh tall, lines in `color` at `opacity`, the floor shaded down to `floor`. */
function sceneGrid(gr,bg){
  if(!gr||gr.on===false)return null;
  const c=sceneHex(gr.color);if(!c)return null;
  const o=sceneNum(gr.opacity,0,1,.75),H=sceneNum(gr.height,5,60,30),fl=sceneHex(gr.floor)||sceneHex(bg)||'#000000';
  let ln='';
  for(let k=-14;k<=14;k++){const xb=800+k*104,xt=xb+(800-xb)*300/1100;ln+='<line x1="'+xb.toFixed(0)+'" y1="300" x2="'+xt.toFixed(0)+'" y2="0"/>'}
  for(let k=0;k<24;k++){const y=300/(1+k*.38);if(y<3)break;ln+='<line x1="0" y1="'+y.toFixed(1)+'" x2="1600" y2="'+y.toFixed(1)+'"/>'}
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 300" preserveAspectRatio="none"><defs>'+
    '<linearGradient id="d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+fl+'" stop-opacity=".2"/><stop offset="1" stop-color="'+fl+'" stop-opacity=".95"/></linearGradient>'+
    '<linearGradient id="h" x1="0" y1="1" x2="0" y2="0"><stop offset=".35" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>'+
    '<mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="1600" height="300"><rect width="1600" height="300" fill="url(#h)"/></mask></defs>'+
    '<g mask="url(#m)"><rect width="1600" height="300" fill="url(#d)"/><g stroke="'+c+'" stroke-opacity="'+o+'" stroke-width="2" vector-effect="non-scaling-stroke">'+ln+'</g></g></svg>';
  return {img:sceneSvg(svg),size:'160vw '+H+'vh',pos:'50% 100%'};
}
function sceneText(s){
  s=s||{};
  let css='body{isolation:isolate}'+
    'body::after{content:"";position:fixed;top:0;left:0;right:0;bottom:0;z-index:-1;'+
      'pointer-events:none;background-image:var(--tex-image);background-size:var(--tex-size)}';
  const sc=s.scene||{};
  /* top first: the sun stands in front of the grid, and both on the page */
  const L=[sceneSun(sc.sun),sceneGrid(sc.grid,s.base&&s.base.bg)].filter(Boolean).concat(scenePage(s.page));
  if(L.length){
    const still=!(s.page&&s.page.fixed===false);
    css+='body::before{content:"";position:'+(still?'fixed':'absolute')+';top:0;left:0;right:0;'+(still?'bottom:0':'min-height:100%')+
      ';z-index:-1;pointer-events:none;background-repeat:no-repeat;background-image:'+L.map(x=>x.img).join(',')+
      ';background-size:'+L.map(x=>x.size).join(',')+';background-position:'+L.map(x=>x.pos).join(',')+'}';
  }
  /* B3: glass on the cards, the sheets and the dock */
  const gl=s.glass;
  if(gl){
    const b=sceneNum(gl.blur,0,30,0),tint=sceneHex(gl.tint),a=sceneNum(gl.alpha,0,100,70);
    if(b||tint)css+='.mb-card,.card,.mb-sheet,.mb-menu,nav,#nav,#tabs{'+
      (b?'-webkit-backdrop-filter:blur('+b+'px) saturate(1.35);backdrop-filter:blur('+b+'px) saturate(1.35);':'')+
      (tint?'background:color-mix(in srgb,'+tint+' '+a+'%,transparent);':'')+'}';
  }
  /* B5: every Main Menu card the next colour, the theme's own six or the
     chart colours mixed into the card so words still read on them */
  const cc=s.cards;
  if(cc&&cc.kind==='cycle'){
    const own=(cc.colors||[]).map(sceneHex).filter(Boolean);
    const fill=i=>own.length?own[i%own.length]:'color-mix(in srgb,var(--data-'+(i+1)+') '+sceneNum(cc.mix,10,100,35)+'%,var(--surface-1))';
    /* `every`: the cards inside the apps too, not only Main Menu's (Tom,
       2027-01-01: themes "cover everything"), each running from a lighter
       tint of its colour down to the colour. In an app the colour steps on
       across a row of columns as well as down one, or an app laid out as
       columns of one card each came out all one colour. A tile takes a
       colour when it stands on the page or on a white card, and a see-through
       white on a coloured one. */
    const wide=cc.every===true,N=own.length||6,
      paint=i=>wide?'linear-gradient(170deg,color-mix(in srgb,'+fill(i)+' 62%,#ffffff),'+fill(i)+')':fill(i);
    if(wide){
      for(let i=0;i<6;i++)css+='.tile:nth-child(6n+'+(i+1)+'){background:'+paint(i)+'}';
      for(let p=0;p<3;p++)for(let i=0;i<6;i++){
        const at=q=>':nth-child(3n+'+(p+1)+')>'+q+':nth-child(6n+'+(i+1)+')',k=(p+i+1)%N;
        css+=at('.card')+','+at('.mb-card')+'{background:'+paint(k)+'}';
        if(!/^#f{3}(f{3})?$/i.test(own[k]||''))css+=at('.card')+' .tile,'+at('.mb-card')+' .tile{background:rgba(255,255,255,.62)}';
      }
    }
    for(let i=0;i<6;i++)css+='#grid > .w:nth-child(6n+'+(i+1)+'){background:'+paint(i)+'}';
  }
  /* B6: titles solid, in a gradient or glowing, and numbers that glow */
  const ti=s.titles||{},T='.w-head,h2,.logo .wm';
  if(ti.kind==='gradient'){
    const cs=(ti.colors||[]).map(sceneHex).filter(Boolean).slice(0,4);
    const st=Array.isArray(ti.stops)&&ti.stops.length===cs.length?ti.stops:null;
    if(cs.length>=2)css+=T+'{background:linear-gradient(180deg,'+cs.map((c,i)=>c+(st?' '+sceneNum(st[i],0,100,0)+'%':'')).join(',')+');-webkit-background-clip:text;background-clip:text;color:transparent}.logo .wm b{color:transparent}';
  }else if(ti.kind==='glow')css+=T+'{text-shadow:0 0 12px color-mix(in srgb,var(--accent) 70%,transparent)}';
  if(ti.numGlow)css+='.ring .num,.stat b,.num{text-shadow:0 0 14px color-mix(in srgb,var(--accent) 85%,transparent),0 0 2px color-mix(in srgb,white 60%,transparent)}';
  return css+'@media print{body::before,body::after{display:none}}';
}

const Skins={
  data:FALLBACK, current:null,
  /* The embedded copy, exposed so _smoke.html can prove it still matches
     skins.json. Two copies of the same data is a smell; a check that fails
     the moment they disagree is what makes it a safe one. */
  builtin:FALLBACK,
  async load(url){
    try{const r=await fetch(url||'../shared/skins.json',{cache:'no-cache'});
      if(r.ok){const j=await r.json();if(j&&Array.isArray(j.skins)&&j.skins.length)this.data=j}
    }catch(e){/* offline or file:// — built-ins carry it */}
    return this.data;
  },
  /* skins.json is the FACTORY set and is never written to. A saved theme is a
     row, and a row with the same id as a factory theme replaces it — which is
     how a built-in theme becomes editable without the file changing. Deleting
     the row is the reset. */
  list(){
    const out=this.data.skins.slice(), at={};
    out.forEach((s,i)=>{at[s.id]=i});
    this.customs().forEach(s=>{
      if(at[s.id]!=null)out[at[s.id]]=s; else out.push(s)});
    return out;
  },
  get(id){return this.list().find(s=>s.id===id)||this.data.skins[0]},
  /* The untouched factory version, for "reset this theme". */
  factory(id){return this.data.skins.filter(s=>s.id===id)[0]||null},
  isEdited(id){return this.customs().some(s=>s.id===id)},

  /* Saved themes are ROWS when the store is there — one row per theme, each
     with its own updated_at, so two devices that each made a different theme
     both keep theirs.

     The old shape was every custom theme in a single JSON array under one
     localStorage key. That is one blob with last-write-wins over the whole
     set, which is the precise failure this suite was built to avoid. Rows and
     the old key are merged with rows winning, so an existing custom theme
     keeps working and upgrades itself the first time it is saved. */
  customs(){
    let old=[];
    try{old=JSON.parse(localStorage.getItem('suite_skins_custom')||'[]')||[]}catch(e){}
    let rows=[];
    try{
      if(typeof Rec!=='undefined'&&typeof Rec.map==='function'){
        const m=Rec.map('skin')||{};
        rows=Object.keys(m).map(k=>Object.assign({},m[k],{id:k,custom:true}));
      }
    }catch(e){}
    if(!rows.length)return old;
    const seen={};rows.forEach(s=>{seen[s.id]=1});
    return rows.concat(old.filter(s=>!seen[s.id]));
  },
  saveCustom(skin){
    try{
      if(typeof Rec!=='undefined'&&typeof Rec.set==='function'){
        const p=Object.assign({},skin);delete p.id;delete p.custom;
        Rec.set('skin',null,skin.id,p);
        return skin;
      }
    }catch(e){}
    const all=this.customs().filter(s=>s.id!==skin.id);all.push(skin);
    try{localStorage.setItem('suite_skins_custom',JSON.stringify(all))}catch(e){}
    return skin;
  },
  forget(id){
    /* The row is the real one. */
    try{if(typeof Rec!=='undefined'&&typeof Rec.del==='function')Rec.del('skin',null,id)}catch(e){}
    /* Then prune the legacy blob, and ONLY prune it.
       This used to write customs() back into that key, which quietly copied
       every row-backed theme into the old store on every delete. Deleting one
       theme therefore made stale duplicates of all the others, and those
       duplicates are exactly the sort of thing that reappears later with no
       explanation. Read the key, remove this id, put it back. Nothing else. */
    try{
      const raw=JSON.parse(localStorage.getItem('suite_skins_custom')||'[]')||[];
      const left=raw.filter(s=>s&&s.id!==id);
      if(left.length)localStorage.setItem('suite_skins_custom',JSON.stringify(left));
      else localStorage.removeItem('suite_skins_custom');
    }catch(e){}
  },
  /* Every theme that is yours rather than the factory's. */
  minesOnly(){return this.list().filter(s=>!this.factory(s.id))},
  custom(base,name,cut){return{id:'custom-'+Date.now().toString(36),name:name||'Custom',
    mode:lum(base.bg)>.5?'light':'dark',cut:cut||'10px',base:base,custom:true}},
  tokensFor(skin){return tokens(skin.base,skin.cut,this.data.ranks,skin)},

  /* ---- the colour layer ----------------------------------------------
     A skin is the THEME: structure, fonts, corners, texture, default colours.
     A palette sits on top of one skin and is the six named fields plus the six
     node colours, saved per skin in 'suite_palettes'. Same split ARC uses and
     the same field names, so a palette means the same thing in either place.
     A skin nobody has edited paints exactly as this file describes. */
  FIELDS:[['bg','Canvas background'],['panel','Card fill'],['line','Card border'],
          ['ink','Text'],['mut','Secondary text'],['acc','Accent — buttons, selection']],
  defaultsFor(idOrSkin){
    const s=typeof idOrSkin==='string'?this.get(idOrSkin):idOrSkin,t=this.tokensFor(s);
    return {bg:t['--bg'],panel:t['--surface-1'],line:t['--border'],ink:t['--text-1'],
      mut:t['--text-2'],acc:t['--accent'],colors:[1,2,3,4,5,6].map(i=>t['--data-'+i])};
  },
  palettes(){try{return JSON.parse(localStorage.getItem(PAL_KEY))||{}}catch(e){return{}}},
  paletteFor(id){
    const d=this.defaultsFor(id),o=this.palettes()[id]||{};
    return Object.assign({},d,o,{colors:(o.colors&&o.colors.length===6)?o.colors.slice():d.colors});
  },
  isCustomised(id){return !!this.palettes()[id]},
  savePalette(id,pal){const a=this.palettes();a[id]=pal;
    try{localStorage.setItem(PAL_KEY,JSON.stringify(a))}catch(e){}return pal},
  clearPalette(id){const a=this.palettes();delete a[id];
    try{localStorage.setItem(PAL_KEY,JSON.stringify(a))}catch(e){}},
  /* six fields back out into the full token set */
  palTokens(p){
    const t={'--bg':p.bg,'--surface-1':p.panel,'--surface-2':mix(p.panel,p.bg,.5),
      '--surface-3':mix(p.panel,p.ink,.15),'--overlay':mix(p.bg,'#000000',.25),
      '--border':p.line,'--border-strong':mix(p.line,p.ink,.3),
      '--text-1':p.ink,'--text-2':p.mut,'--text-muted':mix(p.mut,p.bg,.45),'--text-inverse':p.bg,
      '--accent':p.acc,'--accent-hover':mix(p.acc,p.ink,.22),'--accent-fg':readable(p.acc),'--focus':p.acc};
    (p.colors||[]).slice(0,6).forEach((c,i)=>{t['--data-'+(i+1)]=c});
    return t;
  },

  /* A theme that names a font has to fetch it, or the browser falls back to
     the generic family — and on iOS generic `cursive` is Snell Roundhand, a
     formal copperplate script. That is why Doodle read as a wedding
     invitation and Chalkboard read as the same thing: neither font was ever
     loaded. Injected once per family, and if it never arrives the stack falls
     back to the system sans rather than to anything decorative. */
  font(skin){
    if(!skin||!skin.font)return;
    /* One face or two: a theme may set a display font and a body font, so
       `font` takes a string or a list of Google font specs. */
    const want=Array.isArray(skin.font)?skin.font:[skin.font];
    /* Chakra Petch and Inter Tight live in shared/fonts since 2026-09-19; a
       page carrying that stylesheet has them already and asks Google for
       nothing. */
    const local=!!document.querySelector('link[href*="fonts/fonts.css"]');
    want.filter(Boolean).forEach(spec=>{
      if(local&&LOCAL_FONTS[fontFamily(spec)]==='fonts')return;
      const id='mb-font-'+String(spec).replace(/[^a-z0-9]/gi,'');
      if(document.getElementById(id))return;
      const l=document.createElement('link');
      l.id=id;l.rel='stylesheet';
      /* Since 2026-10-05 a bundled family's own stylesheet in shared/fonts,
         fetched only for the theme that asks, and kept by sw.js once it has
         been; Google when this page cannot reach that file. */
      const href=fontHref(spec),far=googleFont(spec);
      if(href!==far)l.onerror=()=>{l.onerror=null;l.href=far};
      l.href=href;
      document.head.appendChild(l);
    });
  },
  /* The same list, as plain <link> markup, for a preview rendered in a frame
     that has its own document and cannot borrow this one's head. */
  fontLinks(skin){
    if(!skin||!skin.font)return '';
    const want=Array.isArray(skin.font)?skin.font:[skin.font];
    return want.filter(Boolean).map(spec=>{
      const href=fontHref(spec),far=googleFont(spec);
      return '<link rel="stylesheet" href="'+href+'"'+(href!==far?' onerror="this.onerror=null;this.href=\''+far+'\'"':'')+'>'}).join('');
  },

  /* A theme's own stylesheet. Tokens repaint a component; this restyles it —
     a bevelled plate, a gradient title bar, a pressed-in button — which is the
     difference between a recolour and looking like it was opened somewhere
     else entirely.

     One element, replaced wholesale on every apply, so exactly one theme's CSS
     is ever live and there is nothing to clean up. It styles SELECTORS only:
     tokens are set as inline properties on :root and would beat it anyway.

     This is shared CSS, not app CSS. "Apps add no theme CSS of their own"
     still holds — the theme brings its own and the app never knows.          */
  themeCSS(s){
    let el=document.getElementById('skin-theme-css');
    if(!el){el=document.createElement('style');el.id='skin-theme-css';
      document.head.appendChild(el)}
    el.textContent=(s&&s.css)||'';
  },

  /* The material: how a card is drawn. One rule, `.mb-plate`, put in once
     and ahead of the theme's own CSS so a theme can still restyle a card.
     The amounts are tokens (see the material block in tokens()), so a
     theme picks flat, plate or glass and this one rule draws all three.
     `--c` is the tint, read on the element itself, and the accent when the
     element carries none. An app puts `mb-plate` on a card and writes no
     background, border or shadow of its own. */
  materialCSS(){
    if(document.getElementById('skin-material-css'))return;
    const el=document.createElement('style');el.id='skin-material-css';
    const c='var(--c,var(--accent))';
    el.textContent='.mb-plate{'+
      'background:linear-gradient(180deg,color-mix(in srgb,'+c+' var(--plate-tint,0%),var(--surface-1)),'+
        'color-mix(in srgb,'+c+' var(--plate-tint-2,0%),var(--surface-1)));'+
      'border:var(--border-width,1px) solid color-mix(in srgb,'+c+' var(--plate-edge,0%),var(--border));'+
      'box-shadow:inset 0 1px 0 color-mix(in srgb,'+c+' var(--plate-rim,0%),transparent),'+
        '0 2px 0 color-mix(in srgb,'+c+' var(--plate-under,0%),var(--bg)),var(--plate-shadow,var(--e-2))}'+
      /* an app's white picture on a light page (icons.js, mb-wht) */
      ':root[data-mode=light] .mb-wht,:root[data-mode=light] .mb-wht [stroke="#E8EDF3"]{stroke:var(--text-1)}'+
      ':root[data-mode=light] .mb-wht [fill="#E8EDF3"]{fill:var(--text-1)}'+
      ':root[data-mode=light] .mb-art{filter:brightness(.66) saturate(1.3)}'+
      /* the card: BLOCK's lane, a dark glass over the page's wash. Not
         called glass: `.mb-glass` is already IO.share's see-through card */
      '.mb-card{'+
      'background:linear-gradient(180deg,color-mix(in srgb,var(--surface-1) var(--card-solid,100%),transparent),'+
        'color-mix(in srgb,var(--surface-1) var(--card-solid-2,100%),transparent));'+
      'border:var(--border-width,1px) solid var(--border);box-shadow:var(--card-shadow,var(--e-2))}';
    const theme=document.getElementById('skin-theme-css');
    if(theme)document.head.insertBefore(el,theme);else document.head.appendChild(el);
  },

  /* The scene's stylesheet for a theme (sceneText above), for STYLE's
     preview frames as well as for this page. */
  sceneText(skin){return sceneText(skin||this.current)},
  sceneCSS(skin){
    let el=document.getElementById('skin-scene-css');
    if(!el){el=document.createElement('style');el.id='skin-scene-css';
      const theme=document.getElementById('skin-theme-css');
      if(theme)document.head.insertBefore(el,theme);else document.head.appendChild(el);}
    el.textContent=sceneText(skin);
  },

  /* `pal` paints without saving — that is what makes live preview possible */
  /* ── one theme for the whole system ──
     Tom, 2027-01-01: "Themes will always be system wide and cover
     everything." So the choice is ONE row, the setting `suite.skin`: live
     sync carries it to every device, and the native programs, which cannot
     read a browser's storage, read it out of rows.db. `suite_skin` in
     localStorage is a copy for a page with no store. The old per-app keys
     (`suite_skin.<app>`) are only read while nothing has ever been chosen.

     choose() is for a person's pick and saves; apply() only paints. */
  chosen(){
    try{if(typeof Rec!=='undefined'&&typeof Rec.setting==='function'){const v=Rec.setting('suite','skin');if(v)return String(v)}}catch(e){}
    return null;
  },
  choose(idOrSkin){
    const s=this.apply(idOrSkin);
    try{localStorage.setItem(KEY,s.id);
      Object.keys(localStorage).filter(k=>k.indexOf(KEY+'.')===0).forEach(k=>localStorage.setItem(k,s.id))}catch(e){}
    try{if(typeof Rec!=='undefined'&&typeof Rec.setting==='function'&&this.chosen()!==s.id)Rec.setting('suite','skin',s.id)}catch(e){}
    worn=this.worn();this.told(s);
    return s;
  },
  /* what this page should be wearing, as one string, so a page repaints only
     when the choice or the chosen theme itself changed, never on a tick */
  worn(){const id=this.chosen();if(!id)return '';
    const c=this.customs().filter(s=>s.id===id)[0];return id+(c?JSON.stringify(c):'')},
  told(s){try{document.dispatchEvent(new CustomEvent('mb-theme',{detail:{id:s.id}}))}catch(e){}},
  follow(){
    if(following||typeof Rec==='undefined'||typeof Rec.on!=='function'||typeof Rec.turn!=='function')return;
    following=true;let turn='';
    Rec.on(()=>{
      const t=Rec.turn(['setting','skin']);if(t===turn)return;turn=t;
      const now=this.worn();if(!now||now===worn)return;
      worn=now;this.told(this.apply(this.chosen()));
    });
  },
  apply(idOrSkin,pal){
    const s=typeof idOrSkin==='string'?this.get(idOrSkin):idOrSkin;
    this.font(s);
    this.materialCSS();
    this.sceneCSS(s);
    this.themeCSS(s);
    const use=pal||(this.isCustomised(s.id)?this.paletteFor(s.id):null);
    const t=use?Object.assign(this.tokensFor(s),this.palTokens(use)):this.tokensFor(s),
      r=document.documentElement;
    Object.entries(t).forEach(([k,v])=>r.style.setProperty(k,v));
    r.dataset.skin=s.id;r.dataset.mode=s.mode;
    const m=document.querySelector('meta[name=theme-color]');if(m)m.content=t['--bg'];
    /* Redraw the icons. A theme owns the stroke recipe -- weight, cap, join,
       fill, wobble -- so an icon changes SHAPE when the theme changes and
       cannot simply be recoloured like everything else. Done here rather than
       in each app, because every app would otherwise have to remember. */
    if(g.Icons&&g.Icons.paint)try{g.Icons.paint(null,{force:true})}catch(e){}
    /* The iPhone home-screen icon follows the theme. mobile.js makes the link
       and says which app it is; shared/icons/<theme>/ holds a picture per
       factory theme (tools/make-icons.html draws them), and a theme of your
       own keeps the default one. iOS reads the link when Add to Home Screen
       is pressed, so it is the theme in force at that moment. */
    try{const l=document.querySelector('link[rel="apple-touch-icon"][data-mb-app]');
      if(l)l.setAttribute('href',(l.getAttribute('data-mb-dir')||'')+'icons/'+(this.factory(s.id)?s.id+'/':'')+l.getAttribute('data-mb-app')+'.png?t='+Date.now())}catch(e){}
    this.current=s;
    try{localStorage.setItem(skinKey(),s.id);if(s.custom)this.saveCustom(s)}catch(e){}
    return s;
  },
  /* The system's theme, and for a device where none was ever chosen, what this
     app was wearing before themes were system wide. */
  for(appId){APP=appId||'';return this},
  restore(appId){
    if(appId)APP=appId;
    this.follow();worn=this.worn();
    try{return this.apply(this.chosen()||localStorage.getItem(skinKey())||localStorage.getItem(KEY)||this.data.skins[0].id)}
    catch(e){return this.apply(this.data.skins[0].id)}},
  /* What a theme's own colours measure, before the floor lifts them. `ok` is
     whether the author got it right; `nudged` is what the engine had to do
     about it. A theme is never rejected — it is corrected and the correction
     is reported, which is the only version of this that does not either ship
     unreadable screens or throw away somebody's theme. */
  check(base,skin){
    const t=this.tokensFor(skin||{base:base,id:'_check',mode:lum(base.bg)>.5?'light':'dark'});
    let nudged=[];try{nudged=JSON.parse(t['--mb-nudged']||'[]')}catch(e){}
    return{accentOnBg:contrast(base.accent,base.bg),
      textOnBg:contrast(base.text,base.bg),
      textOnPanel:contrast(base.text,base.panel),
      nudged:nudged,
      ok:contrast(base.accent,base.bg)>=3&&contrast(base.text,base.panel)>=4.5
        &&contrast(base.text,base.bg)>=4.5}},

  /* Every theme, and what the floor had to do to it. One call for a settings
     screen or a check suite: [{id, ok, nudged:[{token, was, now, had}]}] */
  audit(){return this.data.skins.map(k=>{
    const c=this.check(k.base,k);
    return{id:k.id,name:k.name,ok:c.ok,nudged:c.nudged,
      accentOnBg:+c.accentOnBg.toFixed(2),textOnBg:+c.textOnBg.toFixed(2),
      textOnPanel:+c.textOnPanel.toFixed(2)}})},
  /* palettes for things CSS cannot reach: canvas share cards, spreadsheet fills */
  exportFor(skin){const t=this.tokensFor(skin);
    return{social:{bg:t['--bg'],panel:t['--surface-1'],accent:t['--accent'],text:t['--text-1']},
      sheets:[t['--bg'],t['--surface-2'],t['--accent'],t['--text-1']],
      ranks:Object.fromEntries(Object.entries(this.data.ranks||FALLBACK.ranks))}},
  /* Drop-in theme picker. Any app gets the full selector with one line:
       Skins.picker(document.getElementById('themes'));
     Renders every skin plus a custom option, handles the click, persists the
     choice, and repaints. No app writes its own picker. */
  picker(el,opts){
    if(!el)return;
    const o=opts||{},self=this;
    const draw=()=>{
      el.innerHTML=this.list().map(s=>{
        const t=this.tokensFor(s);
        this.font(s);                       /* so the chip is set in its own face */
        return `<button class="skin-chip${this.current&&this.current.id===s.id?' on':''}" data-skin-id="${s.id}"
          style="--sw-bg:${t['--bg']};--sw-panel:${t['--surface-1']};--sw-acc:${t['--accent']}">
          <span class="skin-dots"><i style="background:${t['--bg']}"></i><i style="background:${t['--surface-1']}"></i><i style="background:${t['--accent']}"></i></span>
          <span class="skin-name" style="font-family:${t['--font-display']}">${String(s.name==null?'':s.name).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}</span></button>`}).join('')
        +(o.custom===false?'':`<button class="skin-chip" data-skin-id="__custom"><span class="skin-dots">
          <i style="background:var(--surface-2)"></i><i style="background:var(--surface-3)"></i><i style="background:var(--accent)"></i></span>
          <span class="skin-name">Custom</span></button>`);
    };
    el.addEventListener('click',e=>{
      const b=e.target.closest('[data-skin-id]');if(!b)return;
      const id=b.dataset.skinId;
      if(id==='__custom'){if(o.onCustom)o.onCustom();return}
      self.choose(id);draw();if(o.onChange)o.onChange(self.current);
    });
    draw();return el;
  },
  /* Minimal styling for the picker, injected once, written only in tokens. */
  injectPickerCSS(){
    if(document.getElementById('skin-picker-css'))return;
    const st=document.createElement('style');st.id='skin-picker-css';
    /* A theme chip is a picture of a theme, so it shows the theme rather than
       describing it. Sized for a thumb, and pressable like everything else. */
    st.textContent=`.skin-chip{flex:0 0 86px;min-height:var(--tap,44px);padding:var(--s-2,8px);
      border:1px solid var(--border);border-radius:var(--radius-md,10px);
      background:var(--surface-1);text-align:center;cursor:pointer;
      transition:transform var(--dur-tap,90ms) var(--ease-out,ease),border-color var(--dur-fast,140ms)}
      .skin-chip:active{transform:scale(.96)}
      .skin-chip.on{border-color:var(--accent);box-shadow:var(--e-1)}
      .skin-dots{display:flex;gap:3px;justify-content:center;margin-bottom:var(--s-2,8px)}
      .skin-dots i{width:13px;height:13px;border-radius:3px;display:block}
      .skin-name{font-size:var(--f-1,12px);color:var(--text-2);display:block;line-height:1.2;
      font-family:var(--font-body)}
      @media (hover:hover) and (pointer:fine){.skin-chip:hover{border-color:var(--border-strong)}}`;
    document.head.appendChild(st);
  },
  /* exposed so STYLE can show what "automatic" would give without applying it */
  autoRamp(base){return autoRamp(base)},
  /* the families kept in shared/fonts, and where one is fetched from */
  localFonts:LOCAL_FONTS,fontHref:fontHref,
  util:{mix,contrast,readable,lum,rgb2hsl,hsl2rgb,lift,liftAll,liftEvery}
};
g.Skins=Skins;
})(typeof window!=='undefined'?window:globalThis);
