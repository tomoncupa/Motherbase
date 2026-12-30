"""Makes the .ttf files the native Windows programs draw with.

Windows reads neither .woff2 nor a font file holding every weight at once, so
this unpacks shared/fonts into desktop/native/fonts, one file a weight. Run it
only when shared/fonts gains a font; the files it makes are committed.

    pip install fonttools brotli
    python3 tools/native-fonts.py
"""
import os
import re
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SRC = os.path.join(ROOT, 'shared', 'fonts')
OUT = os.path.join(ROOT, 'desktop', 'native', 'fonts')
NAMES = {400: 'Regular', 500: 'Medium', 600: 'SemiBold', 700: 'Bold'}


def want():
    """(family, file, weight) for every font a theme can wear, read from the .css files beside them."""
    out = []
    for name in sorted(os.listdir(SRC)):
        if not name.endswith('.css') or name == 'fonts.css':
            continue
        css = open(os.path.join(SRC, name), encoding='utf-8').read()
        for family, weight, file in re.findall(r"font-family: '([^']+)'; font-style: normal; font-weight: ([\d ]+);.*?url\(([^)]+)\)", css):
            span = [int(x) for x in weight.split()]
            out += [(family, file, w) for w in (NAMES if len(span) == 2 else span) if span[0] <= w <= span[-1]]
    return out


def main():
    os.makedirs(OUT, exist_ok=True)
    for family, file, w in want():
        f = TTFont(os.path.join(SRC, file))
        if 'fvar' in f:
            axes = {a.axisTag: a.defaultValue for a in f['fvar'].axes}
            axes['wght'] = w
            f = instancer.instantiateVariableFont(f, axes)
            if 'STAT' in f:
                del f['STAT']
        f.flavor = None
        f['OS/2'].usWeightClass = w
        bold = w >= 700
        f['OS/2'].fsSelection = (f['OS/2'].fsSelection & ~0x61) | (0x20 if bold else 0x40 if w == 400 else 0)
        f['head'].macStyle = 1 if bold else 0
        name = f['name']
        for i in (1, 2, 3, 4, 6, 16, 17, 21, 22, 25):
            name.removeNames(nameID=i)
        legacy = family if w in (400, 700) else family + ' ' + NAMES[w]
        for i, s in ((1, legacy), (2, 'Bold' if bold else 'Regular'), (3, family + ' ' + str(w)),
                     (4, family + ' ' + NAMES[w]), (6, family.replace(' ', '') + '-' + NAMES[w]),
                     (16, family), (17, NAMES[w])):
            name.setName(s, i, 3, 1, 0x409)
        out = os.path.join(OUT, family.lower().replace(' ', '-') + '-' + str(w) + '.ttf')
        f.save(out)
        print(os.path.basename(out), os.path.getsize(out))


main()
