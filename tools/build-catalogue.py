"""Turn saved Shopify products.json files into data/catalogue.json.
Usage: python3 -I tools/build-catalogue.py <folder with *-1.json files>"""
import json, glob, re, sys, os
CATS = [('rings','rings'),('pendants','pendants'),('earrings','earrings'),('for-men','men')]
KINDS = [('wedding-ring-sets','Bridal set'),('engagement-rings','Engagement ring'),('wedding-bands','Wedding band'),('mens-rings',"Men's ring"),
 ('cufflinks','Cufflinks'),('halo-earrings','Halo earrings'),('fashion-pendants','Cross pendant'),('halo-pendants','Halo pendant'),('solitaire-pendants','Solitaire pendant')]
src = sys.argv[1]
load = lambda n: json.load(open(f'{src}/{n}-1.json'))['products']
kind = {}
for f, k in KINDS:
    for p in load(f): kind.setdefault(p['id'], k)
out, seen = [], set()
for f, cat in CATS:
    for p in load(f):
        if p['id'] in seen: continue
        seen.add(p['id'])
        t = p['title']; v = p['variants'][0]
        two = bool(re.search(r'white(,| and|\s)+(and )?yellow', t, re.I))
        metal = 'two-tone' if two else 'yellow' if 'Yellow Gold' in t else 'white'
        m = re.search(r'(\d+/\d+|\d+\.\d+)\s*(?:Ct\.? ?tw|Ctw)', t, re.I)
        k = kind.get(p['id']) or 'Stud earrings'
        if 'Dangle' in t: k = 'Halo drop earrings'
        elif k == 'Halo earrings': k = 'Halo stud earrings'
        body = re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', p['body_html'] or '')).strip()
        body = re.sub(r'Estimated retail value \$[\d.,]+\.?\s*', '', body)
        out.append(dict(handle=p['handle'], sku=v['sku'], cat=cat, kind=k, metal=metal, black='Black' in t,
            carat=m.group(1) if m else '', price=float(v['price']), available=v['available'], title=t, body=body,
            photos=[i['src'] for i in p['images'] if 'box_' not in i['src']][:6]))
json.dump(out, open(os.path.join(os.path.dirname(__file__), '../data/catalogue.json'), 'w'), indent=1, ensure_ascii=False)
print(len(out)); [print(o['cat'],o['kind'],o['metal'],o['black'],o['carat'],o['price'],o['handle'][:40]) for o in out]
