// Ring gallery renderer: plain WebGL, no dependencies.
import { PHOTOGRAPHER } from './works.js';

const TAU = Math.PI * 2;
export const ROOM = {
  outerR: 18, innerR: 12.2, wallH: 6.2,
  frameW: 1.36, frameH: 1.813, frameY: 1.95,
  outerCount: 36, innerCount: 24,
  outerFrameR: 17.98, innerFrameR: 12.22,
  fogNear: 10, fogFar: 46,
};
const FOG = [0xfb / 255, 0xf5 / 255, 0xed / 255];
const STEP = TAU / 36;

/* ---------- small math ---------- */
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
function perspective(fovy, aspect, near, far) {
  const f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
  return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
}
function lookAt(eye, target, up) {
  const z = norm(sub(eye, target)), x = norm(cross(up, z)), y = cross(z, x);
  return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]);
}
function mul(a, b) {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s;
  }
  return o;
}
function invert(m) {
  const inv = new Float32Array(16);
  inv[0] = m[5] * m[10] * m[15] - m[5] * m[11] * m[14] - m[9] * m[6] * m[15] + m[9] * m[7] * m[14] + m[13] * m[6] * m[11] - m[13] * m[7] * m[10];
  inv[4] = -m[4] * m[10] * m[15] + m[4] * m[11] * m[14] + m[8] * m[6] * m[15] - m[8] * m[7] * m[14] - m[12] * m[6] * m[11] + m[12] * m[7] * m[10];
  inv[8] = m[4] * m[9] * m[15] - m[4] * m[11] * m[13] - m[8] * m[5] * m[15] + m[8] * m[7] * m[13] + m[12] * m[5] * m[11] - m[12] * m[7] * m[9];
  inv[12] = -m[4] * m[9] * m[14] + m[4] * m[10] * m[13] + m[8] * m[5] * m[14] - m[8] * m[6] * m[13] - m[12] * m[5] * m[10] + m[12] * m[6] * m[9];
  inv[1] = -m[1] * m[10] * m[15] + m[1] * m[11] * m[14] + m[9] * m[2] * m[15] - m[9] * m[3] * m[14] - m[13] * m[2] * m[11] + m[13] * m[3] * m[10];
  inv[5] = m[0] * m[10] * m[15] - m[0] * m[11] * m[14] - m[8] * m[2] * m[15] + m[8] * m[3] * m[14] + m[12] * m[2] * m[11] - m[12] * m[3] * m[10];
  inv[9] = -m[0] * m[9] * m[15] + m[0] * m[11] * m[13] + m[8] * m[1] * m[15] - m[8] * m[3] * m[13] - m[12] * m[1] * m[11] + m[12] * m[3] * m[9];
  inv[13] = m[0] * m[9] * m[14] - m[0] * m[10] * m[13] - m[8] * m[1] * m[14] + m[8] * m[2] * m[13] + m[12] * m[1] * m[10] - m[12] * m[2] * m[9];
  inv[2] = m[1] * m[6] * m[15] - m[1] * m[7] * m[14] - m[5] * m[2] * m[15] + m[5] * m[3] * m[14] + m[13] * m[2] * m[7] - m[13] * m[3] * m[6];
  inv[6] = -m[0] * m[6] * m[15] + m[0] * m[7] * m[14] + m[4] * m[2] * m[15] - m[4] * m[3] * m[14] - m[12] * m[2] * m[7] + m[12] * m[3] * m[6];
  inv[10] = m[0] * m[5] * m[15] - m[0] * m[7] * m[13] - m[4] * m[1] * m[15] + m[4] * m[3] * m[13] + m[12] * m[1] * m[7] - m[12] * m[3] * m[5];
  inv[14] = -m[0] * m[5] * m[14] + m[0] * m[6] * m[13] + m[4] * m[1] * m[14] - m[4] * m[2] * m[13] - m[12] * m[1] * m[6] + m[12] * m[2] * m[5];
  inv[3] = -m[1] * m[6] * m[11] + m[1] * m[7] * m[10] + m[5] * m[2] * m[11] - m[5] * m[3] * m[10] - m[9] * m[2] * m[7] + m[9] * m[3] * m[6];
  inv[7] = m[0] * m[6] * m[11] - m[0] * m[7] * m[10] - m[4] * m[2] * m[11] + m[4] * m[3] * m[10] + m[8] * m[2] * m[7] - m[8] * m[3] * m[6];
  inv[11] = -m[0] * m[5] * m[11] + m[0] * m[7] * m[9] + m[4] * m[1] * m[11] - m[4] * m[3] * m[9] - m[8] * m[1] * m[7] + m[8] * m[3] * m[5];
  inv[15] = m[0] * m[5] * m[10] - m[0] * m[6] * m[9] - m[4] * m[1] * m[10] + m[4] * m[2] * m[9] + m[8] * m[1] * m[6] - m[8] * m[2] * m[5];
  let det = m[0] * inv[0] + m[1] * inv[4] + m[2] * inv[8] + m[3] * inv[12];
  det = 1 / det; for (let i = 0; i < 16; i++) inv[i] *= det; return inv;
}
const wrapPi = (a) => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
const easeOutQuart = (t) => 1 - Math.pow(1 - t, 4);
const easeOutQuad = (t) => 1 - (1 - t) * (1 - t);
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const lerp = (a, b, t) => a + (b - a) * t;

