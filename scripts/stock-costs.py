"""Writes maps/<map>/stock-costs.json: the game's own [gold, lumber] price of every building in the map's
BUILDINGS list and every unit those buildings train. Also stock-upgrades.json: the upgrades those use and research, stock-ranged.json: who shoots, and
stock-tips.json: the English tooltips of the units.
Usage: python3 scripts/stock-costs.py endless-gold <ref folder> (see validate.py for the folder)"""
import glob, json, re, sys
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
ranged = [i for i, body in units.items() if (found := re.search(r'(?m)^rangeN1 = (\d+)', body)) and int(found[1]) >= 200]
json.dump(sorted(ranged), open(f'maps/{name}/stock-ranged.json', 'w')) # everyone whose attack reaches far
tips = {}
for f in glob.glob(ref + '/ap/gamedata/2_0/enus-strings/units/*unitstrings.txt'):
    for m in re.finditer(r'(?ms)^\[(\w{4})\]\s*?\n(.*?)(?=^\[|\Z)', open(f, encoding='utf-8-sig', errors='replace').read()):
        tip = re.search(r'(?m)^Ubertip=(.*)', m[2])
        if tip and m[1] in ids: tips[m[1]] = tip[1].strip().strip('"')
json.dump(tips, open(f'maps/{name}/stock-tips.json', 'w'), indent=1)
# What those buildings research: price, levels, place, key and the town hall tier of each level, for the computer players and unit-research.js.
text = open(ref + '/w3x2lni/template/Custom/upgrade.ini', encoding='utf-8-sig', errors='replace').read()
upgrades = dict(re.findall(r'(?ms)^\[(\w{4})\]\n(.*?)(?=^\[\w{4}\]\n|\Z)', text))
HALLS = {'hkee': 2, 'hcas': 3, 'ostr': 2, 'ofrt': 3, 'etoa': 2, 'etoe': 3, 'unp1': 2, 'unp2': 3}
def number(body, field):
    found = re.search(rf'(?m)^{field} = (\d+)', body)
    return int(found[1]) if found else 0
def values(body, field):
    found = re.search(rf'(?m)^{field} = (?:"(.*)"|(\{{[^}}]*\}}))', body)
    return [] if not found else [found[1]] if found[1] is not None else re.findall(r'"([^"]*)"', found[2])
research = {}
for i in sorted({u for i in ids for u in words(i, 'Researches').split(',') if u} | {'Rnen', 'Rnsw', 'Rnsi'}):
    body, needs = upgrades[i], values(upgrades[i], 'Requires')
    research[i] = {'price': [number(body, f) for f in ('goldbase', 'goldmod', 'lumberbase', 'lumbermod', 'maxlevel')],
        'place': f"{number(body, 'Buttonpos_1')},{number(body, 'Buttonpos_2')}", 'key': (values(body, 'Hotkey') or [''])[0],
        'tiers': [max([1] + [HALLS.get(n, 1) for n in (needs[k] if k < len(needs) else '').split(',')]) for k in range(number(body, 'maxlevel'))]}
json.dump(research, open(f'maps/{name}/stock-research.json', 'w'), indent=1)
