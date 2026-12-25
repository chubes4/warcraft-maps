"""Writes maps/<map>/stock-sizes.json: the game's own model scale of every unit that is not a building.
Usage: python3 scripts/stock-sizes.py endless-gold <ref folder> (see validate.py for the folder)"""
import json, re, sys
from slk import load
name, ref = sys.argv[1:3]
text = open(ref + '/w3x2lni/template/Custom/unit.ini', errors='replace').read()
table = load(ref + '/ap/gamedata/2_0/units/unitbalance.slk')
out = {}
for i, body in re.findall(r'(?ms)^\[(\w{4})\]\n(.*?)(?=^\[\w{4}\]\n|\Z)', text):
    get = lambda field: (re.search(rf'(?m)^{field} = (.*)', body) or [0, None])[1]
    building = table.get(i, {}).get('isbldg') or get('isbldg')
    if str(building) != '1': out[i] = float(get('modelScale') or 1)
json.dump(dict(sorted(out.items())), open(f'maps/{name}/stock-sizes.json', 'w'))
print(len(out), 'units')
