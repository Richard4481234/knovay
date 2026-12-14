#!/bin/sh
# Builds dev/device-test/ into one self-contained HTML file (scripts and the 3D view's styles inlined; OGL and three.js
# included), so it can be opened on a device from a private claude.ai page or as a file. Developer only; the output is
# not committed. Usage: sh tools/perf/device-test-build.sh /path/to/device-test.html
set -e
out=${1:-/tmp/device-test.html}; root=$(cd "$(dirname "$0")/../.." && pwd); tmp=$(mktemp -d)
cd "$tmp" && npm init -y >/dev/null && npm install --silent --no-audit --no-fund esbuild@0.28.2
./node_modules/.bin/esbuild "$root/dev/device-test/libraries/device-test.js" --bundle --format=esm --minify --legal-comments=inline --outfile="$tmp/bundle.js"
python3 - "$root" "$tmp/bundle.js" "$out" <<'PY'
import sys, re
root, bundle, out = sys.argv[1:]
html = open(f'{root}/dev/device-test/libraries/index.html').read()
css = open(f'{root}/assets/kv/view3d/view3d.css').read()
js = open(bundle).read().replace('</script', '<\\/script')
html = html.replace('<link rel="stylesheet" href="../../../assets/kv/view3d/view3d.css">', f'<style>{css}</style>')
html = html.replace('<script type="module" src="device-test.js"></script>', f'<script type="module">{js}</script>')
open(out, 'w').write(html)
print(f'{out}: {len(html)//1024} KB')
PY
