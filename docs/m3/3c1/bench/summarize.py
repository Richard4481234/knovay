# Summarizes the 3C.1 before/after benchmark JSON files: medians over trials, per page.
import json, statistics as st, sys, os
import os; D=os.path.dirname(os.path.abspath(__file__))
ID={'double-integrals-volume':'C1','iterated-integrals':'C2','polar-double-integrals':'C3','triple-integrals':'C4','cylindrical-spherical-integrals':'C5','jacobian-transformations':'C6','mass-centre-of-mass':'C7'}
def load(n): return json.load(open(f'{D}/{n}.json'))['rows']
def med(xs):
    xs=[x for x in xs if x is not None]
    return round(st.median(xs)) if xs else None
def mx(xs):
    xs=[x for x in xs if x is not None]
    return round(max(xs)) if xs else None
out={}
def table(name, cpu, fields):
    B,A=load(f'{name}-before'),load(f'{name}-after')
    rows=[]
    for slug in ID:
        b=[r for r in B if r['slug']==slug and r['cpu']==cpu]; a=[r for r in A if r['slug']==slug and r['cpu']==cpu]
        if not b: continue
        rows.append([ID[slug]]+[f(b) for f in fields]+[f(a) for f in fields])
    return rows
def P(title, hdr, rows):
    print(f'\n### {title}\n'); print('| Page | '+' | '.join(f'{h} before' for h in hdr)+' | '+' | '.join(f'{h} after' for h in hdr)+' |'); print('|---'*(1+2*len(hdr))+'|')
    for r in rows: print('| '+' | '.join('—' if v is None else str(v) for v in r)+' |')
for cpu in (1,4):
    f=[lambda rs: med([r['load']['tbt'] for r in rs]), lambda rs: mx([r['load']['longest'] for r in rs]), lambda rs: med([r['firstFrame'] for r in rs]),
       lambda rs: mx([max(e['longest'] for e in r['examples']) for r in rs]), lambda rs: med([st.median([e['wall'] for e in r['examples']]) for r in rs]), lambda rs: mx([max(e['wall'] for e in r['examples']) for r in rs]),
       lambda rs: med([r['frameJs']['median'] if r['frameJs'] else None for r in rs]), lambda rs: mx([r['frameJs']['p95'] if r['frameJs'] else None for r in rs])]
    P(f'Load, examples and turning, CPU {cpu}× (3 trials; medians, max where marked)', ['load TBT','load longest (max)','first picture','example longest task (max)','example result median','example result max','frame JS median','frame JS p95 (max)'], table('full', cpu, f))
f=[lambda rs: mx([r['rapid']['examples']['maxEvent'] for r in rs]), lambda rs: mx([r['rapid']['examples']['longest'] for r in rs]), lambda rs: mx([r['rapid']['slider']['maxEvent'] if r['rapid'].get('slider') else None for r in rs]), lambda rs: mx([r['rapid']['slider']['longest'] if r['rapid'].get('slider') else None for r in rs]), lambda rs: mx([r['rapid']['typing']['maxEvent'] for r in rs]), lambda rs: mx([r['rapid']['typing']['longest'] for r in rs]), lambda rs: all(r['rapid']['typing']['hashHasIt'] and r['rapid']['typing']['fieldShows']=='x*y + 1' for r in rs)]
P('Rapid input, CPU 4× (2 trials; max)', ['examples: slowest input','examples: longest task','slider: slowest input','slider: longest task','typing: slowest input','typing: longest task','last input shown'], table('rapid', 4, f))
for cpu in (1,4):
    f=[lambda rs: med([r['firstFrame'] for r in rs]), lambda rs: med([r['load']['tbt'] for r in rs]), lambda rs: med([r['frameJs']['median'] if r['frameJs'] else None for r in rs]), lambda rs: mx([r['frameJs']['p95'] if r['frameJs'] else None for r in rs]), lambda rs: ','.join(sorted({str(r['backend']) for r in rs}))]
    P(f'Canvas fallback (?renderer=canvas), CPU {cpu}× (2 trials)', ['first picture','load TBT','frame JS median','frame JS p95 (max)','drawn by'], table('canvas', cpu, f))
for c in ('cold','warm'):
    f=[lambda rs: med([r['firstFrame'] for r in rs]), lambda rs: med([r['load']['lcp'] for r in rs]), lambda rs: med([r['load']['tbt'] for r in rs]), lambda rs: med([r['transferKB'] for r in rs])]
    P(f'Simulated slow 4G, {c} cache, CPU 4× (2 trials)', ['first picture','LCP','load TBT','transferred KB'], table(f'slow4g-{c}', 4, f))
