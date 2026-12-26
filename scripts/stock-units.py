"""Writes maps/<map>/stock-units.json: the game's own fighting numbers of every unit a race can train and of the units ours copy.
Usage: python3 scripts/stock-units.py endless-gold <ref folder> (see validate.py for the folder)"""
import json, re, subprocess, sys
from slk import load
name, ref = sys.argv[1:3]
js = f"const o=require('./maps/{name}/objects.js');console.log([...new Set([...Object.keys(JSON.parse(require('fs').readFileSync('maps/{name}/stock-costs.json'))),...Object.keys(o.units.custom).map(k=>k.split(':')[1])])].join(' '))"
ids = subprocess.check_output(['node', '-e', js], text=True).split()
text = open(ref + '/w3x2lni/template/Custom/unit.ini', encoding='utf-8-sig', errors='replace').read().replace('\r', '')
ini = dict(re.findall(r'(?ms)^\[(\w{4})\]\n(.*?)(?=^\[\w{4}\]\n|\Z)', text))
tables = [load(f'{ref}/ap/gamedata/2_0/units/{t}.slk') for t in ('unitbalance', 'unitweapons')]
def get(i, field):
    for t in tables:
        v = t.get(i, {}).get(field)
        if v not in (None, '', '-', ' - ', '_'): return v
    m = re.search(rf'(?m)^{field} = "?([^"\n]*)"?$', ini.get(i, '')) # the 2.0 tables miss some objects
    return m[1] if m else 0
def num(v):
    try: v = float(v)
    except (TypeError, ValueError): return 0
    return int(v) if v == int(v) else v
FIELDS = dict(uhpm='HP', udef='def', umvs='spd', umpm='manaN', ua1b='dmgplus1', ua1d='dice1', ua1s='sides1', ua1c='cool1', ua1r='rangeN1', ua2b='dmgplus2', ua2d='dice2', ua2s='sides2', uaen='weapsOn')
FORMS = 'edcm edtm ehpr hrtt ubsp ucrm ugrm ospw'.split() # what trained units change into
out = {}
for i in sorted({*ids, *FORMS}):
    if re.search(r'(?m)^isbldg = 1', ini.get(i, '')) or not num(get(i, 'HP')): continue
    out[i] = {k: num(get(i, f)) for k, f in FIELDS.items()} | {'udty': str(get(i, 'defType')), 'ua1t': str(get(i, 'atkType1'))}
json.dump(out, open(f'maps/{name}/stock-units.json', 'w'), separators=(',', ':'))
print(len(out), {i: out.get(i) for i in ('hfoo', 'ogru', 'otau', 'hkni', 'ugho', 'earc', 'hgry')})