/* ---------- geometry (interleaved pos3 normal3 uv2, non-indexed triangles) ---------- */
function pushV(arr, p, n, uv) { arr.push(p[0], p[1], p[2], n[0], n[1], n[2], uv[0], uv[1]); }
function cylinder(R, H, seg, sign) {
  const v = [];
  for (let i = 0; i < seg; i++) {
    const a0 = (i / seg) * TAU, a1 = ((i + 1) / seg) * TAU;
    const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
    const n0 = [sign * c0, 0, sign * s0], n1 = [sign * c1, 0, sign * s1];
    const p00 = [R * c0, 0, R * s0], p10 = [R * c1, 0, R * s1], p01 = [R * c0, H, R * s0], p11 = [R * c1, H, R * s1];
    const u0 = i / seg, u1 = (i + 1) / seg;
    pushV(v, p00, n0, [u0, 0]); pushV(v, p10, n1, [u1, 0]); pushV(v, p11, n1, [u1, 1]);
    pushV(v, p00, n0, [u0, 0]); pushV(v, p11, n1, [u1, 1]); pushV(v, p01, n0, [u0, 1]);
  }
  return v;
}
function annulus(r0, r1, y, seg, ny) {
  const v = [];
  for (let i = 0; i < seg; i++) {
    const a0 = (i / seg) * TAU, a1 = ((i + 1) / seg) * TAU;
    const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
    const n = [0, ny, 0];
    const A = [r0 * c0, y, r0 * s0], B = [r1 * c0, y, r1 * s0], C = [r1 * c1, y, r1 * s1], D = [r0 * c1, y, r0 * s1];
    pushV(v, A, n, [0, 0]); pushV(v, B, n, [1, 0]); pushV(v, C, n, [1, 1]);
    pushV(v, A, n, [0, 0]); pushV(v, C, n, [1, 1]); pushV(v, D, n, [0, 1]);
  }
  return v;
}
function quad(w, h, z, cx = 0, cy = 0) {
  const v = [], n = [0, 0, 1];
  const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2;
  pushV(v, [x0, y0, z], n, [0, 0]); pushV(v, [x1, y0, z], n, [1, 0]); pushV(v, [x1, y1, z], n, [1, 1]);
  pushV(v, [x0, y0, z], n, [0, 0]); pushV(v, [x1, y1, z], n, [1, 1]); pushV(v, [x0, y1, z], n, [0, 1]);
  return v;
}
function box(v, x0, x1, y0, y1, z0, z1) {
  const f = (a, b, c, d, n) => {
    pushV(v, a, n, [0, 0]); pushV(v, b, n, [1, 0]); pushV(v, c, n, [1, 1]);
    pushV(v, a, n, [0, 0]); pushV(v, c, n, [1, 1]); pushV(v, d, n, [0, 1]);
  };
  f([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]);
  f([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1]);
  f([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0]);
  f([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0]);
  f([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0]);
  f([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0]);
}

