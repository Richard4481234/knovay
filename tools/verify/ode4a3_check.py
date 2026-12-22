"""Independent 4A.3 checks. SymPy solves identities and mpmath evaluates samples."""
from copy import deepcopy
from pathlib import Path
import json
import platform
import subprocess

import mpmath as mp
import sympy as sp

mp.mp.dps = 50
cases = json.loads(subprocess.check_output(
    ['node', str(Path(__file__).with_name('ode4a3-export.mjs'))], encoding='utf8'))
series = [c for c in cases if c['job']['mode'] == 'e6']
transforms = [c for c in cases if c['job']['mode'] == 'e7']
stats, maxima, planted = {}, {}, []
missing = {'outsideInterval':0, 'divergentProbes':0}
D = lambda x: mp.mpf(str(x))
Q = lambda x: sp.Rational(str(x))
z, s, t = sp.symbols('z s t', real=True)


def check(ok, label):
    if not ok:
        raise AssertionError(label)
    stats[label] = stats.get(label, 0) + 1


def near(actual, expected, label, tol=3e-10):
    if actual is None:
        raise AssertionError(label)
    error = float(abs(D(actual)-expected) / max(1,abs(expected)))
    if not error <= tol:
        raise AssertionError(label,actual,float(expected),error)
    maxima[label] = max(maxima.get(label,0),error)
    check(True,label)


def reference(j):
    a,b,v = map(D, [j['center'],j['y0'],j.get('v0',0)])
    m = j['model']
    if m == 'legendre':
        def p(x): return (3*x*x-1)/2
        def g(x): return p(x)*mp.log(abs((1+x)/(1-x)))/2-3*x/2
        c,h = mp.lu_solve([[p(a), g(a)], [mp.diff(p,a), mp.diff(g,a)]], [b,v])
        return lambda x: c*p(x)+h*g(x)
    if m == 'airy':
        A,B = mp.airyai,mp.airybi
        c,h = mp.lu_solve([[A(a),B(a)],[A(a,1),B(a,1)]],[b,v])
        return lambda x: c*A(x)+h*B(x)
    return {
        'wave': lambda x: b*mp.cos(x-a)+v*mp.sin(x-a),
        'bell': lambda x: b*(1+a*a)/(1+x*x),
        'geometric': lambda x: b*(1-a)/(1-x),
        'forced': lambda x: x*x-2+(b-a*a+2)*mp.cos(x-a)+(v-2*a)*mp.sin(x-a),
        'exponential': lambda x: b*mp.exp(x-a)
    }[m]


def check_series(c):
    j,d = c['job'],c['data']
    m,n = j['model'],j['degree']
    a,b,v = map(Q, [j['center'],j['y0'],j.get('v0',0)])
    x = a+z
    coeffs = [Q(k['exact']) for k in d['terms']]
    y = sum(k*z**i for i,k in enumerate(coeffs))
    yp, ypp = sp.diff(y,z),sp.diff(y,z,2)
    check(len(coeffs)==n+1 and coeffs[0]==b,'series start')
    order = 1 if m in ('geometric','exponential','bell') else 2
    if order==2:
        check(coeffs[1]==v,'series slope')
    # Reconstruct the polynomial residual. This never uses the implemented recurrence.
    residual = {'wave':ypp+y, 'geometric':(1-x)*yp-y, 'exponential':yp-y,
                'bell':(1+x*x)*yp+2*x*y, 'forced':ypp+y-x*x, 'airy':ypp-x*y,
                'legendre':(1-x*x)*ypp-2*x*yp+6*y}[m]
    R = sp.Poly(residual,z)
    for k in range(n+1-order):
        check(R.nth(k)==0,'coefficient identity')
    for r,q in zip(d['terms'],coeffs):
        near(r['value'],mp.mpf(int(q.p))/int(q.q),'decimal coefficient',3e-16)
    kind,radius='entire',None
    if m in ('bell','geometric') and b:
        # Distance from a to the nearest pole of the known rational solution.
        poles = [1] if m=='geometric' else [sp.I,-sp.I]
        kind,radius='finite',min(float(abs(a-p)) for p in poles)
    elif m=='legendre' and (3*a*a-1)*v!=6*a*b:
        kind,radius='unresolved',min(abs(1-float(a)),abs(-1-float(a)))
    check(d['conv']['kind']==kind,'radius category')
    if radius is None:
        check(d['conv']['radius'] is None,'entire solution')
    else:
        near(d['conv']['radius'],radius,'radius distance')
    ref=reference(j)
    cs=[mp.mpf(int(k.p))/int(k.q) for k in coeffs]
    check(len(d['rows'])==481,'series grid length')
    for i,r in enumerate(d['rows']):
        u=D(d['span'])*(i-240)/240
        x0=D(j['center'])+u
        near(r['x'],x0,'series grid')
        val=mp.polyval(cs[::-1],u)
        near(r['sum'],val,'partial sum',1e-9)
        invalid=(m=='geometric' and (1-x0)*(1-D(j['center']))<=0) or (
            m=='legendre' and any((p-x0)*(p-D(j['center']))<=0 for p in [-1,1]))
        if invalid:
            check(r['y'] is None and r['error'] is None,'singular interval')
            missing['outsideInterval']+=1
            continue
        exact=ref(x0)
        tol=3e-8 if m=='airy' else 1e-9
        near(r['y'],exact,'Airy reference' if m=='airy' else 'analytic reference',tol)
        near(r['error'],abs(exact-val),'displayed difference',tol)


