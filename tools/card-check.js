/* card-check.js - what a HOME card may not do, asked of the drawn page.

   Tom, 2026-12-31: "the widgets are sloppy". He had been the one finding each
   fault, one card at a time. This asks the same questions of any card, at any
   size, so `_review.html` asks them before he does.
   Loaded into the home screen's own page; it changes nothing it does not put
   back.

     CardCheck.look(card)    faults at rest, a list of strings
     CardCheck.hover(card)   what moves when the mouse comes over it
     CardCheck.sweep(id)     both, for one widget alone on the board at several
                             sizes, and MENU. It puts cards on the board and
                             saves none: for the demo, or a test copy

   TITLE    the card's name runs to a second line, or is cut
   EMPTY    nothing shown, with room for a line
   OVERLAP  two pieces of words over each other
   CUT      words partly hidden
   MORE     something is left off though there is room for it
   COLUMN   figures one above the other that do not end on one line
   HEADING  a heading with nothing under it, or rows that lost their heading
   SQUARE   a day that says "+N" over nothing
   BOX      a box he can type in with no edge and no fill at rest
   PRESS    words he wrote that a press does not open
   STRIP    a row of its own for a name and arrows the title row has room for
   DOT      a mark cut in half
   HOVER    the mouse coming over it moves or resizes something
   MENU     a right click on something he wrote only offers the card's menu */
