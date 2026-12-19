"""Checks the data files. Run after any data change: python3 check.py"""
import json, pathlib, re, sys
D = pathlib.Path(__file__).parent / 'data'
places, cards = json.loads((D / 'places.json').read_text()), json.loads((D / 'cards.json').read_text())
bad, names, used = [], {p['name'] for p in places}, set()
if len(names) != len(places): bad.append('two places have the same name')
for p in places:
    if not p.get('food'): bad.append(f"{p['name']}: no food type")
    if not 0 <= p.get('rating', 0) <= 5: bad.append(f"{p['name']}: rating")
    for x in [p, *p.get('branches', [])]:
        if 'at' in x and not (31.2 < x['at'][0] < 31.8 and 74.0 < x['at'][1] < 74.7): bad.append(f"{p['name']}: position is not in Lahore")
    for b in p.get('branches', []):
        if not all(b.get(k) for k in ('area', 'name', 'address')): bad.append(f"{p['name']}: branch needs area, name and address")
for c in cards:
    for k in ('id', 'bank', 'name', 'short', 'tag', 'fee', 'needs'):
        if k not in c: bad.append(f"{c.get('id')}: {k} is missing")
    f = D / 'offers' / (c['id'] + '.json')
    if not f.exists(): bad.append(f'{f.name} is missing'); continue
    d = json.loads(f.read_text())
    if not d.get('source'): bad.append(f'{f.name}: no source')
    for n, o in d['offers'].items():
        used.add(n)
        end = o[4] if len(o) > 4 else d.get('end')
        if n not in names: bad.append(f'{f.name}: "{n}" is not in places.json')
        if not (1 <= o[0] <= 100 and re.fullmatch('1?2?3?4?5?6?7?', o[1]) and o[1] and o[2] >= 0): bad.append(f'{f.name}: {n} {o}')
        if end and not re.fullmatch(r'\d{4}-\d\d-\d\d', end): bad.append(f'{f.name}: {n} end date')
    print(f"{c['id']}: {len(d['offers'])} offers")
for c in cards:
    f = D / 'perks' / (c['id'] + '.json')
    if not f.exists(): bad.append(f'perks/{f.name} is missing'); continue
    d = json.loads(f.read_text()); q = d['points']
    if not d.get('sources') or not d.get('todo'): bad.append(f'perks/{f.name}: needs sources and todo')
    if q and not (q['rs'] > 0 and (q['value'] is None or 0 < q['value'] < 10) and d['use']): bad.append(f'perks/{f.name}: points')
    if len({t['id'] for t in d['todo']}) != len(d['todo']): bad.append(f'perks/{f.name}: two todo items share an id')
extra = {f.stem for f in (D / 'offers').glob('*.json')} - {c['id'] for c in cards}
if extra: bad.append(f'offer files with no card: {extra}')
if names - used: bad.append(f'places with no offer: {sorted(names - used)}')
no = [p['name'] for p in places if not p.get('at') and not any('at' in b for b in p.get('branches', []))]
print(f'{len(no)} places with no position')
print('\n'.join(bad) or f'OK {len(places)} places, {len(cards)} cards')
sys.exit(bool(bad))
