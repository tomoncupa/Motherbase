# zz-run.py <port> <runs> : the whole review in WebKit, old and new records.js in turn, every touch of the test set logged
import sys, threading, functools, http.server, os, time, re
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
port, runs = int(sys.argv[1]), int(sys.argv[2])
only = sys.argv[3] if len(sys.argv) > 3 else 'both'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
h = http.server.ThreadingHTTPServer(('127.0.0.1', port), functools.partial(Q, directory=ROOT))
threading.Thread(target=h.serve_forever, daemon=True).start()
js = open(os.path.join(ROOT, 'shared', 'zz-log.js'), encoding='utf8').read()
old = open(os.path.join(ROOT, 'shared', 'records-old.js'), encoding='utf8').read()
with sync_playwright() as p:
    for i in range(runs * 2):
        which = ('old', 'new')[i % 2]
        if only != 'both' and which != only: continue
        b = p.webkit.launch()
        c = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=3, has_touch=True, service_workers='block')
        c.add_init_script(js)
        if which == 'old':
            c.route(re.compile(r'/shared/records\.js'), lambda r: r.fulfill(body=old, content_type='text/javascript'))
        pg = c.new_page()
        try:
            pg.goto('http://127.0.0.1:%d/_review.html?nosw=1&cb=%d' % (port, time.time()))
            pg.click('#run')
            # the shared checks are one line of the review; stop once they are in
            pg.wait_for_function("() => /shared checks/.test(document.getElementById('out').innerText)", timeout=420000, polling=1000)
            line = [l for l in pg.inner_text('#out').splitlines() if 'shared checks' in l][0].strip()
            log = pg.evaluate('() => window.__lz || []')
            d = next((n for n, l in enumerate(log) if 'LSset DELETED' in l), None)
            late = d is not None and any('LSset alive' in l for l in log[d:])
            bad = 'sets while it boots' in line
            print(which, 'FAILED' if bad else 'ok', 'stale write over the delete:', late, '|', line[:200], flush=True)
            if bad or late or i < 2:
                print('   ' + '\n   '.join(log), flush=True)
        except Exception as e:
            print(which, 'error', str(e).splitlines()[0], flush=True)
        b.close()
h.shutdown()
