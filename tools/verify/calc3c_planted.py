"""Planted errors for the Calculo 3D multiple-integrals check (Milestone 3C): each mutation copies the engine's exported
answers, changes one thing the way a bug would, and runs the checker on that area alone. Every mutation must be caught;
one that passes means the checker is not checking what it claims, and this script fails.

The mutations include every planted error the 3C proposal lists (docs/m3/3b1/09-milestone-3c-proposal.md): the factor r
left out, the order swapped without new bounds (a false "same region" claim), the Jacobian without its absolute value,
the factor on the wrong angle, the integral over D reported as the integral over T(D), an interval bound that misses the
truth, an estimate too small for its error; and more.

Usage: python -I tools/verify/calc3c_planted.py /tmp/calc3c.json
"""
import copy
import json
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
import calc3c_check as K  # noqa: E402

ZERO = [[0, ['0', '0', '0', '0']]]


def only(d, key, pred):
    for v in d[key]:
        if pred(v):
            return v
    raise LookupError(f'no case to plant into in {key}')


def kp_times(lst, q):   # an exact value times a rational q (given as a string)
    from fractions import Fraction as Fr
    return [[p, [str(Fr(c) * Fr(q)) for c in comps]] for p, comps in lst]


def mutations():
    def m_missing_r(d):                       # the disc's area computed without the factor r: 2π reported for π
        v = only(d, 'c3', lambda c: c['name'] == 'Unit disc'); v['with'] = copy.deepcopy(v['without']); d['c3'] = [v]
    def m_missing_r_numeric(d):               # the bump without r, reported as the polar integral
        v = only(d, 'c3', lambda c: c['name'] == 'A bump'); v['with'] = copy.deepcopy(v['without']); v['cart'] = None; d['c3'] = [v]
    def m_swapped_order(d):                   # swapping the letters without new bounds, claimed to be the same region
        v = only(d, 'c2', lambda c: c['name'].startswith('A mistake')); v['same'] = True; d['c2'] = [v]
    def m_wrong_split(d):                     # two pieces that overlap, claimed to be the tent
        v = only(d, 'c2', lambda c: c['name'] == 'Tent, wrong split'); v['same'] = True; d['c2'] = [v]
    def m_true_claim_denied(d):               # the reverse: the same region reported as different
        v = only(d, 'c2', lambda c: c['name'] == 'Two pieces one way'); v['same'] = False; d['c2'] = [v]
    def m_jacobian_no_abs(d):                 # ∬|det J| for an orientation-reversing map computed without |·|: −2 for 2
        v = only(d, 'c6', lambda c: c['name'] == 'A reflection and a stretch'); v['abs'] = copy.deepcopy(v['sgn']); d['c6'] = [v]
    def m_jacobian_no_abs_fold(d):            # the fold's ∬|det J| (4) computed without |·| (0)
        v = only(d, 'c6', lambda c: c['name'] == 'A fold'); v['abs'] = copy.deepcopy(v['sgn']); d['c6'] = [v]
    def m_factor_wrong_angle(d):              # ρ² sin θ for ρ² sin φ: the half ball's z-moment becomes 0
        v = only(d, 'c5', lambda c: c['name'] == 'Half ball: z'); v['with'] = {**v['with'], 'kind': 'exact', 'kp': ZERO, 'value': 0}; v['other'] = None; d['c5'] = [v]
    def m_factor_r_squared(d):                # r² for r in cylindrical coordinates: the cylinder's volume 2π becomes 4π/3
        v = only(d, 'c5', lambda c: c['name'] == 'Cylinder'); v['with'] = {**v['with'], 'kp': [[1, ['4/3', '0', '0', '0']]], 'value': 4.18879}; d['c5'] = [v]
    def m_image_bounds(d):                    # the integral over D reported as the integral over T(D) (bounds of D, not of the image)
        v = only(d, 'c6', lambda c: c['name'] == 'A fold'); v['direct'] = {**v['direct'], 'kind': 'exact', 'kp': [[0, ['4/3', '0', '0', '0']]], 'value': 4 / 3}; d['c6'] = [v]
    def m_multiplicity(d):                    # the fold's change of variables halved, as if T were one-to-one
        v = only(d, 'c6', lambda c: c['name'] == 'A fold'); v['cov'] = {**v['cov'], 'value': v['cov']['value'] / 2, 'bound': None}; d['c6'] = [v]
    def m_bound_misses(d):                    # an interval bound that excludes the value
        v = only(d, 'regions', lambda c: c['name'] == 'a bump'); r = v['result']; w = r['bound'][1] - r['bound'][0]
        r['bound'] = [r['bound'][1] + w, r['bound'][1] + 2 * w]; d['regions'] = [v]
    def m_estimate_small(d):                  # the value moved by three times its error estimate
        v = only(d, 'regions', lambda c: c['name'] == 'ball exp'); r = v['result']; r['value'] += 3 * max(r['estimate'], 1e-12); r['bound'] = None; d['regions'] = [v]
    def m_adversarial_peak(d):                # the peak between samples missed: an estimate of a flat function's integral
        v = only(d, 'adversarial', lambda c: c['name'] == 'narrow peak between samples'); r = v['result']; r['value'] = 0.0; r['estimate'] = 1e-12; r['bound'] = None; d['adversarial'] = [v]
    def m_trig_component(d):                  # a √3 component wrong in an exact trig integral
        v = only(d, 'trig', lambda c: any(cs[2] != '0' for _, cs in c['kp'])); v['kp'] = [[p, [cs[0], cs[1], str(-int(cs[2].split('/')[0])) + ('/' + cs[2].split('/')[1] if '/' in cs[2] else ''), cs[3]]] for p, cs in v['kp']]; d['trig'] = [v]
    def m_polygon(d):                         # a polygon's integral off by 1/1000
        v = only(d, 'shapes', lambda c: c['kind'] == 'polygon'); v['kp'] = v['kp'] + [[0, ['1/1000', '0', '0', '0']]]; d['shapes'] = [v]
    def m_tetra_orientation(d):               # a tetrahedron's integral with the sign of an unsigned volume lost
        v = only(d, 'shapes', lambda c: c['kind'] == 'tetra' and c['kp']); v['kp'] = kp_times(v['kp'], '-1'); d['shapes'] = [v]
    def m_random_region(d):                   # an exact region integral off by a factor 1 + 10⁻⁹
        v = only(d, 'regions', lambda c: c['area'] == 'random' and c['result']['kind'] == 'exact' and c['result']['kp']); v['result']['kp'] = kp_times(v['result']['kp'], '1000000001/1000000000'); d['regions'] = [v]
    def m_spherical_random(d):                # a spherical region's exact value with π replaced by 22/7
        v = only(d, 'regions', lambda c: c['name'].startswith('spherical') and c['result']['kind'] == 'exact' and any(p == 1 for p, _ in c['result']['kp']))
        v['result']['kp'] = [[0 if p == 1 else p, [str(K.sp.Rational(q) * K.sp.Rational(22, 7)) if p == 1 else q for q in cs]] for p, cs in v['result']['kp']]; d['regions'] = [v]
    def m_fubini_computed(d):                 # the counterexample computed (dy dx gives π/4) instead of refused
        v = only(d, 'regions', lambda c: c['name'] == 'Fubini counterexample'); v['result'] = {**v['result'], 'kind': 'approx', 'refused': False, 'improper': False, 'value': 0.785398163, 'estimate': 1e-9, 'bound': None}; d['regions'] = [v]
    def m_witness(d):                         # a refusal's witness at a point where ln y is defined
        v = only(d, 'regions', lambda c: c['name'] == 'ln y on the square'); w = v['result']['witness']; w['point'] = [0.5, 0.5]; w['coords'] = {'x': 0.5, 'y': 0.5}; d['regions'] = [v]
    def m_reversed_bounds_accepted(d):        # crossing bounds integrated instead of refused
        v = only(d, 'regions', lambda c: c['name'] == 'bounds crossing'); v['result'] = {**v['result'], 'kind': 'exact', 'refused': False, 'kp': [[0, ['-5/6', '0', '0', '0']]], 'value': -5 / 6}; d['regions'] = [v]
    def m_scale_exact(d):                     # a scaled exact value with one power of 10 lost
        v = only(d, 'scale', lambda c: c['result']['kind'] == 'exact'); v['result']['kp'] = kp_times(v['result']['kp'], '1/10'); d['scale'] = [v]
    def m_scale_float(d):                     # a stretched region's integral scaled by L for L²
        v = only(d, 'scale', lambda c: c['kind'] == 'region'); v['result']['value'] /= float(K.sp.Rational(v['L'])); d['scale'] = [v]
    def m_riemann_sum(d):                     # one column of a Riemann sum left out
        v = d['c1'][0]; s = only(v, 'sums', lambda q: q['exact'] and q['m'] * q['n'] > 1); s['kp'] = kp_times(s['kp'], '15/16'); v['sums'] = [s]; d['c1'] = [v]
    def m_riemann_rule(d):                    # a midpoint sum computed at the lower-left corners
        v = d['c1'][0]; ll = only(v, 'sums', lambda q: q['rule'] == 'll' and q['m'] == 4); mid = only(v, 'sums', lambda q: q['rule'] == 'mid' and q['m'] == 4); mid['kp'] = ll['kp']; v['sums'] = [mid]; d['c1'] = [v]
    def m_plane_claim(d):                     # the plane's midpoint sum, claimed to equal the integral, is not 8
        v = only(d, 'c1', lambda c: c['f'] == '6 - x - 2y'); s = only(v, 'sums', lambda q: q['rule'] == 'mid'); s['kp'] = [[0, ['17/2', '0', '0', '0']]]; v['sums'] = [s]; d['c1'] = [v]
    def m_order_differs(d):                   # one of the six orders of the tetrahedron gives a different value
        v = d['c4'][0]; o = list(v['results'])[3]; v['results'][o]['kp'] = kp_times(v['results'][o]['kp'], '2'); d['c4'] = [v]
    def m_other_system(d):                    # the ball in cylindrical coordinates without r: π² for 4π/3
        v = only(d, 'c5', lambda c: c['name'] == 'Ball'); v['other']['result'] = {**v['other']['result'], 'kind': 'approx', 'value': 9.869604401089358, 'estimate': 1e-9, 'bound': None}; d['c5'] = [v]
    def m_det(d):                             # det J with one sign wrong (u v' + u' v)
        v = only(d, 'c6', lambda c: c['name'] == 'A linear map'); v['det'] = '7'; d['c6'] = [v]
    def m_det_point(d):
        v = only(d, 'c6', lambda c: c['name'] == 'Squaring'); v['detAt'] = {'kind': 'exact', 'value': 1.5, 'text': '3/2'}; d['c6'] = [v]
    def m_worker_differs(d):                  # 3C.1: the worker's sign and overlap differ from the direct calls
        v = only(d, 'c6', lambda c: c['name'] == 'A fold'); v['viaJob'] = {'kind': 'jacobian', 'same': False}; d['c6'] = [v]
    def m_sign_kind(d):                       # an orientation change reported as orientation-preserving
        v = only(d, 'c6', lambda c: c['name'] == 'A fold'); v['sign'] = {'kind': 'positive'}; d['c6'] = [v]
    def m_sign_singular(d):                   # a map with det J < 0 somewhere reported as singular, without a change
        v = only(d, 'c6', lambda c: c['sign']['kind'] == 'changes' and c['name'].startswith('random')); v['sign'] = {'kind': 'singular+', 'edge': False, 'proved': False, 'zero': None}; d['c6'] = [v]
    def m_witness_sign(d):                    # an orientation change whose 'negative' witness is where det J > 0
        v = only(d, 'c6', lambda c: c['name'] == 'A fold'); v['sign'] = {**v['sign'], 'neg': v['sign']['pos']}; d['c6'] = [v]
    def m_unconditional(d):                   # a bound resting on sampled cells, not called conditional
        v = only(d, 'validity', lambda c: c['validity'] and c['validity']['how'] == 'sampled'); r = v['results']['exp']; r['conditional'] = False; r['label'] = 'estimate, with an interval bound'; d['validity'] = [v]
    def m_certified_word(d):                  # the old word: a bound called certified
        v = only(d, 'regions', lambda c: c['name'] == 'a bump'); v['result']['label'] = 'estimate, with a certified bound'; d['regions'] = [v]
    def m_validity_claim(d):                  # a region whose order was only sampled, claimed proved exactly
        v = only(d, 'validity', lambda c: c['name'] == 'lens x from y to √y'); v['validity'] = {'how': 'exact', 'sampled': []}; d['validity'] = [v]
    def m_improper_diverges(d):               # a convergent improper integral refused with a claim of divergence
        v = only(d, 'improper', lambda c: c['kind'] == 'converges'); v['result'] = {**v['result'], 'reason': 'The integrand is not defined at x ≈ 0, so the integral diverges.'}; d['improper'] = [v]
    def m_improper_computed(d):               # an improper integral computed as an ordinary one
        v = only(d, 'improper', lambda c: c['kind'] == 'removable'); v['result'] = {**v['result'], 'kind': 'approx', 'refused': False, 'improper': False}; d['improper'] = [v]
    def m_narrow_invalid(d):                  # an integrand undefined on a narrow disc given a value
        v = only(d, 'adversarial', lambda c: c['name'] == 'narrow invalid disc, radius 10^-5'); v['result'] = {**v['result'], 'kind': 'approx', 'refused': False, 'value': 0.457, 'estimate': 1e-10}; d['adversarial'] = [v]
    def m_false_proof(d):                     # a sign proof claimed for a polynomial that is negative somewhere
        v = only(d, 'bernstein', lambda c: c['proved'] is False); v['proved'] = True; d['bernstein'] = [v]
    def m_extreme_scale(d):                   # 10^150 read as 10^149
        v = only(d, 'adversarial', lambda c: c['name'] == 'extreme scale: 10^150 e^(x + y)'); r = v['result']; r['value'] /= 10; r['bound'] = [b / 10 for b in r['bound']] if r['bound'] else None; d['adversarial'] = [v]
    def m_near_zero(d):                       # a near-zero integral reported as 10^-9 with a tiny estimate
        v = only(d, 'adversarial', lambda c: c['name'] == 'near-zero: (x - 1/2)e^y'); r = v['result']; r['value'] = 1e-9; r['estimate'] = 1e-15; r['bound'] = None; d['adversarial'] = [v]
    def m_sign_zero(d):                       # a map reported as flattening D when it does not
        v = only(d, 'c6', lambda c: c['name'] == 'A linear map'); v['sign'] = {'kind': 'zero'}; d['c6'] = [v]
    def m_fake_overlap(d):                    # an overlap claimed for a one-to-one map
        v = only(d, 'c6', lambda c: c['name'] == 'A linear map'); v['overlap'] = {'a': [0.1, 0.1], 'b': [0.9, 0.9]}; d['c6'] = [v]
    def m_missed_overlap(d):                  # the twice-around polar map's overlap not reported
        v = only(d, 'c6', lambda c: c['name'] == 'Polar, twice around'); v['overlap'] = None; d['c6'] = [v]
    def m_squares(d):                         # the shrinking squares' areas not approaching |det J|
        v = only(d, 'c6', lambda c: c['name'] == 'A linear map'); v['shrink'] = [{**s, 'area': s['area'] * 1.01} for s in v['shrink']]; d['c6'] = [v]
    def m_area_once(d):                       # the twice-around image's area counted twice
        v = only(d, 'c6', lambda c: c['name'] == 'Polar, twice around'); v['areaOnce'] *= 2; d['c6'] = [v]
    def m_centre(d):                          # the half disc's centre at 3/(4π) instead of 4/(3π)
        v = only(d, 'c7', lambda c: c['name'] == 'Half disc'); v['centre'][1] = {**v['centre'][1], 'text': '3/(4π)'}; d['c7'] = [v]
    def m_centre_float(d):                    # a centre found numerically, off by a relative 10⁻⁴
        v = only(d, 'c7', lambda c: any(not q['exact'] for q in c['centre'])) if any(any(not q['exact'] for q in c['centre']) for c in d['c7']) else d['c7'][0]
        k = next((i for i, q in enumerate(v['centre']) if not q['exact']), 0)
        if v['centre'][k]['exact']:
            v['centre'][k] = {**v['centre'][k], 'text': v['centre'][k]['text'] + ' + 1/10000'}
        else:
            v['centre'][k]['value'] *= 1.0001
        d['c7'] = [v]
    def m_false_symmetry(d):                  # a symmetry claimed that the density does not have
        v = only(d, 'c7', lambda c: c['name'] == 'Triangle, density x'); v['symmetry'] = [{'axis': 'y', 'tested': 9409}]; d['c7'] = [v]
    def m_symmetry_region(d):                 # a symmetry claimed for a region that is not symmetric (the density is)
        v = only(d, 'c7', lambda c: c['name'] == 'Cardioid'); v['symmetry'] = v['symmetry'] + [{'axis': 'x', 'tested': 9409}]; d['c7'] = [v]
    def m_mass(d):                            # the cone's mass with r² for r
        v = only(d, 'c7', lambda c: c['name'] == 'Cone'); v['mass'] = {**v['mass'], 'kp': [[1, ['1/6', '0', '0', '0']]], 'value': 0.5236}; d['c7'] = [v]
    def m_order2(d):                          # the activity's slice length off
        v = d['activities']['order2'][5]; v['st'] = {**v['st'], 'sliceT': v['st']['sliceT'] + 1e-6}; d['activities'] = {'order2': [v], 'unwrap': []}
    def m_order2_match(d):                    # the activity says two bounds match the region when they do not
        v = only(d['activities'], 'order2', lambda c: (c['v']['lo'], c['v']['hi']) == ('y2', 'sqrty')); v['st'] = {**v['st'], 'match': 1}; d['activities'] = {'order2': [v], 'unwrap': []}
    def m_unwrap(d):                          # the strips computed at the outer radius when the inner rule is chosen
        v = only(d['activities'], 'unwrap', lambda c: c['v']['rule'] == 'inner' and c['v']['n'] == 4); v['st'] = {**v['st'], 'strips': v['st']['strips'] * 1.5}; d['activities'] = {'order2': [], 'unwrap': [v]}
    def m_fubini_illustration(d):            # the page's slice-by-slice value for dy dx with the wrong sign
        d['c2fubini'] = {**d['c2fubini'], 'yx': -d['c2fubini']['yx']}
    def m_check(d):                           # crossing bounds accepted by the region check
        v = only(d, 'checks', lambda c: c['name'] == 'crossing bounds'); v['ok'] = True; d['checks'] = [v]
    return [m_missing_r, m_missing_r_numeric, m_swapped_order, m_wrong_split, m_true_claim_denied, m_jacobian_no_abs, m_jacobian_no_abs_fold,
            m_factor_wrong_angle, m_factor_r_squared, m_image_bounds, m_multiplicity, m_bound_misses, m_estimate_small, m_adversarial_peak,
            m_trig_component, m_polygon, m_tetra_orientation, m_random_region, m_spherical_random, m_fubini_computed, m_witness,
            m_reversed_bounds_accepted, m_scale_exact, m_scale_float, m_riemann_sum, m_riemann_rule, m_plane_claim, m_order_differs,
            m_other_system, m_det, m_det_point, m_worker_differs, m_sign_kind, m_sign_singular, m_sign_zero, m_fake_overlap, m_missed_overlap, m_squares,
            m_area_once, m_centre, m_centre_float, m_false_symmetry, m_symmetry_region, m_mass, m_order2, m_order2_match, m_unwrap, m_fubini_illustration, m_check,
            m_witness_sign, m_unconditional, m_certified_word, m_validity_claim, m_improper_diverges, m_improper_computed, m_narrow_invalid,
            m_false_proof, m_extreme_scale, m_near_zero]


AREAS = ['trig', 'shapes', 'regions', 'adversarial', 'scale', 'c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'checks', 'improper', 'validity', 'bernstein']


def main():
    data = json.load(open(sys.argv[1]))
    K.load_cache(sys.argv[1] + '.truths.json')   # the reference values from the check's own run, when it has run
    caught, missed = 0, []
    for m in mutations():
        d = copy.deepcopy(data)
        m(d)
        # only the planted area keeps its cases, so the run is quick and any failure is the planted one
        touched = [k for k in AREAS if d[k] != data[k]]
        for k in AREAS:
            if k not in touched:
                d[k] = []
        if d.get('c2fubini') == data.get('c2fubini'):
            d['c2fubini'] = None
        if d['activities'] == data['activities']:
            d['activities'] = {'order2': [], 'unwrap': []}
        C = K.run(d)
        if C.failures:
            caught += 1
        else:
            missed.append(m.__name__)
    print(f'planted errors: {caught} of {caught + len(missed)} caught')
    for name in missed:
        print('  NOT CAUGHT:', name)
    sys.exit(1 if missed else 0)


if __name__ == '__main__':
    main()
