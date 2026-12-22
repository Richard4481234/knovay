"""Planted-error test for Linearia's independent cross-checks (release review, brief section 5).

A checker that never fails proves nothing. This script copies the engine's exported answers, changes a few of them
by small, known amounts, runs the real checker on the altered copy, and requires that the checker
  (1) exits with an error, and
  (2) reports a failure for every planted error, in the right area and for the right case.
It never changes the checker, its tolerances or the original export.

    python3 -I tools/verify/planted_errors.py 2c /tmp/la2c.json
    python3 -I tools/verify/planted_errors.py 2d /tmp/la2d.json

Exit status 0 means every planted error was caught.
"""
import copy, json, os, subprocess, sys, tempfile
from fractions import Fraction as Fr

HERE = os.path.dirname(os.path.abspath(__file__))


def F(s):
    return Fr(str(s).replace('−', '-'))


def bump(s, by):
    return str(F(s) + Fr(by))


def first(rows, pred):
    for i, c in enumerate(rows):
        if pred(c):
            return i
    raise SystemExit('no case suitable for planting an error')


def plant_2d(d):
    p = []
    i = first(d['squares'], lambda c: c['complete'] and int(c['s']) > 1)
    d['squares'][i]['s'] = str(int(d['squares'][i]['s']) + 1); p.append(('square-free radicals', f'squares[{i}]', 'square-free part off by one'))
    i = first(d['proj'], lambda c: c['dim'] > 0)
    d['proj'][i]['P'][0][0] = bump(d['proj'][i]['P'][0][0], '1/1000000'); p.append(('projections (exact)', f'proj[{i}]', 'projection matrix entry + 10^-6'))
    i = first(d['gs'], lambda c: c['Rtilde'] and len(c['Rtilde'][0]) > 1)
    d['gs'][i]['Rtilde'][0][1] = bump(d['gs'][i]['Rtilde'][0][1], '1/1000000'); p.append(('Gram-Schmidt and QR (exact)', f'gs[{i}]', 'R~ entry + 10^-6'))
    i = first(d['lsq'], lambda c: c['unique'] and c['x'])
    d['lsq'][i]['x'][0] = bump(d['lsq'][i]['x'][0], '1/1000000'); p.append(('least squares (exact)', f'lsq[{i}]', 'least-squares coefficient + 10^-6'))
    i = first(d['svd'], lambda c: c['S'] and c['S'][0] > 1)
    d['svd'][i]['S'][0] *= 1 + 1e-9; p.append(('SVD in floating point', f'svd[{i}]', 'sigma_1 off by a relative 10^-9'))
    i = first(d['det3'], lambda c: F(c['det']) != 0)
    d['det3'][i]['det'] = bump(d['det3'][i]['det'], 1); p.append(('3 × 3 determinants (exact)', f'det3[{i}]', 'determinant + 1'))
    i = first(d['lowRank'], lambda c: len(c['approx']) > 2 and c['S'][0] > 0)
    a = d['lowRank'][i]['approx'][1]; a['page']['e2'] *= 1 + 1e-6; p.append(('low-rank approximation in floating point', f'lowRank[{i}]', "the page's reported error off by a relative 10^-6"))
    i = first(d['qrFloat'], lambda c: True)
    d['qrFloat'][i]['householder']['errors']['orth'] = 0.5; p.append(('QR in floating point (CGS, MGS, Householder)', f'qrFloat[{i}]', "Householder's reported loss of orthogonality changed to 0.5"))
    return p


def plant_2c(d):
    p = []
    i = first(d['subspaces'], lambda c: c['rank'] > 0)
    d['subspaces'][i]['rank'] += 1; p.append(('subspaces', f'subspaces[{i}]', 'rank + 1'))
    i = first(d['eigen'], lambda c: c['kind'] == 'distinct')
    d['eigen'][i]['t'] = bump(d['eigen'][i]['t'], 1); p.append(('eigen', f'eigen[{i}]', 'trace + 1'))
    i = first(d['compose'], lambda c: True)
    d['compose'][i]['AB'][0][0] = bump(d['compose'][i]['AB'][0][0], 1); p.append(('compose', f'compose[{i}]', 'product entry + 1'))
    i = first(d['basis'], lambda c: isinstance(c.get('coords'), list))
    d['basis'][i]['coords'][0] = bump(d['basis'][i]['coords'][0], 1); p.append(('basis', f'basis[{i}]', 'coordinate + 1'))
    return p


def main():
    if sys.platform == 'win32' and not sys.stdout.isatty() and hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')
    which, src = sys.argv[1], sys.argv[2]
    with open(src, encoding='utf-8') as source:
        data = json.load(source)
    altered = copy.deepcopy(data)
    planted = (plant_2d if which == '2d' else plant_2c)(altered)
    checker = os.path.join(HERE, 'la2d_check.py' if which == '2d' else 'la2c_check.py')
    with tempfile.TemporaryDirectory() as tmp:
        path = os.path.join(tmp, 'planted.json')
        with open(path, 'w', encoding='utf-8') as target:
            json.dump(altered, target)
        # Isolated Python ignores PYTHONUTF8. Agree on the pipe encoding even on
        # Windows systems where a redirected child uses a legacy code page.
        run = subprocess.run([sys.executable, '-I', '-X', 'utf8', checker, path],
                             capture_output=True, encoding='utf-8')
    out = run.stdout + run.stderr
    fails = [line for line in out.splitlines() if line.startswith('FAIL')]
    missed = []
    for area, case, what in planted:
        hit = [f for f in fails if case in f and (which == '2c' or area in f)]
        print(f"{'caught' if hit else 'MISSED'}: {case} ({what}){'' if not hit else ' -> ' + hit[0][:120]}")
        if not hit:
            missed.append(case)
    print(f'{len(planted)} errors planted, {len(planted) - len(missed)} caught; checker exit status {run.returncode}; {len(fails)} failure lines')
    if run.returncode == 0 or missed:
        print('PLANTED-ERROR TEST FAILED: the checker did not catch every planted error')
        sys.exit(1)


if __name__ == '__main__':
    main()
