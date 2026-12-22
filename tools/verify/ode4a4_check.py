"""Independent spectrum, expm and activity checks. Run with Python -I -B."""
from collections import Counter
from pathlib import Path
from copy import deepcopy
import json
import platform
import subprocess
import mpmath as mp
import sympy as sp

mp.mp.dps = 64
tol = mp.mpf("2e-10")
counts = Counter()
def check(tag, result):
    if not result:
        raise AssertionError(tag)
    counts[tag] += 1

def near(tag, actual, ref):
    check(tag, mp.isfinite(actual) and abs(actual-ref) <= tol*max(1, abs(ref)))

def verify(d):
    a, b, c, h, x, y = [sp.Rational(str(z)) for z in d['input']]
    A = sp.Matrix([[a,b],[c,h]])
    t, det, rank = A.trace(), A.det(), A.rank()
    disc = t*t-4*det
    for k, value in [('trace',t),('det',det),('delta',disc)]:
        check(k, sp.Rational(d[k]) == value)
    check('rank', d['rank']==rank)
    check('fixed point', d['fixed']==(A*sp.Matrix([x,y])==sp.zeros(2,1)))
    check('field omission',d['arrows']==sum(1 for i in range(-9,10) for j in range(-7,8) if a*i+b*j or c*i+h*j))
    spec=A.eigenvects()
    vals=[complex(v.evalf(32)) for v,m,space in spec]
    defective=any(len(space)<m for v,m,space in spec)
    scalar=bool(len(vals)==1 and not defective)
    check('Jordan structure', d['defective']==defective and d['scalar']==scalar)
    check('root count',len(vals)==len(d['roots']))
    for root in d['roots']:
        idx=min(range(len(vals)), key=lambda i:abs(vals[i]-complex(root['re'],root['im'])))
        near('spectrum',complex(root['re'],root['im']),vals.pop(idx))
    abscissa=max(sp.re(v) for v,m,space in spec)
    stable='sink' if abscissa<0 else 'unstable' if abscissa>0 or defective else 'neutral'
    check('stability',stable==d['stability'])
    if not rank:
        label='Plane of equilibria'
    elif rank==1:
        label='Nilpotent shear' if t==0 else ('Attracting' if t<0 else 'Repelling')+' line of equilibria'
    elif det<0:
        label='Saddle'
    elif abscissa==0:
        label='Center'
    else:
        label=('Stable ' if abscissa<0 else 'Unstable ')+(
            'star node' if scalar else 'defective node' if defective else 'spiral' if disc<0 else 'node')
    check('portrait',label==d['type'])
    check('geometric multiplicity',sum(len(spc) for v,m,spc in spec if v.is_real)==len(d['dirs']))
    for ev in d['dirs']:
        u,w=ev['vector']
        r=d['roots'][ev['root']]['re']
        near('unit eigenvector',u*u+w*w,1)
        near('eigenvector residual',float(a)*u+float(b)*w,r*u)
        near('eigenvector residual',float(c)*u+float(h)*w,r*w)
    for (m,n),v in zip(((a,b),(c,h)),d['nullclines']):
        check('zero row',(v is None)==(m==n==0))
        if v is not None:
            near('nullcline',float(m)*v[0]+float(n)*v[1],0)
            near('nullcline',v[0]**2+v[1]**2,1)
    M=mp.matrix([[mp.mpf(str(z)) for z in d['input'][i:i+2]] for i in (0,2)])
    v=mp.matrix([mp.mpf(str(z)) for z in d['input'][4:]])
    # Evaluate the reference matrix exponential independently of the app's
    # spectral formulas. The unscaled initial condition is checked at t=0.
    for row in d['rows']:
        X=mp.expm(M*mp.mpf(str(row['t'])))
        pt=X*v
        for i in range(2):
            for j in range(2):
                near('fundamental matrix',row['matrix'][i][j],X[i,j])
            near('initial state' if row['t']==0 else 'trajectory',row['point'][i],pt[i])
        near('distance',row['norm'],mp.norm(pt))
