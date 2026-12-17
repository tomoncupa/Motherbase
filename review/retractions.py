"""Build review/retractions.js from the Retraction Watch database.

Retraction Watch's data has been open since 2023, published by Crossref at
gitlab.com/crossref/retraction-watch-data. This keeps only what REVIEW needs
to flag a study: a fingerprint of each retracted paper's DOI, PubMed id and
title, whether it was retracted or given an expression of concern, and the
month. REVIEW loads the file only when it checks, and it works offline.

    py -3 review/retractions.py            fetch the newest data and build
    py -3 review/retractions.py file.csv   build from a downloaded copy

The fingerprint is cyrb53, cut to 42 bits; `hash` in review/index.html is
the same function, and the two must agree (REVIEW's own check in
_review.html looks a known record up).
"""
import csv, io, re, sys, unicodedata, urllib.request, datetime, os

SRC = ('https://gitlab.com/api/v4/projects/crossref%2Fretraction-watch-data/'
       'repository/files/retraction_watch.csv/raw?ref=main')
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'retractions.js')
B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
M32 = 0xFFFFFFFF


def imul(a, b):
    return (a * b) & M32


def cyrb53(s):
    """The same as the JavaScript one, over UTF-16 code units."""
    h1, h2 = 0xdeadbeef, 0x41c6ce57
    units = s.encode('utf-16-le')
    for i in range(0, len(units), 2):
        ch = units[i] | (units[i + 1] << 8)
        h1 = imul(h1 ^ ch, 2654435761)
        h2 = imul(h2 ^ ch, 1597334677)
    h1 = imul(h1 ^ (h1 >> 16), 2246822507) ^ imul(h2 ^ (h2 >> 13), 3266489909)
    h2 = imul(h2 ^ (h2 >> 16), 2246822507) ^ imul(h1 ^ (h1 >> 13), 3266489909)
    return (h2 & 1023) * 4294967296 + (h1 & M32)   # 42 bits


def enc(n, width):
    out = ''
    for _ in range(width):
        out = B64[n & 63] + out
        n >>= 6
    return out


def ntitle(s):
    s = unicodedata.normalize('NFKD', s or '').encode('ascii', 'ignore').decode().lower()
    s = re.sub(r'^(retracted( article)?|retraction( notice)?|expression of concern)\s*[:\-]\s*', '', s)
    return re.sub(r'[^a-z0-9]+', '', s)


def ndoi(s):
    s = (s or '').strip().lower()
    s = re.sub(r'^(https?://(dx\.)?doi\.org/|doi:\s*)', '', s)
    return s if s.startswith('10.') else ''


def month(d):
    """'7/23/2026 0:00' -> months since Jan 1950."""
    m = re.match(r'(\d+)/(\d+)/(\d{4})', d or '')
    if not m:
        return 0
    return max(0, min(1023, (int(m.group(3)) - 1950) * 12 + int(m.group(1)) - 1))


def build(text):
    csv.field_size_limit(10 ** 9)
    state = {}   # key -> (month, nature): the newest notice wins
    for r in csv.DictReader(io.StringIO(text)):
        nat = r.get('RetractionNature', '')
        if nat not in ('Retraction', 'Expression of concern', 'Reinstatement'):
            continue
        keys = []
        d = ndoi(r.get('OriginalPaperDOI'))
        if d:
            keys.append('d:' + d)
        p = (r.get('OriginalPaperPubMedID') or '').strip()
        if p.isdigit() and p != '0':
            keys.append('p:' + p)
        t = ntitle(r.get('Title'))
        if len(t) >= 30:
            keys.append('t:' + t)
        mo = month(r.get('RetractionDate'))
        for k in keys:
            if k not in state or mo >= state[k][0]:
                state[k] = (mo, nat)
    recs = []
    for k, (mo, nat) in state.items():
        if nat == 'Reinstatement':
            continue
        v = (1024 if nat == 'Expression of concern' else 0) + mo
        recs.append(enc(cyrb53(k), 7) + enc(v, 2))
    recs.sort()
    return recs


def main():
    if len(sys.argv) > 1:
        text = open(sys.argv[1], encoding='utf-8', errors='replace').read()
    else:
        with urllib.request.urlopen(SRC, timeout=300) as r:
            text = r.read().decode('utf-8', 'replace')
    recs = build(text)
    made = datetime.date.today().isoformat()
    with open(OUT, 'w', encoding='utf-8', newline='\n') as f:
        f.write('/* Retraction Watch, as fingerprints, for REVIEW. Built by review/retractions.py on '
                + made + ' from the Crossref copy\n   (gitlab.com/crossref/retraction-watch-data). '
                'Never edited by hand. */\n')
        f.write('window.MB_RW = { made: "' + made + '", n: ' + str(len(recs)) + ', w: 9, s: "')
        f.write(''.join(recs))
        f.write('" };\n')
    print(len(recs), 'fingerprints,', os.path.getsize(OUT) // 1024, 'KB ->', OUT)


if __name__ == '__main__':
    main()