def expr(text):
    # Only internal formula exports and the fixed local fixtures enter this check.
    return sp.sympify(text,locals={'s':s,'t':t},rational=True)


def check_transform(c):
    j,d = c['job'],c['data']
    op=j['op']
    h,F=expr(d['timeSource']),expr(d['imageSource'])
    delay=Q(d['delay'])
    if op=='inverse':
        source=expr(j['source'])
        check(sp.simplify(F*sp.exp(-s*delay)-source)==0,'inverse identity')
    elif op in ('relax','damped'):
        r,b=Q(j['k']),Q(j['y0'])
        check(h.subs(t,0)==b,'IVP value')
        if op=='relax':
            residual=sp.diff(h,t)+r*h-Q(j['force'])
        else:
            check(sp.diff(h,t).subs(t,0)==Q(j['v0']),'IVP slope')
            residual=sp.diff(h,t,2)+2*r*sp.diff(h,t)+(r*r+Q(j['w'])**2)*h
        check(sp.simplify(residual)==0 and d['verified'],'ODE residual')
    else:
        deriv={'forward':0,'first':1,'second':2}[op]
        base=expr(j['source'])
        check(sp.simplify(h-sp.diff(base,t,deriv))==0,'time expression')
        check(delay==Q(j['delay']),'time shift')
        if deriv:
            init=[sp.diff(base,t,i).subs(t,0) for i in range(deriv)]
            check(init==[Q(a.replace('−','-')) for a in d['starts']],'derivative data')
    # Independent Laplace transformation of the recovered time function.
    computed=sp.laplace_transform(h,t,s,noconds=True)
    check(sp.cancel(computed-F)==0,'forward identity')
    reduced=sp.cancel(computed)
    poles=sp.Poly(sp.denom(reduced),s).all_roots()
    edge=max((sp.re(p) for p in poles),default=None)
    check((None if d['edge'] is None else Q(d['edge']))==edge,'convergence boundary')
    sigma=Q(j['sigma'])
    valid=edge is None or bool(sigma>edge)
    check(d['validAtProbe']==valid,'convergence test')
    if valid:
        expected=(computed*sp.exp(-s*delay)).subs(s,sigma)
        near(d['value'],D(sp.N(expected,50)),'infinite transform')
    else:
        check(d['value'] is None,'divergence guarded')
        missing['divergentProbes']+=1
    f=sp.lambdify(t,h,'mpmath')
    shift=D(d['delay'])
    real=D(j['sigma'])
    check(len(d['rows'])==513,'time grid length')
    for i,row in enumerate(d['rows']):
        u=mp.mpf(i)/64
        expected=0 if u<shift else f(u-shift)
        near(row['t'],u,'time node')
        near(row['y'],expected,'signal')
        near(row['weighted'],mp.exp(-real*u)*expected,'weighted signal')
    # Tanh-sinh over the active part of the finite window.
    integral=mp.quad(lambda x:mp.exp(-real*x)*f(x-shift),[shift,8])
    near(d['area'],integral,'finite integral',3e-8)


for c in cases:
    try:
        (check_series if c['job']['mode']=='e6' else check_transform)(c)
    except Exception:
        print('Failed fixture', c['job'],file=__import__('sys').stderr)
        raise

totals=stats.copy()
errors=maxima.copy()
exclusions=missing.copy()


def plant(case,path,replacement,expected):
    c=deepcopy(case)
    field=c['data']
    for k in path[:-1]:
        field=field[k]
    field[path[-1]]=replacement
    try:
        (check_series if c['job']['mode']=='e6' else check_transform)(c)
    except AssertionError as err:
        if err.args[0]!=expected:
            raise
        planted.append(expected)
        return
    raise AssertionError('Missed '+expected)


plant(series[0],['terms',0,'exact'],'1','series start')
plant(series[0],['terms',3,'exact'],'1/6','coefficient identity')
plant(series[0],['rows',0,'sum'],99,'partial sum')
plant(series[5],['conv','radius'],2,'radius distance')
plant(series[5],['rows',360,'y'],0,'singular interval')
plant(series[20],['conv','kind'],'entire','radius category')
plant(transforms[0],['imageSource'],'1/s','forward identity')
plant(transforms[0],['rows',64,'weighted'],1,'weighted signal')
plant(transforms[0],['area'],1,'finite integral')
plant(transforms[1],['edge'],'-1','convergence boundary')
plant(transforms[3],['delay'],1,'time shift')
plant(transforms[4],['starts'],['0'],'derivative data')
plant(transforms[6],['imageSource'],'1/s','inverse identity')
plant(transforms[9],['timeSource'],'t','ODE residual')
plant(transforms[10],['timeSource'],'t+1','IVP slope')
plant(transforms[11],['value'],1,'divergence guarded')
print(json.dumps(dict(python=platform.python_version(),sympy=sp.__version__,mpmath=mp.__version__,
                      precision=mp.mp.dps,seriesJobs=len(series),transformJobs=len(transforms),
                      checks=totals,largestScaledDifference=errors,exclusions=exclusions,
                      plantedDetected=planted),indent=2))
