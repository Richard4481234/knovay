#!/usr/bin/env python3
"""Raise low-contrast *text* colours in lab pages to WCAG 2.2 AA (4.5:1) in light mode.

Only the CSS `color` property is changed (never fill, stroke, background or border colours), so diagrams
keep their exact palette. Semantic text colours (a green "✓ equilateral", a red warning) keep their hue and
are only darkened; the matching dark-mode rules in each site's theme layer map them back to the original
brighter shade, so dark mode is unchanged.

Usage:  text-contrast.py REPO_DIR [--dry-run] [--report out.json]
Idempotent: a second run changes nothing.
"""
import json, re, sys, pathlib

# old text colour -> accessible replacement (contrast on #ffffff / on #f4f4f5 button grey)
MAP = {
    '#888888': '#66666c', '#888': '#66666c',      # 3.54 -> 5.75 / 5.19
    '#777777': '#66666c', '#777': '#66666c',      # 4.48 -> 5.75
    '#999999': '#66666c', '#999': '#66666c',      # 2.85 -> 5.75
    '#9a9aa2': '#66666c', '#8a8a8f': '#66666c',
    '#9aa0a6': '#5f6368', '#8a8f98': '#5f6368', '#7e828c': '#5f6368',   # -> 5.5 on #f4f4f5
    '#1d9e75': '#13795b',                        # green 3.39 -> 5.37 (same hue)
    '#e24b4a': '#c8302f',                        # red 3.93 -> 5.36
    '#c98a1e': '#8a5c0a',                        # amber 2.94 -> 5.6
}
# Selectors whose rules are dark-theme overrides must never be touched.
DARK = re.compile(r'data-theme\s*=\s*["\']?dark|prefers-color-scheme:\s*dark', re.I)
PROP = re.compile(r'(?<![-\w])(color\s*:\s*)(#[0-9a-fA-F]{6}|#[0-9a-fA-F]{3})(?![0-9a-fA-F])')


def fix_css_text(text, hits, where):
    """Replace colour values in a run of CSS/inline style text, skipping dark-theme rules."""
    out, pos = [], 0
    # Split into rules so a rule whose selector mentions the dark theme can be left alone.
    for m in re.finditer(r'([^{}]*)\{([^{}]*)\}', text):
        out.append(text[pos:m.start()])
        sel, body = m.group(1), m.group(2)
        if not DARK.search(sel):
            body = sub_props(body, hits, where)
        out.append(sel + '{' + body + '}')
        pos = m.end()
    tail = text[pos:]
    if pos == 0:                      # inline style attribute or JS string: no braces
        tail = sub_props(tail, hits, where)
    out.append(tail)
    return ''.join(out)


def sub_props(body, hits, where):
    def rep(m):
        old = m.group(2).lower()
        new = MAP.get(old)
        if not new:
            return m.group(0)
        hits.append({'where': where, 'old': old, 'new': new})
        return 'color:' + new            # normalised so attribute selectors like [style*="color:#13795b"] match
    return PROP.sub(rep, body)


def fix_html(src, name, hits):
    # <style> blocks
    def style_block(m):
        return m.group(1) + fix_css_text(m.group(2), hits, name + ' <style>') + m.group(3)
    src = re.sub(r'(<style[^>]*>)(.*?)(</style>)', style_block, src, flags=re.S | re.I)
    # inline style="..." attributes, in markup and in JS-built markup strings
    def inline(m):
        return m.group(1) + sub_props(m.group(2), hits, name + ' style=') + m.group(3)
    src = re.sub(r'(style\s*=\s*\\?")([^"]*?)(\\?")', inline, src)
    src = re.sub(r"(style\s*=\s*\\?')([^']*?)(\\?')", inline, src)
    # JS style assignments:  el.style.color = '#888'
    def js(m):
        old = m.group(2).lower(); new = MAP.get(old)
        if not new:
            return m.group(0)
        hits.append({'where': name + ' .style.color', 'old': old, 'new': new})
        return m.group(1) + new + m.group(3)
    src = re.sub(r"(\.style\.color\s*=\s*['\"])(#[0-9a-fA-F]{3,6})(['\"])", js, src)
    return src


def main(argv):
    if not argv or argv[0].startswith('-'):
        print(__doc__); return 2
    repo = pathlib.Path(argv[0]); dry = '--dry-run' in argv
    report = argv[argv.index('--report') + 1] if '--report' in argv else None
    all_hits, changed = [], 0
    for f in sorted(repo.glob('*.html')):
        src = f.read_text(encoding='utf-8'); hits = []
        out = fix_html(src, f.name, hits)
        if out != src:
            changed += 1; all_hits += hits
            if not dry:
                f.write_text(out, encoding='utf-8')
    print(f'{"would change" if dry else "changed"} {len(all_hits)} text colours in {changed} files')
    by = {}
    for h in all_hits:
        by[h['old'] + ' -> ' + h['new']] = by.get(h['old'] + ' -> ' + h['new'], 0) + 1
    for k, v in sorted(by.items(), key=lambda x: -x[1]):
        print(f'  {v:4d}  {k}')
    if report:
        pathlib.Path(report).write_text(json.dumps({'changed_files': changed, 'replacements': all_hits}, indent=1))
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
