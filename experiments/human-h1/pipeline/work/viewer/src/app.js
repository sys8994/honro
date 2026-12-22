import { WebGLRenderer, WebGLRenderTarget, RawShaderMaterial, GLSL3, Mesh, Scene, Camera, BufferGeometry, InstancedBufferGeometry, BufferAttribute, Texture, DataTexture, Data3DTexture, Vector2, Vector3, Vector4, Matrix4, DoubleSide, FrontSide, NoBlending, NormalBlending, CustomBlending, SrcAlphaFactor, OneMinusSrcAlphaFactor, HalfFloatType, UnsignedByteType, UnsignedShortType, RGBAFormat, RedFormat, RGFormat, RGBAIntegerFormat, NearestFilter, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, SRGBColorSpace, NoColorSpace, DataUtils } from 'three';
import * as S from './glsl.js';
import { bin, get, image, strands, lights, progress } from './data.js';

const $ = (s) => document.querySelector(s), canvas = $('#view'), stage = $('#stage'), Q = new URLSearchParams(location.search), D = 'data/';
const coarse = matchMedia('(pointer:coarse)').matches, small = Math.min(screen.width, screen.height) < 700, phone = Q.has('lod') ? Q.get('lod') === '0' : coarse && small, still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const fail = (t) => { const n = $('#note'); n.textContent = t; n.hidden = false; $('#load').classList.add('off'); };

// ---- renderer ---------------------------------------------------------------------------------------------------------
let gl; try { gl = new WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, depth: false, powerPreference: 'high-performance' }); } catch (e) { fail('이 브라우저에서는 3D 화면을 열 수 없습니다.'); throw e; }
gl.autoClear = false; const ctx = gl.getContext(), aniso = Math.min(8, gl.capabilities.getMaxAnisotropy()), canAccum = !!(ctx.getExtension('EXT_color_buffer_float') || ctx.getExtension('EXT_color_buffer_half_float'));
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); }); canvas.addEventListener('webglcontextrestored', () => location.reload());
const u = (value) => ({ value }), V3 = (n) => Array.from({ length: n }, () => new Vector3());
// Viewer only grade per light (linear red, green, blue, on the figure, not on the background): the hearth light reads too dark and orange on a small screen
const GRADE = { tavern: [1.25, 1.42, 1.7] };
const G = { uLP: u(V3(5)), uLX: u(V3(5)), uLY: u(V3(5)), uLN: u(V3(5)), uLC: u(V3(5)), uLT: u(Array.from({ length: 5 }, () => new Vector2())), uR0: u(new Vector3()), uR1: u(new Vector3()), uR2: u(new Vector3()), uRm: u(.52), uExp: u(new Vector3(1, 1, 1)), uClay: u(0), uSeed: u(0), uLut: u(null), uLutP: u(new Vector3()), uCam: u(new Vector3()), uVP: u(new Matrix4()), uPix: u(1) };
const mat = (vs, fs, own, opt) => new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: vs, fragmentShader: fs, uniforms: { ...G, ...own }, side: DoubleSide, blending: NoBlending, ...opt });
const scene = new Scene(), cam = new Camera(); scene.matrixAutoUpdate = false;
const groups = { head: [], hair: [], cloth: [], face: [] };
const add = (m, g) => { m.frustumCulled = false; m.matrixAutoUpdate = false; scene.add(m); groups[g].push(m); return m; };
const quadG = new BufferGeometry(); quadG.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
const pass = (fs, un, opt) => { const m = new Mesh(quadG, new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: S.quadV, fragmentShader: fs, uniforms: un, depthTest: false, depthWrite: false, blending: NoBlending, ...opt })); m.frustumCulled = false; const s = new Scene(); s.add(m); return (rt) => { gl.setRenderTarget(rt); gl.render(s, cam); }; };

