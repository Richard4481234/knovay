"""Draws architecture.svg: the shared engine after Milestone 3A.0. Run from this folder: python3 architecture-diagram.py > architecture.svg"""
W, H = 1400, 900
FONT = "&quot;Source Sans 3&quot;, &quot;Segoe UI&quot;, Arial, sans-serif"
C = {'page': '#EAF6F1', 'calc': '#0E8A67', 'shared': '#E8EEF7', 'navy': '#12305A', 'new': '#FFF4D6', 'gold': '#B7791F', 'grey': '#F3F4F6', 'line': '#5B6473'}
boxes = []   # (x, y, w, h, title, lines, fill, stroke)
def box(x, y, w, h, title, lines, fill, stroke, new=False):
    boxes.append((x, y, w, h, title, lines, fill, stroke, new))
    return (x, y, w, h)
arrows = []
def arrow(a, b, label=''):
    arrows.append((a, b, label))

# row 1: pages
p1 = box(40, 70, 300, 120, 'Linearia (public)', ['13 explorers, hub, pathway', 'content/linear-algebra/', 'byte-identical to Knovay 2.2'], C['shared'], C['navy'])
p2 = box(370, 70, 300, 120, 'Calculo 3D reference lab', ['6 pages, development only', 'dev/calculo-3d/ (not deployed)', 'product: calculo'], C['page'], C['calc'], True)
p3 = box(700, 70, 300, 120, 'Guided lessons', ['/learn/, 12 lessons', 'shared activity framework'], C['shared'], C['navy'])
p4 = box(1030, 70, 330, 120, 'Developer tools', ['dev/view3d-bench/ (benchmarks)', 'dev/device-test/ (real devices)', 'never deployed'], C['grey'], C['line'], True)
# row 2: shared runtime
v = box(40, 280, 430, 230, 'view3d: the 3D view (assets/kv/view3d/)', ['camera, keyboard, mouse, touch, buttons', 'labels and draggable points (HTML/SVG)', 'picking (CPU ray test), descriptions', 'demand-driven drawing, hidden-tab pause', 'context loss: rebuild, or Canvas fallback', 'meshes built on the CPU (meshes.js)'], C['new'], C['gold'], True)
e = box(500, 280, 430, 230, 'Mathematics engine (assets/kv/calc/)', ['expr.js parseTree: syntax trees', 'sym.js: derivatives, domains, simplifier', 'evaluate.js + result.js: six kinds of result', 'sample.js: grids, contours, curves, fields', 'quad.js, curves.js: estimates and bounds', 'link.js: shared links (untrusted input)'], C['new'], C['gold'], True)
l = box(960, 280, 400, 230, 'Learning infrastructure (assets/kv/learn/)', ['progress.js: lessons + Linearia (unchanged)', 'labstore.js: one store per newer lab', 'download/load: one file, version 1', 'runtime.js, schema.js: activities', 'expr.js: safe expressions (shared)'], C['shared'], C['navy'])
# row 3: backends + vendor
b1 = box(40, 590, 135, 90, 'OGL', ['backend-ogl.js'], C['new'], C['gold'], True)
b2 = box(185, 590, 140, 90, 'three.js', ['backend-three.js'], C['new'], C['gold'], True)
b3 = box(335, 590, 145, 90, 'Canvas 2D', ['backend-canvas.js', '(fallback)'], C['new'], C['gold'], True)
vd = box(40, 720, 280, 90, 'Vendored libraries', ['OGL 1.0.11 (Unlicense), 13 KB gz', 'three.js 0.187.0 (MIT), 130 KB gz'], C['grey'], C['line'], True)
la = box(500, 590, 430, 90, 'Linearia engine (assets/kv/la/), reused', ['rational.js exact fractions; linalg.js, numeric.js'], C['shared'], C['navy'])
bu = box(960, 590, 400, 110, 'Build (tools/build.mjs)', ['content/*/lab.json: generic lab templates', 'public labs: site, registry, sitemap, menus', 'development labs: dev/ only'], C['shared'], C['navy'])
vf = box(500, 715, 430, 140, 'Independent verification (tools/verify/), checks the engine', ['calc3a0-export.mjs: the engine’s answers', 'calc3a0_check.py: SymPy, mpmath (pinned)', 'calc3a0_planted.py: 12 planted errors', 'kvcheck.py: shared check recorder; CI job'], C['new'], C['gold'], True)
te = box(960, 730, 400, 110, 'Tests', ['unit: engine, numerics, storage, camera', 'browser: 3D view, pages, axe', 'Linearia 2.2 hashes, vendor hashes'], C['grey'], C['line'], True)

def mid(b, side):
    x, y, w, h = b
    return {'top': (x + w / 2, y), 'bottom': (x + w / 2, y + h), 'left': (x, y + h / 2), 'right': (x + w, y + h / 2)}[side]
arrow(mid(p2, 'bottom'), mid(v, 'top')); arrow(mid(p2, 'bottom'), mid(e, 'top')); arrow(mid(p1, 'bottom'), mid(l, 'top'))
arrow(mid(p3, 'bottom'), mid(l, 'top')); arrow(mid(p4, 'bottom'), mid(v, 'top')); arrow(mid(p2, 'bottom'), mid(l, 'top'))
for bb in (b1, b2, b3): arrow(mid(v, 'bottom'), mid(bb, 'top'))
arrow(mid(b1, 'bottom'), (120, 720)); arrow(mid(b2, 'bottom'), (250, 720))
arrow(mid(e, 'bottom'), mid(la, 'top')); arrow(mid(e, 'left'), mid(v, 'right')); arrow(mid(l, 'left'), mid(e, 'right'))

out = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" role="img" aria-labelledby="t d" font-family="{FONT}">',
       '<title id="t">Knovay shared engine after Milestone 3A.0</title>',
       '<desc id="d">Pages at the top use three shared layers: the 3D view with three drawing backends, the mathematics engine, and the learning infrastructure. Below them are the vendored WebGL libraries, Linearia’s exact arithmetic, the build, the independent verification and the tests. New parts in Milestone 3A.0 are shaded gold.</desc>',
       f'<rect width="{W}" height="{H}" fill="#fff"/>',
       '<defs><marker id="a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#5B6473"/></marker></defs>',
       f'<text x="40" y="40" font-size="26" font-weight="700" fill="#12305A">Knovay’s shared engine after Milestone 3A.0</text>',
       f'<text x="1360" y="40" font-size="15" text-anchor="end" fill="#5B6473"><tspan fill="#B7791F" font-weight="700">■</tspan> new in 3A.0 · <tspan fill="#12305A" font-weight="700">■</tspan> existing, reused · an arrow means “uses”</text>']
for (a, b, label) in arrows:
    out.append(f'<path d="M{a[0]:.0f} {a[1]:.0f}L{b[0]:.0f} {b[1]:.0f}" stroke="{C["line"]}" stroke-width="1.6" fill="none" marker-end="url(#a)"/>')
for (x, y, w, h, title, lines, fill, stroke, new) in boxes:
    out.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="10" fill="{fill}" stroke="{stroke}" stroke-width="{2.5 if new else 1.5}"/>')
    out.append(f'<text x="{x + 14}" y="{y + 26}" font-size="17" font-weight="700" fill="#111827">{title}</text>')
    for i, ln in enumerate(lines):
        out.append(f'<text x="{x + 14}" y="{y + 50 + i * 22}" font-size="15" fill="#1f2937">{ln}</text>')
out.append('</svg>')
print('\n'.join(out))
