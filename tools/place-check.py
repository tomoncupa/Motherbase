"""place-check.py - does a phone app come back where he left it?

   Added 2026-12-30. Tom: "minimize for a few minutes and we're already losing
   place and getting wonky when we reopen". An iPhone drops a minimized page,
   so coming back is a fresh open. This opens each phone app at iPhone size,
   goes somewhere, scrolls, half types something, sends the page to the back,
   and then opens it again two ways: `reload` (iOS reopens the dropped page)
   and `relaunch` (a new page, nothing of the old tab left). What is on screen
   has to be what was.

       py -3 tools/place-check.py                     WebKit
       py -3 tools/place-check.py --engine chromium
       py -3 tools/place-check.py --only status

   It runs in four parts at once, each its own browser and port.
   It cannot show the real keyboard or iOS deciding to drop the page.
   Exit 0 when every step passed.
"""

import argparse
import functools
import http.server
import json
import os
import subprocess
import sys
import threading

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

SEED = r"""async () => {
  await new Promise(r => Rec.ready(r));
  const t = Day.today();
  if (Rec.get('note', t, 'pc-0')) return;
  for (let i = 0; i < 40; i++) {
    Rec.set('note', t, 'pc-' + i, { kind: i % 2 ? 'todo' : 'entry', text: 'line ' + i, t: Date.now() - i * 60000, due: t });
    Rec.set('food', null, 'pf-' + i, { id: 'pf-' + i, name: 'Food ' + i, base: { amt: 100, unit: 'g', kcal: 100, p: 10, c: 5, f: 2 }, serves: [{ label: 'Bowl', mult: 2 }], uses: i });
    Rec.set('buy', t, 'pb-' + i, { food: 'pf-' + i, text: 'Food ' + i, qty: 500, unit: 'g', t: Date.now() });
  }
  Rec.set('note', Day.shift(t, -6), 'pc-old', { kind: 'entry', text: 'an old line', t: Date.now() - 6 * 864e5 });
  Rec.set('exercise', null, 'px', { name: 'Bench Press', cat: 'chest' });
  Rec.set('set', t, 'ps', { ex: 'px', kg: 60, r: 8, t: Date.now(), done: 1 });
  await new Promise(r => setTimeout(r, 400));
}"""

TOP = "Math.round(document.querySelector('%s').scrollTop)"
SHEET = "[...document.querySelectorAll('.mb-sheet.on')].map(p => p.querySelector('h3').textContent.trim().split('  ')[0] + '|' + " \
        "[...p.querySelectorAll('textarea,input:not([type=checkbox]):not([type=file])')].map(i => i.value).join('|') + '|' + " \
        "[...p.querySelectorAll('.seg button.on,.chips .on,.mb-seg button.on,.chip.set')].map(b => b.textContent.trim()).join(','))"

