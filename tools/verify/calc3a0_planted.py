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
        c = d['contours'][0]; v = c['segments'][0][0]; c['segments'][0][0] = [v[0] + 1e-6, v[1]]; d['contours'] = [c]
    def m_contour_unchecked_midpoint(d):   # what the false-position refinement returned for x^30 = 0.1 on one cell
        i = first(d['contours'], lambda c: c['src'] == 'x^30' and c['c'] == 0.1 and c['n'] == 1)
        c = d['contours'][i]; c['segments'][0][0] = [0.9629808087364291, 0]; d['contours'] = [c]
    def m_drawn_across_hole(d):            # the reported single cell over [0, 1]^2 for (x - 0.25)/(x - 0.25)
        i = first(d['geometry'], lambda g: g['src'] == '(x - 0.25)/(x - 0.25)' and g['n'] == 1)
        g = d['geometry'][i]; g['drawn'] = [[[0, 1], [0, 1]]]; g['excluded'] = []; d['geometry'] = [g]
    def m_excluded_wrongly(d):             # a cell of a function defined everywhere, called excluded
        i = first(d['geometry'], lambda g: g['src'] == 'atan(200*(x - 0.3))')
        g = d['geometry'][i]; g['excluded'] = [g['drawn'][0]]; g['drawn'] = []; d['geometry'] = [g]
    def m_curve_across_pole(d):            # two pieces of (t, tan t) joined across the pole at -pi/2
        i = first(d['curvePieces'], lambda c: c['comps'] == ['t', 'tan(t)', '0'])
        c = d['curvePieces'][i]; c['pieces'] = [c['pieces'][0] + c['pieces'][1]]; d['curvePieces'] = [c]
    def m_reversed_sign_lost(d):          # ∫ from 1 to 0 of e^(10x) reported with the sign of ∫ from 0 to 1
        i = first(d['quads'], lambda q: q['typed'] == 'exp(10*x)' and q['a'] == '1')
        q = d['quads'][i]; q['r']['value'] = -q['r']['value']; q['r']['enclosure'] = [-q['r']['enclosure'][1], -q['r']['enclosure'][0]]; d['quads'] = [q]
    def m_enclosure_misses(d):            # a "bound" that does not contain the integral
        i = first(d['quads'], lambda q: q['typed'].startswith('exp(-(x - 0.12345)'))
        q = d['quads'][i]; v = q['r']['value']; q['r']['enclosure'] = [v * 1.5, v * 2]; d['quads'] = [q]   # above the integral
    def m_missed_peak_unflagged(d):       # the missed peak reported with samples closer than its width
        d['quadLimits'][0]['r']['gap'] = 1e-6
    def m_power_reversed(d):              # x^2 from 3 to 0 reported as +9
        i = first(d['powers'], lambda p: p['p'] == '2' and p['a'] == '3')
        p = d['powers'][i]; p['r']['text'] = '9'; d['powers'] = [p]
    def m_existence_abs_claimed(d):        # |x| at 0 said to have derivative 0
        i = first(d['derivExist'], lambda e: e['src'] == 'abs(x)')
        e = d['derivExist'][i]; e.update(existence='exists', kind='exact', text='0', value=0); d['derivExist'] = [e]
    def m_existence_from_failed_formula(d):   # √(x⁴) at 0 said not to exist because its formula does not apply
        i = first(d['derivExist'], lambda e: e['src'] == 'sqrt(x^4)')
        e = d['derivExist'][i]; e.update(existence='nonexistent', kind='undefined', text=None, value=None); d['derivExist'] = [e]
    def m_isolated_given_derivative(d):     # x + 0·√(−x²) at 0 given the formula's value 1
        i = first(d['derivExist'], lambda e: e['src'] == 'x + 0*sqrt(-x^2)')
        e = d['derivExist'][i]; e.update(existence='exists', kind='exact', text='1', value=1); d['derivExist'] = [e]
    def m_edge_called_one_sided(d):         # √y + x along x at (0, 0) called one-sided
        i = first(d['derivExist'], lambda e: e['src'] == 'sqrt(y) + x' and e['v'] == 'x')
        e = d['derivExist'][i]; e.update(existence='one-sided'); d['derivExist'] = [e]
    return [m_derivative_sign, m_derivative_power, m_dropped_condition, m_wrong_simplification, m_exact_value, m_undefined_claimed,
            m_estimate_too_small, m_divergent_called_convergent, m_curvature, m_torsion_of_line, m_lower_bound, m_contour_vertex,
            m_contour_unchecked_midpoint, m_drawn_across_hole, m_excluded_wrongly, m_curve_across_pole,
            m_reversed_sign_lost, m_enclosure_misses, m_missed_peak_unflagged, m_power_reversed,
            m_existence_abs_claimed, m_existence_from_failed_formula, m_isolated_given_derivative, m_edge_called_one_sided]


def only(d, keep):
    for k in ('exprs', 'values', 'quads', 'quadLimits', 'powers', 'curves', 'lengths', 'contours', 'geometry', 'curvePieces', 'derivExist'):
        if k not in keep:
            d[k] = []
    return d


AREAS = {'m_derivative_sign': 'exprs', 'm_derivative_power': 'exprs', 'm_dropped_condition': 'exprs', 'm_wrong_simplification': 'exprs',
         'm_exact_value': 'values', 'm_undefined_claimed': 'values', 'm_estimate_too_small': 'quads', 'm_divergent_called_convergent': 'powers',
         'm_curvature': 'curves', 'm_torsion_of_line': 'curves', 'm_lower_bound': 'lengths', 'm_contour_vertex': 'contours',
         'm_contour_unchecked_midpoint': 'contours', 'm_drawn_across_hole': 'geometry', 'm_excluded_wrongly': 'geometry', 'm_curve_across_pole': 'curvePieces',
         'm_reversed_sign_lost': 'quads', 'm_enclosure_misses': 'quads', 'm_missed_peak_unflagged': 'quadLimits', 'm_power_reversed': 'powers',
         'm_existence_abs_claimed': 'derivExist', 'm_existence_from_failed_formula': 'derivExist',
         'm_isolated_given_derivative': 'derivExist', 'm_edge_called_one_sided': 'derivExist'}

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
