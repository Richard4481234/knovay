"""Planted errors for the Calculo 3D vector calculus check (Milestone 3D): each mutation copies the engine's exported
answers, changes one thing the way a bug would, and runs the checker on that area alone. Every mutation must be
caught; one that passes means the checker is not checking what it claims, and this script fails.

The mutations are the mistakes this material invites: curl and divergence confused, a sign dropped from the curl,
the antisymmetric part used without doubling, the work integral's sign kept when the curve is reversed, the
arc-length integral's sign changed when it should not be, the speed |r'| left out, a flow line drawn through a hole
in the domain, a line that runs past its own limits, a zero curl claimed for a field that has one, and an exact claim
made for a value that is not exact. For surfaces: the cross product taken the other way round, the stretch left as
|r_u x r_v|^2 instead of its square root, a scalar surface integral reported as changing sign with the orientation,
a flux whose reversal keeps its sign, the area taken as the plain area of the rectangle of parameters, a singular
point called regular, and the field dotted with the unit normal without the patch's area.

Usage: python -I tools/verify/calc3d_planted.py /tmp/calc3d.json
"""
import copy
import json
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
import calc3d_check as K  # noqa: E402

AREAS = ['fields', 'flow', 'line', 'potential', 'verify', 'antiderivative', 'green', 'surface', 'stokes', 'divergence']


def only(d, key, pred):
    for v in d[key]:
        if pred(v):
            return v
    raise LookupError(f'no case to plant into in {key}')


