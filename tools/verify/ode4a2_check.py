"""Independent SymPy and mpmath references for the Calculo 4A.2 explorers."""
from copy import deepcopy
from pathlib import Path
import json
import platform
import subprocess

import mpmath as mp
import sympy as sp

mp.mp.dps = 55
cases = json.loads(subprocess.check_output(
    ['node', str(Path(__file__).with_name('ode4a2-export.mjs'))], encoding='utf8'))
D = lambda a: mp.mpf(str(a))
Q = lambda a: sp.Rational(str(a))
checks, maxima = {}, {}
omitted = 0


def check(ok, label, detail=None):
    if not ok:
        raise AssertionError(f'{label} {detail}')
    checks[label] = checks.get(label, 0)+1


def near(actual, expected, label, tol=2e-10):
    if actual is None:
        raise AssertionError(label+' missing')
    e = float(abs(D(actual)-expected)/max(1, abs(expected)))
    check(e <= tol, label, (actual, float(expected), e))
    maxima[label] = max(e, maxima.get(label, 0))


def symbols():
    t, r = sp.symbols('t r',real=True)
    for y, b, rhs in [
        (2*sp.exp(-5*t),2,lambda y:-5*y),
        (sp.cos(t)-sp.exp(-20*t)/2,Q(.5),lambda y:-20*(y-sp.cos(t))-sp.sin(t)),
        (3/(1+9*sp.exp(-t)),Q(.3),lambda y:y*(1-y/3)),
        (1/(Q(2.5)-t),Q(.4),lambda y:y**2)]:
        check(sp.simplify(sp.diff(y,t)-rhs(y))==0 and y.subs(t,0)==b,'E4 symbolic IVP')
    # Explicit independent representatives for all root families and resonant forcing.
    for k,c,f,w,x0,v0,x in [
        (9,6,0,3,1,0,(1+3*t)*sp.exp(-3*t)),
        (9,10,0,3,1,0,(9*sp.exp(-t)-sp.exp(-9*t))/8),
        (9,0,0,3,1,0,sp.cos(3*t)),
        (9,0,2,3,0,0,t*sp.sin(3*t)/3),
        (9,2,2,3,0,1,sp.sin(3*t)/3),
        (0,0,0,0,2,-1,2-t)]:
        v = sp.diff(x,t)
        check(sp.simplify(sp.diff(v,t)+c*v+k*x-f*sp.cos(w*t))==0,'E5 symbolic residual')
        check(x.subs(t,0)==x0 and v.subs(t,0)==v0,'E5 symbolic start')
    check(sp.expand(1+r+r**2/2+r**3/6+r**4/24).subs(r,-2)==Q('1/3'),'RK polynomial')


# Independent explicit Butcher tableaux. One-step and accumulated approximations
# start at different states, even when a computed trajectory has already stopped.
tableaux = [([[]],[1]), ([[],[1]],[.5,.5]),
            ([[],[.5],[0,.5],[0,0,1]],[D(1)/6,D(1)/3,D(1)/3,D(1)/6])]


def advance(f,t,y,h,i):
    rows,weights = tableaux[i]
    ks = []
    for row in rows:
        ks.append(f(t+h*sum(row),y+h*sum(a*b for a,b in zip(row,ks))))
    return y+h*sum(a*b for a,b in zip(weights,ks))


def numerical(case):
    global omitted
    j,d=case['job'],case['data']
    model=j['model']
    h,lam,b=map(D,[j['h'],j.get('lambda',0),j['y0']])
    pole=None
    if model=='pole':
        f=lambda t,y:y*y
        ref=lambda t:b/(1-t*b)
        if b:pole=1/b
    elif model=='logistic':
        f=lambda t,y:y-y*y/3
        ref=lambda t:3*b*mp.exp(t)/(3-b+b*mp.exp(t))
    elif model=='stiff':
        f=lambda t,y:lam*y-lam*mp.cos(t)-mp.sin(t)
        ref=lambda t:mp.cos(t)+(b-1)*mp.exp(lam*t)
    else:
        f=lambda t,y:lam*y
        ref=lambda t:b*mp.exp(lam*t)
    if model in ('decay','stiff'):
        for i,n in enumerate([1,2,4]):
            z=Q(j['lambda'])*Q(j['h'])
            R=sum(z**k/sp.factorial(k) for k in range(n+1))
            g=d['gains'][i]
            check(Q(g['factor'])==R,'exact multiplier')
            check(g['regime']==('decay' if abs(R)<1 else 'grow' if abs(R)>1 else 'boundary'),'stability')
    else:
        check(d['gains'] is None,'stability scope')
    if pole:near(d['pole'],pole,'pole')
    count=int(4/h)+1
    if pole:count=min(count,int(mp.ceil(pole/h)))
    check(len(d['rows'])==count,'stopped before pole',j)
    check(len(d['exact'])==sum(1 for i in range(513) if not pole or D(i)/128<pole),'reference interval')
    for a,y in d['exact']:
        near(y,ref(D(a)),'dense reference')
    state=[b,b,b]
    stop=[None]*3
    for n,row in enumerate(d['rows']):
        t=h*n
        near(row['t'],t,'grid time')
        near(row['y'],ref(t),'exact value')
        for k,p in enumerate(row['values']):
            if n:
                one=advance(f,t-h,ref(t-h),h,k)
                near(p['local'],abs(one-ref(t)),'exact-start error')
                if state[k] is not None:
                    state[k]=advance(f,t-h,state[k],h,k)
                    if abs(state[k])>10**8:
                        state[k]=None
                        stop[k]=float(t)
            else:
                check(p['local'] is None,'no initial step')
            if state[k] is None:
                check(p['value'] is None and p['global'] is None,'magnitude guard')
                omitted+=1
            else:
                near(p['value'],state[k],'time stepping')
                near(p['global'],abs(state[k]-ref(t)),'global error')
    check(d['stop']==stop,'stop index')


