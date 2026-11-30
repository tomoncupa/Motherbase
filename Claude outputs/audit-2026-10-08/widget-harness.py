"""widget-harness.py - put chosen home-screen widgets on a board and measure each card.

    py -3 widget-harness.py --port 9301 --widgets today,weight --out DIR [--width 1920 --height 1000]
                            [--empty] [--engine chromium|webkit] [--touch] [--shots] [--repo PATH]
                            [--sizes today=4x7,weight=3x2]

--empty   a fresh store with no rows (empty states); default is the demo person
--widgets 'all' for every widget the picker offers
--sizes   override a widget's w x h on the board
--shots   save a PNG of each card to DIR/<widget>-<width>.png

Prints JSON: per card its size and every measured problem. Serves the repo itself on
127.0.0.1:<port> with no-store, and stops when done. Never touches a real store:
a fresh browser profile each run.
"""
import io as _io
import argparse, functools, json, os, sys, threading, time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright

class NoStore(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.json': 'application/json'}
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store'); super().end_headers()
    def log_message(self, *a): pass

MEASURE = r"""
() => {
  const out = [];
  const bad = /\bNaN\b|undefined|\[object|Infinity|\bnull\b/;
  const paint = (() => { const c = document.createElement('canvas'); c.width = c.height = 1; const x = c.getContext('2d', {willReadFrequently: true});
    return s => { x.clearRect(0,0,1,1); x.fillStyle = '#000'; x.fillStyle = s; x.fillRect(0,0,1,1); const d = x.getImageData(0,0,1,1).data; return [d[0],d[1],d[2],d[3]/255]; }; })();
  const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v/12.92 : Math.pow((v+.055)/1.055, 2.4); }; return .2126*f(c[0]) + .7152*f(c[1]) + .0722*f(c[2]); };
  const bgOf = n => { let layers = []; for (let e = n; e && e.nodeType === 1; e = e.parentElement) { const b = getComputedStyle(e).backgroundColor; const p = paint(b); if (p[3] > 0) { layers.push(p); if (p[3] >= .99) break; } }
    if (!layers.length || layers[layers.length-1][3] < .99) layers.push(paint(getComputedStyle(document.body).backgroundColor));
    let c = layers.pop().slice(0,3); while (layers.length) { const l = layers.pop(); c = [0,1,2].map(i => l[i]*l[3] + c[i]*(1-l[3])); } return c; };
  const ratio = (a, b) => { const A = lum(a), B = lum(b); return (Math.max(A,B)+.05)/(Math.min(A,B)+.05); };
  document.querySelectorAll('#grid > .w').forEach(card => {
    const r = card.getBoundingClientRect();
    const body = card.querySelector('.w-body'), head = card.querySelector('.w-head');
    const p = { w: card.dataset.w, box: [Math.round(r.width), Math.round(r.height)], problems: [] };
    if (body) {
      if (body.scrollWidth > body.clientWidth + 1) p.problems.push('body scrolls sideways: ' + body.scrollWidth + ' > ' + body.clientWidth);
      if (body.scrollHeight > body.clientHeight + 1) p.problems.push('body content taller than card: ' + body.scrollHeight + ' > ' + body.clientHeight + ' (overflow ' + getComputedStyle(body).overflowY + ')');
    }
    const text = (card.innerText || '').replace(/\s+/g, ' ');
    const m = text.match(bad); if (m) p.problems.push('suspicious text "' + m[0] + '" in: ' + text.slice(Math.max(0, m.index - 40), m.index + 40));
    p.text = text.slice(0, 400);
    const seen = new Set();
    card.querySelectorAll('*').forEach(e => {
      const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return;
      const er = e.getBoundingClientRect(); if (!er.width || !er.height) return;
      const own = [].some.call(e.childNodes, t => t.nodeType === 3 && t.textContent.trim());
      const tag = e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).slice(0,2).join('.') : '');
      if (own) {
        const tx = [].filter.call(e.childNodes, t => t.nodeType === 3).map(t => t.textContent.trim()).join(' ').slice(0, 30);
        let sc = false; for (let a = e.parentElement; a && a !== card; a = a.parentElement) { const o = getComputedStyle(a).overflowY; if ((o === 'auto' || o === 'scroll') && a.scrollHeight > a.clientHeight + 1) { sc = true; break; } }
        if (!sc && (er.right > r.right + 1 || er.left < r.left - 1 || er.bottom > r.bottom + 1)) p.problems.push('text outside card: ' + tag + ' "' + tx + '"');
        if (e.scrollWidth > e.clientWidth + 1 && (cs.overflow === 'hidden' || cs.textOverflow === 'ellipsis') && !seen.has('cut' + tx)) { seen.add('cut' + tx); p.problems.push('text cut off: ' + tag + ' "' + tx + '" ' + e.scrollWidth + '>' + e.clientWidth); }
        const fs = parseFloat(cs.fontSize); if (fs < 10 && !seen.has('fs' + tag)) { seen.add('fs' + tag); p.problems.push('tiny text ' + fs + 'px: ' + tag + ' "' + tx + '"'); }
        try { const fg = paint(cs.color); const bg = bgOf(e); const cr = ratio(fg, bg) ; const big = fs >= 18 || (fs >= 14 && +cs.fontWeight >= 700);
          if (cr < (big ? 3 : 4.5) && !seen.has('cr' + tag)) { seen.add('cr' + tag); p.problems.push('low contrast ' + cr.toFixed(2) + ':1 ' + tag + ' "' + tx + '" (' + cs.color + ' on rgb(' + bg.map(Math.round) + '))'); } } catch (x) {}
      }
      const act = e.matches('button, a[href], input, select, textarea, [onclick], [role=button], .chk');
      if (act) {
        let w = er.width, h = er.height;
        const af = getComputedStyle(e, '::after'); if (af && af.content !== 'none' && af.position === 'absolute') { const iw = parseFloat(af.width) || 0, ih = parseFloat(af.height) || 0; w = Math.max(w, iw); h = Math.max(h, ih); }
        const bf = getComputedStyle(e, '::before'); if (bf && bf.content !== 'none' && bf.position === 'absolute') { w = Math.max(w, parseFloat(bf.width) || 0); h = Math.max(h, parseFloat(bf.height) || 0); }
        if ((w < 43.5 || h < 43.5) && !seen.has('t' + tag)) { seen.add('t' + tag); p.problems.push('target ' + Math.round(w) + 'x' + Math.round(h) + ': ' + tag + ' "' + (e.innerText || e.getAttribute('aria-label') || e.title || '').trim().slice(0, 20) + '"'); }
      }
    });
    out.push(p);
  });
  return out;
}
"""

def main():
    sys.stdout = _io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
    ap = argparse.ArgumentParser()
    ap.add_argument('--port', type=int, required=True)
    ap.add_argument('--widgets', default='all')
    ap.add_argument('--sizes', default='')
    ap.add_argument('--out', default='.')
    ap.add_argument('--width', type=int, default=1920)
    ap.add_argument('--height', type=int, default=1000)
    ap.add_argument('--empty', action='store_true')
    ap.add_argument('--engine', default='chromium')
    ap.add_argument('--touch', action='store_true')
    ap.add_argument('--shots', action='store_true')
    ap.add_argument('--repo', default=r'C:\Users\user\Downloads\Motherbase')
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    httpd = ThreadingHTTPServer(('127.0.0.1', a.port), functools.partial(NoStore, directory=a.repo))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    errs = []
    try:
        with sync_playwright() as pw:
            br = getattr(pw, a.engine).launch()
            ctx = br.new_context(viewport={'width': a.width, 'height': a.height}, has_touch=a.touch, is_mobile=a.touch and a.engine == 'chromium', device_scale_factor=1)
            pg = ctx.new_page()
            pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)[:300]))
            pg.on('console', lambda m: m.type == 'error' and errs.append('console: ' + m.text[:300]))
            q = '?nosw=1&boot=0' + ('' if a.empty else '&demo=1')
            pg.goto('http://localhost:%d/index.html%s' % (a.port, q))
            deadline = time.time() + 90
            while time.time() < deadline:
                try:
                    ok = pg.evaluate("() => !!(window.Rec && document.querySelector('#grid > .w') && !document.getElementById('mb-demo-wait') && (%s))" % ('true' if a.empty else "Rec.all('field').length > 0"))
                    if ok: break
                except Exception:
                    pass
                time.sleep(0.5)
            pg.evaluate("() => Rec.need ? Rec.need() : null")
            keys = pg.evaluate("() => Object.keys(WIDGETS).filter(k => !WIDGETS[k].hidden && widgetHere(WIDGETS[k]))")
            want = keys if a.widgets == 'all' else [w for w in a.widgets.split(',') if w]
            sizes = dict((kv.split('=')[0], kv.split('=')[1]) for kv in a.sizes.split(',') if '=' in kv)
            L = pg.evaluate("""([want, sizes]) => {
                const L = []; let x = 1, y = 1, rowH = 0; const COLS = 12;
                want.forEach(k => { const W = WIDGETS[k]; if (!W) return; let w = W.w, h = W.h;
                  if (sizes[k]) { const p = sizes[k].split('x'); w = +p[0]; h = +p[1]; }
                  if (x + w - 1 > COLS) { x = 1; y += rowH; rowH = 0; }
                  L.push({ t: k, w: w, h: h, x: x, y: y }); x += w; rowH = Math.max(rowH, h); });
                Rec.setting('lifeos', 'layout', L); return L; }""", [want, sizes])
            pg.reload()
            deadline = time.time() + 60
            while time.time() < deadline:
                try:
                    if pg.evaluate("() => document.querySelectorAll('#grid > .w').length") >= len(L): break
                except Exception: pass
                time.sleep(0.5)
            pg.evaluate("() => Rec.need ? Rec.need() : null")
            time.sleep(2.5)
            res = pg.evaluate(MEASURE)
            if a.shots:
                for i, c in enumerate(res):
                    try:
                        pg.locator('#grid > .w').nth(i).screenshot(path=os.path.join(a.out, '%s-%d%s.png' % (c['w'], a.width, '-empty' if a.empty else '')))
                    except Exception as e:
                        c['problems'].append('screenshot failed: ' + str(e)[:100])
            print(json.dumps({'engine': a.engine, 'size': [a.width, a.height], 'empty': a.empty, 'layout': L, 'cards': res, 'errors': errs}, indent=1))
            br.close()
    finally:
        httpd.shutdown()

if __name__ == '__main__':
    main()
