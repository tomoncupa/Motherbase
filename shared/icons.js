/* The icon master set. One drawing serves many buttons.

   THE POINT OF THIS FILE
   Every app had its own idea of what a button looked like: a Unicode character
   in the dock, a text '+' on the add button, an emoji in a label. Those render
   differently on every device, cannot be recoloured, cannot be themed, and go
   missing when a font does.

   These are drawn instead. Inline SVG on a 24 grid, stroke only, in
   currentColor, so an icon is the colour of the text next to it for free and
   changes with the theme without anybody doing anything.

   REUSE IS THE WHOLE DESIGN
   There are far more buttons in the suite than there are drawings here, and
   that is deliberate. A button asks for a ROLE - 'add', 'delete', 'today' -
   and many roles point at the same drawing. Adding a screen should almost
   never mean adding an icon: look for a role that already fits first, and add
   a role pointing at an existing drawing second. A new drawing is the last
   resort, because every one of them is another thing to keep in step across
   fifteen themes.

   A THEME CHANGES THE STROKE, NOT THE SHAPE
   A hand-drawn theme and a pixel theme do not get their own set of drawings.
   They get their own stroke weight, cap, join and fill, and one optional
   wobble filter. That is what keeps a theme from costing forty new paths.
   If a theme genuinely needs its own drawing for one icon it may carry
   `icons: {plus: 'M...'}` and override just that one.

   Usage:
     <script src="../shared/icons.js"></script>
     el.innerHTML = Icons.svg('add');
     el.appendChild(Icons.el('delete', {size: 20}));
*/
(function (g) {
'use strict';

/* ── the drawings ──
   24x24, stroke-based, no fill. Keep them simple: at 20px on a phone,
   detail below about 2px is mud. */
const PATHS = {
  plus:        'M12 5v14M5 12h14',
  x:           'M6 6l12 12M18 6L6 18',
  check:       'M4 12.5l5 5L20 6',
  trash:       'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6',
  /* A circle with eight straight rays coming out of it is a SUN, which is
     what this was and what Tom saw. The thing that makes a gear a gear is
     the rim: teeth sit ON a ring, they do not radiate from a dot. So there
     are two circles now - a hub and a rim - and the eight strokes are short
     teeth standing on the rim rather than beams leaving the middle. */
  gear:        'M12 9.2a2.8 2.8 0 100 5.6 2.8 2.8 0 000-5.6'
             + 'M12 5.5a6.5 6.5 0 100 13 6.5 6.5 0 000-13'
             + 'M12 5.5V3M12 18.5V21M18.5 12H21M5.5 12H3'
             + 'M16.6 7.4l1.76-1.76M7.4 16.6l-1.76 1.76'
             + 'M16.6 16.6l1.76 1.76M7.4 7.4L5.64 5.64',
  calendar:    'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  bowl:        'M4 11h16a8 8 0 01-16 0M3 20h18M9 7c0-1 1-1 1-2M13 7c0-1 1-1 1-2',
  note:        'M5 3h14v18H5zM8 8h8M8 12h8M8 16h5',
  cash:        'M2 7h20v10H2zM12 9.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5M5 10h.01M19 14h.01',
  scale:       'M12 4v3M5 7h14l2 13H3zM9 13h6',
  moon:        'M20 14.5A8.5 8.5 0 019.5 4 8.5 8.5 0 1020 14.5z',
  face:        'M12 3a9 9 0 100 18 9 9 0 000-18M9 10h.01M15 10h.01M8.5 14.5a5 5 0 007 0',
  bolt:        'M13 2L4 14h6l-1 8 9-12h-6z',
  foot:        'M9 3c2 0 3.2 2.2 3.2 5.2S11 13.5 9 13.5 5.8 11.2 5.8 8.2 7 3 9 3'
             + 'M9 16c1.6 0 2.7 1.1 2.7 2.5S10.6 21 9 21s-2.7-1.1-2.7-2.5S7.4 16 9 16'
             + 'M17 7c1.4 0 2.4 1.7 2.4 4s-1 4-2.4 4-2.4-1.7-2.4-4 1-4 2.4-4',
  dumbbell:    'M4 9v6M7 6.5v11M17 6.5v11M20 9v6M7 12h10',
  clock:       'M12 3a9 9 0 100 18 9 9 0 000-18M12 7v5.5l3.5 2',
  camera:      'M3 7h4l1.5-2h7L17 7h4v12H3zM12 16.5a3.5 3.5 0 100-7 3.5 3.5 0 000 7',
  chart:       'M3 21h18M6.5 17v-5M11.5 17V6M16.5 17v-8',
  list:        'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  search:      'M10.5 4a6.5 6.5 0 100 13 6.5 6.5 0 000-13M15.5 15.5L21 21',
  pencil:      'M4 20l4.5-1L20 7.5 16.5 4 5 15.5z',
  left:        'M15 5l-7 7 7 7',
  right:       'M9 5l7 7-7 7',
  up:          'M5 15l7-7 7 7',
  down:        'M5 9l7 7 7-7',
  dots:        'M6 12h.01M12 12h.01M18 12h.01',
  home:        'M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z',
  star:        'M12 3l2.7 5.9 6.3.7-4.7 4.3 1.3 6.3L12 17l-5.6 3.2 1.3-6.3L3 9.6l6.3-.7z',
  undo:        'M4 10h10a5 5 0 010 10h-3M4 10l4.5-4.5M4 10l4.5 4.5',
  refresh:     'M4 12a8 8 0 0113.7-5.7M20 12a8 8 0 01-13.7 5.7M18 2.5v4h-4M6 21.5v-4h4',
  download:    'M12 3v12M7 11l5 5 5-5M4 20h16',
  upload:      'M12 21V9M7 13l5-5 5 5M4 4h16',
  palette:     'M12 3a9 9 0 000 18c1 0 1.6-.8 1.6-1.6 0-1.4 1-2.1 2.1-2.1H18a3 3 0 003-3'
             + 'C21 8.5 16.9 3 12 3M7.5 10.5h.01M10 7.5h.01M14 7.5h.01M16.5 10.5h.01',
  speaker:     'M4 9h4l5-4v14l-5-4H4zM16.5 9.5a3.5 3.5 0 010 5',
  lock:        'M6 11h12v10H6zM9 11V8a3 3 0 016 0v3',
  warning:     'M12 3l9 17H3zM12 10v4.5M12 17.5h.01',
  info:        'M12 3a9 9 0 100 18 9 9 0 000-18M12 11v5.5M12 7.5h.01',
  flame:       'M12 3c0 3-3.5 4-3.5 8a3.5 3.5 0 007 0c0-1.5-1-2.5-1-2.5'
             + 'M12 21a6 6 0 006-6c0-5-6-8-6-12',
  target:      'M12 3a9 9 0 100 18 9 9 0 000-18M12 7.5a4.5 4.5 0 100 9 4.5 4.5 0 000-9M12 12h.01',
  person:      'M12 4a4 4 0 100 8 4 4 0 000-8M4 21a8 8 0 0116 0',
  grip:        'M9 6h.01M9 12h.01M9 18h.01M15 6h.01M15 12h.01M15 18h.01',
  filter:      'M3 5h18l-7 8v6l-4 2v-8z',
  copy:        'M9 9h11v11H9zM5 15H4V4h11v1',
  link:        'M10.5 13.5a4 4 0 015.7 0M8 12l-2.2 2.2a4 4 0 005.7 5.7L13.5 18'
             + 'M16 12l2.2-2.2a4 4 0 00-5.7-5.7L10.5 6',
  play:        'M8 5l11 7-11 7z',
  pause:       'M9 5v14M15 5v14',
  grid:        'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  nodes:       'M6 4.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5M18 5.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5'
             + 'M12 16a2.5 2.5 0 100 5 2.5 2.5 0 000-5M7.8 8.2l8.4-.7M7.2 9.6l3.6 6.2M16.6 10.4l-3.4 5.4',
  repeat:      'M4 9V7.5A3.5 3.5 0 017.5 4H17M20 15v1.5a3.5 3.5 0 01-3.5 3.5H7M17 1l3 3-3 3M7 23l-3-3 3-3',
  gauge:       'M3.5 18a8.5 8.5 0 1117 0M12 14l4.5-4.5',
  book:        'M4 4h7a2 2 0 012 2v14a2 2 0 00-2-2H4zM20 4h-7a2 2 0 00-2 2v14a2 2 0 012-2h7z',
  drop:        'M12 3c0 0 6 6.5 6 10.5a6 6 0 01-12 0C6 9.5 12 3 12 3z',
  /* the three TRAIN drew for itself, moved in 2026-09-14 */
  minus:       'M5 12h14',
  trophy:      'M7 4h10v5a5 5 0 01-10 0zM7 6H4v1a3 3 0 003 3M17 6h3v1a3 3 0 01-3 3M12 14v4M8 21h8',
  burger:      'M4 6h16M4 12h16M4 18h16',
  /* Three apps were wearing a common button's drawing, so in a dock QUESTS
     was the tick, CHECK IN was the camera and FORM was play. Tom,
     2026-09-15: the app icons "are currently just plain letters". Each app
     gets a shape of its own; FOODDÉX keeps the bowl because it IS food. */
  flag:        'M6 21V3M6 4h12l-3.5 4 3.5 4H6',
  pose:        'M5 3h14v18H5zM12 7.5a2.2 2.2 0 100 4.4 2.2 2.2 0 000-4.4M8 18c0-3 1.8-5 4-5s4 2 4 5',
  frames:      'M3 5h8v14H3zM13 5h8v14h-8zM6.5 9.5v5l3.5-2.5z',
  /* a microphone on a stand, for SPEAK: a capsule, the cradle, the stem */
  mic:         'M12 3a3 3 0 013 3v6a3 3 0 01-6 0V6a3 3 0 013-3zM6 11a6 6 0 0012 0M12 17v4M8.5 21h7',
  /* TRAIN's five record symbols, Tom's picks from a page of 40 on 2026-10-19,
     drawn in TRAIN until 2026-10-21. Four have a part drawn solid, in SOLID
     below. `cup` is the trophy with its cup filled, so `record` keeps the
     outline everywhere else. */
  cup:         'M7 4h10v5a5 5 0 01-10 0zM7 6H4v1a3 3 0 003 3M17 6h3v1a3 3 0 01-3 3M12 14v4M8 21h8',
  medal:       'M8 2l4 7 4-7M12 10a5 5 0 100 10 5 5 0 000-10',
  plates:      'M1 12h22',
  crown:       'M3 8l4.5 4L12 5l4.5 7L21 8l-2 10H5z',
  rising:      'M5 20v-5M10 20v-9M15 20v-12M20 20V4',
};

/* ── the solid parts ──
   A few drawings are read by a filled shape: a medal is a disc, a barbell is
   its plates. These are drawn filled in currentColor with no stroke, over the
   drawing. A theme or pack that redraws one of these drawings drops its solid
   part too, since it belongs to the shape it was drawn for. */
const SOLID = {
  cup:    'M7 4h10v5a5 5 0 01-10 0z',
  medal:  'M12 10a5 5 0 100 10 5 5 0 000-10',
  plates: 'M4 6h3v12H4zM17 6h3v12h-3zM7.5 8h2v8h-2zM14.5 8h2v8h-2z',
  crown:  'M3 8l4.5 4L12 5l4.5 7L21 8l-2 10H5z',
};

/* ── the roles ──
   What a button is FOR, mapped to what it is drawn as. Many to one on
   purpose: the number of roles should keep growing while the number of
   drawings barely moves.

   Before adding anything here, check whether a role already says what you
   mean. `add`, `new` and `plus` are one button with three names, and one of
   them is enough. */
const ROLES = {
  /* the universal verbs */
  add: 'plus', new: 'plus', create: 'plus',
  minus: 'minus', less: 'minus', decrease: 'minus', fewer: 'minus',
  nav: 'burger', drawer: 'burger', sidebar: 'burger', hamburger: 'burger',
  close: 'x', cancel: 'x', clear: 'x', dismiss: 'x',
  done: 'check', tick: 'check', save: 'check', confirm: 'check', complete: 'check',
  del: 'trash', 'delete': 'trash', remove: 'trash',
  edit: 'pencil', rename: 'pencil', write: 'pencil',
  settings: 'gear', options: 'gear', prefs: 'gear',
  menu: 'dots', more: 'dots', overflow: 'dots',
  search: 'search', find: 'search',
  filter: 'filter',
  copy: 'copy', duplicate: 'copy',
  share: 'link', link: 'link',
  undo: 'undo',
  drag: 'grip', reorder: 'grip', handle: 'grip',
  back: 'left', prev: 'left',
  next: 'right', forward: 'right',
  collapse: 'up',
  expand: 'down', open: 'down',
  favourite: 'star', pin: 'star', star: 'star',
  lock: 'lock', 'private': 'lock',
  warning: 'warning', alert: 'warning', stale: 'warning',
  info: 'info', help: 'info', about: 'info',

  /* data in and out */
  backup: 'download', download: 'download', 'export': 'download',
  restore: 'upload', upload: 'upload', 'import': 'upload',
  sync: 'refresh', mirror: 'refresh', refresh: 'refresh', reload: 'refresh',

  /* look and feel */
  theme: 'palette', style: 'palette', colour: 'palette', skin: 'palette',
  sound: 'speaker', audio: 'speaker', volume: 'speaker',

  /* time */
  today: 'calendar', date: 'calendar', calendar: 'calendar', schedule: 'calendar',
  timer: 'clock', rest: 'clock', duration: 'clock', history: 'clock',

  /* the measurements STATUS owns */
  sleep: 'moon', bed: 'moon',
  weight: 'scale',
  mood: 'face',
  energy: 'bolt', auto: 'bolt', analyse: 'bolt', detect: 'bolt', scan: 'bolt',
  steps: 'foot', walk: 'foot',
  food: 'bowl', meal: 'bowl', eat: 'bowl',
  money: 'cash', spend: 'cash', cost: 'cash', account: 'cash',
  water: 'drop', hydration: 'drop',
  photo: 'camera', camera: 'camera', shot: 'camera', receipt: 'camera',
  note: 'note', comment: 'note', journal: 'note',

  /* training */
  train: 'dumbbell', lift: 'dumbbell', workout: 'dumbbell', exercise: 'dumbbell',
  set: 'list', log: 'list', rows: 'list',
  chart: 'chart', graph: 'chart', stats: 'chart', progress: 'chart', volume: 'chart',
  goal: 'target', target: 'target',
  record: 'trophy', best: 'trophy', pr: 'trophy', trophy: 'trophy',
  /* the five kinds of record on a TRAIN set */
  'pr-life': 'cup', 'pr-block': 'medal', 'pr-weight': 'plates', 'pr-reps': 'crown', 'pr-vol': 'rising',
  streak: 'flame', fire: 'flame',
  body: 'person', profile: 'person', person: 'person',

  /* play */
  play: 'play', start: 'play', video: 'play',
  pause: 'pause', stop: 'pause',

  /* the apps themselves, in the home screen's order. HABITS left 2026-09-14;
     LOG, QUESTS, CHECK IN, WEALTH and FOODDÉX had no icon until then, and the
     dock drew a plain character for each */
  'app.home': 'home',
  'app.block': 'grid',
  'app.status': 'gauge',
  'app.log': 'book',
  'app.cal': 'calendar',
  'app.quest': 'flag',
  'app.train': 'dumbbell',
  'app.coach': 'person',
  'app.forge': 'grid',
  'app.checkin': 'pose',
  'app.style': 'palette',
  'app.arc': 'nodes',
  'app.wealth': 'cash',
  'app.form': 'frames',
  'app.portion': 'bowl',
  'app.mix': 'drop',
  'app.system': 'info',
  'app.speak': 'mic',
  'app.receipts': 'camera',
  'app.sheet': 'trophy',
  'app.bullet': 'pencil',
  'app.kitchen': 'bowl',
  'app.flow': 'nodes',
  'app.loadout': 'target',
  'app.review': 'search',
  quest: 'flag', flag: 'flag',
  pose: 'pose', physique: 'pose', checkin: 'pose',
  compare: 'frames', frames: 'frames',
  mic: 'mic', microphone: 'mic', speak: 'mic', talk: 'mic',

  /* structure */
  routine: 'repeat', repeat: 'repeat', cycle: 'repeat',
  lane: 'grid', board: 'grid', layout: 'grid', shelf: 'book',
  mind: 'nodes', map: 'nodes', canvas: 'nodes',
  brief: 'book', docs: 'book', read: 'book',
};

/* ── each app's colour ──
   Which of the theme's six chart colours an app wears: its dock icon, its
   tile, its widgets' rows and its iPhone home-screen icon. One table, here,
   so the home screen and tools/make-icons.html cannot disagree. Six slots
   for twelve apps, so two share a slot where they never sit side by side;
   HOME and STYLE wear the accent. */
const APP_SLOT = { block: 1, system: 1, status: 2, portion: 2, mix: 2, train: 3, coach: 3, forge: 3, form: 3, log: 4, arc: 4, cal: 6, quest: 5, wealth: 5, checkin: 6, speak: 6, kitchen: 1, loadout: 6 };

/* ── each app's own picture ──
   Tom's picks, 2026-09-23 (the reference page is tools/icon-set.html, and
   shared/CLAUDE.md, "App icon rework", has every choice and why). One symbol
   per app, thin with a soft fill, in a colour of its own.

   These are ART, like notice.js, so they carry hex colours on purpose and no
   theme redraws them: BLOCK is Lego in every theme. The line drawings above
   stay as each app's plain icon, which is what a theme's stroke recipe still
   draws and what a button gets when it asks for `app.home` with no `art`.

   Marks inside a glyph: f soft fill (22%), h half fill (55%), s solid,
   o a hole in the plate colour, n no stroke. */
const WHT = '#E8EDF3', GOLD = '#F0B323', BLUE = '#4C8DF0', PUR = '#9B7BEA', LEGO_GREEN = '#237841';
const LEGO_Y = '#FFD500', LEGO_R = '#E3000B', LEGO_B = '#006CB7';
const PLATE = '#0E141D';
const RAINBOW = ['#E0533D', '#F0B323', '#5DBB63', '#4C8DF0', '#9B7BEA'];
const dia = (x, y, k, r) => { r = r || 2.6; return '<path class="' + k + '" d="M' + x + ' ' + (y - r) + 'l' + r + ' ' + r + '-' + r + ' ' + r + '-' + r + '-' + r + 'z"/>'; };
/* TRAIN: a 315 bar, three plates a side, the taller plates so they show at
   dock size, mirrored about the centre */
const barbell = (() => {
  const ph = 8, pw = .9, gap = .25;
  const r = (x, y, w, h, k) => '<rect class="' + k + ' n" x="' + +x.toFixed(2) + '" y="' + +y.toFixed(2)
    + '" width="' + w + '" height="' + h + '" rx="' + +(Math.min(w, h) / 4).toFixed(3) + '"/>';
  const L = [r(.5, 11.45, 4.34, 1.1, 'h'), r(4.84, 11.1, .35, 1.8, 's'), r(5.19, 11.65, 13.62, .7, 's')];
  for (let i = 0; i < 3; i++) {
    const x = 4.84 - .1 - pw - i * (pw + gap);
    L.push(r(x, 12 - ph / 2, pw, ph, 's'), r(24 - x - pw, 12 - ph / 2, pw, ph, 's'));
  }
  L.push(r(18.81, 11.1, .35, 1.8, 's'), r(19.16, 11.45, 4.34, 1.1, 'h'));
  return L.join('');
})();
const lego = (() => {
  const studs = (x, n, c) => Array.from({ length: n }, (_, i) => [x + i * 3.4, 5.6, 2.4, 1.9, c]);
  return [[3, 13, 18, 7, LEGO_R], [3, 7.5, 8.6, 5.5, LEGO_Y], [12.4, 7.5, 8.6, 5.5, LEGO_B]]
    .concat(studs(4.4, 2, LEGO_Y), studs(13.8, 2, LEGO_B))
    .map(b => '<rect class="n" x="' + b[0] + '" y="' + b[1] + '" width="' + b[2] + '" height="' + b[3] + '" fill="' + b[4] + '"/>').join('');
})();
/* CAL's number is today's (Tom, 2026-12-31: "would it be possible to have the
   number of the logo change?"), drawn from strokes so it needs no font. A
   picture file cannot change, so tools/make-icons.html saves a 31. */
const DIGITS = ['M1.7 0a1.7 1.7 0 0 1 1.7 1.7v2.2a1.7 1.7 0 0 1-3.4 0V1.7A1.7 1.7 0 0 1 1.7 0z', 'M.7 1.1L2.2 0v5.6', 'M.1 1.5A1.65 1.65 0 0 1 3.4 1.7C3.4 3.3 0 4.2 0 5.6h3.4', 'M.1 0h3.2L1.6 2.2a1.7 1.7 0 1 1-1.6 2.3', 'M2.6 5.6V0L0 4h3.5',
  'M3.1 0H.5L.2 2.5c1.4-.8 3.2-.2 3.2 1.4 0 1.9-2.4 2.3-3.4.9', 'M2.8 0C1 1 0 2.4 0 3.9a1.7 1.7 0 1 0 1.7-1.7C.9 2.2.3 2.7 0 3.4', 'M0 0h3.4L1.2 5.6', 'M1.7 0a1.25 1.25 0 1 1 0 2.5a1.25 1.25 0 1 1 0-2.5zM1.7 2.5a1.55 1.55 0 1 1 0 3.1a1.55 1.55 0 1 1 0-3.1z', 'M.6 5.6C2.4 4.6 3.4 3.2 3.4 1.7a1.7 1.7 0 1 0-1.7 1.7c.8 0 1.4-.5 1.7-1.2'];
const calArt = n => '<path class="f" d="M4 8.5h16v9.5l-3 3H4z"/><path d="M20 18h-3v3"/>'
  + '<rect class="n" x="3.45" y="2.95" width="5.7" height="6" fill="#F0B323"/><rect class="n" x="9.15" y="2.95" width="5.7" height="6" fill="#4C8DF0"/><rect class="n" x="14.85" y="2.95" width="5.7" height="6" fill="#E0533D"/>'
  + String(n).split('').map((c, i, l) => '<path d="' + DIGITS[+c] + '" transform="translate(' + (l.length > 1 ? 7.6 + i * 5 : 10.3) + ' 11.8)"/>').join('');
const APP_ART = {
  /* CAL, 2026-12-31: his pick, number 4 of eight. BLOCK's colours across the
     top, a white page, the date on it. */
  cal:     { c: WHT, get g() { return calArt(new Date().getDate()); } },
  home:    { c: WHT, g: '<path class="f" d="M4 11l8-7 8 7v9.5H4z"/><path d="M10 20.5v-5.5h4v5.5"/>' },
  status:  { c: GOLD, g: '<rect class="f" x="4" y="3" width="16" height="18" rx="1.5"/><path d="M8 8h8M8 12h5M8 16h7"/>' },
  train:   { c: BLUE, g: barbell, big: 1 },
  form:    { c: WHT, g: '<path class="f" d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>' },
  quest:   { c: GOLD, g: '<path class="f" d="M9.5 3h5l-1 12h-3z"/><circle class="f" cx="12" cy="19" r="2"/>' },
  block:   { c: LEGO_Y, g: lego },
  log:     { c: BLUE, g: '<path class="f" d="M4 5h10a2 2 0 0 1 2 2v13H6a2 2 0 0 1-2-2z"/><path d="M4 18a2 2 0 0 1 2-2h10M7.5 9h4"/><path class="h" d="M21 2c-3.5.5-6 3-6.5 6.5l1.2.6C18.5 8 20.5 5.5 21 2z"/><path d="M14.5 9l-2 3"/>' },
  arc:     { c: PUR, g: '<path d="M12 19L7 12M12 19l5-7M7 12V5M17 12l-3.5-7M17 12l3.5-7"/>'
             + dia(12, 19, 's', 2.8) + dia(7, 12, 's') + dia(17, 12, 's') + dia(7, 5, 'o', 2.2) + dia(13.5, 5, 's', 2.2) + dia(20.5, 5, 'o', 2.2) },
  speak:   { c: WHT, g: '<rect class="f" x="9" y="3" width="6" height="11" rx="3"/><path d="M9 7h2M9 10h2M6 11a6 6 0 0 0 12 0M12 17v4M9 21h6"/>' },
  checkin: { c: LEGO_GREEN, g: '<rect class="f" x="4" y="3" width="16" height="18" rx="1"/><circle cx="12" cy="10" r="2.5"/><path d="M7.5 18c1-3 2.5-4.5 4.5-4.5s3.5 1.5 4.5 4.5"/>' },
  coach:   { c: WHT, g: '<circle class="f" cx="12" cy="12" r="8.5"/><path class="h" d="M3.5 12a8.5 8.5 0 0 1 17 0H15a3 3 0 0 0-6 0z"/><path d="M3.5 12H9M15 12h5.5"/><circle class="o" cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="1"/>' },
  /* FORGE, 2026-09-24: an anvil, because a program is made there and
     handed over finished. Picked by the build session, not by Tom yet. */
  forge:   { c: GOLD, g: '<path class="f" d="M2.5 7.5h15.5a3.5 3.5 0 0 1 3.5 3.5H16c-1.4 0-2.5 1.1-2.5 2.5v.5l3 3.5h-9l3-3.5V13c0-2-1.8-3-4-3-2 0-4-.8-4-2.5z"/><path d="M5.5 20.5h13M7.5 17.5h9"/>' },
  portion: { c: WHT, g: '<rect class="f" x="2.5" y="4" width="9" height="16" rx="1.5"/><rect class="f" x="12.5" y="4" width="9" height="16" rx="1.5"/><circle class="h" cx="5.5" cy="7" r="1.6"/><rect x="4.5" y="10" width="5" height="5.5"/><path d="M14.5 8h5M14.5 11h5M14.5 14h3"/>' },
  mix:     { c: WHT, g: '<path class="f" d="M4 11h16a8 8 0 0 1-16 0z"/><path d="M13 11l6-8M8 21h8"/>' },
  wealth:  { c: LEGO_GREEN, g: '<path d="M16.5 7.5c-.8-1.6-2.5-2.5-4.5-2.5-2.5 0-4.5 1.3-4.5 3.4 0 4.6 9 2.6 9 7.3 0 2.1-2 3.3-4.5 3.3-2.2 0-4-1-4.7-2.8M10.5 2.5v19M13.5 2.5v19" stroke-width="1.8"/>' },
  receipts:{ c: LEGO_GREEN, g: '<path d="M3 7V3h4M17 3h4v4M21 17v4h-4M7 21H3v-4"/><path class="f" d="M8 6h8v12l-1.3-1-1.3 1-1.4-1-1.4 1-1.3-1L8 18z"/><path d="M10 9.5h4M10 12.5h4"/>' },
  style:   { c: WHT, edge: 'rainbow', g: '<path class="f" d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.5-2s0-2.5 1.5-2.5H18a3 3 0 0 0 3-3A9 9 0 0 0 12 3z"/>'
             + [[7.3, 11.5, 0], [9.5, 7, 1], [14.5, 7, 2], [17.3, 11, 3]].map(p => '<circle class="n" cx="' + p[0] + '" cy="' + p[1] + '" r="1.6" fill="' + RAINBOW[p[2]] + '"/>').join('') },
  sheet:   { c: GOLD, g: '<path class="f" d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3M12 14v4M8 21h8"/>' },
  /* BULLET, 2026-09-25: the page that only writes a bullet. Since
     2026-10-18, Tom's pick: each line is a rifle round seen from the side,
     its primer the bullet point and the rest of the round the line, long,
     medium, short. The first one is loaded (solid). */
  bullet:  { c: GOLD, g: '<circle class="s" cx="4.6" cy="6" r="2.1"/><circle class="o n" cx="4.6" cy="6" r=".88"/><path class="s" stroke-width=".6" d="M15.15 4.6C17.78 4.6 20.12 5.51 21 6C20.12 6.49 17.78 7.4 15.15 7.4Z"/><path class="s" stroke-width=".6" d="M8 4.6H15.15V7.4H8Z"/><path style="stroke:var(--surface-1,' + PLATE + ')" stroke-width=".8" stroke-linecap="butt" d="M15.15 4.4v3.2"/>'
           + '<circle cx="4.6" cy="12" r="1.5"/><circle class="s n" cx="4.6" cy="12" r=".63"/><path stroke-width=".6" d="M13.78 10.9C15.9 10.9 17.79 11.62 18.5 12C17.79 12.38 15.9 13.1 13.78 13.1Z"/><path stroke-width=".6" d="M8 10.9H13.78V13.1H8Z"/>'
           + '<circle cx="4.6" cy="18" r="1.5"/><circle class="s n" cx="4.6" cy="18" r=".63"/><path stroke-width=".6" d="M12.12 16.9C13.64 16.9 14.99 17.61 15.5 18C14.99 18.39 13.64 19.1 12.12 19.1Z"/><path stroke-width=".6" d="M8 16.9H12.12V19.1H8Z"/>' },
  /* KITCHEN, 2026-09-28: a lidded pot on the shelf, for what is kept and
     what gets cooked from it. Picked by the build session, not by Tom yet. */
  kitchen: { c: WHT, g: '<path class="f" d="M5.5 9v8.5a2.5 2.5 0 0 0 2.5 2.5h8a2.5 2.5 0 0 0 2.5-2.5V9"/><path class="h" d="M6 9a6 3 0 0 1 12 0z"/><circle class="s n" cx="12" cy="4.6" r="1.1"/><path d="M4 9h16M5.5 12H3M18.5 12H21M1.5 20h21"/>' },
  /* FLOW, 2026-11-18: a box on top and the two ways out of it, joined by
     right-angle lines, as his 2020 chart and the travel card draw them.
     Picked by the build session, not by Tom yet. */
  flow:    { c: GOLD, g: '<rect class="f" x="8" y="2.5" width="8" height="5.5" rx="1"/><path d="M12 8v3.5M5.75 11.5h12.5M5.75 11.5V15M18.25 11.5V15"/><rect class="h" x="2" y="15" width="7.5" height="5.5" rx="1"/><rect x="14.5" y="15" width="7.5" height="5.5" rx="1"/>' },
  /* REVIEW (review/), 2026-12-11: a microscope, Tom's pick. */
  review:  { c: WHT, g: '<path class="f" d="M8.7 2L13.2 10L9.8 12L5.3 4z"/><path d="M11.5 11.5l1 1.8M7.5 14.5h9M12 6.8c3.6 0 5.6 2.6 5.6 6.2v5.5"/><rect class="f" x="4" y="18.5" width="16" height="3" rx="1"/><path d="M10 18.5v-1.5h5"/>' },
  /* TOOLS (loadout/), 2026-11-24: a pegboard with two tools hanging on it, the ones
     taken down to try. Picked by the build session, not by Tom yet. */
  loadout: { c: GOLD, g: '<rect class="f" x="2.5" y="2.5" width="19" height="19" rx="2"/><circle class="s n" cx="7" cy="6" r=".9"/><circle class="s n" cx="12" cy="6" r=".9"/><circle class="s n" cx="17" cy="6" r=".9"/><path d="M7 6.9v2.6M5 9.5h4v9H5zM17 6.9v2.1"/><circle cx="17" cy="11.5" r="2.5"/><path d="M17 14v4.5"/>' },
  system:  { c: GOLD, big: 1, g: '<path class="f" d="M4.5 1.5h15l3 3v15l-3 3h-15l-3-3v-15z"/><path d="M1.5 6.5h21"/><circle class="s n" cx="4.5" cy="4" r=".8"/><path class="s n" d="M11.35 9.5h1.3l-.3 7.5h-.7z"/><circle class="s n" cx="12" cy="19.3" r=".85"/>' },
};
/* the marks, turned into attributes, so a picture file with no stylesheet
   draws them the same as the page does */
function inkArt(g, c) {
  return g.replace(/class="([^"]*)"/g, (m, k) => {
    const has = x => k.split(' ').indexOf(x) > -1;
    let a = '';
    if (has('f')) a += ' fill="' + c + '" fill-opacity=".22"';
    if (has('h')) a += ' fill="' + c + '" fill-opacity=".55"';
    if (has('s')) a += ' fill="' + c + '"';
    if (has('o')) a += ' style="fill:var(--surface-1,' + PLATE + ')"';
    if (has('n')) a += ' stroke="none"';
    return a.trim();
  });
}

