import json, re, sys
ROOT = 'C:/Users/user/Downloads/Motherbase'
SP = 'C:/Users/user/AppData/Local/Temp/claude/4add72f6bc8b1b9f/84824da4-ef5a-40d1-bd2a-d834afabf0e1/scratchpad'
src = open(ROOT + '/arc/index.html', encoding='utf-8').read()
block = src[src.index('const BANK_TOPICS=['):]
block = block[:block.index('\n];')]
topics = []
for m in re.finditer(r"\[(['\"])(.+?)\1,'([^']*)','([^']*)','([^']*)'\]", block):
    topics.append(dict(w=m.group(5), name=m.group(2), subj=m.group(3), grp=m.group(4), re=re.compile(r'\b(?:' + m.group(5) + ')', re.I)))
BANKS = [('bank-fit', 'FITNESS KNOWLEDGE', ['fitness']),
         ('bank-self', 'PRODUCTIVITY AND SELF IMPROVEMENT', ['productivity', 'behaviour change', 'self improvement']),
         ('bank-phil', 'PHILOSOPHY AND OBSERVATIONS', ['philosophy', 'observations'])]
def bank_of_subj(s):
    s = (s or '').lower()
    for b in BANKS:
        if s in b[2]: return b[0]
    return ''
seen = set(); tl = []
for t in topics:
    if t['name'].lower() in seen: continue
    seen.add(t['name'].lower()); t['bank'] = bank_of_subj(t['subj']) or 'bank-fit'; tl.append(t)
def score(p, lst):
    q = re.sub(r'\s*to a beginner\.?$', '', p['q'], flags=re.I); out = []
    for i, t in enumerate(lst):
        s = 3 if t['re'].search(q) else 0
        h = len(t['re'].findall(p['text']))
        if h >= 3: s += min(h, 6) - 2
        if s: out.append((s, i, t))
    return sorted(out, key=lambda x: (-x[0], x[1]))
rows = json.load(open(SP + '/kn.json', encoding='utf-8'))['rows']
pieces = []
for r in rows:
    p = r.get('payload') or {}
    if r.get('deleted') or not p.get('title'): continue
    if p.get('src') == 'skool': continue  # Skool builds on the bank, never the other way (Tom 2026-11-16)
    pieces.append(dict(q=p['title'], text=p.get('text', ''), subj=(p.get('subj') or '').lower(), src=p.get('src', 'skool'), ref=p.get('ref', '')))
out = {}
for bid, title, _ in BANKS:
    lst = [t for t in tl if t['bank'] == bid]
    N = [dict(t=title, k='r')]; E = []; ix = {}
    grps = {}
    # Skool's brackets are Skool's structure, not the bank's: topics hang off the bank itself
    for t in lst:
        ix[t['name']] = len(N); N.append(dict(t=t['name'], k='t', w=t['w']))
        E.append([grps.get(t['grp'], 0) if bid == 'bank-fit' and t['grp'] else 0, ix[t['name']]])
    for p in pieces:
        b = bank_of_subj(p['subj'])
        if not b:
            best = score(p, tl); b = best[0][2]['bank'] if best else 'bank-phil'
        if b != bid: continue
        ts = [x[2]['name'] for x in score(p, lst)[:4]]
        txt = re.sub(r'\[([^\]]+)\]\([^)]+\)', r'\1', p['text']); txt = re.sub(r'[#*_>`]+', '', txt); txt = re.sub(r'[ \t]+', ' ', txt); txt = re.sub(r'\n\s*\n+', '\n\n', txt).strip()
        i = len(N); N.append(dict(t=p['q'][:80], k='p', s=p['src'], body=txt))
        if ts:
            for j, nm in enumerate(ts): E.append([ix[nm], i])
        else: E.append([0, i])
    cnt = {}
    for a, b in E: cnt[a] = cnt.get(a, 0) + 1
    for nm, i in ix.items():
        if cnt.get(i, 0) == 0: N[i]['gap'] = 1
    out[bid] = dict(N=N, E=E)
    print(bid, len(N), 'nodes', len(E), 'lines', file=sys.stderr)
html = open(SP + '/galaxy2_tpl.html', encoding='utf-8').read()
open(ROOT + '/Claude outputs/arc-galaxy-2.html', 'w', encoding='utf-8', newline='\n').write(html.replace('/*DATA*/null', json.dumps(out, ensure_ascii=False)))
