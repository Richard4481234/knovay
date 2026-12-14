// The two shader programs every WebGL backend uses (GLSL ES 1.00, so they run on WebGL 1 and 2). Keeping them here
// means OGL and three.js draw with identical lighting and colour; only the libraries' own work differs.
export const MESH_VERT = `attribute vec3 position; attribute vec3 normal; attribute vec3 color;
uniform mat4 uMVP; uniform mat3 uRot; varying vec3 vN; varying vec3 vC;
void main() { vN = uRot * normal; vC = color; gl_Position = uMVP * vec4(position, 1.0); }`;
// Two-sided diffuse light from the upper left, the same formula as the Canvas 2D fallback (backend-canvas.js). 3B.1: a
// softer, brighter matte light (more ambient, less contrast), darkened a little where the surface turns away from the
// viewer (its outline), so surfaces read like a printed figure, not plastic.
export const MESH_FRAG = `precision mediump float; varying vec3 vN; varying vec3 vC; uniform float uAlpha;
void main() { vec3 n = normalize(vN); float r = 1.0 - abs(n.z); float l = (0.62 + 0.38 * abs(dot(n, vec3(0.3487, 0.5480, 0.7603)))) * (1.0 - 0.22 * r * r); gl_FragColor = vec4(vC * l, uAlpha); }`;
export const LINE_VERT = `attribute vec3 position; attribute vec3 color; uniform mat4 uMVP; varying vec3 vC;
void main() { vC = color; gl_Position = uMVP * vec4(position, 1.0); }`;
export const LINE_FRAG = `precision mediump float; varying vec3 vC; void main() { gl_FragColor = vec4(vC, 1.0); }`;
export const LIGHT = [0.3487, 0.5480, 0.7603];   // normalised (0.35, 0.55, 0.763): keep this and shade() in step with MESH_FRAG
export const shade = (rgb, nView) => { const r = 1 - Math.abs(nView[2]), l = (0.62 + 0.38 * Math.abs(nView[0] * LIGHT[0] + nView[1] * LIGHT[1] + nView[2] * LIGHT[2])) * (1 - 0.22 * r * r); return [rgb[0] * l, rgb[1] * l, rgb[2] * l]; };
export function rendererName(gl) {
  try { const d = gl.getExtension('WEBGL_debug_renderer_info'); return d ? String(gl.getParameter(d.UNMASKED_RENDERER_WEBGL)) : String(gl.getParameter(gl.RENDERER)); } catch (e) { return 'unknown'; }
}
