"""Planted errors for the Calculo 3D explorers' check (Milestone 3A): each mutation copies the engine's exported
answers, changes one thing the way a bug would, and runs the checker on that area. Every mutation must be caught; one
that passes means the checker is not checking what it claims, and this script fails.

The mutations include every planted error the 3A specification lists (docs/m3/08-math-specs-3a.md §8.9): a distance
off by one in the radicand, a trace type swapped, a contour vertex moved by 10⁻⁶, a length off by a relative 10⁻⁸,
κ off by a relative 10⁻⁹, a frame vector not normalised, φ measured from the xy-plane; and more.

Usage: python -I tools/verify/calc3a_planted.py /tmp/calc3a.json
"""
import copy
import json
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
import calc3a_check as K  # noqa: E402


def only(d, key, pred):
    for i, v in enumerate(d[key]):
        if pred(v):
            return v
    raise LookupError(f'no case to plant into in {key}')


def mutations():
    def m_radicand(d):                        # |PQ| = √14 written as √15
        v = only(d, 'distances', lambda c: 'f' in c['root'] and c['root']['f'] == '14'); v['root']['f'] = '15'; d['distances'] = [v]
    def m_octant(d):
        v = only(d, 'distances', lambda c: c['octP']['kind'] == 'octant' and c['octP']['n'] == 7); v['octP']['n'] = 3; d['distances'] = [v]
    def m_sphere_centre(d):                   # the centre's sign flipped, as if −D/2 were written D/2
        v = d['spheres'][0]; v['centre'][0] = str(-K.fr(v['centre'][0])) if v['centre'][0] != '0' else '1'; d['spheres'] = [v]
    def m_trace_type(d):
        v = only(d, 'quadrics', lambda q: q['trace']['type'] == 'ellipse'); v['trace']['type'] = 'hyperbola'; d['quadrics'] = [v]
    def m_quadric_kind(d):
        v = only(d, 'quadrics', lambda q: q['type'] == 'hyperboloid-1'); v['type'] = 'hyperboloid-2'; d['quadrics'] = [v]
    def m_semi_axis(d):
        v = only(d, 'quadrics', lambda q: q['trace']['type'] == 'circle' and q['trace']['semi'] and 'coef' in q['trace']['semi'][0])
        v['trace']['semi'][0]['coef'] = str(K.fr(v['trace']['semi'][0]['coef']) * 2); d['quadrics'] = [v]
    def m_param_point(d):                     # a parametrized point off the surface
        v = only(d, 'quadrics', lambda q: q['type'] == 'ellipsoid' and q['params']); v['params'][0] = [c * 1.001 for c in v['params'][0]]; d['quadrics'] = [v]
    def m_domain_vertex(d):                   # a drawn vertex of ln(x − y) moved to where x < y
        v = only(d, 'surfaces', lambda s: s['src'] == 'ln(x - y)'); p = v['verts'][0]; v['verts'] = [[p[1] - 0.5, p[0] + 0.5, 0.0]]; d['surfaces'] = [v]
    def m_contour_vertex(d):                  # a contour vertex moved by 10⁻⁶
        v = d['contours'][0]; v['segs'] = [[[p[0] + 1e-6, p[1]] for p in v['segs'][1][:3]]]; v['levels'] = [v['levels'][1]]; d['contours'] = [v]
    def m_level_vertex(d):
        v = d['levelSurfaces'][0]; v['verts'] = [[c * 1.0001 for c in v['verts'][0]]]; d['levelSurfaces'] = [v]
    def m_pole_surface(d):                    # a false sheet at the pole of 1/x
        v = only(d, 'levelSurfaces', lambda s: s['src'] == '1/x'); v['verts'] = v['verts'][:2] + [[0.01, 0.5, 0.5]]; d['levelSurfaces'] = [v]
    def m_saddle(d):
        v = only(d, 'critical', lambda c: c['src'].startswith('2*exp')); [q.update(value=q['value'] * 1.0001) for q in v['points'] if q['kind'] == 'saddle']; d['critical'] = [v]
    def m_length(d):                          # a length off by a relative 10⁻⁸
        v = d['curves'][0]; v['length']['value'] *= 1 + 1e-8; d['curves'] = [v]
    def m_kappa(d):                           # κ = 16/17 off by a relative 10⁻⁹
        v = d['curves'][0]; v['values'][0]['curvature']['text'] = '(16/17)*(1 + 1/1000000000)'; d['curves'] = [v]
    def m_kappa_float(d):                     # a frame's a_N, hence κ = a_N/|v|², off by a relative 10⁻⁹
        v = d['curves'][0]; v['frames'] = v['frames'][:1]; v['frames'][0]['aN'] *= 1 + 1e-9; d['curves'] = [v]
    def m_frame_norm(d):                      # a frame vector not normalised
        v = d['curves'][0]; v['frames'] = v['frames'][:1]; v['frames'][0]['T'] = [c * 1.001 for c in v['frames'][0]['T']]; d['curves'] = [v]
    def m_left_handed(d):                     # B = N × T instead of T × N
        v = d['curves'][0]; v['frames'] = v['frames'][:1]; v['frames'][0]['B'] = [-c for c in v['frames'][0]['B']]; d['curves'] = [v]
    def m_torsion_undefined(d):               # a torsion where r′ × r″ = 0 (a straight line)
        v = only(d, 'curves', lambda c: c['r'] == ['t', '1 + 2*t', '3 - t']); v['values'][0]['torsion'] = {'kind': 'exact', 'text': '0', 'value': 0}; d['curves'] = [v]
    def m_derivative(d):
        v = d['curves'][0]; v['d1'][0] = '(sin(t))'; d['curves'] = [v]
    def m_reparam(d):
        v = d['curves'][0]; v['reparam']['double'] *= 0.5; d['curves'] = [v]
    def m_phi_from_plane(d):                  # φ measured from the xy-plane: π/2 − φ
        v = d['coords'][2]; v['phi']['text'] = f"(pi/2 - ({v['phi']['text']}))"; d['coords'] = [v]   # (−1, √3, 0): φ = π/2 becomes 0
    def m_theta(d):
        v = d['coords'][0]; v['theta']['text'] = f"({v['theta']['text']} + pi/12)"; d['coords'] = [v]
    def m_theta_zero_on_axis(d):              # θ printed as 0 on the z-axis instead of undefined
        v = d['coords'][1]; v['theta'] = {'text': '0', 'value': 0, 'special': True}; d['coords'] = [v]
    def m_refusal(d):
        v = d['refused'][0]; v['error'] = None; d['refused'] = [v]
    def m_round_trip(d):
        v = d['roundTrips'][0]; v['theta'] = (v['theta'] or 0) + 1e-9; d['roundTrips'] = [v]
    def m_mountain(d):
        v = d['mountain'][0]; v['saddle'] *= 1.001; d['mountain'] = [v]
    def m_helix(d):                           # κ = a/(a² − b²) instead of a/(a² + b²)
        v = only(d, 'helix', lambda h: h['b'] != 0); v['kappa'] = v['a'] / (v['a'] ** 2 - v['b'] ** 2); d['helix'] = [v]
    return [m_radicand, m_octant, m_sphere_centre, m_trace_type, m_quadric_kind, m_semi_axis, m_param_point, m_domain_vertex, m_contour_vertex,
            m_level_vertex, m_pole_surface, m_saddle, m_length, m_kappa, m_kappa_float, m_frame_norm, m_left_handed, m_torsion_undefined,
            m_derivative, m_reparam, m_phi_from_plane, m_theta, m_theta_zero_on_axis, m_refusal, m_round_trip, m_mountain, m_helix]


AREAS = ['distances', 'spheres', 'quadrics', 'surfaces', 'levelSurfaces', 'critical', 'contours', 'curves', 'coords', 'fromCyl', 'fromSph', 'refused', 'roundTrips', 'mountain', 'helix']


def main():
    data = json.load(open(sys.argv[1]))
    caught, missed = 0, []
    for m in mutations():
        d = copy.deepcopy(data)
        m(d)
        # only the planted area keeps its cases, so the run is quick and any failure is the planted one
        touched = [k for k in AREAS if d[k] != data[k]]
        for k in AREAS:
            if k not in touched:
                d[k] = []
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
