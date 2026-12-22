import { gunzipSync } from 'fflate';
const T = { uint8: Uint8Array, int8: Int8Array, uint16: Uint16Array, int16: Int16Array, uint32: Uint32Array };
let seen = 0; export const progress = { done: 0, on: null };
export async function get(url) {
  const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status);
  const b = new Uint8Array(await r.arrayBuffer()); progress.done += b.length; progress.on && progress.on(); return b;
}
async function gunzip(b) {
  if (b[0] !== 0x1f || b[1] !== 0x8b) return b;                               // a host may already have unpacked it
  if (typeof DecompressionStream === 'function') { try { return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); } catch (e) { /* fall through */ } }
  return gunzipSync(b);
}
// sections written by tools/pack.py: byte planes, component major, zigzag deltas
export async function bin(url) {
  const b = await gunzip(await get(url)), n = new DataView(b.buffer, b.byteOffset).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))), out = {}; let p = 4 + n;
  for (const h of head) {
    const A = T[h.t], w = A.BYTES_PER_ELEMENT, rows = h.s[0], size = h.s.reduce((x, y) => x * y, 1), cols = size / rows, a = new A(size), sign = h.t[0] === 'i';
    for (let c = 0, i = 0; c < cols; c++) {
      let acc = 0;
      for (let r = 0; r < rows; r++, i++) {
        let v = b[p + i]; if (w > 1) v |= b[p + size + i] << 8; if (w > 2) v = (v | b[p + 2 * size + i] << 16 | b[p + 3 * size + i] << 24) >>> 0;
        if (h.d) { if (w > 1) v = v & 1 ? -((v + 1) / 2) : v / 2; acc = w === 4 ? acc + v : (acc + v) & (w === 2 ? 65535 : 255); v = acc; }
        a[r * cols + c] = sign && w === 2 ? (v << 16) >> 16 : v;
      }
    }
    p += size * w; out[h.n] = { a, s: h.s, cols };
  }
  return out;
}
export async function image(url) {
  const b = await get(url), blob = new Blob([b], { type: 'image/webp' });
  if (typeof createImageBitmap === 'function') { try { return await createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); } catch (e) { try { return await createImageBitmap(blob); } catch (e2) { /* older browsers */ } } }
  return new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });
}
// strands: value, first difference, then second differences along the strand
export function strands(P, R, V0, V1, AO, step) {
  const n = P.s[0], K = P.cols / 3, W = Math.floor(2048 / K) * K, H = Math.ceil(n * K / W), pos = new Uint16Array(W * H * 4), v0 = new Uint8Array(W * H * 4), v1 = new Uint8Array(W * H * 4), z = P.a, r = R.a;
  for (let s = 0; s < n; s++) {
    const o = s * K * 3; let rr = 0;
    for (let c = 0; c < 3; c++) { let x = 0, d = 0; for (let k = 0; k < K; k++) { let v = z[o + k * 3 + c]; v = v & 1 ? -((v + 1) >> 1) : v >> 1; if (k === 0) x = v; else if (k === 1) { d = v; x += d; } else { d += v; x += d; } pos[(s * K + k) * 4 + c] = x; } }
    for (let k = 0; k < K; k++) { rr = (rr + r[s * K + k]) & 255; pos[(s * K + k) * 4 + 3] = rr * 257; v1[(s * K + k) * 4 + 1] = (AO.a[s * K + k] & 15) * 17; }
  }
  const S = { n, K, W, H, pos, v0, v1 }; lights(S, V0); return S;
}
export function lights(S, V) {
  const { n, K, v0, v1 } = S, m = V.cols / K, a = V.a;
  for (let i = 0, N = n * K; i < N; i++) { v0[i * 4] = (a[i * m] & 15) * 17; v0[i * 4 + 1] = (a[i * m] >> 4) * 17; v0[i * 4 + 2] = m > 1 ? (a[i * m + 1] & 15) * 17 : 0; v0[i * 4 + 3] = m > 1 ? (a[i * m + 1] >> 4) * 17 : 0; v1[i * 4] = m > 2 ? (a[i * m + 2] & 15) * 17 : 0; }
}
