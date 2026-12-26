"""Extends hero spells past level 3 and writes maps/<map>/hero-spells.json.
Usage: python3 scripts/hero-spells.py endless-gold <ref folder> (see validate.py for the folder)
Normal spells get 30 levels and ultimates 10, which uses all 100 skill points of a level 100 hero.
Numbers keep growing by the step between the last two normal levels. Durations stop at the last one,
so nobody is stunned forever, and fractions such as slows and dodge chance stop at 75%."""
import glob, json, re, sys
from slk import load
name, ref = sys.argv[1:3]
NORMAL, ULTIMATE = 30, 10
text = open(ref + '/w3x2lni/template/Custom/ability.ini', errors='replace').read()
meta = load(ref + '/w3x2lni/script/meta/units/abilitymetadata.slk')
heroes = open(ref + '/w3x2lni/template/Custom/unit.ini', errors='replace').read()
strings, tips = {}, {} # tips: every text of a spell, one entry per level
for f in glob.glob(ref + '/ap/gamedata/2_0/enus-strings/units/*abilitystrings.txt'):
    body = open(f, encoding='utf-8-sig', errors='replace').read()
    for m in re.finditer(r'^\[(\w{4})\]\s*$(.*?)(?=^\[|\Z)', body, re.M | re.S):
        n = re.search(r'^Name=(.*)$', m[2], re.M)
        if n: strings[m[1]] = n[1].strip().strip('"')
        tips[m[1]] = {k.lower(): [q or w for q, w in re.findall(r'"([^"]*)"|([^,"]+)', v.strip())] for k, v in re.findall(r'^(\w+)=(.*)$', m[2], re.M)}
abilities = {}
for m in re.finditer(r'^\[(\w{4})\]$(.*?)(?=^\[|\Z)', text, re.M | re.S):
    abilities[m[1]] = dict(re.findall(r'^(\w+) = (\{.*?\}|.*?)$', m[2], re.M | re.S))
ids = set()
for h in 'Hamg Hmkg Hpal Hblm Obla Ofar Otch Oshd Edem Ekee Emoo Ewar Udea Udre Ulic Ucrl'.split():
    body = re.search(r'^\[%s\]$(.*?)(?=^\[)' % h, heroes, re.M | re.S)[1]
    ids |= set(re.search(r'^heroAbilList = "(.*)"$', body, re.M)[1].split(','))
ids |= set('ANca ANht AOws AHav ANdr ANso ANrf AUin AOcr AEsh'.split()) # Blood Orc heroes
ids |= set('ANfl ANfa ANms ANto'.split()) # Naga Sea Witch
ids |= set('ANbf ANdh ANdb ANef'.split()) # Pandaren Brewmaster
# The rest of the kits in kits.js: neutral and campaign heroes.
ids |= set('ANsi ANba ANch ANsg ANsq ANsw ANst ANic ANlm ANvc ANhs ANab ANtm ANcs ANsy ANwm ANfb ANbr ANfd ANmo ANdp ANrc AHca AEpa ANdo ANia'.split())
LONG_ULTIMATES = {'ANmo', 'ANdp', 'ANrc'} # ultimates that already have three levels
# Unit spells that kits.js turns into hero spells. Their level 1 values go to unit-spells.json.
UNIT_SPELLS = ('AIva Aens Aven Absk Adef Awar Assk Arej Acyc Atau AId1 Arel AIsx Aspo Apsh Aslo Asta Alsh AIat Afbk Aivs Ahea Ainf Aams Amfl Aspl '
               'Aply Ahwd Adsm AIrm Ablo Asal ANde Afae Acrs Acri Aprg Auhf Aliq ANpa Amls AIcb Aap3 Arpl Aamk Arpm Aroa Aclf Apig AIms Aakb ACtc ACnr AIsr Afzy Afra Asps ANse Aasl Adda ACde ACbf AIlb ACtb Aweb AIlf AIfb ACad Atdg Aadm Acmg AImb Arpb AIsi ANpi ANre ACac AIpb AIob Acor ANss Apo2 AIx1 Adch Aabr Adts Atru ACrn Apxf AIsp').split()
