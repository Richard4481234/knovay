# Draws the Milestone 3 prerequisite and pathway diagram (pathway.svg) from inventory.json: one column per package,
# explorers in their proposed order, the existing Calculo and Linearia explorers they build on in the first column.
import json, html
d = json.load(open('inventory.json'))
BW, BH, GAP, COLW, TOP = 236, 44, 26, 286, 96
PKG_FILL = {'3A': '#E6F2EC', '3B': '#E3EEF8', '3C': '#F1EAF7', '3D': '#FBEFE3', '3E': '#F7E8E8'}
pos, boxes, edges = {}, [], []
def wrap(t, n=34):
    words, lines, cur = t.split(), [], ''
    for w in words:
        if len(cur) + len(w) + 1 > n and cur: lines.append(cur); cur = w
        else: cur = (cur + ' ' + w).strip()
    lines.append(cur); return lines
# column 0: external prerequisites, Calculo then Linearia
ext_used = [k for k in d['external'] if any(k in e['prereqs'] for e in d['explorers'])]
y = TOP + 26
groups = [('Calculo (existing)', 'calculo/', '#DDEFE7'), ('Linearia (existing)', 'linear-algebra/', '#ECF2DC')]
heads = []
for name, pre, fill in groups:
    heads.append((20, y - 22, name)); 
    for k in [k for k in ext_used if k.startswith(pre)]:
        pos[k] = (20, y); boxes.append((20, y, d['external'][k].rsplit(' (', 1)[0], fill, False, True)); y += BH + 10
    y += 30
colh = y
for i, p in enumerate(d['packages']):
    x = 20 + COLW * (i + 1); yy = TOP + 26
    for e in [e for e in d['explorers'] if e['pkg'] == p['id']]:
        pos[e['id']] = (x, yy); boxes.append((x, yy, e['title'], '#FFFFFF', e.get('flagship'), False)); yy += BH + GAP
    colh = max(colh, yy)
H = colh + 70; W = 20 + COLW * 6
acts = {}
for a in d['activities']:
    for ex in a['explorers'][:1]: acts.setdefault(ex, []).append(a['title'])
svg = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" font-family="&quot;Source Sans 3&quot;, &quot;DejaVu Sans&quot;, Arial, sans-serif" role="img" aria-labelledby="t d">',
       '<title id="t">Calculo 3D: proposed explorers, their order and prerequisites</title>',
       '<desc id="d">Five columns, one per development package from 3A to 3E, list the proposed explorers in their proposed order. Arrows go from each prerequisite to the explorer that needs it. The first column lists the existing Calculo and Linearia explorers that the new ones build on (dashed arrows). Flagships have a heavy border; explorers with a proposed guided activity carry its name.</desc>',
       '<defs><marker id="a" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" fill="#7D8A9B"/></marker>',
       '<marker id="b" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" fill="#B3BDC9"/></marker></defs>',
       f'<rect width="{W}" height="{H}" fill="#fff"/>',
       f'<text x="20" y="34" font-size="22" font-weight="700" fill="#12305A">Calculo 3D: proposed explorers and their prerequisites</text>',
       f'<text x="20" y="58" font-size="13" fill="#4A5566">A proposal, not implemented. Order within a column is the proposed pathway; arrows run from prerequisite to explorer.</text>']
# package column backgrounds
for i, p in enumerate(d['packages']):
    x = 20 + COLW * (i + 1) - 12
    svg.append(f'<rect x="{x}" y="{TOP - 16}" width="{BW + 24}" height="{colh - TOP + 26}" rx="10" fill="{PKG_FILL[p["id"]]}"/>')
    svg.append(f'<text x="{x + 12}" y="{TOP + 4}" font-size="14" font-weight="700" fill="#1D2B3A">{p["id"]}: {html.escape(p.get("short", p["name"]))}</text>')
for x, y, name in heads: svg.append(f'<text x="{x}" y="{y + 10}" font-size="14" font-weight="700" fill="#1D2B3A">{html.escape(name)}</text>')
# edges under boxes
for e in d['explorers']:
    tx, ty = pos[e['id']]
    for p in e['prereqs']:
        sx, sy = pos[p]; ext = p in d['external']
        col = '#B3BDC9' if ext else '#7D8A9B'; mk = 'b' if ext else 'a'; dash = ' stroke-dasharray="4 3"' if ext else ''
        if sx == tx:   # same column: a bracket on the left side
            x0 = sx; y0 = sy + BH / 2; y1 = ty + BH / 2; k = 14 + min(40, abs(y1 - y0) / 8)
            svg.append(f'<path d="M{x0} {y0} C{x0 - k} {y0} {x0 - k} {y1} {x0 - 1} {y1}" fill="none" stroke="{col}" stroke-width="1.2"{dash} marker-end="url(#{mk})"/>')
        else:
            x0 = sx + BW; y0 = sy + BH / 2; x1 = tx - 1; y1 = ty + BH / 2; m = (x0 + x1) / 2
            if tx < sx:   # backwards (should not happen): draw it plainly
                m = x0 + 40
            svg.append(f'<path d="M{x0} {y0} C{m} {y0} {m} {y1} {x1} {y1}" fill="none" stroke="{col}" stroke-width="{1.0 if ext else 1.2}"{dash} marker-end="url(#{mk})" opacity="{0.75 if ext else 0.9}"/>')
for x, y, title, fill, flag, ext in boxes:
    lines = wrap(title); stroke = '#12305A' if flag else ('#9AA9B9' if ext else '#7D8A9B'); sw = 2.4 if flag else 1
    svg.append(f'<rect x="{x}" y="{y}" width="{BW}" height="{BH}" rx="8" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"/>')
    ty = y + BH / 2 - (len(lines) - 1) * 8 + 4
    for j, l in enumerate(lines): svg.append(f'<text x="{x + 10}" y="{ty + j * 16}" font-size="13" font-weight="{700 if flag else 400}" fill="#1D2B3A">{html.escape(l)}</text>')
    if flag: svg.append(f'<text x="{x + BW - 10}" y="{y + 14}" font-size="10" text-anchor="end" font-weight="700" fill="#12305A">FLAGSHIP</text>')
for e in d['explorers']:
    if e['id'] in acts:
        x, y = pos[e['id']]
        svg.append(f'<text x="{x + 10}" y="{y + BH + 12}" font-size="11" font-style="italic" fill="#5A4A10">Activity: {html.escape(", ".join(acts[e["id"]]))}</text>')
svg.append(f'<text x="20" y="{H - 20}" font-size="12" fill="#4A5566">Solid arrows: within Calculo 3D. Dashed arrows: from existing Calculo and Linearia explorers. Generated from docs/m3/inventory.json by docs/m3/pathway-diagram.py.</text>')
svg.append('</svg>')
print('\n'.join(svg))