// ---- textures ----------------------------------------------------------------------------------------------------------
function tex(img, o = {}) {
  const t = new Texture(img); t.flipY = false; t.premultiplyAlpha = false; t.generateMipmaps = o.mip !== false; t.minFilter = o.mip === false ? LinearFilter : LinearMipmapLinearFilter; t.magFilter = LinearFilter; if (o.srgb) t.colorSpace = SRGBColorSpace; if (o.red) t.format = RedFormat; if (o.wrap) t.wrapS = t.wrapT = RepeatWrapping; t.anisotropy = o.mip === false ? 1 : aniso; t.needsUpdate = true; return t;
}
const data = (a, w, h, f, o = {}) => { const t = new DataTexture(a, w, h, f, o.type || UnsignedByteType); t.minFilter = t.magFilter = o.near ? NearestFilter : LinearFilter; if (o.mip) { t.generateMipmaps = true; t.minFilter = LinearMipmapLinearFilter; t.anisotropy = aniso; } if (o.wrap) t.wrapS = t.wrapT = RepeatWrapping; t.unpackAlignment = 1; if (o.fmt) t.internalFormat = o.fmt; t.needsUpdate = true; return t; };
const load = (n, o) => image(D + n + '.webp').then((i) => tex(i, o));
const flat = data(new Uint8Array([128, 128, 118, 255]), 1, 1, RGBAFormat);
function micro() { // pore scale relief of a 13 mm tile, stored as slope
  const N = 256, h = new Float32Array(N * N); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 900; k++) { const x = r() * N, y = r() * N, q = 1.6 + r() * 2.4, d = .5 + r() * .8, e = Math.ceil(q * 2.6); for (let j = -e; j <= e; j++) for (let i = -e; i <= e; i++) { const a = ((Math.floor(x) + i) % N + N) % N, b = ((Math.floor(y) + j) % N + N) % N; h[b * N + a] -= d * Math.exp(-(i * i + j * j) / (q * q)); } }
  for (let k = 0; k < 500; k++) { let x = r() * N, y = r() * N; const a0 = r() * 6.28, l = 10 + r() * 22; for (let t = 0; t < l; t++) { x += Math.cos(a0); y += Math.sin(a0); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) h[((Math.floor(y) + j) % N + N) % N * N + ((Math.floor(x) + i) % N + N) % N] -= .10 * (i || j ? .5 : 1); } }
  const o = new Uint8Array(N * N * 4); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const g = (a, b) => h[((b + N) % N) * N + (a + N) % N], c = (v) => Math.max(0, Math.min(255, 127.5 + v * 150)); const i = (y * N + x) * 4; o[i] = c(g(x + 1, y) - g(x - 1, y)); o[i + 1] = c(g(x, y - 1) - g(x, y + 1)); o[i + 3] = 255; }
  return data(o, N, N, RGBAFormat, { mip: true, wrap: true });
}

// ---- state ----------------------------------------------------------------------------------------------------------------
let M, H; const LIGHTS = ['studio', 'tavern', 'forest', 'clay'];
const st = { light: LIGHTS.includes(Q.get('light')) ? Q.get('light') : 'studio', hair: Q.get('hair') !== '0', cloth: Q.get('cloth') !== '0', ready: false };
const base = () => (st.light === 'clay' ? 'studio' : st.light), combo = () => (st.hair ? (st.cloth ? 'hc' : 'h') : st.cloth ? 'c' : 'n');
const skinU = { uAlb: u(null), uLm: u(null), uVis: u(null), uBump: u(flat), uAlbF: u(flat), uBumpF: u(flat), uWin: u(new Vector4()), uSlopeF: u(0), uMicro: u(null), uEmax: u(1), uSlope: u(0), uMicroAmt: u(0), uBox: u(new Vector2()) }, clothU = { uClothMax: u(1), uBox: u(new Vector2()), uUv: u(new Vector2()) };
const sets = [], once = {}, cached = (k, f) => (once[k] = once[k] || f());
const eyes = [];
const lightmap = (s, c) => cached('lm' + s + c, () => load(`lm_${s}_${c}`, { mip: true, red: s === 'clay' })), vismap = (s, c) => cached('vis' + s + c, () => load(`vis_${s}_${c}`, { mip: false, red: true }));