def mutations():
    def m_curl_for_div(d):                      # the divergence reported as the curl
        f = only(d, 'fields', lambda f: f['name'] == 'rotation'); f['div'] = f['curl']; d['fields'] = [f]

    def m_div_for_curl(d):                      # and the other way round
        f = only(d, 'fields', lambda f: f['name'] == 'source'); f['curl'] = f['div']; d['fields'] = [f]

    def m_curl_sign(d):                         # dQ/dx + dP/dy instead of the difference
        f = only(d, 'fields', lambda f: f['name'] == 'shear'); f['curl'] = '1'; d['fields'] = [f]

    def m_curl_halved(d):                       # the antisymmetric part, not doubled
        f = only(d, 'fields', lambda f: f['name'] == 'rotation'); f['curl'] = '1'; d['fields'] = [f]

    def m_jacobian_transposed(d):               # J and its transpose swapped
        f = only(d, 'fields', lambda f: f['name'] == 'shear')
        f['jac'] = [[f['jac'][j][i] for j in range(len(f['jac']))] for i in range(len(f['jac']))]
        d['fields'] = [f]

    def m_symmetric_is_antisymmetric(d):        # the two parts of J swapped
        f = only(d, 'fields', lambda f: f['name'] == 'rotation'); f['symmetric'] = f['antisymmetric']; d['fields'] = [f]

    def m_zero_curl_claimed(d):                 # a field with curl claimed to have none
        f = only(d, 'fields', lambda f: f['name'] == 'rotation'); f['curlZero'] = {'kind': 'zero', 'proved': True}; d['fields'] = [f]

    def m_nonzero_curl_claimed(d):              # the vortex's curl called not zero
        f = only(d, 'fields', lambda f: f['name'] == 'vortex'); f['curlZero'] = {'kind': 'nonzero', 'proved': True}; d['fields'] = [f]

    def m_value_wrong(d):                       # an exact value off by one
        f = only(d, 'fields', lambda f: f['name'] == 'polynomial')
        pt = f['at'][0]; pt['div'] = {'kind': 'exact', 'value': (pt['div']['value'] or 0) + 1, 'text': '12345', 'error': None}
        d['fields'] = [f]

    def m_refused_where_defined(d):             # the engine made to refuse where there is a value
        f = only(d, 'fields', lambda f: f['name'] == 'source')
        f['at'][0]['div'] = {'kind': 'undefined', 'value': None, 'text': None, 'error': None}
        d['fields'] = [f]

    def m_work_sign_kept(d):                    # reversing the curve, with the work's sign left alone
        L = only(d, 'line', lambda L: L['name'] == 'work along a segment'); L['backward'] = copy.deepcopy(L['forward']); d['line'] = [L]

    def m_arc_sign_flipped(d):                  # reversing the curve, with the arc-length integral's sign changed
        L = only(d, 'line', lambda L: L['name'] == 'a wire that gets heavier')
        L['backward'] = dict(L['forward']); L['backward']['value'] = -L['forward']['value']
        L['backward']['text'] = None; L['backward']['kind'] = 'approx'; d['line'] = [L]

    def m_reparameterized_doubled(d):           # the same path twice as fast, reported as twice the integral
        L = only(d, 'line', lambda L: L['name'] == 'length of the unit circle')
        L['fast'] = {'kind': 'approx', 'value': 2 * L['forward']['value'], 'text': None, 'error': 1e-12}; d['line'] = [L]

    def m_speed_left_out(d):                    # |r'| missing from an arc-length integrand
        L = only(d, 'line', lambda L: L['name'] == 'a wire that gets heavier')
        L['integrand'] = '((t) + ((2)*t))'; d['line'] = [L]

    def m_work_without_derivative(d):           # F(r(t)) summed without r'(t)
        L = only(d, 'line', lambda L: L['name'] == 'work along a segment')
        L['integrand'] = '((t) + ((2)*t))'; d['line'] = [L]

    def m_exact_claimed_wrongly(d):             # an exact claim on a value that is not that number
        L = only(d, 'line', lambda L: L['name'] == 'work round the unit circle')
        L['forward'] = {'kind': 'exact', 'value': 6.0, 'text': '6', 'error': None}; d['line'] = [L]

    def m_estimate_too_tight(d):                # an estimate whose error is far too small for how wrong it is
        L = only(d, 'line', lambda L: L['name'] == 'a wire that gets heavier')
        L['forward'] = {'kind': 'approx', 'value': L['forward']['value'] + 0.5, 'text': None, 'error': 1e-12}; d['line'] = [L]

    def m_trapezium_wrong(d):                   # the sum over the pieces far from the integral
        L = only(d, 'line', lambda L: L['name'] == 'work along a parabola'); L['trapezium'] = L['trapezium'] + 1; d['line'] = [L]

    def m_flow_through_the_hole(d):             # a flow line drawn across the vortex's singularity
        f = only(d, 'flow', lambda L: L['name'] == 'vortex')
        f['points'] = [[0.5, 0.0], [-0.5, 0.0]]; f['last'] = [-0.5, 0.0]; d['flow'] = [f]

    def m_flow_against_the_field(d):            # a flow line that runs against the field
        f = only(d, 'flow', lambda L: L['name'] == 'rotation'); f['points'] = list(reversed(f['points'])); d['flow'] = [f]

    def m_flow_outside_the_box(d):              # a point outside the box it was given
        f = only(d, 'flow', lambda L: L['name'] == 'source'); f['points'] = f['points'] + [[9.0, 9.0]]; d['flow'] = [f]

    def m_flow_past_the_step_limit(d):          # more steps than the limit allowed
        f = only(d, 'flow', lambda L: L['name'] == 'constant, step limit'); f['steps'] = f['opts']['maxSteps'] + 5; d['flow'] = [f]

    def m_flow_past_the_length_limit(d):        # longer than the length limit allowed
        f = only(d, 'flow', lambda L: L['name'] == 'constant, length limit'); f['length'] = f['opts']['maxLength'] + 1; d['flow'] = [f]

    def m_flow_stopped_short_of_the_edge(d):    # 'it reached the edge' where it plainly did not
        f = only(d, 'flow', lambda L: L['name'] == 'source'); f['last'] = [0.0, 0.0]; f['points'] = [[0.3, 0.2], [0.0, 0.0]]; d['flow'] = [f]

    def m_flow_not_closed(d):                   # 'a closed orbit' that does not come back
        f = only(d, 'flow', lambda L: L['stop'] == 'closed'); f['last'] = [1.5, 1.5]; d['flow'] = [f]

    def m_flow_rest_where_the_field_is_not(d):  # 'a stationary point' where the field is not zero
        f = only(d, 'flow', lambda L: L['name'] == 'shear'); f['stop'] = 'rest'; f['points'] = f['points'][:1]; d['flow'] = [f]

    def m_space_curl_rotated(d):                # the three components of a space curl put in the wrong order
        f = only(d, 'fields', lambda f: f['name'] == 'twisting')
        f['curl'] = [f['curl'][1], f['curl'][2], f['curl'][0]]; d['fields'] = [f]

    def m_divergence_misses_a_term(d):          # one diagonal derivative left out of the divergence
        f = only(d, 'fields', lambda f: f['name'] == 'radial in space'); f['div'] = '2'; d['fields'] = [f]

    # --- work package 3D.2
    def m_potential_wrong(d):                   # a potential that is not one
        p = only(d, 'potential', lambda p: p['name'].startswith('gradient of xy')); p['phi'] = '((x)^(2))'; d['potential'] = [p]

    def m_potential_for_a_field_with_curl(d):   # a potential offered for a field that cannot have one
        p = only(d, 'potential', lambda p: p['name'].startswith('rotation'))
        p['phi'] = '((x)*(y))'; p['verified'] = True; d['potential'] = [p]

    def m_curl_free_claimed(d):                 # shear called curl-free
        p = only(d, 'potential', lambda p: p['name'].startswith('shear')); p['curlZero'] = {'kind': 'zero', 'proved': True}; d['potential'] = [p]

    def m_verify_accepts_a_wrong_potential(d):  # a learner's wrong potential accepted
        v = only(d, 'verify', lambda v: v['name'] == 'plainly wrong'); v['kind'] = 'verified'; d['verify'] = [v]

    def m_verify_rejects_a_right_one(d):        # and a right one rejected
        v = only(d, 'verify', lambda v: v['name'] == 'a constant may be added'); v['kind'] = 'wrong'; d['verify'] = [v]

    def m_antiderivative_off_by_a_factor(d):    # the power rule without dividing by the new exponent
        a = only(d, 'antiderivative', lambda a: a['src'] == 'x^2'); a['result'] = '((x)^(3))'; d['antiderivative'] = [a]

    def m_green_curl_for_div(d):                # the curl reported where the divergence belongs
        g = only(d, 'green', lambda g: g['name'].startswith('a source')); g['div'] = g['curl']; d['green'] = [g]

    def m_green_area_doubled(d):                # the area integral twice as big
        g = only(d, 'green', lambda g: g['name'] == 'rotation over the unit disc')
        g['curlArea'] = {**g['curlArea'], 'kind': 'approx', 'text': None, 'value': g['curlArea']['value'] * 2, 'error': 1e-12}; d['green'] = [g]

    def m_green_boundary_unsigned(d):           # the hole's boundary traced the same way as the outside
        g = only(d, 'green', lambda g: g['spec']['kind'] == 'annulus' and g['name'].startswith('the vortex'))
        inner = g['boundary'][1]
        g['boundary'] = [g['boundary'][0], {**inner, 'srcs': [inner['srcs'][0], inner['srcs'][1].replace('-', ''), '0']}]
        d['green'] = [g]

    def m_green_reversed_same_sign(d):          # reversing the boundary with the sign kept
        g = only(d, 'green', lambda g: g['name'] == 'rotation over the unit disc')
        g['reversedCirculation'] = dict(g['circulation']); d['green'] = [g]

    def m_green_hypotheses_ignored(d):          # the vortex in a disc reported as if the theorem applied
        g = only(d, 'green', lambda g: 'outside the hypotheses' in g['name']); g['trouble'] = 'none'; d['green'] = [g]

    def m_green_polynomial_refused(d):          # a polynomial field reported as breaking the hypotheses
        g = only(d, 'green', lambda g: g['name'] == 'rotation over the unit disc'); g['trouble'] = 'trouble'; d['green'] = [g]

    def m_green_ring_refused(d):
        g = only(d, 'green', lambda g: g['name'] == 'the vortex over a ring')
        g['trouble'] = 'trouble'
        d['green'] = [g]

    def m_green_exterior_pole_bad_area(d):
        g = only(d, 'green', lambda g: g['name'] == 'a singularity outside D')
        g['curlArea'] = dict(g['curlArea'], value=99)
        d['green'] = [g]

    def m_green_flux_for_circulation(d):        # the two boundary integrals swapped
        g = only(d, 'green', lambda g: g['name'] == 'a polynomial over a rectangle')
        g['circulation'], g['flux'] = g['flux'], g['circulation']; d['green'] = [g]

    def m_surface_cross_swapped(d):             # r_v x r_u reported as r_u x r_v
        s = only(d, 'surface', lambda s: s['name'] == 'the graph of z = u^2 - v^2')
        s['cross'] = [f'(-({c}))' for c in s['cross']]; d['surface'] = [s]

    def m_surface_stretch_unrooted(d):          # |r_u x r_v|^2 left where its square root belongs
        s = only(d, 'surface', lambda s: s['name'] == 'a cone')
        p = s['points'][0]; p['stretch'] = dict(p['stretchSquared']); s['points'] = [p]; d['surface'] = [s]

    def m_surface_scalar_signed(d):             # a scalar surface integral given an orientation
        s = only(d, 'surface', lambda s: s['name'] == 'a plane patch')
        s['scalars'] = [{**s['scalars'][1], 'orientation': 'as parameterized'}]; d['surface'] = [s]

    def m_surface_flux_reversed_same_sign(d):   # turning the surface the other way out with the sign kept
        s = only(d, 'surface', lambda s: s['name'] == 'unit sphere')
        f = dict(s['fluxes'][0]); f['reversed'] = dict(f['forward']); s['fluxes'] = [f]; s['scalars'] = []; d['surface'] = [s]

    def m_surface_area_of_the_rectangle(d):     # the parameters' own area reported as the surface's
        s = only(d, 'surface', lambda s: s['name'] == 'a torus with radii 2 and 1')
        s['area'] = {'kind': 'approx', 'value': 4 * 3.141592653589793 ** 2, 'text': None, 'error': 1e-9}
        s['scalars'], s['fluxes'] = [], []; d['surface'] = [s]

    def m_surface_singular_called_regular(d):   # the cone's tip, where r_u x r_v vanishes, called regular
        s = only(d, 'surface', lambda s: s['name'] == 'a cone')
        pts = [p for p in s['points'] if p['singular'] == 'singular']
        p = dict(pts[0]); p['singular'] = 'regular'; s['points'] = [p]; s['scalars'], s['fluxes'] = [], []; d['surface'] = [s]

    def m_surface_flux_without_area(d):         # F . n with the patch's area left out
        s = only(d, 'surface', lambda s: s['name'] == 'a paraboloid')
        f = dict(s['fluxes'][0])
        f['integrand'] = f'(({f["integrand"]})/({s["crossSquared"]})^(1/2))'
        s['fluxes'] = [f]; s['scalars'] = []; s['points'] = []; d['surface'] = [s]

    def m_stokes_curl_sign(d):                  # one component of the curl with the wrong sign
        s = only(d, 'stokes', lambda s: s['surface'] == 'graph' and s['F'] == ['z', 'x', 'y'] and not s['reversed'])
        s['curl'] = [s['curl'][0], f'(-({s["curl"][1]}))', s['curl'][2]]; d['stokes'] = [s]

    def m_stokes_boundary_clockwise(d):         # the boundary traced the other way, with the flux left as it was
        s = only(d, 'stokes', lambda s: s['surface'] == 'hemisphere' and s['F'] == ['-y', 'x', '0'] and not s['reversed'])
        s = copy.deepcopy(s)
        for e in s['edges']:
            if e['result'] and e['result']['value']:
                e['result'] = {**e['result'], 'value': -e['result']['value'], 'kind': 'approx', 'text': None, 'error': 1e-12}
        s['boundarySide'] = {**s['boundarySide'], 'value': -s['boundarySide']['value'], 'kind': 'approx', 'text': None, 'error': 1e-12}
        d['stokes'] = [s]

    def m_stokes_reversed_one_side(d):          # the surface turned over with only the flux changing sign
        a = only(d, 'stokes', lambda s: s['surface'] == 'disc' and s['F'] == ['-y', 'x', '0'] and not s['reversed'])
        b = only(d, 'stokes', lambda s: s['surface'] == 'disc' and s['F'] == ['-y', 'x', '0'] and s['reversed'])
        b = copy.deepcopy(b); b['boundarySide'] = dict(a['boundarySide']); d['stokes'] = [b]

    def m_stokes_seam_counted(d):               # a seam contributing instead of cancelling
        s = only(d, 'stokes', lambda s: s['surface'] == 'sphere' and any(e['seam'] for e in s['edges']))
        s = copy.deepcopy(s)
        e = next(e for e in s['edges'] if e['seam'])
        e['result'] = {'kind': 'approx', 'value': 1.5, 'text': None, 'error': 1e-12}
        d['stokes'] = [s]

    def m_stokes_point_is_a_curve(d):           # an edge that lands on a single point called a curve
        s = only(d, 'stokes', lambda s: any(e['still'] for e in s['edges']))
        s = copy.deepcopy(s)
        e = next(e for e in s['edges'] if e['still'])
        e['still'] = False; d['stokes'] = [s]

    def m_stokes_closed_called_open(d):         # a surface with no boundary reported as having one
        s = only(d, 'stokes', lambda s: s['closed'])
        s = copy.deepcopy(s); s['closed'] = False; d['stokes'] = [s]

    def m_divergence_face_inward(d):            # one face of the boundary left facing inward
        s = only(d, 'divergence', lambda s: s['solid'] == 'cylinder' and s['F'] == ['0', '0', 'z'])
        s = copy.deepcopy(s)
        p = next(p for p in s['pieces'] if p['result'] and abs(p['result']['value'] or 0) > 1e-6)
        p['reversed'] = not p['reversed']; d['divergence'] = [s]

    def m_divergence_wrong_solid(d):            # the volume side read off a solid of another size
        a = only(d, 'divergence', lambda s: s['solid'] == 'ball' and s['F'] == ['x', 'y', 'z'] and s['values']['R'] == 1)
        b = only(d, 'divergence', lambda s: s['solid'] == 'ball' and s['F'] == ['x', 'y', 'z'] and s['values']['R'] == 1.5)
        a = copy.deepcopy(a); a['volumeSide'] = dict(b['volumeSide']); d['divergence'] = [a]

    def m_divergence_double_counted(d):         # the boundary side twice as big
        s = only(d, 'divergence', lambda s: s['solid'] == 'box' and s['F'] == ['x', 'y', 'z'])
        s = copy.deepcopy(s)
        s['boundarySide'] = {**s['boundarySide'], 'kind': 'approx', 'text': None, 'value': s['boundarySide']['value'] * 2, 'error': 1e-12}
        d['divergence'] = [s]

    def m_divergence_div_for_curl(d):           # the z component of the curl reported as the divergence
        s = only(d, 'divergence', lambda s: s['F'] == ['-y', 'x', '0'] and s['solid'] == 'ball')
        s = copy.deepcopy(s); s['div'] = '2'; d['divergence'] = [s]

    def m_activity_boundary_depends_on_k(d):    # the flux of the curl made to depend on the cap
        cases = [c for c in d['activities']['boundary'] if c['in']['field'] != 'lift' and abs(c['in']['k']) > 0.1]
        c = copy.deepcopy(cases[0]); c['out']['fluxCurl'] = c['out']['fluxCurl'] * (1 + c['in']['k'])
        d['activities'] = {'fluid': [], 'paths': [], 'boundary': [c]}

    def m_activity_boundary_volume(d):          # the volume taken as the area of the disc
        cases = [c for c in d['activities']['boundary'] if abs(c['in']['k']) > 0.1]
        c = copy.deepcopy(cases[0]); c['out']['volume'] = 3.141592653589793
        d['activities'] = {'fluid': [], 'paths': [], 'boundary': [c]}

    def m_activity_flux_per_area(d):            # flux ÷ area reported as the curl
        a = d['activities']['fluid'][2]; a['out']['fluxPerArea'] = a['out']['curl']; d['activities'] = {'fluid': [a], 'paths': [], 'boundary': []}

    def m_activity_paths_radius(d):             # the vortex's work made to depend on the radius
        cases = [c for c in d['activities']['paths'] if c['in']['field'] == 'vortex']
        c = cases[0]; c['out']['work'] = c['out']['work'] * c['in']['r']; d['activities'] = {'fluid': [], 'paths': [c], 'boundary': []}

    def m_activity_loop_not_2pi(d):             # the loop round the hole reported as something else
        cases = [c for c in d['activities']['paths'] if c['in']['field'] == 'vortex']
        c = cases[0]; c['out']['loopShortLong'] = 3.0; d['activities'] = {'fluid': [], 'paths': [c], 'boundary': []}

    return [v for k, v in sorted(locals().items()) if k.startswith('m_')]


def main():
    data = json.load(open(sys.argv[1]))
    caught, missed = 0, []
    for m in mutations():
        d = copy.deepcopy(data)
        m(d)
        touched = [k for k in AREAS if d.get(k) != data.get(k)]
        for k in AREAS:
            if k not in touched:
                d[k] = []
        if d.get('activities') == data.get('activities'):
            d['activities'] = {'fluid': [], 'paths': [], 'boundary': []}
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
