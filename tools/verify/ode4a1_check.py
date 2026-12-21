"""Run from any directory with Python -I. No browser, network or service required."""
from copy import deepcopy
import json
import platform
from pathlib import Path
import subprocess
import mpmath as mp
import sympy as sp

mp.mp.dps = 50
x, y = sp.symbols('x y', real=True)
R = lambda z: sp.Rational(str(z))
M = lambda z: mp.mpf(str(z))
parse = lambda s: sp.sympify(s.replace('^','**'), locals={'x': x, 'y': y, 'ln': sp.log}, rational=True)
here = Path(__file__).resolve().parent
js = json.loads(subprocess.check_output(['node', str(here/'ode4a1-export.mjs')], encoding='utf-8'))
counts, worst = {}, {}


def check(ok, name, detail=''):
    if not ok:
        raise AssertionError(f'{name} {detail}')
    counts[name] = counts.get(name, 0) + 1


def close(a, b, tol, group, detail=''):
    error = float(abs(a-b))
    check(error <= tol, group, (detail, error, tol))
    worst[group] = max(worst.get(group, 0), error)


def interior(t):
    # Interpolated clip endpoints have different error from the actual RK4 steps.
    return t['points'][int(t['stops'][0]=='box'):len(t['points'])-int(t['stops'][1]=='box')]


def fields(cases):
    check(len(cases)==7,'field count')
    slopes = [lambda a,b:b*(1-b/2),lambda a,b:a-b,lambda a,b:mp.sin(a)-b,
              lambda a,b:(b+1)/a,lambda a,b:2*mp.sqrt(abs(b)),lambda a,b:1,lambda a,b:-25*b]
    for i,c in enumerate(cases):
        check(len(c['ticks'])>=250,'direction count')
        for (l,v),(r,w) in c['ticks']:
            a,b = (l+r)/2,(w+v)/2
            # Compare the orientation as an angle rather than dividing by a small dx.
            close(mp.atan2(w-v,r-l),mp.atan(slopes[i](a,b)),1e-7,'direction angle',i)
        d=c['data']
        if i==0:
            check(d['eq']==[0,2],'two logistic equilibria')
        if i==4:
            check(d['info'][0]['theorem']=='many','nonunique')
            check(len(c['traces'])==2,'two branches')
            for t in c['traces']:
                for a,b in t['points']:
                    close(b,0 if t['role']=='A' else max(0,a+1)**2,1e-12,'waiting solution')
            continue
        if i==5:
            check(d['info'][0]['slope'] is None and c['traces'][0]['stops'][0]=='undefinedField','cancelled hole')
            continue
        for j,t in enumerate(c['traces']):
            u,v=map(M,c['job']['ab'[j]])
            if i==3:
                check(all(a*u>0 for a,b in t['points']) and 'domain' in t['stops'],'singular barrier')
            for a,b in interior(t):
                a=M(a)
                if i==0:
                    expected=2/(1+(2/v-1)*mp.exp(u-a))
                elif i==1:
                    expected=a-1+(v-u+1)*mp.exp(u-a)
                elif i==2:
                    part=lambda z:(mp.sin(z)-mp.cos(z))/2
                    expected=part(a)+(v-part(u))*mp.exp(u-a)
                elif i==3:
                    expected=(v+1)*a/u-1
                else:
                    expected=v*mp.exp(-25*(a-u))
                close(M(b),expected,4e-6,'stiff trace' if i==6 else 'direction trace',i)


def ivp(c):
    j,d=c['job'],c['data']
    name=j['model']
    k,q,K=map(R,[j.get('k',1),j.get('q',2),j.get('cap',3)])
    a,b=map(R,j['a'])
    rhs={'growth':k*y,'decay':-k*y,'logistic':k*y*(K-y)/K,'separate':x*y,'pole':y*y,
         'linear':q-k*y,'variable':x*(q-k*y),'ramp':x-k*y}[name]
    sol=parse(d['formula'])
    check(sp.simplify(parse(d['rhs'])-rhs)==0,'original equation',j)
    check(sp.simplify(sol.diff(x)-rhs.subs(y,sol))==0,'symbolic residual',j)
    check(sp.simplify(sol.subs(x,a)-b)==0,'initial condition',j)
    check(d['solution']['status']=='verified','page verification',j)
    if d['mu']:
        mu = parse(d['mu'].replace('²','^2'))
        check(sp.simplify(mu.diff(x)+rhs.diff(y)*mu)==0,'integrating factor',j)
    constant = [z for z in sp.solve(rhs,y) if not z.has(x)]
    check(len(d['eq'])==len(constant) and d['every']==(rhs==0),'constant count',j)
    for z,w in zip(sorted(d['eq']),sorted(constant)):
        close(z,float(w),1e-12,'constant solution',j)
    pole=None
    if name=='pole' and b: pole=a+1/b
    if name=='logistic' and (b<0 or b>K): pole=a+sp.log(1-K/b)/k
    check((pole is None)==(d['pole'] is None),'pole existence',j)
    if pole is not None:
        close(d['pole'],float(pole),1e-12,'pole location',j)
        check(all(float((R(z)-pole)*(a-pole))>0 for z,w in c['traces'][0]['points']),'connected branch',j)
    f=sp.lambdify(x,sol,'mpmath')
    if pole is None or float((R(j['probe'])-pole)*(a-pole))>0:
        close(M(d['value']),f(M(j['probe'])),1e-9,'probe',j)
    else:
        check(d['beyond'] and d['value'] is None,'probe blocked',j)
    for z,w in interior(c['traces'][0]):
        close(M(w),f(M(z)),4e-6,'IVP trace',j)