function applyRig() {
  const L = M.setups[base()], m = [...L.lights]; G.uRm.value = L.ramp[1][0]; const ex = 2 ** L.exposure, gr = Q.has('grade') ? Q.get('grade').split(',').map(Number) : GRADE[st.light] || [1, 1, 1]; G.uExp.value.set(ex * gr[0], ex * gr[1], ex * gr[2]); G.uClay.value = st.light === 'clay' ? 1 : 0;
  [G.uR0, G.uR1, G.uR2].forEach((r, i) => r.value.fromArray(L.ramp[i][1]).multiplyScalar(L.strength));
  for (let i = 0; i < 5; i++) {
    const l = m[i]; if (!l) { G.uLC.value[i].set(0, 0, 0); G.uLP.value[i].set(0, 0, 9); G.uLN.value[i].set(0, 0, -1); G.uLX.value[i].set(1, 0, 0); G.uLY.value[i].set(0, 1, 0); G.uLT.value[i].set(1, .1); continue; }
    const ar = l.type === 'AREA'; G.uLP.value[i].fromArray(l.p); G.uLN.value[i].fromArray(l.n); G.uLX.value[i].fromArray(l.x).multiplyScalar(l.size[0] / 2); G.uLY.value[i].fromArray(l.y).multiplyScalar(l.size[1] / 2); G.uLC.value[i].fromArray(l.color).multiplyScalar(l.power / Math.PI / (ar ? 1 : 4)); G.uLT.value[i].set(ar ? 1 : 0, ar ? Math.sqrt(l.size[0] * l.size[1] / Math.PI) : l.size[0]);
  }
  bg.fromArray(st.light === 'clay' ? M.claybg : L.bg).multiplyScalar(ex);
}
const bg = new Vector3(), bgOut = new Vector3();
function lutAt(c) { const n = M.lut.n, a = H.lut.a, f = (x) => Math.max(0, Math.min(1, (Math.log2(Math.max(x, 1e-7)) - M.lut.lo) / (M.lut.hi - M.lut.lo))) * (n - 1), i = [f(c.x), f(c.y), f(c.z)], o = [0, 0, 0]; for (let k = 0; k < 8; k++) { let w = 1; const j = i.map((v, q) => { const e = Math.min(n - 2, Math.floor(v)), t = v - e, b = (k >> q) & 1; w *= b ? t : 1 - t; return e + b; }); for (let q = 0; q < 3; q++) o[q] += w * a[((j[2] * n + j[1]) * n + j[0]) * 3 + q] / 65535; } return bgOut.set(...o); }

let ticket = 0;
async function relight() { // load what the wanted state needs, then switch everything at once
  const my = ++ticket, s = base(), c = combo(), clay = st.light === 'clay';
  const [lm, vm] = await Promise.all([lightmap(clay ? 'clay' : s, c), vismap(s, c), ...sets.map((q) => hairLight(q, s))]); if (my !== ticket) return;
  applyRig(); skinU.uLm.value = lm; skinU.uVis.value = vm; skinU.uEmax.value = clay ? M.clayMax : M.setups[s].Emax;
  eyes.forEach((e) => { e.uES.value = eyeTex('eyeS_', s, c); e.uEV.value = eyeTex('eyeV_', s, c); e.uEyeMax.value = M.setups[s].eyeMax; });
  if (cl) { const k = st.hair ? 'h' : 'n', A = cl.b[`S_${s}_${k}`].a, B = cl.b[`V_${s}_${k}`].a, a = cl.g.attributes, n = A.length / 3; a.aS.array.set(A); a.aS.needsUpdate = true; for (let i = 0; i < n; i++) for (let q = 0; q < 3; q++) { a.aVa.array[i * 3 + q] = B[i * 6 + q]; a.aVb.array[i * 3 + q] = B[i * 6 + 3 + q]; } a.aVa.needsUpdate = a.aVb.needsUpdate = true; clothU.uClothMax.value = M.setups[s].clothMax; }
  sets.forEach((q) => { const V = q.vis[s]; if (V && q.cur !== s) { q.parts.forEach((p) => { lights(p.S, V[p.name]); p.t0.needsUpdate = p.t1.needsUpdate = true; }); q.cur = s; } });
  groups.hair.forEach((m) => { m.visible = st.hair; }); groups.cloth.forEach((m) => { m.visible = st.cloth; }); groups.face.forEach((m) => { m.visible = !clay; });
  const b = lutAt(bg); stage.style.background = `rgb(${b.toArray().map((x) => Math.round(x * 255)).join()})`; fade = 14; dirty();
}
function eyeTex(p, s, c) { return cached(p + s + c, () => { const h = H[p + s + '_' + c], R = M.eyeRes; if (p === 'eyeS_') { const a = new Uint8Array(R * R * 2 * 4); for (let i = 0; i < R * R * 2; i++) { a[i * 4] = h.a[i * 3]; a[i * 4 + 1] = h.a[i * 3 + 1]; a[i * 4 + 2] = h.a[i * 3 + 2]; a[i * 4 + 3] = 255; } return data(a, R * 2, R, RGBAFormat); }
  const w = R * 2, a = new Uint8Array(w * 3 * R * 2); for (let k = 0; k < 6; k++) for (let y = 0; y < R; y++) for (let x = 0; x < w; x++) a[((k / 3 | 0) * R + y) * w * 3 + (k % 3) * w + x] = h.a[(y * w + x) * 6 + k]; return data(a, w * 3, R * 2, RedFormat); }); }

