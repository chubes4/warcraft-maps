"""Writes maps/<map>/stock-icons.json: icon, name and links to other objects of everything in the game itself.
Usage: python3 scripts/stock-icons.py endless-gold <folder with unit.ini, ability.ini, upgrade.ini, item.ini>"""
import json, re, sys
name, ref = sys.argv[1:3]
LINKS = {'unit': {'abillist': 'uabi', 'heroabillist': 'uhab', 'trains': 'utra', 'researches': 'ures', 'sellunits': 'useu', 'sellitems': 'usei', 'makeitems': 'umki', 'upgrade': 'uupt', 'builds': 'ubui'},
         'ability': {}, 'upgrade': {}, 'item': {'abillist': 'iabi'}}
out = {}
for kind, links in LINKS.items():
    out[kind] = {}
    for i, body in re.findall(r'(?ms)^\[(\w{4})\]\n(.*?)(?=^\[\w{4}\]\n|\Z)', open(f'{ref}/{kind}.ini', errors='replace').read()):
        def get(field):
            m = re.search(rf'(?m)^{field}=(?:\{{)?"([^"]*)"', body)
            return m[1].replace('\\\\', '\\') if m else ''
        icon = re.sub(r'(?i)\.(blp|tga)$', '', get('art').split('\\')[-1])
        out[kind][i] = [get('name') or get('_name'), icon, {code: get(l) for l, code in links.items() if get(l)}]
json.dump(out, open(f'maps/{name}/stock-icons.json', 'w'), separators=(',', ':'))
print({k: len(v) for k, v in out.items()})