/* ---------- shaders ---------- */
const VS = `
attribute vec3 aPos; attribute vec3 aNormal; attribute vec2 aUV;
uniform mat4 uModel; uniform mat4 uViewProj;
varying vec3 vWorld; varying vec3 vNormal; varying vec2 vUV;
void main(){
  vec4 w = uModel * vec4(aPos,1.0);
  vWorld = w.xyz; vNormal = mat3(uModel) * aNormal; vUV = aUV;
  gl_Position = uViewProj * w;
}`;
const FS = `
precision highp float;
varying vec3 vWorld; varying vec3 vNormal; varying vec2 vUV;
uniform int uKind; uniform vec3 uColor; uniform sampler2D uTex; uniform float uAlpha; uniform float uHover;
uniform vec3 uCam; uniform vec3 uFogColor; uniform vec2 uFog;
const float TAU = 6.2831853;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1.0,0.0)), u.x), mix(hash(i+vec2(0.0,1.0)), hash(i+vec2(1.0,1.0)), u.x), u.y); }
float fbm(vec2 p){ float v = 0.0, a = 0.5; for(int i=0;i<4;i++){ v += a*noise(p); p *= 2.03; a *= 0.5; } return v; }
float nearestArc(float ang, float count, float offset, float radius){
  float st = TAU / count; float k = floor(ang/st - offset + 0.5);
  return (ang - (k + offset) * st) * radius;
}
float halo(float ang, float count, float offset, float radius, float y){
  float da = nearestArc(ang, count, offset, radius);
  return exp(-da*da/(2.0*0.8*0.8)) * exp(-(y-2.85)*(y-2.85)/(2.0*1.3*1.3));
}
void main(){
  vec3 col; float alpha = 1.0;
  float ang = atan(vWorld.z, vWorld.x);
  float r = length(vWorld.xz);
  float y = vWorld.y;
  if (uKind == 0 || uKind == 1) {
    // plaster walls: 0 outer (faces inward), 1 inner (faces outward)
    float R = uKind == 0 ? 18.0 : 12.2;
    vec2 wp = vec2(ang * R, y);
    float n = fbm(wp * 1.3); float n2 = noise(wp * 11.0);
    col = vec3(0.953, 0.912, 0.855) * (0.93 + 0.09*n + 0.03*n2);
    col *= mix(0.80, 1.0, smoothstep(0.0, 1.7, y));
    col *= mix(1.0, 0.86, smoothstep(4.2, 6.2, y));
    float h = uKind == 0 ? halo(ang, 36.0, 0.0, R, y) : halo(ang, 24.0, 0.5, R, y);
    col += vec3(1.0, 0.84, 0.62) * h * 0.17;
    if (y < 0.16) col = vec3(0.80, 0.69, 0.56) * (0.9 + 0.12*n);
    if (y < 0.17 && y > 0.155) col *= 0.82;
  } else if (uKind == 2) {
    // pale floor: concentric boards, contact shadows, light pools
    vec2 fp = vec2(ang * r, r);
    float board = fract(r / 0.42);
    float seam = smoothstep(0.0, 0.035, board) * smoothstep(1.0, 0.965, board);
    float grain = fbm(vec2(fp.x * 0.9, r * 14.0));
    col = vec3(0.925, 0.885, 0.825) * (0.94 + 0.08*grain);
    col *= mix(0.93, 1.0, seam);
    float poolO = exp(-pow(r-16.9,2.0)/(2.0*0.7*0.7)) * exp(-pow(nearestArc(ang,36.0,0.0,17.0),2.0)/(2.0*0.7*0.7));
    float poolI = exp(-pow(r-13.3,2.0)/(2.0*0.6*0.6)) * exp(-pow(nearestArc(ang,24.0,0.5,13.3),2.0)/(2.0*0.6*0.6));
    col += vec3(1.0, 0.86, 0.66) * (poolO + poolI) * 0.07;
    col *= 1.0 - 0.22*exp(-(18.0-r)*4.0) - 0.22*exp(-(r-12.2)*4.0);
  } else if (uKind == 3) {
    // ceiling with a warm light track
    col = vec3(0.955, 0.925, 0.875) * 0.9;
    float ring = exp(-pow(r-15.0,2.0)/(2.0*0.035*0.035));
    float glow = exp(-pow(r-15.0,2.0)/(2.0*0.9*0.9));
    col += vec3(1.0, 0.9, 0.74) * (ring*0.35 + glow*0.06);
    col *= 1.0 - 0.18*exp(-(18.0-r)*2.0) - 0.18*exp(-(r-12.2)*2.0);
  } else if (uKind == 4) {
    // solid lit surfaces (honey wood, mats)
    vec3 N = normalize(vNormal);
    vec3 L = normalize(uCam - vWorld);
    float diff = 0.62 + 0.30*max(dot(N, L), 0.0) + 0.12*max(N.y, 0.0) - 0.10*max(-N.y, 0.0);
    if (uAlpha < 0.5) diff = 0.93 + 0.08*max(dot(N, L), 0.0);
    float grain = uAlpha > 0.5 ? fbm(vec2(vWorld.y * 40.0 + vWorld.x * 3.0, vWorld.z * 3.0)) : 0.5;
    col = uColor * diff * (0.92 + 0.16*grain);
  } else if (uKind == 5) {
    vec4 t = texture2D(uTex, vUV);
    col = t.rgb * (0.97 + 0.05*uHover);
    alpha = t.a * uAlpha;
  } else {
    // soft shadow behind a frame
    vec2 q = abs(vUV - 0.5) * 2.0;
    float s = (1.0 - smoothstep(0.62, 1.0, q.x)) * (1.0 - smoothstep(0.7, 1.0, q.y));
    col = vec3(0.36, 0.23, 0.16); alpha = s * 0.30;
  }
  float d = length(vWorld - uCam);
  float f = clamp((d - uFog.x) / (uFog.y - uFog.x), 0.0, 1.0);
  col = mix(col, uFogColor, f);
  gl_FragColor = vec4(col, alpha);
}`;