// ---- meshes ----------------------------------------------------------------------------------------------------------------
function meshGeo(b, pre, box) { const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(b[pre + 'p'].a, 3, true)); g.setAttribute('oct', new BufferAttribute(b[pre + 'n'].a, 2, true)); g.setIndex(new BufferAttribute(b[pre + 'i'].a, 1)); return g; }
function buildHead() {
  skinU.uBox.value.set(M.skin.lo, M.skin.hi - M.skin.lo); skinU.uSlope.value = M.slope; skinU.uMicroAmt.value = .028; skinU.uMicro.value = micro();
  const g = meshGeo(H, 'skin_'); g.setAttribute('uvq', new BufferAttribute(H.skin_uv.a, 2, true)); g.setAttribute('wet', new BufferAttribute(H.skin_wet.a, 1, true)); add(new Mesh(g, mat(S.skinV, S.skinF, skinU)), 'head');
  M.eyes.forEach((e, i) => { const q = { uEye, uES: u(null), uEV: u(null), uC: u(new Vector3(...e.c)), uSide: u(i), uEyeMax: u(1), uIris: u(e.iris[6]), uCrop: u(M.eyeCrop), uBox: skinU.uBox }; eyes.push(q); add(new Mesh(meshGeo(H, `eye${i}_`), mat(S.eyeV, S.eyeF, q)), 'head'); });
  const n = M.lut.n, a = H.lut.a, f = new Uint16Array(n * n * n * 4), one = DataUtils.toHalfFloat(1); for (let i = 0; i < n * n * n; i++) { for (let k = 0; k < 3; k++) f[i * 4 + k] = DataUtils.toHalfFloat(a[i * 3 + k] / 65535); f[i * 4 + 3] = one; }
  const t = new Data3DTexture(f, n, n, n); t.format = RGBAFormat; t.type = HalfFloatType; t.minFilter = t.magFilter = LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; G.uLut.value = t; G.uLutP.value.set(n, M.lut.lo, 1 / (M.lut.hi - M.lut.lo));
}
const uEye = u(null); let cl = null;
function buildCloth(b, tx) {
  const c = M.cloth, g = meshGeo(b, ''), n = b.p.s[0]; for (const [k, s, z] of [['uvq', 'uv', 2], ['uv2q', 'uv2', 2], ['col', 'col', 4]]) g.setAttribute(k, new BufferAttribute(b[s].a, z, true)); for (const k of ['aS', 'aVa', 'aVb']) g.setAttribute(k, new BufferAttribute(new Uint8Array(n * 3), 3, true));
  clothU.uBox.value.set(c.lo, c.hi - c.lo); clothU.uUv.value.set(c.uvMax, c.uv2Max); cl = { b, g }; const kinds = ['green', 'white', 'leather', 'thread', 'cap'], ms = [];
  for (const [k, start, count] of c.parts) { g.addGroup(start, count, ms.length); ms.push(mat(S.clothV, S.clothF, { ...clothU, uKind: u(kinds.indexOf(k)), uWeave: u(k === 'white' ? tx[1] : tx[0]), uCrease: u(tx[2]), uTile: u(k === 'white' ? .0728 : .0768) })); }
  add(new Mesh(g, ms), 'cloth');
}
const LOOK = { bulk: [.0246, .5, 0], fly: [.0246, .5, 0], face_brow: [.099, .55, 0], face_lash: [.099, .5, 0], face_stubble: [.099, .8, 0], face_vellus: [.12, 1, 1] };
function buildHair(file, b, V, s) {
  const set = { file, parts: [], vis: { [s]: V }, cur: s };
  for (const q of M.strands.groups[file]) {
    const k = q.name, R = strands(b[k + '_p'], b[k + '_r'], V[k], null, b[k + '_ao'], M.strands.step), seg = (q.K - 1) * (q.K > 10 ? 2 : 1), p = new Float32Array((seg + 1) * 6), ix = new Uint16Array(seg * 6);
    for (let i = 0; i <= seg; i++) { p[i * 6] = p[i * 6 + 3] = i / seg; p[i * 6 + 1] = -1; p[i * 6 + 4] = 1; if (i < seg) ix.set([i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2], i * 6); }
    const g = new InstancedBufferGeometry(); g.setAttribute('position', new BufferAttribute(p, 3)); g.setIndex(new BufferAttribute(ix, 1)); g.instanceCount = R.n;
    const t0 = data(R.v0, R.W, R.H, RGBAFormat, { near: 1 }), t1 = data(R.v1, R.W, R.H, RGBAFormat, { near: 1 }), [vr, dk, kd] = LOOK[k], face = k.startsWith('face');
    const m = add(new Mesh(g, mat(S.hairV, S.hairF, { uPos: u(data(R.pos, R.W, R.H, RGBAIntegerFormat, { near: 1, type: UnsignedShortType, fmt: 'RGBA16UI' })), uV0: u(t0), uV1: u(t1), uK: u(q.K), uW: u(R.W), uLo: u(new Vector3(...M.strands.lo)), uStep: u(M.strands.step), uRmax: u(q.rmax), uWide: u(k === 'face_brow' ? 1.35 : 1), uMin: u(face ? .8 : k === 'fly' ? .9 : .6), uNoise: u(k === 'bulk' ? 1 : .5), uTip: u(sets.length + set.parts.length * .1), uDark: u(dk), uAl: u({ face_stubble: .7, face_lash: .8 }[k] || 1), uVar: u(vr), uKind: u(kd) }, { alphaToCoverage: true })), face ? 'face' : 'hair');
    m.renderOrder = face ? 3 : 2; set.parts.push({ name: k, S: R, t0, t1, m, n: R.n }); if (face) m.visible = st.light !== 'clay'; else m.visible = st.hair;
  }
  sets.push(set); thin();
}
const hairLight = (q, s) => q.vis[s] || (q.vis[s] = bin(`${D}${q.file}_${s}.bin`).then((v) => (q.vis[s] = v)));
let level = 1;
function thin() { // level of detail: a prefix of the randomly ordered strands, coverage kept by width
  const b = []; sets.forEach((q) => q.parts.forEach((p) => p.name === 'bulk' && b.push(p))); const all = M.strands.total, have = b.reduce((a, p) => a + p.n, 0), want = Math.max(6000, Math.round(have * level)); let left = want;
  b.forEach((p) => { const n = Math.min(p.n, left); left -= n; p.m.geometry.instanceCount = n; p.m.material.uniforms.uWide.value = (all / want) ** (.74 + .16 * Math.min(1, want / 48000)); });
}