def oscillation(case):
    j,d=case['job'],case['data']
    m,c,k,u,v,F,w=[Q(j.get(s,0)) for s in ('m','c','k','x0','v0','F','w')]
    if j.get('tuned'): w=sp.sqrt(k/m)
    delta=c**2-4*m*k
    check(d['kind']==('complex' if delta<0 else 'distinct' if delta>0 else 'repeated'),'root family')
    check(Q(d['discriminant'])==delta,'discriminant')
    check(d['resonant']==bool(F and not c and k==m*w*w),'resonance')
    roots=[mp.mpc(D(r['re']),D(r['im'])) for r in d['roots']]
    asmp=lambda z:mp.mpf(str(sp.N(z,58)))
    m,c,k,u,v,F,w=map(asmp,(m,c,k,u,v,F,w))
    check(abs(sum(roots)+c/m)<1e-11 and abs(roots[0]*roots[1]-k/m)<1e-10,'root sum and product')
    for r in roots:check(abs(m*r*r+c*r+k)<1e-10,'characteristic root')
    if d['peak'] is not None:near(d['peak'],mp.sqrt(k/m-(c/m)**2/2),'response peak')
    if d['particular'] is not None:near(d['particular'],F/mp.sqrt((k-m*w*w)**2+(c*w)**2),'drive amplitude')
    # Augment the forcing with cosine and sine. One matrix exponential
    # advances the entire four-component system, without any root branching.
    A=mp.matrix([[0,1,0,0],[-k/m,-c/m,F/m,0],[0,0,0,-w],[0,0,w,0]])
    step=mp.expm(A/80)
    z=mp.matrix([u,v,1,0])
    check(len(d['rows'])==961,'motion count')
    for i,r in enumerate(d['rows']):
        near(r['t'],D(i)/80,'motion time')
        near(r['x'],z[0],'position')
        near(r['v'],z[1],'velocity')
        near(r['drive'],F*z[2],'applied force')
        z=step*z


def refine():
    rows=sorted((r for r in cases['steps'] if r['job']['model']=='growth' and r['job']['y0']==1),
                key=lambda r:r['job']['h'])
    errors=[[r['data']['rows'][-1]['values'][k]['global'] for r in rows[:3]] for k in range(3)]
    orders=[[float(mp.log(b/a,2)) for a,b in zip(col,col[1:])] for col in errors]
    for want,found in zip([1,2,4],orders):
        check(all(abs(a-want)<.12 for a in found),'observed order',found)
    return orders


def mutated():
    found=[]
    def probe(fn,case,modify,label):
        fake=deepcopy(case)
        modify(fake['data'])
        try:
            fn(fake)
        except AssertionError as err:
            if not str(err).startswith(label):raise
            found.append(label)
            return
        raise AssertionError('undetected mutation '+label)
    step=cases['steps'][5]
    motion=cases['motion']
    probe(numerical,step,lambda d:d['rows'][1]['values'][0].update(value=8),'time stepping')
    probe(numerical,step,lambda d:d['rows'][2]['values'][1].update(local=0),'exact-start error')
    probe(numerical,step,lambda d:d['rows'][2]['values'][2].update(**{'global':3}),'global error')
    probe(numerical,step,lambda d:d['gains'][2].update(factor='1'),'exact multiplier')
    probe(numerical,step,lambda d:d['gains'][0].update(regime='grow'),'stability')
    probe(numerical,cases['steps'][-1],lambda d:d['rows'].append({}),'stopped before pole')
    probe(oscillation,motion[1],lambda d:d.update(kind='distinct'),'root family')
    probe(oscillation,motion[2],lambda d:d['roots'][1].update(re=12),'root sum and product')
    probe(oscillation,motion[5],lambda d:d.update(resonant=False),'resonance')
    probe(oscillation,motion[0],lambda d:d['rows'][0].update(v=1),'velocity')
    probe(oscillation,motion[5],lambda d:d['rows'][42].update(x=0),'position')
    probe(oscillation,motion[4],lambda d:d['rows'][19].update(drive=4),'applied force')
    return found


symbols()
for a in cases['steps']:numerical(a)
for b in cases['motion']:oscillation(b)
orders=refine()
report={'python':platform.python_version(),'sympy':sp.__version__,'mpmath':mp.__version__,'precision':mp.mp.dps,
        'methodJobs':len(cases['steps']),'oscillatorJobs':len(cases['motion']),
        'checks':dict(checks),'largestScaledDifference':dict(maxima),'unavailableAfterStop':omitted,
        'growthOrders':orders}
report['plantedDetected']=mutated()
print(json.dumps(report,indent=2))