(function (g) {
  if (g.CardCheck) return;
  const R = e => { const q = e.getBoundingClientRect(); return { l: q.left, t: q.top, r: q.right, b: q.bottom }; };
  const inter = (a, b) => ({ l: Math.max(a.l, b.l), t: Math.max(a.t, b.t), r: Math.min(a.r, b.r), b: Math.min(a.b, b.b) });
  const area = q => Math.max(0, q.r - q.l) * Math.max(0, q.b - q.t);
  const say = s => String(s || '').trim().replace(/\s+/g, ' ').slice(0, 28);
  const hidden = e => { for (let a = e; a && a !== document.body; a = a.parentElement) { const c = getComputedStyle(a); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity === 0) return true; } return false; };
  const bodyOf = n => n.querySelector(':scope > .w-body');
  const words = (root, fn) => {
    const wk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let x = wk.nextNode(); x; x = wk.nextNode()) if (x.nodeValue.trim() && x.parentElement) fn(x);
  };
  const lines = x => {
    const rg = document.createRange(); rg.selectNodeContents(x);
    return [].slice.call(rg.getClientRects()).filter(q => q.width > 0.5 && q.height > 0.5);
  };

  /* every piece of words the card shows, and what is hidden of it */
  function read(n) {
    const card = R(n), out = []; let shown = 0;
    const body = bodyOf(n);
    words(body, x => {
      const p = x.parentElement; let clip = card;
      for (let a = p; a && a !== n.parentElement; a = a.parentElement) {
        const cs = getComputedStyle(a);
        if (cs.visibility === 'hidden' || cs.opacity === '0') return;
        if (a === n || cs.overflowX !== 'visible' || cs.overflowY !== 'visible') clip = inter(clip, R(a));
      }
      lines(x).forEach(q => {
        const full = { l: q.left, t: q.top, r: q.right, b: q.bottom }, seen = inter(full, clip), A = area(full), S = area(seen);
        if (S <= 0.5) return;
        shown++;
        out.push({ s: say(x.nodeValue), q: seen, p: p, cut: ((full.r - full.l) - (seen.r - seen.l) > 2 || (full.b - full.t) - (seen.b - seen.t) > Math.max(2, (full.b - full.t) * .15)) });
      });
    });
    body.querySelectorAll('input, textarea, select').forEach(e => { if (area(inter(R(e), card)) > 64) shown++; });
    body.querySelectorAll('svg, canvas, img').forEach(s => { if (area(inter(R(s), card)) > 64 && !s.closest('.sz-cut')) shown++; });
    return { shown: shown, texts: out };
  }

  function title(n) {
    const h = n.querySelector(':scope > .w-head'), out = [];
    if (!h || hidden(h)) return out;
    const name = h.querySelector('.wgo') || h, tops = [];
    let l = Infinity, r = 0, s = '';
    [].slice.call(h.childNodes).concat([].slice.call(name.childNodes)).forEach(x => {
      if (x.nodeType !== 3 || !x.nodeValue.trim()) return;
      s = s || say(x.nodeValue);
      lines(x).forEach(q => { if (!tops.some(t => Math.abs(t - q.top) < 4)) tops.push(q.top); l = Math.min(l, q.left); r = Math.max(r, q.right); });
    });
    if (tops.length > 1) out.push('TITLE on ' + tops.length + ' lines: ' + s);
    if (r > R(n).r + 1 || (name !== h && name.scrollWidth > name.clientWidth + 1 && getComputedStyle(name).overflowX !== 'visible')) out.push('TITLE cut: ' + s);
    const sub = h.querySelector('.sub');
    if (sub && sub.textContent.trim() && !hidden(sub)) {
      const ls = []; words(sub, x => lines(x).forEach(q => { if (q.top < R(sub).b - 2 && !ls.some(t => Math.abs(t - q.top) < 4)) ls.push(q.top); }));
      if (ls.length > 2 && innerWidth > 820) out.push('TITLE side note on ' + ls.length + ' lines');
      if (sub.scrollWidth > sub.clientWidth + 1 && sub.clientWidth && getComputedStyle(sub).overflowX !== 'visible' && getComputedStyle(sub).textOverflow !== 'ellipsis') out.push('TITLE side note cut');
    }
    return out;
  }

  /* where a card's room ends, and where what it shows ends */
  function room(n) {
    const body = bodyOf(n), z = parseFloat(body.style.zoom) || 1, cs = getComputedStyle(body);
    const foot = body.querySelector(':scope > .qfoot');
    const end = foot && !hidden(foot) ? foot.getBoundingClientRect().top : body.getBoundingClientRect().bottom - (parseFloat(cs.paddingBottom) || 0) * z;
    let last = body.getBoundingClientRect().top;
    body.querySelectorAll('*').forEach(e => {
      if (foot && foot.contains(e)) return;
      if (e.children.length && !e.matches('button, input, textarea, svg, canvas, .row, .hrow, tr')) return;
      if (e.closest('svg') && e.tagName !== 'svg') return;
      const q = e.getBoundingClientRect();
      if (q.width > 1 && q.height > 1 && !e.closest('.sz-cut')) last = Math.max(last, Math.min(q.bottom, end));
    });
    return { end: end, last: last, left: end - last };
  }
  function more(n) {
    const out = [], body = bodyOf(n), end = room(n).end;
    /* a list's first left-off row: put it back; it fits, or it does not */
    const lists = [];
    body.querySelectorAll('.sz-cut').forEach(e => {
      if (e.matches('[data-more], tr.grp') || e.parentElement.closest('.sz-cut') || lists.indexOf(e.parentElement) >= 0) return;
      lists.push(e.parentElement);
    });
    lists.forEach(box => {
      const cut = [].slice.call(box.children).filter(e => e.classList.contains('sz-cut') && !e.matches('[data-more], tr.grp') && e.textContent.trim());
      if (!cut.length) return;
      const say1 = box.querySelector(':scope > [data-more]');
      const bottom = () => { let b = 0; box.querySelectorAll('*').forEach(e => { const q = e.getBoundingClientRect(); if (q.height > 1) b = Math.max(b, q.bottom); }); return b; };
      /* left off for its width: put back, the card would cut its words */
      const side = () => read(n).texts.some(x => x.cut);
      const spill = body.scrollHeight, was = say1 && say1.classList.contains('sz-cut');
      /* all of them, with no "N more" line needed */
      cut.forEach(e => e.classList.remove('sz-cut')); if (say1) say1.classList.add('sz-cut');
      if (bottom() <= end + 1 && body.scrollHeight <= spill + 1 && !side()) out.push('MORE: ' + cut.length + ' left off, all fit (' + say(cut[0].textContent) + ')');
      else {
        cut.slice(cut[0].matches('.mb-group, .rgrp') ? 2 : 1).forEach(e => e.classList.add('sz-cut')); if (say1 && !was) say1.classList.remove('sz-cut');
        /* one that fits in the middle of a list, with the ones after it gone */
        if (cut[0].getBoundingClientRect().height > 1 && bottom() <= end + 1 && body.scrollHeight <= spill + 1 && !side()) out.push('MORE: room for ' + say(cut[0].textContent));
      }
      cut.forEach(e => e.classList.add('sz-cut')); if (say1) say1.classList.toggle('sz-cut', !!was);
    });
    /* a list that stops itself and says how many it left off */
    let said = '';
    words(body, x => { if (!said && !hidden(x.parentElement) && /^\+?\d+ (more|others?)\b/.test(x.nodeValue.trim()) && !x.parentElement.closest('[data-own-cut], .sz-cut')) said = say(x.nodeValue); });
    if (said && !lists.length) {
      const rows = [].slice.call(body.querySelectorAll('.row, .hrow')).filter(e => e.offsetHeight), left = room(n).left;
      const one = rows.length ? Math.max.apply(0, rows.map(e => e.getBoundingClientRect().height)) : 44;
      if (left >= one + 2) out.push('MORE: "' + said + '" over ' + Math.round(left) + 'px of nothing');
    }
    return out;
  }

  /* figures stacked in one list end on one line */
  function columns(n) {
    const out = [], body = bodyOf(n);
    const boxes = [];
    body.querySelectorAll('.row, .hrow, .logline').forEach(r => { if (boxes.indexOf(r.parentElement) < 0) boxes.push(r.parentElement); });
    boxes.forEach(box => {
      const rs = [].slice.call(box.children).filter(e => e.matches('.row, .hrow, .logline') && e.offsetHeight);
      const ends = [];
      rs.forEach(r => {
        const k = [].slice.call(r.children).filter(e => e.offsetWidth && !e.matches('button, svg, .chk, .k')).pop();
        if (!k || !/^[-+₱$]?[\d,.]+/.test(k.textContent.trim()) || !k.matches('.d, .rt')) return;
        let e = 0; words(k, x => lines(x).forEach(q => { e = Math.max(e, q.right); }));
        ends.push({ e: e, s: say(k.textContent) });
      });
      if (ends.length > 1) {
        const hi = Math.max.apply(0, ends.map(o => o.e)), odd = ends.filter(o => hi - o.e > 3);
        if (odd.length) out.push('COLUMN: "' + odd[0].s + '" ends ' + Math.round(hi - odd[0].e) + 'px short');
      }
    });
    return out;
  }

  /* a heading and what it heads stand or go together */
  function heads(n) {
    const out = [], body = bodyOf(n), seen = e => !!(e.offsetWidth && e.offsetHeight && !hidden(e));
    body.querySelectorAll('.mb-group, tr.grp').forEach(h => {
      let any = false, all = 0;
      for (let e = h.nextElementSibling; e && !e.matches('.mb-group, tr.grp'); e = e.nextElementSibling) { if (!e.matches('[data-more]')) { all++; any = any || seen(e); } }
      if (seen(h) && !any) out.push('HEADING: ' + say(h.textContent) + ' with nothing under it');
      if (!seen(h) && any && h.textContent.trim() && [].slice.call(h.parentElement.children).some(e => e !== h && e.matches('.mb-group, tr.grp') && seen(e))) out.push('HEADING: ' + say(h.textContent) + ' left off, its rows kept');
    });
    body.querySelectorAll('.lcd .lcm').forEach(m => {
      const c = m.closest('.lcd'), b = c.closest('.lcwk').getBoundingClientRect().bottom, bar = [].slice.call(c.querySelectorAll('.lcpad')).filter(seen).map(R).pop();
      if (b - (bar ? bar.b : m.getBoundingClientRect().bottom) < 22) return;     /* no room for a line */
      if (!out.some(s => /^SQUARE/.test(s)) && seen(m) && ![].slice.call(c.querySelectorAll('.lcb, .lcs')).some(seen)) out.push('SQUARE: ' + say(c.textContent.slice(0, 2)) + ' says ' + m.textContent + ' over nothing');
    });
    return out;
  }

  const px1 = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const paint = c => { px1.clearRect(0, 0, 1, 1); px1.fillStyle = c; px1.fillRect(0, 0, 1, 1); return px1.getImageData(0, 0, 1, 1).data; };
  function boxes(n) {
    const out = [];
    n.querySelectorAll('input:not([type=checkbox]):not([type=radio]):not([type=range]), textarea, [contenteditable="true"]').forEach(e => {
      if (hidden(e) || !e.offsetWidth) return;
      const c = getComputedStyle(e), edge = ['Top', 'Bottom'].some(s => parseFloat(c['border' + s + 'Width']) > 0 && paint(c['border' + s + 'Color'])[3] > 40);
      if (!edge && paint(c.backgroundColor)[3] < 40) out.push('BOX: ' + say(e.getAttribute('aria-label') || e.placeholder || e.value || e.tagName) + ' looks like plain words');
    });
    return out;
  }

  /* Tom, 2026-12-31: "I should be able to click this bullet entry to modify
     it." Words that are one of his own rows answer a press: a box to type in,
     a button, or something that opens the line. */
  const nrm = s => String(s || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const mine = () => {
    const Rec = g.Rec, m = new Set(), put = s => String(s || '').split('\n').forEach(l => { const k = nrm(l); if (k.length > 5 && k.indexOf(' ') > 0) m.add(k); });
    Rec.all('note').forEach(r => { const p = r.payload || {}; put(p.text); if (g.Quests && p.kind === 'todo') put(g.Quests.sayOf(p)); });
    ['period', 'aim'].forEach(t => Rec.all(t).forEach(r => put(r.payload.name || r.payload.text)));
    ['day', 'recap', 'cell'].forEach(t => Rec.all(t).forEach(r => { put(r.payload.note); put(r.payload.text); }));
    return m;
  };
  function press(n) {
    const out = [], body = bodyOf(n), his = mine();
    words(body, x => {
      if (x.parentElement.closest('.mb-group, .rgrp, .mb-chead') || hidden(x.parentElement) || !lines(x).length || !his.has(nrm(x.nodeValue))) return;
      for (let a = x.parentElement; a && a !== n; a = a.parentElement) if (a.onclick || a.matches('button, a, input, textarea, [role=button], .link')) return;
      out.push(say(x.nodeValue));
    });
    return out.length ? ['PRESS: ' + out.length + ' of his lines do not open (' + out[0] + ')'] : [];
  }

  /* Tom, 2026-12-31, of CAL's month and arrows: "a lot of empty space here we
     could be utilizing better" */
  function strip(n) {
    const body = bodyOf(n), h = n.querySelector(':scope > .w-head'), e = [].slice.call(body.children).filter(x => x.offsetHeight)[0], out = [];
    if (e && h && !hidden(h) && body.children.length > 1 && e.offsetHeight >= 32 && !e.matches('.row, .rowlist, .empty, table') && !e.querySelector('input, textarea, svg.ch, .row')) {
      const bs = [].slice.call(e.querySelectorAll('button')), icons = bs.filter(b => !b.textContent.trim());
      let wide = 0; [].slice.call(e.children).forEach(x => { wide += Math.min(x.offsetWidth, x.scrollWidth); if (!x.children.length && x.textContent.trim()) { const g1 = document.createRange(); g1.selectNodeContents(x); wide -= x.offsetWidth - g1.getBoundingClientRect().width; } });
      const free = h.clientWidth - [].slice.call(h.children).reduce((a, x) => a + (x.matches('.sub') ? 0 : x.offsetWidth + 8), 0);
      if (icons.length >= 2 && e.textContent.trim().length < 24 && wide < free) out.push('STRIP: "' + say(e.textContent) + '" and its arrows fit in the title row');
    }
    body.querySelectorAll('.lcd .lcb, .lcd .lcs').forEach(d => {
      if (out.some(s => /^DOT/.test(s)) || !d.offsetHeight || d.offsetHeight > 12) return;
      if (R(d).b > R(d.closest('.lcd')).b + 1) out.push('DOT: cut under ' + say(d.closest('.lcd').textContent.slice(0, 2)));
    });
    return out;
  }

  function look(n) {
    const body = bodyOf(n);
    if (!body || body.classList.contains('appslot')) return title(n);
    const out = title(n), t = read(n), over = [];
    if (!t.shown && body.clientHeight >= 44) out.push('EMPTY');
    const cut = t.texts.filter(x => x.cut);
    if (cut.length) out.push('CUT: ' + cut.slice(0, 3).map(x => x.s).join('; '));
    for (let i = 0; i < t.texts.length; i++) for (let j = i + 1; j < t.texts.length; j++) {
      const a = t.texts[i], b = t.texts[j];
      if (a.p === b.p || a.p.contains(b.p) || b.p.contains(a.p)) continue;
      const q = inter(a.q, b.q);
      if (q.r - q.l > 2 && q.b - q.t > 2 && area(q) > Math.min(area(a.q), area(b.q)) * 0.15) over.push(a.s + ' / ' + b.s);
    }
    if (over.length) out.push('OVERLAP: ' + over.slice(0, 2).join('; '));
    return out.concat(more(n), columns(n), heads(n), boxes(n), press(n), strip(n));
  }

  /* A page cannot make itself hovered, so every :hover rule gets a twin that
     answers to a class, and the class goes where the mouse would be. */
  let twin = false;
  function twins() {
    if (twin) return; twin = true;
    const add = [];
    const walk = (rules, wrap) => [].slice.call(rules || []).forEach(r => {
      if (r.selectorText) { if (r.selectorText.indexOf(':hover') >= 0) add.push(wrap(r.cssText.replace(/:hover/g, '.cc-hov'))); if (r.cssRules && r.cssRules.length) walk(r.cssRules, s => wrap(r.selectorText + '{' + s + '}')); }
      else if (r.media) walk(r.cssRules, s => wrap(/hover/.test(r.media.mediaText) ? s : '@media ' + r.media.mediaText + '{' + s + '}'));
      else if (r.cssRules) walk(r.cssRules, wrap);
    });
    [].slice.call(document.styleSheets).forEach(s => { try { walk(s.cssRules, x => x); } catch (e) {} });
    const st = document.createElement('style'); st.id = 'cc-twins'; st.textContent = add.join('\n') + '\n.cc-still, .cc-still *{transition:none !important;animation:none !important}';
    document.head.appendChild(st);
  }
  const at = (n, list) => list.map(e => { const q = e.getBoundingClientRect(); return [q.left, q.top, q.width, q.height]; });
  function hover(n) {
    twins();
    const root = document.documentElement, had = root.classList.contains('mouse'), out = [];
    root.classList.add('mouse'); n.classList.add('cc-still');
    /* what may come and go: the buttons and the corner that show for the
       mouse, and what a chart draws at the point it is on */
    const all = [].slice.call(n.querySelectorAll('*')).filter(e => !e.closest('.w-size, .mb-scrub, .x, .mb-tip') && !(e.closest('svg') && e.tagName !== 'svg'));
    const was = at(n, all), txt = n.querySelector(':scope > .w-head .sub');
    const diff = why => {
      const now = at(n, all);
      let worst = null;
      all.forEach((e, i) => {
        if (!was[i][2] && !now[i][2]) return;
        /* a readout says another day's words, so it is as wide as they are; it may not push anything up or down */
        if (why === 'chart' && ((e.closest('.mb-chead') && !e.matches('.mb-chead')) || !was[i][2] || !now[i][2])) return;
        const flat = why === 'chart' && e.closest('.mb-chead, .w-head');
        const d = Math.max.apply(0, was[i].map((v, k) => flat && !(k % 2) ? 0 : Math.abs(v - now[i][k])));
        /* the side note's own words may change; its box may not push others */
        if (e === txt || (txt && txt.contains(e))) return;
        if (d > 1 && (!worst || d > worst.d)) worst = { d: d, e: e };
      });
      if (worst) out.push('HOVER ' + why + ': ' + worst.e.tagName.toLowerCase() + '.' + String(worst.e.getAttribute('class') || '').split(' ')[0] + ' "' + say(worst.e.textContent) + '" moves ' + Math.round(worst.d) + 'px');
      return !!worst;
    };
    const put = on => { [root, document.body, n].concat(on || []).forEach(e => e.classList.add('cc-hov')); };
    const off = () => { [root].concat([].slice.call(root.querySelectorAll('.cc-hov'))).forEach(e => e.classList.remove('cc-hov')); };
    put(); diff('card');
    /* each kind of row and button once */
    const seen = {};
    if (!out.length) [].slice.call(n.querySelectorAll('.w-body .row, .w-body .hrow, .w-body button, .w-body [role=button], .w-body tr, .w-body input')).forEach(e => {
      const k = e.tagName + e.className; if (seen[k] || !e.offsetHeight) return; seen[k] = 1;
      const path = []; for (let a = e; a && a !== n; a = a.parentElement) path.push(a);
      put(path); if (!out.length) diff('on ' + say(e.className || e.tagName)); path.forEach(a => a.classList.remove('cc-hov'));
    });
    /* along each chart, at the ends and the middle */
    if (!out.length) n.querySelectorAll('.mb-scrubs').forEach(s => {
      const q = s.getBoundingClientRect(); if (!q.width || out.length) return;
      [0.05, 0.5, 0.95].forEach(f => {
        ['pointerenter', 'pointermove'].forEach(k => s.dispatchEvent(new PointerEvent(k, { bubbles: true, pointerId: 9, pointerType: 'mouse', clientX: q.left + q.width * f, clientY: q.top + q.height / 2 })));
        if (!out.length) { diff('chart'); title(n).forEach(t => out.push('HOVER chart: ' + t)); }
      });
      ['pointerout', 'pointerleave'].forEach(k => s.dispatchEvent(new PointerEvent(k, { bubbles: true, pointerId: 9, pointerType: 'mouse' })));
    });
    off(); n.classList.remove('cc-still'); if (!had) root.classList.remove('mouse');
    return out;
  }
  /* Tom, 2026-12-31: "Right click functionality should also not just be
     limited to how they exist as widgets". */
  function menu(n) {
    const e = [].slice.call(bodyOf(n).querySelectorAll('*')).filter(x => x._to && x.offsetHeight && !hidden(x) && /^(edit|quest)$/.test(x._to[0]) && (x._to[0] !== 'quest' || /^task:/.test(x._to[1])))[0];
    if (!e) return [];
    const q = e.getBoundingClientRect(), UI = g.UI, was = UI.menu; let said = null;
    UI.menu = (x, y, l) => { said = l.filter(o => o && o.label).map(o => o.label); };
    try { e.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2, clientX: q.left + 2, clientY: q.top + 2 })); } finally { UI.menu = was; }
    return said && said.length > 1 && said[said.length - 1] === 'Card menu' ? [] : ['MENU: "' + say(e.textContent) + '" offers ' + (said ? said.slice(0, 3).join(', ') : 'nothing')];
  }
  async function sweep(t) {
    const w = (WIDGETS[t].w || 4) * 2, h = (WIDGETS[t].h || 4) * 2, mn = minSize(t), out = [], seen = {};
    for (const c of [[w, h, 1, 0], [w, h, 1, 1], [w, h + 1, 1, 0], [w, h - 1, 1, 1], [w - 2, h, 1, 0], [6, 8, 1, 0], [8, 12, 1.25, 1]]) {
      const o = { t: t, x: 1, y: 1, w: Math.max(c[0], mn.w), h: Math.max(c[1], mn.h) }; if (c[2] !== 1) o.zoom = c[2]; if (c[3]) o.q = 1;
      const k = JSON.stringify(o); if (seen[k]) continue; seen[k] = 1;
      layout.splice(0, layout.length, o); drawHome(); await new Promise(r => setTimeout(r, 40));
      const n = document.querySelector('#grid > .w');
      (n ? look(n).concat(hover(n), menu(n)) : ['no card']).forEach(s => out.push(t + ' ' + o.w + 'x' + o.h + (o.zoom ? ' at 125%' : '') + (o.q ? ' short' : '') + ': ' + s));
    }
    return out;
  }
  g.CardCheck = { look: look, hover: hover, room: room, title: title, sweep: sweep };
})(window);
