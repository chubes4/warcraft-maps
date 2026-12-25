"""Writes maps/<map>/hero-attacks.json: main attribute, armor and attack of the game's own heroes.
Usage: python3 scripts/hero-attacks.py endless-gold <ref folder> (see validate.py for the folder)"""
import json, re, sys
name, ref = sys.argv[1:3]
F = {'upra': 'Primary', 'udef': 'def', 'ua1c': 'cool1', 'ua1b': 'dmgplus1', 'ua1d': 'dice1', 'ua1s': 'sides1'}
text = open(ref + '/w3x2lni/template/Custom/unit.ini', errors='replace').read()
out = {}
for i, body in re.findall(r'(?ms)^\[(\w{4})\]\n(.*?)(?=^\[\w{4}\]\n|\Z)', text):
    if not i[0].isupper(): continue
    found = {k: re.search(rf'(?m)^{f} = "?([\w.-]+)', body) for k, f in F.items()}
    if not found['upra'] or found['upra'][1] not in ('STR', 'AGI', 'INT'): continue
    out[i] = {k: (m[1] if k == 'upra' else float(m[1])) if m else 0 for k, m in found.items()}
json.dump(out, open(f'maps/{name}/hero-attacks.json', 'w'))
print(len(out), out['Hpal'])
