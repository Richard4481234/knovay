#!/bin/sh
# Builds the two WebGL prototypes. Not part of the site and not in package.json: the libraries are fetched into a
# temporary folder, pinned to the versions measured (three 0.187.0, ogl 1.0.11, esbuild 0.28.2).
set -e
here=$(cd "$(dirname "$0")" && pwd); tmp=$(mktemp -d)
cd "$tmp" && npm init -y >/dev/null && npm install --silent three@0.187.0 ogl@1.0.11 esbuild@0.28.2
cp "$here"/scene.js "$here"/webgl-src.js "$here"/ogl-src.js .
./node_modules/.bin/esbuild webgl-src.js --bundle --format=esm --minify --outfile="$here/webgl.bundle.js"
./node_modules/.bin/esbuild ogl-src.js --bundle --format=esm --minify --outfile="$here/ogl.bundle.js"
echo "built webgl.bundle.js and ogl.bundle.js; serve this folder (python3 -m http.server) and open svg.html, canvas.html, webgl.html or ogl.html"
