"""Writes maps/<map>/stock-costs.json: the game's own [gold, lumber] price of every building in the map's
BUILDINGS list and every unit those buildings train. Also stock-upgrades.json: the upgrades those use and research.
Usage: python3 scripts/stock-costs.py endless-gold <ref folder> (see validate.py for the folder)"""
import json, re, sys
from slk import load
name, ref = sys.argv[1:3]
source = open(f'maps/{name}/objects.js').read()
ids = re.findall(r"'(\w{4})'", re.search(r'const BUILDINGS = \[(.*?)\]', source, re.S)[1])
text = open(ref + '/w3x2lni/template/Custom/unit.ini', errors='replace').read()
units = dict(re.findall(r'(?ms)^\[(\w{4})\]\n(.*?)(?=^\[\w{4}\]\n|\Z)', text))
table = load(ref + '/ap/gamedata/2_0/units/unitbalance.slk')
for i in list(ids):
    trains = re.search(r'(?m)^Trains = "(.*)"', units.get(i, ''))
    if trains: ids += [t for t in trains[1].split(',') if t and t not in ids]
ids.append('ospw') # the Spirit Walker is trained as ospm, but Blood Walkers copy this form
def price(i, field):
    if field in table.get(i, {}): return int(table[i][field])
    found = re.search(rf'(?m)^{field} = (\d+)', units.get(i, '')) # the 2.0 table misses some objects
    return int(found[1]) if found else 0
out = {i: [price(i, 'goldcost'), price(i, 'lumbercost')] for i in ids}
json.dump(out, open(f'maps/{name}/stock-costs.json', 'w'))
print(out)
FORMS = 'edcm edtm ehpr hrtt ubsp ucrm ugrm ospw'.split() # what trained units change into
def words(i, field):
    found = re.search(rf'(?m)^{field} = "(.*)"', units.get(i, ''))
    return found[1] if found else ''
json.dump({i: {'upgrades': words(i, 'upgrades'), 'researches': words(i, 'Researches')} for i in dict.fromkeys(ids + FORMS)},
    open(f'maps/{name}/stock-upgrades.json', 'w'))