/* Plain words for the ones that are not obvious from the name. Shown in
   STYLE so the database explains itself. */
const NOTES = {
  gauge: 'a dial, for STATUS',
  nodes: 'joined dots, for ARC',
  grip: 'the dots you drag a row by',
  drop: 'a water drop',
  flame: 'a streak that is still alive',
  cash: 'a note, not a coin: a coin reads as a full stop at 20px',
  trophy: 'a personal record, for TRAIN',
  burger: 'three lines, for a drawer of screens',
  flag: 'a flag on a pole, for QUESTS',
  pose: 'a figure in a frame, for CHECK IN',
  frames: 'two frames side by side, for FORM',
  mic: 'a microphone on a stand, for SPEAK',
  cup: 'a filled trophy, a lifetime record on a TRAIN set',
  medal: 'a medal on its ribbon, a record in this training block',
  plates: 'a barbell, heaviest ever at these reps',
  crown: 'a crown, most reps ever at this weight',
  rising: 'rising bars, most weight x reps in one set',
};

/* ── how a theme draws them ──
   Stroke, never shape. Defaults chosen to sit correctly next to 16px text. */
const DEFAULT_STYLE = { weight: 1.75, cap: 'round', join: 'round', fill: false, wobble: false };

/* ── packs ──
   A pack swaps the whole set at once. Most of a pack is a STROKE RECIPE, not a
   new set of drawings, because that is what makes a pack cost nothing: the same
   fifty-two paths, drawn fine and engraved, or heavy and blunt, or wobbling.

   A pack may also carry `paths`, which override individual drawings. `pixel`
   does, for the handful where a blocky redraw actually reads differently at
   20px. The rest of that pack inherits the line drawings, and STYLE says so
   rather than pretending the whole set was redrawn.

   A genuinely complete alternative set is fifty-two new paths. That is a real
   piece of work and it should be a deliberate decision, not something that
   happens by accident because a pack looked easy to add. */
