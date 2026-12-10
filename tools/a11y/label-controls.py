#!/usr/bin/env python3
"""Give every unlabeled slider, number box and select in the Knovay labs an accessible name with units.

Static and minimal: for each control that has no accessible name, it works out the visible label the
author already wrote next to the control (and the unit shown beside its value), then inserts
aria-label="..." (and data-unit="..." on sliders, used by the lab's shared script to announce values
with units) into that one tag. Nothing else in the file is reformatted. Idempotent.

Usage: python3 tools/a11y/label-controls.py ../physica ../calculo [--dry-run] [--report out.json]
"""
import json, os, re, sys
from bs4 import BeautifulSoup, NavigableString

UNITS = {
    '×v_c': 'times the circular-orbit speed', '/s': 'per second', 'g/m': 'grams per meter', 'mN/m': 'millinewtons per meter',
    'm': 'meters', 'cm': 'centimeters', 'mm': 'millimeters', 'km': 'kilometers', 'nm': 'nanometers', 'μm': 'micrometers', 'µm': 'micrometers',
    'm/s': 'meters per second', 'm/s²': 'meters per second squared', 'm/s2': 'meters per second squared', 'km/s': 'kilometers per second',
    'kg': 'kilograms', 'g': 'grams', 's': 'seconds', 'ms': 'milliseconds', 'min': 'minutes', 'h': 'hours', 'yr': 'years', 'years': 'years',
    '°': 'degrees', 'deg': 'degrees', 'rad': 'radians', 'rad/s': 'radians per second', '°C': 'degrees Celsius', 'K': 'kelvin',
    'N': 'newtons', 'N/m': 'newtons per meter', 'N·m': 'newton meters', 'J': 'joules', 'kJ': 'kilojoules', 'W': 'watts', 'Hz': 'hertz', 'kHz': 'kilohertz',
    'V': 'volts', 'A': 'amperes', 'mA': 'milliamperes', 'Ω': 'ohms', 'kΩ': 'kilohms', 'F': 'farads', 'μF': 'microfarads', 'µF': 'microfarads', 'mF': 'millifarads',
    'H': 'henries', 'mH': 'millihenries', 'T': 'teslas', 'mT': 'milliteslas', 'C': 'coulombs', 'μC': 'microcoulombs', 'µC': 'microcoulombs', 'nC': 'nanocoulombs',
    'eV': 'electron volts', 'Pa': 'pascals', 'kPa': 'kilopascals', 'atm': 'atmospheres', 'L': 'liters', 'mol': 'moles',
    'kg/m³': 'kilograms per cubic meter', 'g/cm³': 'grams per cubic centimeter', 'Pa·s': 'pascal seconds', 'mPa·s': 'millipascal seconds',
    '%': 'percent', '×': 'times', 'x': 'times', 'c': 'times the speed of light', 'M☉': 'solar masses', 'AU': 'astronomical units', 'ly': 'light years',
    'r_s': 'Schwarzschild radii', 'cm²': 'square centimeters', 'm²': 'square meters', 'e': 'elementary charges', '× v': 'times the wave speed',
    'mₑ': 'electron masses', 'N·s/m': 'newton seconds per meter',
    'mm/s': 'millimeters per second', 'cm/s': 'centimeters per second', 'kg·m/s': 'kilogram meters per second', 'W/m·K': 'watts per meter kelvin',
}
COUNTS = {'slits', 'turns', 'atoms', 'particles', 'balls', 'molecules', 'terms', 'steps'}
NUM = re.compile(r'^[\s−+\-−]*[\d.,]+(e[+\-]?\d+)?\s*')

def text(node, skip_classes=('val', 'valm', 'hint')):
    out = []
    for c in node.children:
        if isinstance(c, NavigableString): out.append(str(c))
        elif c.name in ('input', 'select', 'button', 'svg', 'script', 'style'): continue
        elif set(c.get('class') or []) & set(skip_classes): continue
        else: out.append(text(c, skip_classes))
    return ' '.join(''.join(out).split())

