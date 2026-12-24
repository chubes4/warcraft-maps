import re
def load(p):
    rows={};x=y=0
    for l in open(p,encoding='utf-8',errors='replace'):
        if l[:2] not in('C;','F;'):continue
        m=re.match(r'C;(.*?)K(.*)$',l.strip()) if l[0]=='C' else None
        for f in (m.group(1) if m else l.strip()[2:]).split(';'):
            if re.match(r'X\d+$',f):x=int(f[1:])
            if re.match(r'Y\d+$',f):y=int(f[1:])
        if m:rows.setdefault(y,{})[x]=m.group(2).strip('"')
    h=rows[1];return {r.get(1):{h.get(k,k):v for k,v in r.items()} for n,r in rows.items() if n>1}
