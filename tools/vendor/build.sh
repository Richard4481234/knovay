#!/bin/sh
# Rebuilds the vendored WebGL libraries in assets/kv/vendor/ from pinned npm versions. Not run by the site's build or
# CI: the bundles are committed, and tests/unit/vendor.test.mjs checks their hashes against assets/kv/vendor/README.md.
# Only the parts view3d uses are bundled (esbuild, ES module, minified). Needs npm and the npm registry.
set -e
OGL=1.0.11; THREE=0.187.0; ESBUILD=0.28.2
root=$(cd "$(dirname "$0")/../.." && pwd); tmp=$(mktemp -d)
cd "$tmp" && npm init -y >/dev/null && npm install --silent --no-audit --no-fund ogl@$OGL three@$THREE esbuild@$ESBUILD
printf "export { Renderer, Program, Geometry, Mesh, Transform, Camera } from 'ogl';\n" > ogl-entry.js
printf "export { WebGLRenderer, Scene, OrthographicCamera, BufferGeometry, BufferAttribute, Mesh, RawShaderMaterial, LineSegments, Group, DoubleSide, Matrix4 } from 'three';\n" > three-entry.js
mkdir -p "$root/assets/kv/vendor/ogl" "$root/assets/kv/vendor/three"
./node_modules/.bin/esbuild ogl-entry.js --bundle --format=esm --minify --legal-comments=inline --outfile="$root/assets/kv/vendor/ogl/ogl-$OGL.min.js"
./node_modules/.bin/esbuild three-entry.js --bundle --format=esm --minify --legal-comments=inline --outfile="$root/assets/kv/vendor/three/three-$THREE.min.js"
# OGL ships no licence file (package.json: "Unlicense"); assets/kv/vendor/ogl/LICENSE records that, with the text.
grep -q '"license": "Unlicense"' node_modules/ogl/package.json || { echo "OGL licence changed: check it"; exit 1; }
cp node_modules/three/LICENSE "$root/assets/kv/vendor/three/LICENSE"
cd "$root" && sha256sum assets/kv/vendor/*/*.min.js