// ---- camera ---------------------------------------------------------------------------------------------------------------------
const VIEWS = { front: [0, 0], q45: [-42, 4], side: [-90, 0], back: [180, 2] }, FOV = 2 * Math.atan(18 / 85), num = (k, d) => (Q.has(k) ? +Q.get(k) : d);
const c = { az: num('az', -38), el: num('el', 5), h: 0, x: 0, y: .02, z: 0, vaz: 0, vel: 0 }; let home = {}, W = 1, HH = 1, moved = false, spin = !(still || Q.has('az') || Q.has('still')), anim = null;
function frame() { const a = W / HH, h = Math.max(.49, .31 / a); return { h: num('h', h), x: num('cx', 0), y: num('cy', .02), z: num('cz', -.052 - (h - .49) * .12) }; }
const lim = () => [.030, home.h * 1.35];
function place(jx = 0, jy = 0) {
  const a = c.az * Math.PI / 180, e = c.el * Math.PI / 180, d = c.h * 85 / 36, v = new Vector3(Math.sin(a) * Math.cos(e), -Math.cos(a) * Math.cos(e), Math.sin(e)), p = new Vector3(c.x, c.y, c.z).addScaledVector(v, d); G.uCam.value.copy(p);
  const r = new Vector3(Math.cos(a), Math.sin(a), 0), up = new Vector3().crossVectors(v, r), n = Math.max(.02, d - .45), f = d + .8, t = 1 / Math.tan(FOV / 2), as = W / HH, A = (f + n) / (n - f), B = 2 * f * n / (n - f);
  const X = r.toArray(), Y = up.toArray(), Z = v.toArray(), dt = (k) => -(k[0] * p.x + k[1] * p.y + k[2] * p.z), row = (k, s, j) => [0, 1, 2].map((i) => k[i] * s - Z[i] * j).concat(dt(k) * s - dt(Z) * j);
  G.uVP.value.set(...row(X, t / as, jx), ...row(Y, t, jy), Z[0] * A, Z[1] * A, Z[2] * A, dt(Z) * A + B, -Z[0], -Z[1], -Z[2], -dt(Z)); G.uPix.value = 2 * Math.tan(FOV / 2) / rh; cam.position.copy(p); axis = [r, up];
}
let axis = [new Vector3(1, 0, 0), new Vector3(0, 0, 1)], rw = 1, rh = 1;
const wrap = (x) => ((x + 180) % 360 + 360) % 360 - 180;
function settle() { // bounds: the target stays on the head, and returns home when zoomed out
  const [a, b] = lim(); c.h = Math.min(b, Math.max(a, c.h)); c.el = Math.max(-42, Math.min(62, c.el)); const t = Math.max(0, Math.min(1, (c.h / home.h - .55) / .45)); c.x += (home.x - c.x) * t; c.y += (home.y - c.y) * t; c.z += (home.z - c.z) * t; c.x = Math.max(-.11, Math.min(.11, c.x)); c.y = Math.max(-.06, Math.min(.17, c.y)); c.z = Math.max(-.30, Math.min(.17, c.z));
}
function zoom(k, px, py) { const o = c.h, [a, b] = lim(); c.h = Math.min(b, Math.max(a, c.h * k)); const s = (o - c.h), dx = (px - W / 2) / HH * s, dy = (HH / 2 - py) / HH * s; pan(dx, dy); }
function pan(dx, dy) { const [r, w] = axis; c.x += r.x * dx + w.x * dy; c.y += r.y * dx + w.y * dy; c.z += r.z * dx + w.z * dy; }
const touch = () => { moved = true; spin = false; anim = null; mark(null); };
const pts = new Map(); let last = null, lt = 0;
canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.offsetX, e.offsetY]); last = null; c.vaz = c.vel = 0; touch(); canvas.classList.add('drag'); });
canvas.addEventListener('pointermove', (e) => {
  if (!pts.has(e.pointerId)) return; const o = pts.get(e.pointerId), n = [e.offsetX, e.offsetY]; pts.set(e.pointerId, n);
  if (pts.size === 1) { const k = 200 / Math.min(W, HH) * Math.min(1, .25 + c.h / home.h), dx = -(n[0] - o[0]) * k, dy = (n[1] - o[1]) * k; c.az += dx; c.el += dy; const t = performance.now(), q = Math.max(8, t - lt); lt = t; c.vaz = .6 * c.vaz + .4 * dx / q; c.vel = .6 * c.vel + .4 * dy / q; }
  else if (pts.size === 2) { const [a, b] = [...pts.values()], q = [Math.hypot(a[0] - b[0], a[1] - b[1]), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (last) { zoom(last[0] / Math.max(q[0], 1), q[1], q[2]); pan(-(q[1] - last[1]) / HH * c.h, (q[2] - last[2]) / HH * c.h); } last = q; }
  settle(); dirty();
});
const up = (e) => { pts.delete(e.pointerId); last = null; if (!pts.size) canvas.classList.remove('drag'); if (performance.now() - lt > 60 || still) c.vaz = c.vel = 0; dirty(); };
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
canvas.addEventListener('wheel', (e) => { e.preventDefault(); touch(); zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY * (e.deltaMode ? 16 : 1))) * .0022), e.offsetX, e.offsetY); settle(); dirty(); }, { passive: false });
canvas.addEventListener('keydown', (e) => { const k = { ArrowLeft: [-6, 0, 1], ArrowRight: [6, 0, 1], ArrowUp: [0, 5, 1], ArrowDown: [0, -5, 1], '+': [0, 0, .88], '=': [0, 0, .88], '-': [0, 0, 1.14] }[e.key]; if (!k) return; e.preventDefault(); touch(); c.az += k[0]; c.el += k[1]; c.h *= k[2]; settle(); dirty(); });
function go(view) { const [az, el] = VIEWS[view]; spin = false; moved = true; c.vaz = c.vel = 0; const to = { az: c.az + wrap(az - c.az), el, h: home.h, x: home.x, y: home.y, z: home.z }; if (still) { Object.assign(c, to); dirty(); } else anim = { t: performance.now(), a: { ...c }, b: to }; mark(view); dirty(); }
const mark = (v) => document.querySelectorAll('[data-view]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === v)));
const marks = () => { document.querySelectorAll('[data-light]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.light === st.light))); document.querySelectorAll('[data-toggle]').forEach((b) => b.setAttribute('aria-pressed', String(st[b.dataset.toggle]))); };
$('#bar').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.view) go(d.view); else { if (d.light) st.light = d.light; else st[d.toggle] = !st[d.toggle]; marks(); if (st.ready) relight().catch(() => fail('자료를 불러오지 못했습니다.')); } });