CAPS = {('AHbh', 'DataA'): 60, ('AOcr', 'DataA'): 60, ('ANdb', 'DataA'): 60, ('AOmi', 'DataA'): 6, ('AOcl', 'DataB'): 20, ('AOhw', 'DataB'): 20,
        ('AHbz', 'DataA'): 15, ('ANrf', 'DataA'): 15}
FREE = set() # spells whose fractions may pass 75%
# Auras and passives grow by the same amount at every level, the first three too (Matt, Chubes). Per number: its column, the
# value at level 1 (the normal game's), the value at the last level, and what to multiply it with in the text.
EVEN = {
    'AEev': ([('A', 0.1, 0.5, 100)], '{0}% chance to dodge an attack.'),
    'AHbh': ([('A', 20, 50, 1)], '{0}% chance to deal 25 extra damage and stun the target.'),
    'AOcr': ([('B', 2, 8, 1)], '15% chance to deal {0} times the damage.'),
    'ANdb': ([('B', 2, 6, 1), ('D', 0.07, 0.4, 100)], '10% chance to deal {0} times the damage, and {1}% chance to dodge an attack.'),
    'AUts': ([('A', 0.15, 0.5, 100), ('C', 3, 30, 1)], 'Returns {0}% of melee damage to the attacker and adds {1} armor.'),
    'ANca': ([('A', 0.3, 0.8, 100)], 'Attacks deal {0}% of their damage to other enemies around the target.'),
    'AHad': ([('A', 1.5, 20, 1)], 'Friends nearby get {0} armor.'),
    'AHab': ([('A', 0.75, 12, 1)], 'Friends nearby regain {0} more mana a second.'),
    'AOae': ([('A', 0.1, 0.5, 100), ('B', 0.05, 0.4, 100)], 'Friends nearby move {0}% and attack {1}% faster.'),
    'AUau': ([('A', 0.1, 0.5, 100), ('B', 0.5, 10, 1)], 'Friends nearby move {0}% faster and regain {1} more health a second.'),
    'AUav': ([('A', 0.15, 0.5, 100)], 'Melee attacks of friends nearby heal them for {0}% of the damage.'),
    'AEar': ([('A', 0.1, 1, 100)], 'Ranged attacks of friends nearby deal {0}% more damage.'),
    'AEah': ([('A', 0.1, 1, 100)], 'Melee attackers of friends nearby take {0}% of their damage back.'),
}
FIELDS = {'Cool': 'acdn', 'Cost': 'amcs', 'Area': 'aare'}
KIND = {'int': 'int', 'bool': 'int', 'real': 'real', 'unreal': 'unreal'}

# Texts of the game that leave out what the spell does, or have fixed numbers in them. <DataA> is this spell's own value.
TEXT = {
    'ANfb': 'Hurls a fiery bolt that deals <DataA> damage to an enemy unit and stuns it for <Dur> seconds, heroes for <HeroDur>.',
    'AHfs': 'Conjures a pillar of flame that burns ground units for <DataA> damage every <DataB> seconds, for 3 seconds. Units that stay in the fire after that take a little more damage.',
    'ANcs': 'Bombards an area with rockets. Each one deals up to <DataA> damage to enemy units nearby and stuns them for <Dur> seconds. Also hits mechanical units and buildings.',
    'AEbl': 'Teleports the hero up to <DataA> away.',
    'AHca': "Attacks deal <DataA> bonus damage and chill the target, which attacks <DataB,%>% and moves <DataC,%>% slower for <Dur> seconds. Every shot costs mana.",
    'AEpa': 'Attacks deal <DataA> bonus damage and poison the target for <DataB> damage a second. Every shot costs mana.',
    'ANso': 'Sets an enemy unit on fire for <DataA> damage a second, for <Dur> seconds. It cannot cast spells and its attacks deal <DataC,%>% less damage.',
    'AOre': 'When the hero dies, he comes back to life.',
    'ANdr': 'Drains <DataA> health a second from an enemy unit and gives it to the hero, for <Dur> seconds.',
}
HERO_NAMES = ('Pit Lord|Dark Ranger|Beastmaster|Archmage|Mountain King|Paladin|Blood Mage|Blademaster|Far Seer|Tauren Chieftain|Shadow Hunter|Demon Hunter|'
              'Keeper of the Grove|Priestess of the Moon|Warden|Death Knight|Dreadlord|Lich|Crypt Lord|Naga Sea Witch|Sea Witch|Pandaren Brewmaster|Brewmaster|Firelord|Alchemist|Tinker')