# app, name, go somewhere, what must be the same after
CASES = [
    ('status', 'a bullet half written, with its kind and mood', """() => {
        noteSheet({ kind: 'event', text: '' }, vd());
        const ta = document.querySelector('.mb-sheet textarea'); ta.value = 'half a thought'; ta.dispatchEvent(new Event('input', { bubbles: true }));
        const m = document.querySelector('.mb-sheet .moodrow button'); if (m) m.click(); }""", '[TAB, %s]' % SHEET),
    ('status', 'an old bullet being changed', """() => {
        const p = Rec.get('note', Day.today(), 'pc-2'); noteSheet(Object.assign({ key: 'pc-2', date: Day.today() }, p), Day.today());
        const ta = document.querySelector('.mb-sheet textarea'); ta.value = 'line 2 changed'; ta.dispatchEvent(new Event('input', { bubbles: true })); }""", '[TAB, %s]' % SHEET),
    ('status', 'yesterday, scrolled', "() => { shiftView(-1); document.querySelector('main').scrollTop = 160; }", '[TAB, VIEW, %s]' % (TOP % 'main')),
    ('status', 'the Food tab, scrolled', "() => { TAB = 'food'; draw(); document.querySelector('main').scrollTop = 90; }", '[TAB, %s]' % (TOP % 'main')),
    ('status', 'the Report', "() => { TAB = 'trends'; draw(); document.querySelector('main').scrollTop = 300; }", '[TAB, REPTAB, %s]' % (TOP % 'main')),
    ('status', 'a spend half typed, another account', """() => { spendSheet();
        const s = document.querySelector('.mb-sheet'), i = s.querySelector('input'); i.value = '250'; i.dispatchEvent(new Event('input', { bubbles: true }));
        const c = [...s.querySelectorAll('.chips .chip')].pop(); if (c) c.click(); }""", SHEET),
    ('status', 'how much of a food', """() => { amountSheet(foods()['pf-3']);
        [...document.querySelectorAll('.mb-sheet .seg button')].find(b => b.textContent === 'Grams').click();
        const i = document.querySelector('.mb-sheet input'); i.value = '175'; i.dispatchEvent(new Event('input', { bubbles: true })); }""", SHEET),
    ('status', 'a food search', """() => { foodPicker();
        const i = document.querySelector('.mb-sheet input'); i.value = 'Food 1'; i.dispatchEvent(new Event('input', { bubbles: true })); }""",
     "[%s, document.querySelectorAll('.mb-sheet .row.tap').length]" % SHEET),
    ('status', 'a new food half filled', """() => { foodEditor(null, 'Adobo');
        const l = document.querySelectorAll('.mb-sheet input'); [3, 6, 7].forEach((n, k) => { l[n].value = '1' + k; l[n].dispatchEvent(new Event('input', { bubbles: true })); }); }""", SHEET),
    ('quest', 'a task half typed, in Upcoming', """() => { go('upcoming');
        ADD.input.value = 'call mom tomorrow p1'; ADD.input.dispatchEvent(new Event('input', { bubbles: true })); }""", '[VIEW, ADD.input.value, document.querySelector(".add .chips").textContent]'),
    ('quest', 'Today, scrolled', "() => { go('today'); document.querySelector('main').scrollTop = 420; }", '[VIEW, %s]' % (TOP % 'main')),
    ('quest', 'the calendar, next month', "() => { calMonth = Day.shift(Day.today(), 40).slice(0, 7); go('cal'); }", '[VIEW, calMonth, calDay]'),
    ('quest', 'a task being changed', """() => { editSheet({ key: 'pc-3', date: Day.today() });
        const i = document.querySelector('.mb-sheet input'); i.value = 'line 3 changed'; i.dispatchEvent(new Event('input', { bubbles: true })); }""", SHEET),
    ('log', 'an old day, with a line half typed', """() => { phGo(Day.shift(Day.today(), -3) < FIRST ? FIRST : Day.shift(Day.today(), -3));
        phText.focus(); phText.value = 'half a line'; phText.dispatchEvent(new Event('input', { bubbles: true })); }""", '[phTab, focus, phText.value]'),
    ('log', 'the day, scrolled', "() => { phGo(Day.today(), 'day'); phBody.scrollTop = 240; }", '[phTab, focus, %s]' % (TOP % '#phBody')),
    ('log', 'the month', "() => { phLeave('month'); phShow(true); }", '[phTab, phMonth]'),
    ('log', 'a line being changed', """() => { const x = byKey.get(Day.today() + '|pc-4'); noteDialog(x, x.day);
        const t = document.querySelector('.mb-sheet textarea'); t.value = 'line 4 changed'; t.dispatchEvent(new Event('input', { bubbles: true })); }""", SHEET),
    ('log', 'a day summary half written', """() => { summaryDialog({ at: { from: Day.today(), to: Day.today(), kind: 'day' }, day: true });
        const t = document.querySelector('.mb-sheet textarea'); t.value = 'good day so'; t.dispatchEvent(new Event('input', { bubbles: true })); }""", SHEET),
    ('kitchen', 'the shelf, searched', "() => { go('shelf'); SQ = 'Food 1'; draw(); }", "[TAB, SQ, document.querySelector('#view input[type=search]').value]"),
    ('kitchen', 'the shelf, scrolled', "() => { SQ = ''; go('shelf'); draw(); document.querySelector('main').scrollTop = 500; }", '[TAB, %s]' % (TOP % 'main')),
    ('kitchen', 'the plan, tomorrow', "() => { PDAY = Day.shift(Day.today(), 1); go('plan'); }", '[TAB, PDAY]'),
    ('kitchen', 'a count half typed', """() => { countSheet('pf-5');
        const i = document.querySelector('.mb-sheet input'); i.value = '320'; i.dispatchEvent(new Event('input', { bubbles: true })); }""", SHEET),
    ('checkin', 'progress', "() => { document.querySelector('#nav button[data-v=progress]').click(); }", "[view, document.querySelector('#nav button.on').dataset.v]"),
    ('speak', 'the bank', "() => { document.querySelector('#nav button[data-v=bank]').click(); }", "[view, document.querySelector('#nav button.on').dataset.v]"),
    ('bullet', 'a bullet half written, as a todo', """() => { [...document.querySelectorAll('.mb-seg button')][1].click();
        ta.value = 'buy rice'; ta.dispatchEvent(new Event('input', { bubbles: true })); }""", "[kind, ta.value, document.querySelector('.mb-seg button.on').textContent]"),
    ('flow', 'something else, half typed', "() => { ta.value = 'walking'; ta.dispatchEvent(new Event('input', { bubbles: true })); }", '[ta.value]'),
    ('system', 'a notice just typed', "() => { ta.value = 'Daily quest: Test'; ta.dispatchEvent(new Event('input', { bubbles: true })); }", '[ta.value]'),
    ('train', 'a lift', "() => { TRAIN.show('training', { ex: 'px' }); }", '[TRAIN.screen, TRAIN.exId]'),
    ('train', 'a set comment half written', """() => { TRAIN.show('training', { ex: 'px' }); commentDialog(TRAIN.setsOn(TRAIN.date)[0], TRAIN.date);
        const t = document.querySelector('.mb-sheet textarea'); t.value = 'felt light'; t.dispatchEvent(new Event('input', { bubbles: true })); }""", '[TRAIN.screen, %s]' % SHEET),
]