const PACKS = {
  line: {
    name: 'Line',
    note: 'the default. Even stroke, rounded ends.',
    style: { weight: 1.75, cap: 'round', join: 'round', fill: false, wobble: false },
  },
  bold: {
    name: 'Bold',
    note: 'heavier and rounder, for a chunky theme.',
    style: { weight: 2.6, cap: 'round', join: 'round', fill: false, wobble: false },
  },
  engraved: {
    name: 'Engraved',
    note: 'fine and mitred, for a formal theme.',
    style: { weight: 1.1, cap: 'butt', join: 'miter', fill: false, wobble: false },
  },
  hand: {
    name: 'Hand-drawn',
    note: 'wobbling, for a theme that is drawn rather than printed.',
    style: { weight: 2.2, cap: 'round', join: 'round', fill: false, wobble: true },
  },
  pixel: {
    name: 'Pixel',
    note: 'blunt and square. A few are redrawn on a coarse grid; the rest '
        + 'inherit the line drawings.',
    style: { weight: 2.5, cap: 'butt', join: 'miter', fill: false, wobble: false },
    /* Drawn on a 3px grid so every corner lands on it. Only the ones where a
       blocky redraw actually reads differently at 20px are here. */
    paths: {
      plus:   'M10.5 4.5h3v6h6v3h-6v6h-3v-6h-6v-3h6z',
      x:      'M6 4.5l3 3 3-3 3 3 3-3 1.5 1.5-3 3 3 3-1.5 1.5-3-3-3 3-3-3-3 3L4.5 16.5l3-3-3-3z',
      check:  'M4.5 12h3v3h3v-3h3V9h3V6h3v3h-3v3h-3v3h-3v3h-3v-3h-3z',
      dots:   'M4.5 10.5h3v3h-3zM10.5 10.5h3v3h-3zM16.5 10.5h3v3h-3z',
      grid:   'M4.5 4.5h6v6h-6zM13.5 4.5h6v6h-6zM4.5 13.5h6v6h-6zM13.5 13.5h6v6h-6z',
      up:     'M12 6l7.5 7.5h-15z',
      down:   'M12 18L4.5 10.5h15z',
      left:   'M7.5 12L15 4.5v15z',
      right:  'M16.5 12L9 19.5v-15z',
      play:   'M7.5 4.5l12 7.5-12 7.5z',
      pause:  'M7.5 4.5h4v15h-4zM13.5 4.5h4v15h-4z',
      star:   'M12 3l3 6h6l-4.5 4.5 1.5 6-6-3-6 3 1.5-6L3 9h6z',
    },
  },
};

