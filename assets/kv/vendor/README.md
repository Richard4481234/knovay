# Vendored libraries (Milestone 3A.0)

Third-party code served from knovay.com itself (no CDN), loaded only by the 3D view's drawing backends
(`assets/kv/view3d/backend-ogl.js`, `backend-three.js`). Rebuilt only by `tools/vendor/build.sh` from pinned
npm versions; `tests/content/labs-3a0.test.mjs` checks these hashes.

| File | SHA-256 | Library and licence |
|---|---|---|
| ogl/ogl-1.0.11.min.js | `62b246937f41ec0318b992e296e365bcfa0e5d573de280048968089e68afa6a3` | OGL 1.0.11, Unlicense (see ogl/LICENSE); only Renderer, Program, Geometry, Mesh, Transform and Camera |
| three/three-0.187.0.min.js | `f503a78ac39c32f46603bf08654ee489c59fbc4d278549acce57d9a27cdc4f28` | three.js 0.187.0, MIT (see three/LICENSE); only what backend-three.js imports |

These licences apply to these files only; they do not change the licensing of the rest of the repository.
