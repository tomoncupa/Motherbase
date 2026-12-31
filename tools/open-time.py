"""open-time.py - how long an app takes to open on a real store, in Safari's engine.

   py -3 tools/open-time.py <backup.json> [app] [--root <another checkout>] [--opens 4]
                            [--engine webkit]

   Puts every row of a nightly backup into a throwaway browser profile the way
   an iPhone holds them (everything in IndexedDB, the newest rows in the fast
   half until it is full, no sets there), opens the app a few times and prints
   Rec.timing() for each: first paint, ready, every set in, in ms. Run it with
   --root on an older checkout to compare. Nothing leaves this PC: the server
   is 127.0.0.1 only and every other address is refused. A PC is faster than a
   phone, so read the figures against each other, never as the phone's own.
"""
import argparse
import functools
import http.server
import json
import os
import threading

from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SEED = """async () => {
 const f = await (await fetch('/__rows')).json(), rows = f.rows || f;
 const d = await new Promise(r => { const q = indexedDB.open('motherbase', 1);
   q.onupgradeneeded = () => q.result.createObjectStore('rows'); q.onsuccess = () => r(q.result); });
 await new Promise(r => { const t = d.transaction('rows', 'readwrite'), s = t.objectStore('rows');
   rows.forEach(x => s.put(x, x.id)); t.oncomplete = r; });
 let size = 0;
 const l = rows.filter(r => r.type !== 'set').sort((a, b) => !a.date ? -1 : !b.date ? 1 : a.date < b.date ? 1 : -1);
 for (const r of l) { const j = JSON.stringify(r); if (j.length > 65536) continue; if (size + j.length > 2000000) break;
   try { localStorage.setItem('mb.r.' + r.id, j); } catch (e) { break; } size += j.length; }
 d.close(); return rows.length; }"""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('backup')
    ap.add_argument('app', nargs='?', default='train')
    ap.add_argument('--root', default=HERE)
    ap.add_argument('--opens', type=int, default=4)
    ap.add_argument('--engine', default='webkit')
    a = ap.parse_args()

    class H(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *x):
            pass

        def do_GET(self):
            if self.path.startswith('/__rows'):
                body, kind = open(a.backup, 'rb').read(), 'application/json'
            elif self.path.startswith('/__blank'):
                body, kind = b'<p>x', 'text/html'
            else:
                return super().do_GET()
            self.send_response(200)
            self.send_header('Content-Type', kind)
            self.send_header('Content-Length', str(len(body)))
            self.end_headers()
            self.wfile.write(body)

    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=a.root))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = 'http://127.0.0.1:%d' % srv.server_address[1]
    with sync_playwright() as p:
        b = getattr(p, a.engine).launch()
        c = b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block')
        c.route(lambda u: not u.startswith(base), lambda r: r.abort())
        pg = c.new_page()
        pg.goto(base + '/__blank')
        print('rows', pg.evaluate(SEED))
        pg.close()
        for i in range(a.opens):
            pg = c.new_page()
            pg.on('pageerror', lambda e: print('ERROR', e))
            pg.goto(base + '/%s/index.html?nosw=1&boot=0' % a.app)
            pg.wait_for_function("window.Rec && Rec.timing().ready > 0", timeout=60000)
            pg.wait_for_timeout(5000)
            print(i, json.dumps(pg.evaluate("Rec.timing()")))
            pg.close()
        b.close()
    srv.shutdown()


if __name__ == '__main__':
    main()
