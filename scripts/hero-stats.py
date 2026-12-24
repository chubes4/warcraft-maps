"""Writes maps/<map>/hero-stats.json: the attributes, growth, health and mana of the game's own heroes.
Usage: python3 scripts/hero-stats.py endless-gold <ref folder> (see validate.py for the folder)"""
import json, re, sys
from slk import load
name, ref = sys.argv[1:3]
FIELDS = {'ustr': 'STR', 'uagi': 'AGI', 'uint': 'INT', 'ustp': 'STRplus', 'uagp': 'AGIplus', 'uinp': 'INTplus', 'uhpm': 'HP', 'umpm': 'manaN'}
table = load(ref + '/ap/gamedata/2_0/units/unitbalance.slk')
text = open(ref + '/w3x2lni/template/Melee/unit.ini', errors='replace').read()
units = dict(re.findall(r'(?ms)^\[(\w{4})\]\n(.*?)(?=^\[\w{4}\]\n|\Z)', text))
def number(i, field):
    v = table.get(i, {}).get(field)
    if v in (None, '-', ' - ', ''):
        found = re.search(rf'(?m)^{field} = "?([\d.]+)', units.get(i, ''))
        v = found[1] if found else 0
    return float(v)
heroes = [i for i in units if i[0].isupper() and number(i, 'STRplus') > 0]
out = {i: {k: number(i, f) for k, f in FIELDS.items()} for i in heroes}
json.dump(out, open(f'maps/{name}/hero-stats.json', 'w'))
print(len(out), {i: out.get(i) for i in ('Hpal', 'Hblm', 'Nfir')})