/* ── packs you drop in ──
   A pack is one JSON file and nothing else, so it can be handed around, kept
   in a folder, pasted into a chat or dragged onto STYLE:

     {
       "kind": "motherbase.iconpack",   marks the file, so a stray json is not
       "id":   "chunky",                mistaken for one
       "name": "Chunky",
       "note": "one line about it",
       "style": { "weight": 3, "cap": "butt", "join": "miter", "wobble": false },
       "paths": { "plus": "M...", "x": "M..." }
     }

   `style` alone is a valid pack: a stroke recipe over the master drawings is
   the cheap way to make a set feel different. `paths` overrides individual
   drawings by their NAME, and anything it leaves out inherits.

   Installed packs are a setting, so they travel in the backup. */
const PACK_KIND = 'motherbase.iconpack';

function installed() {
  try {
    if (typeof Rec !== 'undefined' && Rec.setting) return Rec.setting('style', 'iconpacks') || {};
  } catch (e) {}
  return {};
}
function allPacks() { return Object.assign({}, PACKS, installed()); }

/* A theme may name a pack. Nothing else about a theme changes. */
function packFor(skin) {
  const s = skin || (typeof Skins !== 'undefined' && Skins.current) || null;
  const id = (s && s.iconPack) || 'line';
  return allPacks()[id] ? id : 'line';
}

