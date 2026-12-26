"""Check a map's object data against the game's own 2.0 tables.
Usage: python3 scripts/validate.py endless-gold <ref folder>
The ref folder holds a clone of MatthewMarinets/war3-ap-maps as "ap", plus
a clone of sumneko/w3x2lni, and unitmetadata.slk and upgrademetadata.slk copied from its script/meta/units."""
import glob, json, re, subprocess, sys
from slk import load
name, ref = sys.argv[1:3]
D = ref + '/ap/gamedata/2_0/units/'
o = json.loads(subprocess.check_output(['node', '-p', f'JSON.stringify(require("./maps/{name}/objects.js"))']))
U, A, Q = (load(D + f) for f in ('unitbalance.slk', 'abilitydata.slk', 'upgradedata.slk'))
am = load(ref + '/w3x2lni/script/meta/units/abilitymetadata.slk')
um, qm = load(ref + '/unitmetadata.slk'), load(ref + '/upgrademetadata.slk')
own = {k.split(':')[0] for t in ('units', 'upgrades', 'abilities', 'items') for k in o.get(t, {}).get('custom', {})}
art = glob.glob(D + '*func.txt') + glob.glob(ref + '/w3x2lni/template/Melee/*.ini')
text = '\n'.join(open(f, errors='replace').read() for f in art).lower().replace('\\\\', '\\')
# The 2.0 tables miss some Frozen Throne objects, so fall back to the w3x2lni ones.
def ini(kind):
    return re.findall(r'^\[(\w{4})\]', open(f'{ref}/w3x2lni/template/Melee/{kind}.ini', errors='replace').read(), re.M)
for table, kind in ((U, 'unit'), (A, 'ability'), (Q, 'upgrade')):
    for i in ini(kind): table.setdefault(i, {})
text += open(ref + '/w3x2lni/template/Custom/doodad.ini', errors='replace').read().lower().replace('\\\\', '\\')
text += open(ref + '/w3x2lni/template/Custom/destructable.ini', errors='replace').read().lower().replace('\\\\', '\\')
def known(path):
    path = path.lower()
    if path.endswith('\\btnelunesblessing.blp'): return True # in the game's files, but no object uses this version
    return path in text or re.sub(r'\d\.mdl$', '', path) + '"' in text # numbered variations
bad = [('id clash', i) for i in own if i in U or i in A or i in Q]
num = {'int': 'int', 'bool': 'int', 'attackBits': 'int', 'real': 'real', 'unreal': 'unreal', 'channelType': 'int', 'channelFlags': 'int', 'morphFlags': 'int', 'detectionType': 'int', 'stackFlags': 'int', 'silenceFlags': 'int', 'fullFlags': 'int'}
lists = {'spb1': A, 'Ibl1': U, 'uabi': A, 'ures': Q, 'upgr': Q, 'ubui': U, 'utra': U, 'uupt': U, 'uhab': A}
I = {i: {} for i in re.findall(r'^\[(\w{4})\]', open(ref + '/w3x2lni/template/Custom/item.ini', errors='replace').read(), re.M)}
lists['umki'] = lists['usei'] = I
for typ, meta, base in (('units', um, U), ('items', um, I), ('upgrades', qm, Q), ('abilities', am, A)):
    for tab in o.get(typ, {}).values():
        for k, mods in tab.items():
            if k.split(':')[-1] not in base: bad.append(('object', k))
            for m in mods:
                r = meta.get(m['id'].rstrip('\0'))
                if not r: bad.append(('field', m['id'])); continue
                if num.get(r['type'], 'string') != m['type']: bad.append(('type', k, m['id'], r['type'], m['type']))
                if typ == 'abilities' and int(r.get('data') or 0) != m['column']: bad.append(('column', k, m['id']))
                for i in m['value'].split(',') if m['id'] in lists and m['value'] else []:
                    if i not in lists[m['id']] and i not in own: bad.append((m['id'], k, i))
                if m['id'] == 'umdl' and not known(m['value']) and m['value'] not in o.get('imports', {}): bad.append(('model', k, m['value']))
                if str(m['value']).lower().endswith(('.blp', '.mdl')) and m['value'] not in o.get('imports', {}) and not known(m['value']): bad.append(('art', k, m['value']))
lua = ''.join(open(f).read() for f in sorted(glob.glob(f'maps/{name}/script/*.lua')) or [f'maps/{name}/war3map.lua'])
# The script also names the game's own abilities and upgrades.
for file in ('ability', 'upgrade'): own = set(own) | set(re.findall(r'^\[(\w{4})\]', open(f'{sys.argv[2]}/w3x2lni/template/Custom/{file}.ini', encoding='utf8').read(), re.M))
for i in set(re.findall(r'(?:FourCC\(|hall = |worker = |builder = |return )"(\w{4})"', lua)):
    if i not in U and i not in own and i not in ('LTlt', 'SNls', 'HERO', 'BTLF', 'king'): bad.append(('lua', i))
print('bad:', sorted(set(map(str, bad))) or 'none')
sys.exit(bool(bad))