/* ---------- Gallery ---------- */
export class Gallery {
  constructor(canvas, works, { onFocusChange, onOpen } = {}) {
    this.canvas = canvas;
    this.works = works;
    this.onFocusChange = onFocusChange || (() => {});
    this.onOpen = onOpen || (() => {});
    const gl = canvas.getContext('webgl', { antialias: true, alpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('WebGL unavailable');
    this.gl = gl;
    this.prog = this._program(VS, FS);
    if (!this.prog) throw new Error('Shader compile failed');
    this.loc = {};
    for (const n of ['aPos', 'aNormal', 'aUV']) this.loc[n] = gl.getAttribLocation(this.prog, n);
    for (const n of ['uModel', 'uViewProj', 'uKind', 'uColor', 'uTex', 'uAlpha', 'uHover', 'uCam', 'uFogColor', 'uFog'])
      this.loc[n] = gl.getUniformLocation(this.prog, n);
    this.aniso = gl.getExtension('EXT_texture_filter_anisotropic') || gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic');

    this.reduced = matchMedia('(prefers-reduced-motion: reduce)');
    this.mobileMQ = matchMedia('(max-width: 760px), (pointer: coarse)');

    this._buildScene();
    this._loadTextures();

    // camera state
    this.theta = STEP * 0.5;
    this.thetaTarget = this.theta;
    const wp = this._walkParams();
    this.cam = { r: wp.r, y: wp.y, yaw: wp.yaw, pitch: wp.pitch };
    this.mode = 'walk'; // walk | focusing | focused | returning
    this.tween = null;
    this.focused = null;
    this.hover = null;
    this.active = true;
    this.lost = false;

    this._bindInput();
    this.resize();
    this._ro = new ResizeObserver(() => this.resize());
    this._ro.observe(canvas);
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; this.onContextLost?.(); });
    this._last = performance.now();
    requestAnimationFrame((t) => this._frame(t));
  }