def closed(text): # some of the game's texts leave a color open
    return text + '|r' if text.count('|c') > text.count('|r') else text

def shown(v):
    return f'{v:.{2 if abs(v) < 1 else 1}f}'.rstrip('0').rstrip('.') if v % 1 else f'{v:.0f}'

def numbers(v):
    if v is None: return None
    try: return [float(x) for x in v.strip('{}').split(',')]
    except ValueError: return None

SUMMONS = ('Hwe2', 'Osf2', 'Rai1', 'Nrc2', 'Ndp2', 'Ndp3') # how many units a spell calls

def grow(ability, field, values, n, ultimate):
    last = values[-1]
    if ultimate:
        if field == 'Cool': return last * max(0.5, 1 - 0.05 * (n - 1))
        return last * (1 + 0.25 * (n - 1)) if field.startswith('Data') and abs(last) > 10 else last
    step = last - values[-2]
    v = last + step * (n - len(values))
    if field in ('Cool', 'Cost') and step < 0: return max(v, last / 2)
    if field == 'Area': return min(v, max(last * 2, last))
    if step < 0: return max(v, 0.1 * last) if last > 0 else (max(v, -0.75) if last >= -1 else v)
    if 0 <= last <= 1 and ability not in FREE: return min(v, max(last, 0.75))
    return min(v, CAPS.get((ability, field), float('inf')))