def unit_of(val_node):
    """Unit text shown beside the value: '6.0 kg' -> 'kg'; <em>m/s</em> -> 'm/s'."""
    if val_node is None: return ''
    em = val_node.find('em')
    raw = em.get_text(' ', strip=True) if em else val_node.get_text(' ', strip=True)
    raw = ' '.join(raw.split())
    raw = NUM.sub('', raw).strip()
    if re.fullmatch(r'[\d.,\s−+\-−]*', raw): return ''
    if raw.startswith(('—', '–', '(')) or raw in COUNTS: return ''   # a live description or a plain count, not a unit
    return raw if len(raw) <= 12 else ''

def spoken(u):
    return UNITS.get(u, u)

def has_name(soup, el):
    if el.get('aria-label') or el.get('aria-labelledby') or el.get('title'): return True
    i = el.get('id')
    if i and soup.find('label', attrs={'for': i}): return True
    return el.find_parent('label') is not None

def describe(soup, el):
    """Return (name, unit) from the visible text the author placed around the control."""
    for anc in el.parents:
        if anc is None or anc.name in ('body', 'aside', 'form', 'section'): break
        cls = set(anc.get('class') or [])
        if cls & {'ctrl', 'ctl', 'ctrlrow', 'control', 'field', 'slider'} or anc.name == 'div' and anc.find(['label', 'span'], class_=['name']) is not None:
            lab = anc.find('label') or anc.find(class_='name') or anc.find(class_='lbl')
            if lab is not None and lab is not el:
                name = text(lab)
                val = lab.find(class_='val') or anc.find(class_='val') or anc.find(class_='valm')
                return name, unit_of(val)
    prev = el.find_previous(['label'])
    if prev is not None and el in prev.find_all_next(limit=4):
        return text(prev), ''
    return None, ''

def tag_span(html, el):
    """Find the exact source text of an <input>/<select> tag by id (ids are unique per page)."""
    i = el.get('id')
    if not i: return None
    m = re.compile(r'<%s\b[^>]*\bid="%s"[^>]*>' % (el.name, re.escape(i))).search(html)
    return m.span() if m else None

def process(path, dry):
    html = open(path, encoding='utf-8').read()
    soup = BeautifulSoup(html, 'lxml')
    edits, report = [], []
    for el in soup.find_all(['input', 'select', 'textarea']):
        t = (el.get('type') or '').lower()
        if t in ('hidden', 'submit', 'button', 'reset', 'image'): continue
        if has_name(soup, el): continue
        name, unit = describe(soup, el)
        if t == 'file':
            name, unit = (name or 'Choose a file'), ''
        if not name:
            report.append({'file': os.path.basename(path), 'id': el.get('id'), 'type': t or el.name, 'status': 'no visible label found'}); continue
        name = name.rstrip(':').strip()
        sp = spoken(unit) if unit else ''
        if t == 'number':
            label = f'{name}, exact value' + (f' in {sp}' if sp else '')
        else:
            label = name + (f', {sp}' if sp else '')
        span = tag_span(html, el)
        if not span:
            report.append({'file': os.path.basename(path), 'id': el.get('id'), 'type': t or el.name, 'status': 'tag without id; not edited', 'label': label}); continue
        attrs = f' aria-label="{label.replace(chr(34), "&quot;")}"'
        if t == 'range' and sp: attrs += f' data-unit="{sp}"'
        edits.append((span, attrs))
        report.append({'file': os.path.basename(path), 'id': el.get('id'), 'type': t or el.name, 'status': 'labelled', 'label': label})
    for (a, b), attrs in sorted(edits, key=lambda e: -e[0][0]):
        tag = html[a:b]
        close = len(tag) - (2 if tag.endswith('/>') else 1)
        html = html[:a] + tag[:close] + attrs + tag[close:] + html[b:]
    if edits and not dry: open(path, 'w', encoding='utf-8').write(html)
    return report

def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    dry = '--dry-run' in sys.argv
    out = sys.argv[sys.argv.index('--report') + 1] if '--report' in sys.argv else None
    if out in args: args.remove(out)
    rep = []
    for d in args:
        for f in sorted(os.listdir(d)):
            if f.endswith('.html'): rep += process(os.path.join(d, f), dry)
    done = sum(1 for r in rep if r['status'] == 'labelled')
    print(f"{'would label' if dry else 'labelled'} {done} controls; {len(rep) - done} need attention")
    for r in rep:
        if r['status'] != 'labelled': print('  ', r)
    if out: json.dump(rep, open(out, 'w'), indent=1, ensure_ascii=False)

if __name__ == '__main__':
    main()