  /* ----- setup ----- */
  _program(vs, fs) {
    const gl = this.gl;
    const mk = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(s)); return null; } return s; };
    const v = mk(gl.VERTEX_SHADER, vs), f = mk(gl.FRAGMENT_SHADER, fs);
    if (!v || !f) return null;
    const p = gl.createProgram(); gl.attachShader(p, v); gl.attachShader(p, f); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(p)); return null; }
    return p;
  }
  _mesh(arr) {
    const gl = this.gl, buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW);
    return { buf, count: arr.length / 8 };
  }
  _buildScene() {
    const R = ROOM;
    this.meshes = {
      outer: this._mesh(cylinder(R.outerR, R.wallH, 180, -1)),
      inner: this._mesh(cylinder(R.innerR, R.wallH, 140, 1)),
      floor: this._mesh(annulus(R.innerR - 0.05, R.outerR + 0.05, 0, 180, 1)),
      ceiling: this._mesh(annulus(R.innerR - 0.05, R.outerR + 0.05, R.wallH, 180, -1)),
    };
    // Each work gets its own frame, cut to the photo's own proportions (never cropped).
    // Photos share roughly the same picture area; the wood and mat wrap around them.
    const AREA = 1.45, MAXW = 2.0, MAXH = 1.6, MAT = 0.13, b = 0.075, d = 0.06;
    this.frameMeshes = this.works.map((wk) => {
      const a = wk.w / wk.h;
      let pw = Math.sqrt(AREA * a), ph = Math.sqrt(AREA / a);
      if (pw > MAXW) { pw = MAXW; ph = pw / a; }
      if (ph > MAXH) { ph = MAXH; pw = ph * a; }
      const mw = pw + 2 * MAT, mh = ph + 2 * MAT;      // mat
      const w = mw + 2 * b, h = mh + 2 * b;            // outer wood edge
      const v = [];
      box(v, -w / 2, w / 2, h / 2 - b, h / 2, 0, d);
      box(v, -w / 2, w / 2, -h / 2, -h / 2 + b, 0, d);
      box(v, -w / 2, -w / 2 + b, -h / 2 + b, h / 2 - b, 0, d);
      box(v, w / 2 - b, w / 2, -h / 2 + b, h / 2 - b, 0, d);
      return {
        fw: w, fh: h,
        wood: this._mesh(v),
        mat: this._mesh(quad(mw + 0.01, mh + 0.01, 0.012)),
        photo: this._mesh(quad(pw, ph, 0.018)),
        shadow: this._mesh(quad(w + 0.5, h + 0.5, 0.004, 0.0, -0.08)),
        label: this._mesh(quad(1.36, 1.36 / 4, 0.004, 0, -h / 2 - 0.27)),
      };
    });
    // frames
    this.frames = [];
    const n = this.works.length;
    for (let i = 0; i < R.outerCount; i++) {
      const a = (i / R.outerCount) * TAU;
      this.frames.push(this._frameAt('outer', a, R.outerFrameR, i % n, i));  // works 1..36 on the outer wall
    }
    for (let j = 0; j < R.innerCount; j++) {
      const a = ((j + 0.5) / R.innerCount) * TAU;
      this.frames.push(this._frameAt('inner', a, R.innerFrameR, (R.outerCount + j) % n, j));  // then continue on the inner wall
    }
  }
  _frameAt(ring, a, r, workIndex, slot) {
    const c = Math.cos(a), s = Math.sin(a);
    const center = [r * c, ROOM.frameY, r * s];
    const normal = ring === 'outer' ? [-c, 0, -s] : [c, 0, s];
    const right = [normal[2], 0, -normal[0]];
    const model = new Float32Array([right[0], right[1], right[2], 0, 0, 1, 0, 0, normal[0], normal[1], normal[2], 0, center[0], center[1], center[2], 1]);
    return { ring, angle: a, r, workIndex, slot, center, normal, right, model };
  }
  _texture(source, mip = true) {
    const gl = this.gl, t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (mip) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
    else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (this.aniso) gl.texParameterf(gl.TEXTURE_2D, this.aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(this.aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    return t;
  }
  _loadTextures() {
    this.photoTex = this.works.map(() => null);
    this.labelTex = this.works.map(() => null);
    this.hiTex = new Map(); // workIndex -> texture, only for photos you approach
    this.works.forEach((wk, i) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        // power-of-two canvas so WebGL1 can mipmap; UVs cover the whole plane, so the photo keeps its proportions.
        const c = document.createElement('canvas'); c.width = c.height = 512;
        c.getContext('2d').drawImage(img, 0, 0, 512, 512);
        this.photoTex[i] = this._texture(c, true);
      };
      img.src = wk.tex;
    });
    const fontsReady = Promise.race([
      Promise.all([document.fonts.load('italic 500 46px Newsreader'), document.fonts.load('500 19px "DM Sans"')]),
      new Promise((r) => setTimeout(r, 2500)),
    ]).catch(() => {});
    fontsReady.then(() => {
      this.works.forEach((wk, i) => { this.labelTex[i] = this._texture(this._labelCanvas(wk), true); });
    });
  }
  _loadHi(i) {
    if (this.hiTex.has(i)) { const t = this.hiTex.get(i); this.hiTex.delete(i); this.hiTex.set(i, t); return; }
    this.hiTex.set(i, null);
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = c.height = 1024;
      c.getContext('2d').drawImage(img, 0, 0, 1024, 1024);
      if (!this.hiTex.has(i)) return;
      this.hiTex.set(i, this._texture(c, true));
      while (this.hiTex.size > 4) { // keep GPU memory small on phones
        const [k, t] = this.hiTex.entries().next().value; if (t) this.gl.deleteTexture(t); this.hiTex.delete(k);
      }
    };
    img.src = this.works[i].hi;
  }
  _labelCanvas(wk) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 256;
    const g = c.getContext('2d');
    g.clearRect(0, 0, 1024, 256);
    g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    g.fillStyle = '#4a2340';
    g.font = 'italic 500 92px Newsreader, "Iowan Old Style", Georgia, serif';
    g.fillText(wk.title, 512, 112);
    g.fillStyle = '#7a5670';
    g.font = '500 38px "DM Sans", system-ui, sans-serif';
    const txt = `${wk.category} · ${wk.place} — ${PHOTOGRAPHER}`.toUpperCase();
    if ('letterSpacing' in g) g.letterSpacing = '6px';
    g.fillText(txt, 512, 186);
    return c;
  }

  /* ----- camera params ----- */
  get isMobile() { return this.mobileMQ.matches; }
  _walkParams() {
    return this.isMobile ? { r: 15.4, y: 1.9, yaw: -0.42, pitch: -0.1 } : { r: 15.6, y: 1.92, yaw: -0.30, pitch: -0.12 };
  }
  _focusParams(frame) {
    const m = this.isMobile;
    if (frame.ring === 'outer') return { r: m ? 12.8 : 13.74, y: m ? 0.9 : 1.43, yaw: Math.PI / 2, pitch: 0 };
    return { r: m ? 17.4 : 16.46, y: m ? 0.9 : 1.43, yaw: -Math.PI / 2, pitch: 0 };
  }
  _eye() {
    const { r, y, yaw, pitch } = this.cam;
    const th = this.theta;
    const pos = [r * Math.cos(th), y, r * Math.sin(th)];
    const h = th - Math.PI / 2 + yaw; // tangent (walking direction) plus a slight turn
    const fwd = [Math.cos(pitch) * Math.cos(h), Math.sin(pitch), Math.cos(pitch) * Math.sin(h)];
    return { pos, fwd };
  }

  /* ----- public controls ----- */
  setActive(on) { this.active = on; if (on) { this._last = performance.now(); this.resize(); } }
  walk(dir) {
    if (this.mode === 'focused' || this.mode === 'focusing') this.unfocus();
    this.thetaTarget -= dir * STEP;
  }
  focusFrame(frame) {
    if (!frame) return;
    const to = this._focusParams(frame);
    const targetTheta = this.theta + wrapPi(frame.angle - this.theta);
    this.focused = frame;
    this._loadHi(frame.workIndex);
    this.mode = 'focusing';
    this.tween = {
      t0: performance.now(), dur: this.reduced.matches ? 0 : 950, animTheta: true,
      from: { theta: this.theta, ...this.cam }, to: { theta: targetTheta, ...to },
    };
    this.onFocusChange(this.works[frame.workIndex], frame);
  }
  focusWork(workIndex) {
    // nearest frame (by angle) that shows this work
    let best = null, bestD = Infinity;
    for (const f of this.frames) {
      if (f.workIndex !== workIndex) continue;
      const d = Math.abs(wrapPi(f.angle - this.theta)) + (f.ring === 'inner' ? 0.01 : 0);
      if (d < bestD) { bestD = d; best = f; }
    }
    this.focusFrame(best);
  }
  unfocus() {
    if (this.mode === 'walk' || this.mode === 'returning') return;
    this.thetaTarget = this.theta;
    this.focused = null;
    this.mode = 'returning';
    this.tween = { t0: performance.now(), dur: this.reduced.matches ? 0 : 700, animTheta: false, from: { ...this.cam }, to: this._walkParams() };
    this.onFocusChange(null, null);
  }
  get isFocused() { return this.mode === 'focused' || this.mode === 'focusing'; }

  /* ----- input ----- */
  _bindInput() {
    const c = this.canvas;
    let down = null;
    c.addEventListener('wheel', (e) => {
      e.preventDefault();
      const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * 400 : e.deltaY;
      if (this.isFocused) this.unfocus();
      this.thetaTarget += -dy * 0.0016;
    }, { passive: false });
    c.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      down = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, t: performance.now(), drag: false, id: e.pointerId };
      c.setPointerCapture(e.pointerId);
    });
    c.addEventListener('pointermove', (e) => {
      if (down && down.id === e.pointerId) {
        const dx = e.clientX - down.lx, dy = e.clientY - down.ly;
        down.lx = e.clientX; down.ly = e.clientY;
        if (!down.drag && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) {
          down.drag = true; c.classList.add('is-dragging');
          if (this.isFocused) this.unfocus();
        }
        if (down.drag) {
          const dom = Math.abs(dx) >= Math.abs(dy) ? dx : dy;
          this.thetaTarget += dom * (this.isMobile ? 0.0042 : 0.0022);
        }
      } else if (e.pointerType === 'mouse') {
        this._pendingHover = [e.clientX, e.clientY];
      }
    });
    const end = (e) => {
      if (!down || down.id !== e.pointerId) return;
      const wasDrag = down.drag;
      c.classList.remove('is-dragging');
      down = null;
      if (!wasDrag && e.type === 'pointerup') this._click(e.clientX, e.clientY);
    };
    c.addEventListener('pointerup', end);
    c.addEventListener('pointercancel', end);
    c.addEventListener('pointerleave', () => { this.hover = null; c.style.cursor = ''; });
  }
  _click(x, y) {
    const f = this.pick(x, y);
    if (!f) { if (this.isFocused) this.unfocus(); return; }
    if (this.focused === f && this.mode === 'focused') { this.onOpen(f.workIndex); return; }
    if (this.focused === f && this.mode === 'focusing') { this.onOpen(f.workIndex); return; }
    this.focusFrame(f);
  }
  pick(clientX, clientY) {
    if (!this.viewProj) return null;
    const rect = this.canvas.getBoundingClientRect();
    const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -(((clientY - rect.top) / rect.height) * 2 - 1);
    const inv = invert(this.viewProj);
    const un = (x, y, z) => {
      const v = [inv[0] * x + inv[4] * y + inv[8] * z + inv[12], inv[1] * x + inv[5] * y + inv[9] * z + inv[13], inv[2] * x + inv[6] * y + inv[10] * z + inv[14], inv[3] * x + inv[7] * y + inv[11] * z + inv[15]];
      return [v[0] / v[3], v[1] / v[3], v[2] / v[3]];
    };
    const o = un(nx, ny, -1), far = un(nx, ny, 1);
    const d = norm(sub(far, o));
    // inner column occlusion
    let tBlock = Infinity;
    const a = d[0] * d[0] + d[2] * d[2], b = 2 * (o[0] * d[0] + o[2] * d[2]), cc = o[0] * o[0] + o[2] * o[2] - ROOM.innerR * ROOM.innerR;
    const disc = b * b - 4 * a * cc;
    if (a > 1e-9 && disc >= 0) {
      const t1 = (-b - Math.sqrt(disc)) / (2 * a);
      if (t1 > 0) { const yy = o[1] + d[1] * t1; if (yy >= 0 && yy <= ROOM.wallH) tBlock = t1; }
    }
    let best = null, bestT = Infinity;
    for (const f of this.frames) {
      const dn = dot(d, f.normal);
      if (dn >= -1e-4) continue;
      const t = dot(sub(f.center, o), f.normal) / dn;
      if (t <= 0 || t >= bestT) continue;
      if (f.ring === 'outer' && t > tBlock) continue;
      const p = [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t];
      const q = sub(p, f.center);
      const fm = this.frameMeshes[f.workIndex];
      if (Math.abs(dot(q, f.right)) <= fm.fw / 2 && Math.abs(q[1]) <= fm.fh / 2) { best = f; bestT = t; }
    }
    return best;
  }

  /* ----- loop ----- */
  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(this.canvas.clientWidth * dpr)), h = Math.max(1, Math.round(this.canvas.clientHeight * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; }
  }
  _update(now, dt) {
    const tw = this.tween;
    if (tw) {
      const k = tw.dur <= 0 ? 1 : Math.min(1, (now - tw.t0) / tw.dur);
      if (tw.animTheta) this.theta = lerp(tw.from.theta, tw.to.theta, easeOutQuart(k));
      this.cam.yaw = lerp(tw.from.yaw, tw.to.yaw, easeOutQuad(k));
      const c = easeOutCubic(k);
      this.cam.r = lerp(tw.from.r, tw.to.r, c);
      this.cam.y = lerp(tw.from.y, tw.to.y, c);
      this.cam.pitch = lerp(tw.from.pitch, tw.to.pitch, c);
      if (k >= 1) {
        this.tween = null;
        if (this.mode === 'focusing') { this.mode = 'focused'; this.thetaTarget = this.theta; }
        else if (this.mode === 'returning') this.mode = 'walk';
      }
    } else if (this.mode === 'walk') {
      // keep responsive walk params current (e.g. after rotating a phone)
      const wp = this._walkParams();
      Object.assign(this.cam, wp);
    }
    if (!tw || !tw.animTheta) {
      if (this.mode !== 'focused') {
        const a = this.reduced.matches ? 1 : 1 - Math.exp(-dt / 0.36);
        this.theta += (this.thetaTarget - this.theta) * a;
      }
    }
  }
  _frame(now) {
    requestAnimationFrame((t) => this._frame(t));
    const dt = Math.min(0.1, (now - this._last) / 1000); this._last = now;
    if (!this.active || this.lost || document.hidden) return;
    this._update(now, dt);
    if (this._pendingHover) {
      const [x, y] = this._pendingHover; this._pendingHover = null;
      this.hover = this.pick(x, y);
      this.canvas.style.cursor = this.hover ? 'pointer' : '';
    }
    this._render();
  }
  _render() {
    const gl = this.gl, L = this.loc;
    const w = this.canvas.width, h = this.canvas.height;
    gl.viewport(0, 0, w, h);
    gl.clearColor(FOG[0], FOG[1], FOG[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
    gl.useProgram(this.prog);

    const portrait = h > w;
    const fov = (portrait ? 70 : 56) * Math.PI / 180;
    const { pos, fwd } = this._eye();
    const view = lookAt(pos, [pos[0] + fwd[0], pos[1] + fwd[1], pos[2] + fwd[2]], [0, 1, 0]);
    this.viewProj = mul(perspective(fov, w / h, 0.08, 80), view);
    gl.uniformMatrix4fv(L.uViewProj, false, this.viewProj);
    gl.uniform3fv(L.uCam, pos);
    gl.uniform3fv(L.uFogColor, FOG);
    gl.uniform2f(L.uFog, ROOM.fogNear, ROOM.fogFar);
    gl.uniform1i(L.uTex, 0);
    gl.uniform1f(L.uAlpha, 1);
    gl.uniform1f(L.uHover, 0);

    const I = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    const draw = (mesh, model, kind) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buf);
      gl.enableVertexAttribArray(L.aPos); gl.vertexAttribPointer(L.aPos, 3, gl.FLOAT, false, 32, 0);
      if (L.aNormal >= 0) { gl.enableVertexAttribArray(L.aNormal); gl.vertexAttribPointer(L.aNormal, 3, gl.FLOAT, false, 32, 12); }
      if (L.aUV >= 0) { gl.enableVertexAttribArray(L.aUV); gl.vertexAttribPointer(L.aUV, 2, gl.FLOAT, false, 32, 24); }
      gl.uniformMatrix4fv(L.uModel, false, model);
      gl.uniform1i(L.uKind, kind);
      gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
    };

    gl.disable(gl.BLEND); gl.depthMask(true);
    draw(this.meshes.outer, I, 0);
    draw(this.meshes.inner, I, 1);
    draw(this.meshes.floor, I, 2);
    draw(this.meshes.ceiling, I, 3);

    // cull frames that are far away or behind the camera
    const visible = this.frames.filter((f) => {
      const v = sub(f.center, pos); const dd = Math.hypot(v[0], v[2]);
      return dd < ROOM.fogFar + 2 && (dot(v, fwd) > -2 || dd < 4);
    });

    gl.uniform3f(L.uColor, 0.725, 0.51, 0.29);
    gl.uniform1f(L.uAlpha, 1);
    for (const f of visible) draw(this.frameMeshes[f.workIndex].wood, f.model, 4);
    gl.uniform1f(L.uAlpha, 0);
    gl.uniform3f(L.uColor, 0.965, 0.937, 0.894);
    for (const f of visible) draw(this.frameMeshes[f.workIndex].mat, f.model, 4);
    gl.uniform1f(L.uAlpha, 1);
    gl.activeTexture(gl.TEXTURE0);
    for (const f of visible) {
      const t = this.hiTex.get(f.workIndex) || this.photoTex[f.workIndex]; if (!t) continue;
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.uniform1f(L.uHover, f === this.hover || f === this.focused ? 1 : 0);
      draw(this.frameMeshes[f.workIndex].photo, f.model, 5);
    }
    gl.uniform1f(L.uHover, 0);

    // transparent pass
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    for (const f of visible) draw(this.frameMeshes[f.workIndex].shadow, f.model, 6);
    for (const f of visible) {
      const t = this.labelTex[f.workIndex]; if (!t) continue;
      gl.bindTexture(gl.TEXTURE_2D, t);
      draw(this.frameMeshes[f.workIndex].label, f.model, 5);
    }
    gl.depthMask(true); gl.disable(gl.BLEND);
  }
}
