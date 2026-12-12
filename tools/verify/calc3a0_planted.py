"""Planted errors for the Calculo 3D check (Milestone 3A.0): each mutation copies the engine's exported answers,
changes one thing the way a bug would, and runs the checker. Every mutation must be caught; a mutation that passes
means the checker is not checking what it claims, and this script fails.

Usage: python -I tools/verify/calc3a0_planted.py /tmp/calc3a0.json
"""
import copy
import json
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
import calc3a0_check as K  # noqa: E402


def first(lst, pred):
    for i, v in enumerate(lst):
        if pred(v):
            return i
    raise LookupError('no case to plant into')


def mutations(data):
    def m_derivative_sign(d):
        i = first(d['exprs'], lambda e: e.get('src') == 'x^2/x')
        d['exprs'] = [d['exprs'][i]]; d['exprs'][0]['d']['x']['expr'] = '(-1)'
    def m_derivative_power(d):
        i = first(d['exprs'], lambda e: e.get('src') == '(x*y)^3')
        d['exprs'] = [d['exprs'][i]]; d['exprs'][0]['d']['x']['expr'] = '(3*(x)^(2)*(y)^(2))'   # y³ written as y²
    def m_dropped_condition(d):
        i = first(d['exprs'], lambda e: e.get('src') == 'x^2/x')
        d['exprs'] = [d['exprs'][i]]; d['exprs'][0]['conditions'] = []                          # x ≠ 0 lost
    def m_wrong_simplification(d):
        i = first(d['exprs'], lambda e: e.get('src') == '(x^2)^(1/2)')
        d['exprs'] = [d['exprs'][i]]; d['exprs'][0]['simplified'] = 'x'                         # |x| is not x
    def m_exact_value(d):
        i = first(d['values'], lambda v: v['f']['kind'] == 'exact' and v['f']['text'] not in ('0', '1'))
        v = d['values'][i]; v['f']['text'] = f"({v['f']['text']} + 1/1000000)"; d['values'] = [v]
    def m_undefined_claimed(d):
        i = first(d['values'], lambda v: v['f']['kind'] == 'exact')
        v = d['values'][i]; v['f'] = {'kind': 'undefined', 'text': None, 'value': None, 'form': None, 'oneSided': False, 'err': None}; d['values'] = [v]
    def m_estimate_too_small(d):
        q = d['quads'][0]; q['r']['value'] += 1e-9; q['r']['err']['value'] = 1e-15; d['quads'] = [q]
    def m_divergent_called_convergent(d):
        i = first(d['powers'], lambda p: p['r']['kind'] == 'divergent')
        p = d['powers'][i]; p['r'] = {'kind': 'exact', 'text': '1', 'value': 1, 'form': None, 'oneSided': False, 'err': None}; d['powers'] = [p]
    def m_curvature(d):
        i = first(d['curves'], lambda c: c['kappa']['kind'] == 'exact' and c['kappa']['text'] == '(16/17)')
        c = d['curves'][i]; c['kappa']['text'] = '(17/16)'; d['curves'] = [c]
    def m_torsion_of_line(d):
        i = first(d['curves'], lambda c: c['comps'] == ['t', '(2*t)', '(3*t)'])
        c = d['curves'][i]; c['tau'] = {'kind': 'exact', 'text': '0', 'value': 0, 'form': None, 'oneSided': False, 'err': None}; d['curves'] = [c]
    def m_lower_bound(d):
        L = d['lengths'][0]; L['lower'] = L['r']['value'] * 1.001; d['lengths'] = [L]
    def m_contour_vertex(d):
        c = d['contours'][0]; c['vertices'][0] = [c['vertices'][0][0] + 1e-6, c['vertices'][0][1]]; d['contours'] = [c]
    return [m_derivative_sign, m_derivative_power, m_dropped_condition, m_wrong_simplification, m_exact_value, m_undefined_claimed,
            m_estimate_too_small, m_divergent_called_convergent, m_curvature, m_torsion_of_line, m_lower_bound, m_contour_vertex]


def only(d, keep):
    for k in ('exprs', 'values', 'quads', 'powers', 'curves', 'lengths', 'contours'):
        if k not in keep:
            d[k] = []
    return d


AREAS = {'m_derivative_sign': 'exprs', 'm_derivative_power': 'exprs', 'm_dropped_condition': 'exprs', 'm_wrong_simplification': 'exprs',
         'm_exact_value': 'values', 'm_undefined_claimed': 'values', 'm_estimate_too_small': 'quads', 'm_divergent_called_convergent': 'powers',
         'm_curvature': 'curves', 'm_torsion_of_line': 'curves', 'm_lower_bound': 'lengths', 'm_contour_vertex': 'contours'}

if __name__ == '__main__':
    base = json.load(open(sys.argv[1]))
    missed = []
    for m in mutations(base):
        d = only(copy.deepcopy(base), {AREAS[m.__name__]})
        m(d)
        C = K.run(d)
        caught = len(C.failures) > 0
        print(f"{'caught' if caught else 'MISSED'}  {m.__name__[2:].replace('_', ' ')}")
        if not caught:
            missed.append(m.__name__)
    print(f'{len(missed)} planted error(s) missed of {len(mutations(base))}')
    sys.exit(1 if missed else 0)