// ---- frame loop: 4x coverage while moving, jittered accumulation while still ------------------------------------------------------------
let rt, acc, scale = 1, n = 0, fade = 0, want = false, prev = 0, slow = 0, fast = 0, frames = 0; const SHOT = Q.has('still'); let first = 0; const LAST = +(Q.get('still') || (phone ? 20 : 32)), copyU = { a: u(null), w: u(1) }, showU = { a: u(null) };
const copy = pass(S.copyF, copyU, { blending: CustomBlending, blendSrc: SrcAlphaFactor, blendDst: OneMinusSrcAlphaFactor, transparent: true }), show = pass(S.showF, showU);
const dirty = () => { n = 0; if (!want) { want = true; requestAnimationFrame(tick); } };
function size() {
  W = Math.max(1, stage.clientWidth); HH = Math.max(1, stage.clientHeight); const cap = num('dpr', phone ? 2 : Math.min(2, Math.sqrt(3.4e6 / (W * HH)))), dpr = Math.max(.6, Math.min(devicePixelRatio || 1, Math.max(1, cap)) * (Q.has('dpr') ? 1 : scale)); if (Q.has('dpr')) { rw = Math.round(W * cap); rh = Math.round(HH * cap); } else { rw = Math.round(W * dpr); rh = Math.round(HH * dpr); }
  gl.setPixelRatio(1); gl.setSize(rw, rh, false); rt && rt.dispose(); acc && acc.dispose(); rt = new WebGLRenderTarget(rw, rh, { samples: 4, type: UnsignedByteType, format: RGBAFormat, minFilter: LinearFilter, magFilter: LinearFilter, generateMipmaps: false }); acc = canAccum ? new WebGLRenderTarget(rw, rh, { type: HalfFloatType, format: RGBAFormat, depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter, generateMipmaps: false }) : null;
  const h = home; home = frame(); if (!moved || !h.h) Object.assign(c, home); else c.h *= home.h / h.h; dirty();
}
const halton = (i, b) => { let f = 1, r = 0; for (; i > 0; i = Math.floor(i / b)) { f /= b; r += f * (i % b); } return r; };
const ease = (t) => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
function adapt(dt) { // keep it fluid: first fewer strands, then fewer pixels
  if (Q.has('dpr') || dt > 1500) return; frames++; if (frames < 12) return; if (dt > 26) { slow++; fast = 0; } else if (dt < 19) { fast++; slow = Math.max(0, slow - 1); }
  if (slow > 14) { slow = 0; frames = 0; if (level > .5) { level *= .72; thin(); } else if (scale > .62) { scale *= .85; size(); } else if (level > .2) { level *= .72; thin(); } }
}
function tick(t) {
  want = false; if (!st.ready || SHOT && !document.documentElement.dataset.full) return; if (!n) first = performance.now(); if (SHOT) fade = 0; const dt = Math.min(2000, t - prev); prev = t; let live = false;
  if (anim) { const k = Math.min(1, (t - anim.t) / 900), e = ease(k); for (const q in anim.b) c[q] = anim.a[q] + (anim.b[q] - anim.a[q]) * e; live = true; if (k >= 1) anim = null; }
  else if (spin) { c.az += Math.min(dt, 50) * .0075; live = true; }
  else if (!pts.size && Math.abs(c.vaz) + Math.abs(c.vel) > .002) { const q = Math.min(dt, 50); c.az += c.vaz * q; c.el += c.vel * q; const f = Math.exp(-q / 190); c.vaz *= f; c.vel *= f; settle(); live = true; }
  if (live) { n = 0; adapt(dt); }
  const j = n > 0; G.uSeed.value = n % 64; place(j ? (halton(n, 2) - .5) * 2 / rw * 1.15 : 0, j ? (halton(n, 3) - .5) * 2 / rh * 1.15 : 0);
  gl.setRenderTarget(rt); ctx.clearColor(bgOut.x, bgOut.y, bgOut.z, 1); gl.state.buffers.depth.setMask(true); ctx.clear(ctx.COLOR_BUFFER_BIT | ctx.DEPTH_BUFFER_BIT); gl.render(scene, cam);
  let src = rt; if (acc) { copyU.a.value = rt.texture; copyU.w.value = fade > 0 && !live ? .22 : live && fade > 0 ? .3 : 1 / (n + 1); if (fade > 0) { fade--; if (!live) n = 0; } copy(acc); src = acc; }
  showU.a.value = src.texture; show(null); n++; window.__frames = n;
  if (live || fade > 0 || n < (acc ? LAST : 1)) { want = true; requestAnimationFrame(tick); } else { if (SHOT) { show(null); window.__shot = canvas.toDataURL('image/png'); window.__ms = performance.now() - first; } document.documentElement.dataset.still = '1'; }
}