out = {}
for i in sorted(ids):
    a = abilities[i]
    old = int(a['levels'])
    ultimate = old == 1 or i in LONG_ULTIMATES
    top = ULTIMATE if ultimate else NORMAL
    code = a.get('_code', a.get('code', '')).strip('"')
    mods = [{'id': 'alev', 'type': 'int', 'level': 0, 'column': 0, 'value': top},
            {'id': 'alsk', 'type': 'int', 'level': 0, 'column': 0, 'value': 10 if ultimate else 2}]
    fields = dict((f, (m, 0)) for f, m in FIELDS.items())
    for mid, r in meta.items():
        if r.get('field') == 'Data' and i in str(r.get('useSpecific', '')).split(','):
            fields['Data' + chr(64 + int(r['data']))] = (mid, int(r['data']))
    per = []
    for f, (mid, column) in fields.items():
        kind, values = KIND.get(meta[mid]['type']), numbers(a.get(f))
        if kind and values and (len(values) >= 2 or ultimate): per.append((f, mid, column, kind, values[:old]))
    title = strings.get(i, i)
    flat = all(f in ('Cool', 'Cost') or mid in SUMMONS or grow(i, f, v, top, ultimate) == v[-1] for f, mid, _, _, v in per)
    for n in range(old + 1, top + 1):
        for f, mid, column, kind, values in per:
            v = grow(i, f, values, n, ultimate)
            if mid in SUMMONS and v > 0: v = values[-1] + (n - old) // (3 if ultimate else 5)
            # A spell with nothing left to grow comes back faster instead.
            if flat and f == 'Cool' and v == values[-1]: v = values[-1] * max(0.5, 1 - 0.02 * (n - old))
            v = int(round(v)) if kind == 'int' else round(v, 3)
            mods.append({'id': mid, 'type': kind, 'level': n, 'column': column, 'value': v})
        mods.append({'id': 'atp1', 'type': 'string', 'level': n, 'column': 0, 'value': f'{title} - [|cffffcc00Level {n}|r]'})
    # Everything that does not grow keeps its last normal value.
    for f, mid in (('Rng', 'aran'), ('Dur', 'adur'), ('HeroDur', 'ahdu'), ('Cast', 'acas')):
        values = numbers(a.get(f))
        if values:
            for n in range(old + 1, top + 1): mods.append({'id': mid, 'type': 'unreal', 'level': n, 'column': 0, 'value': values[-1]})
    extra = [('targs', 'atar', 0), ('BuffID', 'abuf', 0), ('EfctID', 'aeff', 0)]
    extra += [('Data' + chr(64 + int(r['data'])), mid, int(r['data'])) for mid, r in meta.items() if r.get('field') == 'Data'
              and i in str(r.get('useSpecific', '')).split(',') and r['type'] not in KIND]
    extra += [('UnitID', mid, 0) for mid, r in meta.items() if r.get('field') == 'UnitID' and i in str(r.get('useSpecific', '')).split(',')]
    for f, mid, column in extra:
        v = re.findall(r'"([^"]*)"', a.get(f, '')) or ([] if numbers(a.get(f)) is None else [numbers(a[f])[-1]])
        if v and v[-1] != '':
            kind = 'int' if isinstance(v[-1], float) else 'string'
            for n in range(old + 1, top + 1):
                mods.append({'id': mid, 'type': kind, 'level': n, 'column': column, 'value': int(v[-1]) if kind == 'int' else v[-1]})
    if i == 'ANef': # the game has stronger versions of all three pandaren
        for m in mods:
            if m['id'] == 'Nef1' and m['level'] >= 4: m['value'] = 'npn4,npn5,npn6'
    # What the spell does, with the numbers of each level. The game's own texts stop at level 3.
    stock, made = tips.get(i, {}), {(m['id'], m['level']): m['value'] for m in mods}
    raw = {f: numbers(a.get(f)) for f in [*fields, 'Rng', 'Dur', 'HeroDur', 'Cast']}
    def value(f, n):
        v = made.get((fields[f][0], n)) if f in fields else None
        if v is None and raw.get(f): v = raw[f][min(n, old, len(raw[f])) - 1]
        return v
    def fill(template, n):
        def number(m):
            v = value(m[2], n) if m[1] in (None, i, {'AUfu': 'AUfa'}.get(i)) else None
            return m[0] if v is None else shown(v * 100 if m[3] else v) # numbers of other units and spells: the game fills them in
        text = re.sub(r'<(?:(\w{4}),)?([A-Za-z]+?)\d*(,%)?>', number, template)
        text = re.sub(r'([Tt]he) (?:%s)\b' % HERO_NAMES, r'\1 hero', text).replace(' |n', '|n').strip()
        text = text.replace('knives damaging, nearby enemies', 'knives that damage nearby enemies')
        text = re.sub(r'\b([2-9]|\d\d+) Beetle\b', r'\1 Beetles', text)
        return re.sub(r'(?<![\d.])1 seconds', '1 second', text)
    count = next((f for f, (mid, _) in fields.items() if mid in SUMMONS and f.startswith('Data')), None)
    def tip(n):
        templates = [TEXT[i]] if i in TEXT else stock['ubertip']
        template = templates[min(n, len(templates)) - 1]
        text = fill(template, n)
        if count and f'{count}' not in template and (value(count, n) or 0) > 1: text += f'|nSummons {shown(value(count, n))} at this level.'
        if value('Cool', n) and 'cooldown' not in text.lower(): text += f"|n|cffffcc00Cooldown:|r {shown(value('Cool', n))} seconds."
        return text
    mods = [m for m in mods if m['id'] != 'aub1']
    for n in range(1, top + 1):
        mods.append({'id': 'aub1', 'type': 'string', 'level': n, 'column': 0, 'value': tip(n)})
        if 'untip' in stock: # the texts of a spell that is on, or that casts by itself
            for f, mid, other in (('untip', 'aut1', f'Turn off {title}'), ('unubertip', 'auu1', 'Turns it off.')):
                mods.append({'id': mid, 'type': 'string', 'level': n, 'column': 0, 'value': closed((stock.get(f) or [other])[0] or other)})
    # The learn button: what it does, and the first, a middle and the last level.
    about = '' if i in TEXT else (stock.get('researchubertip') or [''])[0]
    lines = re.findall(r'\|cffffcc00Level \d\|r - (.*?)(?=\|n|$)', about)
    if len(lines) > 1:
        learn = fill(re.split(r'(?:\|n|\s)*\|cffffcc00Level 1\|r', about)[0], 1) + '|n' + ''.join(
            f'|n|cffffcc00Level {n}|r - {fill(lines[min(n, len(lines)) - 1], n)}' for n in sorted({1, 10, top}))
    else: # the last level only repeats the sentences that change
        parts = lambda text: re.split(r'(?<=\.) |\|n', text)
        first = parts(tip(1))
        changed = ' '.join(x for x in parts(tip(top)) if x not in first)
        learn = tip(1) + (f'|n|n|cffffcc00Level {top}|r - {changed}' if changed else '')
    mods.append({'id': 'arut', 'type': 'string', 'level': 0, 'column': 0, 'value': learn})
    if i in EVEN:
        parts, words = EVEN[i]
        text = lambda n: words.format(*[f'{(low + (high - low) * (n - 1) / (top - 1)) * scale:.1f}'.removesuffix('.0') for _, low, high, scale in parts])
        mods = [m for m in mods if m['id'] not in ['aub1', 'arut'] + [fields['Data' + p[0]][0] for p in parts]]
        for n in range(1, top + 1):
            for letter, low, high, _ in parts:
                mid, column = fields['Data' + letter]
                mods.append({'id': mid, 'type': KIND[meta[mid]['type']], 'level': n, 'column': column, 'value': round(low + (high - low) * (n - 1) / (top - 1), 4)})
            mods.append({'id': 'aub1', 'type': 'string', 'level': n, 'column': 0, 'value': text(n)})
        mods.append({'id': 'arut', 'type': 'string', 'level': 0, 'column': 0, 'value': f'Every level adds the same.|n|n|cffffcc00Level 1|r - {text(1)}|n|cffffcc00Level {top}|r - {text(top)}'})
    out[i] = mods