def form(i,c):
    m,n = [(2*x,2*y),(2*x*y+1,x*x+2*y),(sp.cos(x),2*y),(y,sp.Integer(0)),
           (x/(x*x+y*y),y/(x*x+y*y)),(-y/(x*x+y*y),x/(x*x+y*y))][i]
    d=c['data']
    check(d['type']==['global','global','global','nonexact','global','vortex'][i],'classification',i)
    check((sp.simplify(m.diff(y)-n.diff(x))==0)==(d['curl']=='zero'),'mixed partials',i)
    if i in [4,5]:
        check(d['hole'] and d['domain'],'punctured plane')
    if i==5:
        u=sp.symbols('u',real=True)
        expr=(n*sp.cos(u)-m*sp.sin(u)).subs({x:sp.cos(u),y:sp.sin(u)})
        check(sp.simplify(expr)==1,'circle integrand')
        close(M(d['loop']),mp.quad(lambda t:mp.cos(t)**2+mp.sin(t)**2,[0,2*mp.pi]),1e-11,'circulation')
        check(all(a>0 and b>0 for a,b in c['traces'][0]['points']),'vortex side')
    if i not in [3,5]:
        phi=parse(d['phiText'])
        check(sp.simplify(phi.diff(x)-m)==0 and sp.simplify(phi.diff(y)-n)==0,'gradient',i)
        f=sp.lambdify((x,y),phi,'mpmath')
        level=f(*map(M,c['job']['a']))
        close(M(d['level']),level,1e-12,'level constant')
        for p in interior(c['traces'][0]):
            close(f(*map(M,p)),level,4e-6,'level trace',i)


def refinement(rows):
    errors=[float(abs(M(r['point'][1])-mp.exp(M(r['point'][0])))) for r in rows]
    check(len(rows)==4 and all(a/b>10 for a,b in zip(errors,errors[1:])),'RK4 refinement',errors)
    return errors


def planted():
    # Corrupt detached copies. A detected error must trip its intended check.
    failures=[]
    def expect(test,c,change,group):
        bad=deepcopy(c)
        change(bad)
        try:
            test(bad)
        except AssertionError as err:
            if str(err).startswith(group):
                failures.append(group)
                return
            raise
        raise AssertionError('missed planted error '+group)
    first=js['ivps'][0]
    expect(ivp,first,lambda c:c['data'].update(formula='0'),'initial condition')
    expect(ivp,first,lambda c:c['data'].update(formula='0.5+x'),'symbolic residual')
    expect(ivp,first,lambda c:c['data'].update(eq=[0]),'constant count')
    expect(ivp,first,lambda c:c['traces'][0]['points'][3].__setitem__(1,2),'IVP trace')
    expect(fields,js['fields'],lambda c:c[0]['ticks'][0][0].__setitem__(1,1),'direction angle')
    expect(fields,js['fields'],lambda c:c[3]['traces'][0]['points'][-1].__setitem__(0,1),'singular barrier')
    expect(fields,js['fields'],lambda c:c[4]['data']['info'][0].update(theorem='local'),'nonunique')
    expect(lambda c:form(0,c),js['forms'][0],lambda c:c['data'].update(phiText='x^2-y^2'),'gradient')
    expect(lambda c:form(5,c),js['forms'][5],lambda c:c['data'].update(loop=0),'circulation')
    expect(refinement,js['convergence'],lambda c:c[-1].update(point=[1,1]),'RK4 refinement')
    return failures


fields(js['fields'])
check(len(js['ivps'])==40 and len(js['forms'])==6,'sample inventory')
for case in js['ivps']:
    ivp(case)
for index,case in enumerate(js['forms']):
    form(index,case)
errors=refinement(js['convergence'])
report={'python':platform.python_version(),'sympy':sp.__version__,'mpmath':mp.__version__,
        'decimalPlaces':mp.mp.dps,'checks':dict(counts),'maxAbsoluteErrors':dict(worst),
        'refinement':errors,'excludedClipEndpoints':sum(t['stops'].count('box') for k in ('fields','forms','ivps')
                                                         for c in js[k] for t in c['traces'])}
report['plantedDetected']=planted()
print(json.dumps(report,indent=2))