def activity(d):
    curves=d['curves']
    if 'start' in d:
        r,y=d['rate'],d['start']
        near('logistic derivative',d['slope'],r*y*(3-y)/3)
        for t,value in curves[1]:
            E=mp.exp(r*t)
            near('logistic',value,3*y*E/(3+y*(E-1)))
        near('logistic final',d['final'],curves[1][-1][1])
    elif 'level' in d:
        h=mp.mpf(1)/2**(1+d['level'])
        z=-d['rate']*h
        exact=mp.exp(-2*d['rate'])
        near('step size',d['h'],h)
        near('exact',d['exact'],exact)
        for i,prefix,gain in [(0,'euler',1+z),(2,'rk',mp.fsum(z**j/mp.factorial(j) for j in range(5)))]:
            near('multiplier',d['gain' if not i else 'rkGain'],gain)
            for k,(t,u) in enumerate(curves[i]):
                near('grid',t,k*h)
                near('method',u,gain**k)
            near('endpoint',d[prefix],gain**int(2/h))
            near('global error',d['error' if not i else 'rkError'],abs(gain**int(2/h)-exact))
    else:
        c=d['damping']
        X=mp.expm(mp.matrix([[0,1],[-1,-c]])/40)
        pt=mp.matrix([d['offset'],0])
        for x,y in curves[1]:
            near('spring position',x,pt[0])
            near('spring velocity',y,pt[1])
            end=mp.norm(pt)
            pt=X*pt
        near('spring distance',d['end'],end)
        near('spectral abscissa',d['real'],(-c+mp.re(mp.sqrt(c*c-4)))/2)
        check('energy', d['stable']==int(c>=0) and d['attracts']==int(c>0))
    a,b,c,e=d['domain']
    for curve in curves:
        for x,y in curve:
            check('plot bounds',a<=x<=b and c<=y<=e)

def main():
    data=json.loads(subprocess.check_output(['node',str(Path(__file__).with_name('ode4a4-export.mjs'))],encoding='utf8'))
    systems,activities=data['systems'],data['activities']
    for d in systems:
        try: verify(d)
        except AssertionError:
            print('Failed matrix',d['input'],file=__import__('sys').stderr)
            raise
    for d in activities: activity(d)
    validated=dict(counts)
    detected=[]
    for label,src,path,bad,fn in [
        ('center attracts',systems[2],['stability'],'sink',verify),
        ('nilpotent is zero',systems[10],['type'],'Plane of equilibria',verify),
        ('lost generalized mode',systems[7],['rows',1,'matrix',0,1],0,verify),
        ('wrong spectral sign',systems[1],['roots',0,'re'],5,verify),
        ('missing invariant direction',systems[4],['dirs'],[],verify),
        ('false nullcline',systems[0],['nullclines',0],[1,0],verify),
        ('wrong initial condition',systems[3],['rows',0,'point',0],0,verify),
        ('shear drift erased',systems[10],['rows',-1,'point',0],-3,verify),
        ('unstable zero matrix',systems[11],['stability'],'unstable',verify),
        ('capacity shifts',activities[0],['final'],1,activity),
        ('Euler amplification',next(d for d in activities if 'level' in d),['gain'],3,activity),
        ('spring energy',activities[-1],['end'],9,activity)]:
        d=deepcopy(src)
        obj=d
        for key in path[:-1]: obj=obj[key]
        obj[path[-1]]=bad
        try: fn(d)
        except AssertionError: detected.append(label)
        else: raise AssertionError('missed '+label)
    print(json.dumps(dict(python=platform.python_version(),sympy=sp.__version__,mpmath=mp.__version__,
        precision=mp.mp.dps,tolerance=str(tol)+' * max(1, |reference|)',matrices=len(systems),
        timesPerMatrix=len(systems[0]['rows']),activitySettings=len(activities),checks=validated,
        plantedDetected=detected,skipped=[],unresolved=[]),indent=2))

if __name__=='__main__': main()