json.dump(out, open(f'maps/{name}/hero-spells.json', 'w'), separators=(',', ':'))
base = {}
for i in UNIT_SPELLS:
    a, fields = abilities[i], {}
    for mid, r in meta.items():
        f = r.get('field')
        used = i in str(r.get('useSpecific', '')).split(',')
        if f == 'Data' and used: f += chr(64 + int(r['data']))
        elif not (used and f in ('UnitID', 'Cast')) and mid not in ('atar', 'acas', 'adur', 'ahdu', 'aran', 'abuf', 'aeff', 'acdn', 'amcs', 'aare'): continue
        if f not in a: continue
        v = numbers(a[f])
        text = re.search(r'"([^"]*)"', a[f])
        if v is None and not text: raise SystemExit(f'{i} {f}: {a[f]}')
        kind = KIND.get(r['type']) or ('int' if v is not None else 'string')
        value = text[1] if v is None else int(v[0]) if kind == 'int' else v[0]
        fields[f if mid != 'Rpb6' and mid != 'Npa6' else mid] = {'id': mid, 'type': kind, 'column': int(r.get('data') or 0), 'value': value}
    for f, mid in (('untip', 'aut1'), ('unubertip', 'auu1')): # the game's own hints about casting by itself
        if tips.get(i, {}).get(f): fields[mid] = {'id': mid, 'type': 'string', 'column': 0, 'value': closed(tips[i][f][0])}
    base[i] = fields
json.dump(base, open(f'maps/{name}/unit-spells.json', 'w'), separators=(',', ':'))
for i in sorted(out):
    show = {}
    for m in out[i]:
        if m['level'] in (4, 10, 30) and m['column'] in (1, 2): show.setdefault(m['id'], []).append(m['value'])
    print(i, strings.get(i), abilities[i].get('DataA', '').replace('\n', ''), show)