let WOBBLE_READY = false;
function ensureWobble() {
  if (WOBBLE_READY || typeof document === 'undefined') return;
  WOBBLE_READY = true;
  /* A displacement map over the strokes. It is what lets a hand-drawn theme
     have hand-drawn icons without a second set of forty paths. */
  const d = document.createElement('div');
  d.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  d.innerHTML =
    '<svg xmlns="http://www.w3.org/2000/svg"><defs>'
    + '<filter id="mb-icon-wobble" x="-20%" y="-20%" width="140%" height="140%">'
    + '<feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="7" result="n"/>'
    + '<feDisplacementMap in="SourceGraphic" in2="n" scale="1.6" '
    + 'xChannelSelector="R" yChannelSelector="G"/>'
    + '</filter></defs></svg>';
  document.body.appendChild(d);
}

const Icons = {
  PATHS: PATHS,
  ROLES: ROLES,
  NOTES: NOTES,
  SOLID: SOLID,
  APP_SLOT: APP_SLOT,
  /** the chart colour an app wears, 1 to 6, or 0 for the accent */
  appSlot(id) { return APP_SLOT[id] || 0; },

  /* Every drawing, and every role that points at it. */
  list() { return Object.keys(PATHS).sort(); },
  roles() { return Object.keys(ROLES).sort(); },
  usersOf(icon) { return Object.keys(ROLES).filter(r => ROLES[r] === icon).sort(); },

  /* How many buttons each drawing is carrying. The number this file exists to
     keep high. */
  reuse() {
    const n = Object.keys(ROLES).length, d = Object.keys(PATHS).length;
    return { roles: n, drawings: d, perDrawing: +(n / d).toFixed(2) };
  },

  /* A role may be pointed somewhere else without touching this file. STYLE
     writes the override; it is a setting, so it travels in the backup. */
  overrides() {
    try {
      if (typeof Rec !== 'undefined' && Rec.setting) return Rec.setting('style', 'icons') || {};
    } catch (e) {}
    return {};
  },
  iconFor(role) {
    const o = this.overrides();
    return o[role] || ROLES[role] || null;
  },
  /* Roles a build asks for that nothing draws. STYLE shows these so a missing
     icon is visible rather than a blank square nobody noticed. */
  missing(wanted) {
    return (wanted || []).filter(r => !this.iconFor(r));
  },

  PACKS: PACKS,
  PACK_KIND: PACK_KIND,
  packs() { return Object.keys(allPacks()); },
  pack(id) { return allPacks()[id] || PACKS.line; },
  isBuiltIn(id) { return !!PACKS[id]; },
  packOf(skin) { return packFor(skin); },
  /* Which drawings a pack actually redraws, so STYLE can be honest about how
     much of a pack is its own work and how much it inherits. */
  packRedraws(id) { return Object.keys((allPacks()[id] || {}).paths || {}); },

  /* Read a dropped or pasted file. Says what is wrong in words, because the
     person dropping it is not going to read a stack trace. */
  readPack(text) {
    let o;
    try { o = JSON.parse(String(text || '').trim()); }
    catch (e) { return { error: 'That is not valid JSON. ' + e.message }; }
    if (!o || typeof o !== 'object' || Array.isArray(o))
      return { error: 'An icon pack is one object, not a list.' };
    if (o.kind && o.kind !== PACK_KIND)
      return { error: 'That file says it is a "' + o.kind + '", not an icon pack.' };
    if (o.base || o.skins) return { error: 'That looks like a THEME. Themes go in the paste box on the themes screen.' };
    if (!o.style && !o.paths)
      return { error: 'A pack needs a "style" (weight, cap, join) or "paths", and this has neither.' };
    if (o.paths && typeof o.paths !== 'object')
      return { error: '"paths" should be a list of drawing names to path data.' };
    const unknown = Object.keys(o.paths || {}).filter(k => !PATHS[k]);
    if (unknown.length === Object.keys(o.paths || {}).length && unknown.length)
      return { error: 'None of those drawing names exist. They should be things like '
        + Object.keys(PATHS).slice(0, 4).join(', ') + '.' };
    o.id = String(o.id || o.name || 'pack').toLowerCase().replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '').slice(0, 24) || ('pack-' + Date.now().toString(36));
    if (!o.name) o.name = o.id;
    return { pack: o, unknown: unknown };
  },
  savePack(pack) {
    const all = Object.assign({}, installed());
    all[pack.id] = pack;
    try { Rec.setting('style', 'iconpacks', all); } catch (e) {}
    return pack;
  },
  forgetPack(id) {
    const all = Object.assign({}, installed());
    delete all[id];
    try { Rec.setting('style', 'iconpacks', all); } catch (e) {}
  },
  /* A pack as a file, for handing one out. */
  packFile(id) {
    const p = allPacks()[id] || PACKS.line;
    return JSON.stringify(Object.assign({ kind: PACK_KIND, id: id }, p), null, 2);
  },

  /* The pack sets the recipe; anything the theme states itself still wins, so
     a theme can pick Bold and then thin it slightly. */
  styleFor(skin) {
    const s = skin || (typeof Skins !== 'undefined' && Skins.current) || null;
    const pack = allPacks()[packFor(s)] || PACKS.line;
    return Object.assign({}, DEFAULT_STYLE, pack.style || {}, (s && s.icon) || {});
  },

  /* The drawing for a role, honouring a theme that overrides one shape. */
  pathFor(role, skin) {
    const id = this.iconFor(role);
    if (!id) return null;
    const s = skin || (typeof Skins !== 'undefined' && Skins.current) || null;
    /* A single drawing named by the theme beats everything. */
    if (s && s.icons && s.icons[id]) return s.icons[id];
    /* Then the pack, if it redrew this one. */
    const pack = allPacks()[packFor(s)] || PACKS.line;
    if (pack.paths && pack.paths[id]) return pack.paths[id];
    return PATHS[id] || null;
  },
  /* The part of a drawing drawn solid, or null. Only for the master drawing:
     a theme or pack that redrew it has a shape this was not made for. */
  solidFor(role, skin) {
    const id = this.iconFor(role);
    if (!id || !SOLID[id]) return null;
    const s = skin || (typeof Skins !== 'undefined' && Skins.current) || null;
    if (s && s.icons && s.icons[id]) return null;
    const pack = allPacks()[packFor(s)] || PACKS.line;
    if (pack.paths && pack.paths[id]) return null;
    return SOLID[id];
  },

  /* `svg` returns markup so it can go straight into an innerHTML string, which
     is how most of this suite builds a row. */
  svg(role, opts) {
    opts = opts || {};
    const art = /^app\./.test(role) && APP_ART[role.slice(4)];
    if (art && !(opts.skin && opts.skin.icons && opts.skin.icons[this.iconFor(role)])) return this.appSvg(role.slice(4), opts);
    const d = this.pathFor(role, opts.skin);
    if (!d) return '';
    const so = this.solidFor(role, opts.skin);
    const st = this.styleFor(opts.skin);
    const size = opts.size || 20;
    if (st.wobble) ensureWobble();
    return '<svg class="mb-ico' + (opts.cls ? ' ' + opts.cls : '') + '"'
      + ' width="' + size + '" height="' + size + '" viewBox="0 0 24 24"'
      + ' fill="' + (st.fill ? 'currentColor' : 'none') + '" stroke="currentColor"'
      + ' stroke-width="' + (opts.weight || st.weight) + '"'
      + ' stroke-linecap="' + st.cap + '" stroke-linejoin="' + st.join + '"'
      + (st.wobble ? ' filter="url(#mb-icon-wobble)"' : '')
      + ' aria-hidden="true" focusable="false">'
      + '<path d="' + d + '"/>'
      + (so ? '<path d="' + so + '" fill="currentColor" stroke="none"/>' : '') + '</svg>';
  },

  /* ── an app's own picture ──
     `appSvg` is the symbol alone. In currentColor by default, so a HOME
     button in an app's header takes its text colour like any other button;
     `art: true` draws it in its own colour, which is what the dock does.
     Thin on purpose: a theme's stroke and a caller's weight are ignored,
     1.1 at 32px and up, 1.5 below, the weights Tom picked at each size.
     BLOCK's bricks and STYLE's paints keep their colours either way. */
  APP_ART: APP_ART,
  appColor(id) { return (APP_ART[id] || {}).c || null; },
  appSvg(id, opts) {
    opts = opts || {};
    const a = APP_ART[id];
    if (!a) return '';
    const size = opts.size || 20;
    const c = opts.art ? a.c : 'currentColor';
    return '<svg class="mb-ico mb-app-ico' + (opts.cls ? ' ' + opts.cls : '') + '"'
      + ' width="' + size + '" height="' + size + '" viewBox="0 0 24 24"'
      + ' fill="none" stroke="' + c + '" stroke-width="' + (size >= 32 ? 1.1 : 1.5) + '"'
      + ' stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'
      + inkArt(a.g, c) + '</svg>';
  },
  /* The whole tile: the cut-corner window, an edge in the app's colour (a
     rainbow for STYLE), the dark plate lit a little from above, the symbol
     in the middle. Always the picked look, whatever the theme. */
  appTile(id, opts) {
    opts = opts || {};
    const a = APP_ART[id];
    if (!a) return '';
    const s = opts.size || 64, cut = s * 10 / 64, e = Math.max(1, s * 1.5 / 64), ci = cut - e * .4;
    const poly = k => 'polygon(' + k + 'px 0,calc(100% - ' + k + 'px) 0,100% ' + k + 'px,100% calc(100% - ' + k + 'px),calc(100% - '
      + k + 'px) 100%,' + k + 'px 100%,0 calc(100% - ' + k + 'px),0 ' + k + 'px)';
    const edge = a.edge === 'rainbow' ? 'conic-gradient(' + RAINBOW.concat(RAINBOW[0]).join(',') + ')' : a.c;
    const g = Math.round(s * (a.big ? .82 : 38 / 64));
    return '<span class="mb-app-tile" style="display:inline-block;position:relative;flex:0 0 auto;width:' + s + 'px;height:' + s + 'px;background:' + edge
      + ';clip-path:' + poly(cut) + '"><span style="position:absolute;inset:' + e + 'px;display:grid;place-items:center;clip-path:' + poly(ci)
      + ';background:radial-gradient(circle at 50% 30%,color-mix(in srgb,' + a.c + ' 16%,' + PLATE + '),' + PLATE + ' 70%)">'
      + this.appSvg(id, { size: g, art: true }) + '</span></span>';
  },

  el(role, opts) {
    const wrap = document.createElement('span');
    wrap.className = 'mb-ico-wrap';
    wrap.innerHTML = this.svg(role, opts);
    const svg = wrap.firstChild;
    return svg || wrap;
  },

  /* ── fill in every data-icon on the page ──
     Most buttons in this suite are written in the HTML rather than built in
     JavaScript, and until now that meant they could not have a drawn icon:
     Icons.svg() returns a string and a static button has nobody to hand it
     to. So a button says what it wants — data-icon="settings" — and this
     fills it once at boot.

     Idempotent, so it is safe to call after any re-render: an element that
     already has its drawing is skipped. `data-icon-size` overrides the
     default, and any text already inside the element is kept and pushed
     along, which is what makes "Export ▸" become an arrow beside the word
     rather than instead of it.

     Call it again when the theme changes: the stroke recipe is per theme, so
     the drawings have to be redrawn rather than recoloured. */
  paint(root, opts) {
    if (typeof document === 'undefined') return 0;
    this.css();
    const scope = root || document;
    if (!root) this.watch();
    let n = 0;
    scope.querySelectorAll('[data-icon]').forEach(el => {
      const role = el.getAttribute('data-icon');
      if (!role) return;
      const done = el.querySelector('svg.mb-ico');
      if (done && el.getAttribute('data-icon-drawn') === role && !(opts && opts.force)) return;
      const size = +el.getAttribute('data-icon-size') || (opts && opts.size) || 18;
      const markup = this.svg(role, { size: size, skin: opts && opts.skin });
      if (!markup) return;
      if (done) done.outerHTML = markup;
      else if (el.getAttribute('data-icon-after') !== null) el.insertAdjacentHTML('beforeend', markup);
      else el.insertAdjacentHTML('afterbegin', markup);
      el.setAttribute('data-icon-drawn', role);
      n++;
    });
    return n;
  },

  /* ── and keep drawing them ──
     Half the buttons in this suite are built when a screen renders, not when
     the page loads, so a single paint at boot catches the header and misses
     every dialog. Rather than ask each app to remember, watch for new nodes
     and draw them as they arrive.

     One observer per page, started by the first paint(). It only ever reads
     the tree and fills elements that asked for a drawing and have not got one
     yet, so it cannot loop on its own output. */
  watch() {
    if (typeof MutationObserver === 'undefined' || this._watching) return;
    this._watching = true;
    let queued = false;
    const ob = new MutationObserver(() => {
      if (queued) return;
      queued = true;
      /* one pass per frame: a render that adds forty rows should cost one
         sweep, not forty */
      (window.requestAnimationFrame || setTimeout)(() => { queued = false; Icons.paint(); });
    });
    ob.observe(document.documentElement, { childList: true, subtree: true });
  },

  /* Minimal styling, injected once. An icon sits on the text baseline and
     takes the colour of whatever it is inside, which is the whole reason
     these are drawn rather than fetched. */
  css() {
    if (typeof document === 'undefined' || document.getElementById('mb-icon-css')) return;
    const st = document.createElement('style');
    st.id = 'mb-icon-css';
    st.textContent = '.mb-ico{display:inline-block;vertical-align:-0.15em;flex:0 0 auto}'
      + '.mb-ico-wrap{display:inline-flex;align-items:center}';
    document.head.appendChild(st);
  },
};

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => Icons.css());
  else Icons.css();
}

g.Icons = Icons;
})(typeof window !== 'undefined' ? window : globalThis);