HIDE = """() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
  document.dispatchEvent(new Event('visibilitychange')); }"""


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--engine', default='webkit')
    ap.add_argument('--port', type=int, default=8795)
    ap.add_argument('--only', default='')
    ap.add_argument('--exe', default='', help='a browser to run instead of Playwright\'s own')
    ap.add_argument('--jobs', type=int, default=4)
    ap.add_argument('--part', type=int, default=-1, help='run one part of --jobs, used by the script itself')
    a = ap.parse_args()
    if a.part < 0 and a.jobs > 1:
        kids = [subprocess.Popen([sys.executable, os.path.abspath(__file__), '--engine', a.engine, '--only', a.only, '--exe', a.exe,
                                  '--jobs', str(a.jobs), '--part', str(i), '--port', str(a.port + i)],
                                 stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True) for i in range(a.jobs)]
        ok = n = 0
        for k in kids:
            out = k.communicate()[0]
            print(out, end='')
            last = (out.strip().splitlines() or [''])[-1].split()
            if len(last) > 3 and last[1] == '/':
                ok += int(last[0]); n += int(last[2])
            else:
                n += 1                          # a part that died is a failure
        print('ALL: %d / %d passed, %s' % (ok, n, a.engine))
        return 0 if n and ok == n else 1
    a.part = max(a.part, 0)
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', a.port), functools.partial(Quiet, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    bad = total = 0

    def check(label, ok, more=''):
        nonlocal bad, total
        total += 1
        if not ok:
            bad += 1
        print(('ok    ' if ok else 'FAIL  ') + label + ('' if ok else '   ' + more), flush=True)

    with sync_playwright() as p:
        kw = {'executable_path': a.exe} if a.exe else {}
        br = getattr(p, a.engine).launch(**kw)
        iphone = {k: v for k, v in p.devices['iPhone 13 Pro'].items() if k != 'default_browser_type'}
        ctx = br.new_context(**iphone, service_workers='block')
        errs = []

        def opened(app):
            pg = ctx.new_page()
            pg.on('pageerror', lambda e: errs.append(app + ': ' + str(e)))
            pg.goto('http://127.0.0.1:%d/%s/index.html?boot=0' % (a.port, app))
            pg.evaluate('() => new Promise(r => Rec.ready(r))')
            pg.wait_for_timeout(500)
            return pg

        pg = opened('status'); pg.evaluate(SEED); pg.close()
        mine = [c for c in CASES if not a.only or c[0] == a.only][a.part::a.jobs]
        for app, name, go, look in mine:
            for way in ('reload', 'relaunch', 'full'):
                pg = opened(app)
                pg.evaluate("() => { ['localStorage', 'sessionStorage'].forEach(s => Object.keys(window[s]).filter(k => k.startsWith('mb.place.')).forEach(k => window[s].removeItem(k))); }")
                # a clean start: nothing kept from the case before
                pg.evaluate("() => { const s = Storage.prototype.setItem; Storage.prototype.setItem = function (k) { if (!String(k).startsWith('mb.place.')) return s.apply(this, arguments); }; }")
                pg.close()
                pg = opened(app)
                try:
                    pg.evaluate(go)
                    pg.wait_for_timeout(500)
                    if way == 'full':
                        pg.evaluate("() => { let s = 'x'.repeat(1 << 20); while (s.length) { try { localStorage.setItem('pc.fill' + Math.random(), s); } catch (e) { s = s.slice(0, s.length >> 1); } } }")
                    was = json.dumps(pg.evaluate(look))
                    pg.evaluate(HIDE)
                    if way == 'relaunch':
                        pg.close(); pg = opened(app)
                    else:
                        pg.reload(); pg.evaluate('() => new Promise(r => Rec.ready(r))')
                    pg.wait_for_timeout(900)
                    now = json.dumps(pg.evaluate(look))
                    check('%s, %s: %s' % (app, way, name), was == now and was not in ('[]', '[[]]'), was + ' came back as ' + now)
                except Exception as e:
                    check('%s, %s: %s' % (app, way, name), False, str(e)[:300])
                pg.evaluate("() => Object.keys(localStorage).filter(k => k.startsWith('pc.fill')).forEach(k => localStorage.removeItem(k))")
                pg.close()

        if a.part == 0 and a.only in ('', 'status'):
            # past two hours it is a fresh open; and coming back with no drop leaves everything alone
            pg = opened('status')
            pg.evaluate("() => { TAB = 'food'; draw(); }"); pg.evaluate(HIDE); pg.close()
            pg = ctx.new_page(); pg.goto('http://127.0.0.1:%d/flow/index.html?boot=0' % a.port)
            pg.evaluate("() => { const k = 'mb.place.status', o = JSON.parse(localStorage.getItem(k)); o.at -= 2 * 3600000 + 1000; localStorage.setItem(k, JSON.stringify(o)); }"); pg.close()
            pg = opened('status')
            check('status: after two hours it opens fresh', pg.evaluate('TAB') == 'now', pg.evaluate('TAB'))
            for shut in ('Escape', 'veil'):
                pg.evaluate("() => { noteSheet({ kind: 'entry', text: '' }, vd()); const t = document.querySelector('.mb-sheet textarea'); t.value = 'never mind'; t.dispatchEvent(new Event('input', { bubbles: true })); }")
                pg.wait_for_timeout(400)
                pg.evaluate("w => w === 'Escape' ? history.back() : [...document.querySelectorAll('.mb-veil')].pop().click()", shut)
                pg.wait_for_timeout(600); pg.evaluate(HIDE); pg.close(); pg = opened('status')
                got = pg.evaluate(SHEET)
                check('status: a sheet he closed stays closed (%s)' % shut, got == [], json.dumps(got))
            pg.evaluate("() => { document.documentElement.style.setProperty('--kb', '300px'); document.documentElement.classList.add('mb-kb'); document.dispatchEvent(new Event('visibilitychange')); }")
            pg.wait_for_timeout(600)
            check('status: no gap left for a keyboard that is gone', pg.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--kb').trim()") == '0px')
            pg.close()
        check('no page threw', not errs, ' / '.join(errs[:6]))
        br.close()
    srv.shutdown()
    print('%d / %d passed, %s' % (total - bad, total, a.engine))
    return 1 if bad else 0


if __name__ == '__main__':
    sys.exit(main())