// ---- start ---------------------------------------------------------------------------------------------------------------------------------
function relief([a, b, r]) { // slopes and roughness packed into one mipmapped texture on the GPU
  const t = new WebGLRenderTarget(2048, 2048, { depthBuffer: false, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, anisotropy: aniso }); pass(S.packF, { a: u(a), b: u(b), c: u(r) })(t); [a, b, r].forEach((x) => x.dispose()); return t.texture;
}
async function start() {
  if (Q.get('ui') === '0') $('#bar').hidden = true;
  marks(); size(); new ResizeObserver(() => { if (stage.clientWidth !== W || stage.clientHeight !== HH) size(); }).observe(stage);
  M = JSON.parse(new TextDecoder().decode(await get(D + 'meta.json'))); const total = M.first[phone ? 0 : 1], bar = $('#load i').style; progress.on = () => { bar.transform = `scaleX(${Math.min(1, progress.done / total)})`; };
  const s = base(), hd = bin(D + 'head.bin'), al = load('albedo', { srgb: true }), lm = lightmap(st.light === 'clay' ? 'clay' : s, combo()), vm = vismap(s, combo()), ey = load('eye', { srgb: true }), h0 = Promise.all([bin(D + 'hair0.bin'), bin(`${D}hair0_${s}.bin`)]), clp = M.cloth ? Promise.all([bin(D + 'cloth.bin'), load('weave_green', { red: true }), load('weave_white', { red: true }), load('crease', { red: true, wrap: true })]) : null, bp = Promise.all(['bump_x', 'bump_y', 'rough'].map((k) => load(k, { red: true, mip: false })));
  H = await hd; buildHead(); skinU.uAlb.value = await al; uEye.value = await ey; await lm; await vm;
  skinU.uBump.value = relief(await bp);
  if (clp) { const [x, ...tx] = await clp; buildCloth(x, tx); } { const [x, v] = await h0; buildHair('hair0', x, v, s); }
  await relight(); fade = 0; st.ready = true; dirty(); requestAnimationFrame(() => requestAnimationFrame(() => { canvas.classList.add('on'); document.documentElement.dataset.ready = '1'; }));
  const more = async (f) => { const q = base(), [x, v] = await Promise.all([bin(`${D}${f}.bin`), bin(`${D}${f}_${q}.bin`)]); buildHair(f, x, v, q); await relight(); };
  if (!phone) { await more('hair1'); if (M.big) { const [a, ...x] = await Promise.all([load('albedo_f', { srgb: true }), ...['bump_x_f', 'bump_y_f', 'rough_f'].map((k) => load(k, { red: true, mip: false }))]); skinU.uAlbF.value = a; skinU.uBumpF.value = relief(x); skinU.uSlopeF.value = M.slopeF; skinU.uWin.value.set(M.win[0], M.win[1], 1 / M.win[2], 1); dirty(); } await more('vellus'); } $('#load').classList.add('off'); document.documentElement.dataset.full = '1'; if (Q.get('drop')) for (const k of Q.get('drop').split(',')) groups[k].forEach((m) => { m.visible = false; }); dirty();
}
start().catch((e) => { console.error(e); fail('자료를 불러오지 못했습니다. 새로고침해 주세요.'); });
