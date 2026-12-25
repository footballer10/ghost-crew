// The light on the floor plan. Lamps are baked once into a small top-down picture with soft shadows and bounce light;
// flashlights, lasers, alarms and ghost glows are painted into a second one every frame. Everything in the scene reads both.
import * as THREE from 'three';
import { C, ray, type Level } from '../sim/level';
export interface Lamp { x: number; z: number; y: number; c: number; i: number; rad: number; g?: string }
export const RES = 6;
export class LightMap {
  w: number; h: number; layers = new Map<string, Float32Array>(); amb: Float32Array; ao: Float32Array; tex: THREE.DataTexture; data: Uint16Array; on = new Map<string, number>(); cur: Float32Array;
  constructor(public L: Level, lamps: Lamp[], ambient: (room: number) => [number, number, number]) {
    const w = this.w = L.w * RES, h = this.h = L.h * RES, N = w * h; const wall = new Uint8Array(N);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const px = (x + .5) / RES, pz = (y + .5) / RES, cx = px | 0, cy = pz | 0, c = L.cell[cy * L.w + cx]; if (c === C.VOID) { wall[y * w + x] = 1; continue; } if (c === C.WALL || c === C.DOOR || c === C.WINDOW) for (const s of L.grid[cy * L.w + cx]) { const b = L.solids[s]; if (b.h > 1 && px > b.x0 && px < b.x1 && pz > b.z0 && pz < b.z1) wall[y * w + x] = 1; } }
    const groups = new Set(lamps.map(l => l.g ?? '')); const off = (b: { h: number }) => b.h < 1.19; // only walls and closed doors throw lamp shadows
    for (const g of groups) {
      const out = new Float32Array(N * 3);
      for (const l of lamps) {
        if ((l.g ?? '') !== g) continue; const R = ((l.c >> 16 & 255) / 255) ** 2.2 * l.i, G = ((l.c >> 8 & 255) / 255) ** 2.2 * l.i, B = ((l.c & 255) / 255) ** 2.2 * l.i;
        const x0 = Math.max(0, Math.floor((l.x - l.rad) * RES)), x1 = Math.min(w - 1, Math.ceil((l.x + l.rad) * RES)), y0 = Math.max(0, Math.floor((l.z - l.rad) * RES)), y1 = Math.min(h - 1, Math.ceil((l.z + l.rad) * RES));
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
          if (wall[y * w + x]) continue; const px = (x + .5) / RES, pz = (y + .5) / RES, dx = l.x - px, dz = l.z - pz, d2 = dx * dx + dz * dz; if (d2 > l.rad * l.rad) continue; const f = (1 - d2 / (l.rad * l.rad)) ** 2 / (1 + d2 * .28); if (f < .002) continue; let vis = 0;
          for (let k = 0; k < 4; k++) { const a = ((x * 7 + y * 13) % 16) / 16 * 1.57 + k * 1.57, r = .09 + .16 * ((k * 5 + x + y * 3) % 4) / 4; let tx = l.x + Math.cos(a) * r - px, tz = l.z + Math.sin(a) * r - pz; const dd = Math.hypot(tx, tz) || 1e-3; tx /= dd; tz /= dd; if (ray(L, px, pz, tx, tz, dd, off) >= dd - .02) vis++; }
          if (!vis) continue; const q = (y * w + x) * 3, v = f * vis / 4; out[q] += R * v; out[q + 1] += G * v; out[q + 2] += B * v;
        }
      }
      this.layers.set(g, this.bounce(out, wall)); this.on.set(g, 1);
    }
    this.amb = new Float32Array(N * 3); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const r = L.room[(y / RES | 0) * L.w + (x / RES | 0)]; const a = ambient(r); this.amb.set(a, (y * w + x) * 3); }
    this.amb = this.dilate(this.amb, wall);
    this.ao = this.shade(wall); this.cur = new Float32Array(N * 3); this.data = new Uint16Array(N * 4); this.tex = new THREE.DataTexture(this.data, w, h, THREE.RGBAFormat, THREE.HalfFloatType); this.tex.minFilter = this.tex.magFilter = THREE.LinearFilter; this.wall = wall; this.compose();
  }
  wall: Uint8Array;
  private dilate(a: Float32Array, wall: Uint8Array) { const { w, h } = this; let m = Uint8Array.from(wall), src = a; for (let p = 0; p < 4; p++) { const out = src.slice(), nm = m.slice(); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const k = y * w + x; if (!m[k]) continue; let n = 0, r = 0, g = 0, b = 0; for (const o of [-1, 1, -w, w, -w - 1, w + 1, w - 1, 1 - w]) if (!m[k + o]) { n++; r += src[(k + o) * 3]; g += src[(k + o) * 3 + 1]; b += src[(k + o) * 3 + 2]; } if (n) { out[k * 3] = r / n; out[k * 3 + 1] = g / n; out[k * 3 + 2] = b / n; nm[k] = 0; } } src = out; m = nm; } return src; }
  private bounce(d: Float32Array, wall: Uint8Array) {
    const { w, h } = this; const soft = (src: Float32Array, n: number) => { let a = src; for (let p = 0; p < n; p++) { const o = new Float32Array(a.length); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = y * w + x; if (wall[k]) continue; let c = 0, r = 0, g = 0, b = 0; for (let j = 0; j < 5; j++) { const X = x + (j === 1 ? 1 : j === 2 ? -1 : 0), Y = y + (j === 3 ? 1 : j === 4 ? -1 : 0); if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const q = Y * w + X; if (wall[q]) continue; c++; r += a[q * 3]; g += a[q * 3 + 1]; b += a[q * 3 + 2]; } o[k * 3] = r / c; o[k * 3 + 1] = g / c; o[k * 3 + 2] = b / c; } a = o; } return a; };
    const near = soft(d, 2), far = soft(soft(near, 14), 26); const o = new Float32Array(d.length); for (let k = 0; k < o.length; k++) o[k] = near[k] * .85 + far[k] * .55; return this.dilate(o, wall);
  }
  private shade(wall: Uint8Array) { // contact shade under props and along walls
    const { w, h, L } = this; let a = new Float32Array(w * h).fill(1); for (let k = 0; k < a.length; k++) if (wall[k]) a[k] = .35;
    for (const s of L.solids) if (s.h <= 1.8 && s.x1 - s.x0 < 5) for (let y = Math.max(0, Math.floor(s.z0 * RES)); y < Math.min(h, s.z1 * RES); y++) for (let x = Math.max(0, Math.floor(s.x0 * RES)); x < Math.min(w, s.x1 * RES); x++) a[y * w + x] = Math.min(a[y * w + x], .25);
    for (let p = 0; p < 2; p++) { const o = new Float32Array(a.length); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let c = 0, t = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const q = (i ? 1 : 2) * (j ? 1 : 2); c += q; t += a[Y * w + X] * q; } o[y * w + x] = t / c; } a = o; } return a;
  }
  /** Mix the light groups (a blown fuse turns one off) and send the picture to the graphics card. */
  compose() {
    const f = THREE.DataUtils.toHalfFloat; const N = this.w * this.h; this.cur.set(this.amb); for (const [g, d] of this.layers) { const k = this.on.get(g)!; if (k > 0) for (let i = 0; i < N * 3; i++) this.cur[i] += d[i] * k; }
    for (let i = 0; i < N; i++) { this.data[i * 4] = f(Math.min(60, this.cur[i * 3])); this.data[i * 4 + 1] = f(Math.min(60, this.cur[i * 3 + 1])); this.data[i * 4 + 2] = f(Math.min(60, this.cur[i * 3 + 2])); this.data[i * 4 + 3] = f(this.ao[i]); } this.tex.needsUpdate = true;
  }
  set(g: string, v: number) { if (this.on.get(g) === v || !this.on.has(g)) return false; this.on.set(g, v); return true; }
  /** Brightness at a spot, and the way towards the light: used for the soft shadow under each character. */
  at(x: number, z: number): [number, number, number] { const X = Math.min(this.w - 3, Math.max(2, Math.round(x * RES - .5))), Y = Math.min(this.h - 3, Math.max(2, Math.round(z * RES - .5))); const l = (a: number, b: number) => { const k = (b * this.w + a) * 3; return this.cur[k] * .3 + this.cur[k + 1] * .6 + this.cur[k + 2] * .1; }; return [l(X, Y), l(X + 2, Y) - l(X - 2, Y), l(X, Y + 2) - l(X, Y - 2)]; }
}

/** The per-frame light picture. Colours add up; alpha holds how much light is left (soft shadows multiply it down). */
export class DynLight {
  rt: THREE.WebGLRenderTarget; scene = new THREE.Scene(); cam: THREE.OrthographicCamera; mesh: THREE.Mesh; pos = new Float32Array(9000 * 3); col = new Float32Array(9000 * 4); n = 0;
  constructor(public w: number, public h: number) {
    const s = Math.min(28, 1280 / Math.max(w, h)); this.rt = new THREE.WebGLRenderTarget(Math.ceil(w * s), Math.ceil(h * s), { type: THREE.HalfFloatType, depthBuffer: false, samples: 4 }); this.cam = new THREE.OrthographicCamera(0, w, h, 0, -1, 1);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('col', new THREE.BufferAttribute(this.col, 4).setUsage(THREE.DynamicDrawUsage));
    const m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.SrcAlphaFactor,
      vertexShader: 'attribute vec4 col; varying vec4 vC; void main(){ vC=col; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec4 vC; void main(){ gl_FragColor=vec4(vC.rgb*vC.rgb, vC.a); }' });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.scene.add(this.mesh);
  }
  begin() { this.n = 0; }
  private v(x: number, z: number, r: number, g: number, b: number, a: number) { if (this.n >= 9000) return; this.pos[this.n * 3] = x; this.pos[this.n * 3 + 1] = z; this.pos[this.n * 3 + 2] = 0; this.col[this.n * 4] = r; this.col[this.n * 4 + 1] = g; this.col[this.n * 4 + 2] = b; this.col[this.n * 4 + 3] = a; this.n++; }
  tri(a: number[], b: number[], c: number[]) { for (const q of [a, b, c]) this.v(q[0], q[1], q[2], q[3], q[4], q[5] ?? 1); }
  /** Round glow. colour 0-1 per channel. */
  glow(x: number, z: number, rad: number, r: number, g: number, b: number, sx = 1, sz = 1) { const N = 20; for (const [f0, f1, v0, v1] of [[0, .45, 1, .5], [.45, 1, .5, 0]]) for (let k = 0; k < N; k++) { const a = k / N * 6.2832, c = (k + 1) / N * 6.2832, P = (q: number, f: number, v: number) => [x + Math.cos(q) * rad * f * sx, z + Math.sin(q) * rad * f * sz, r * v, g * v, b * v]; const A = P(a, f0, v0), B = P(c, f0, v0), D = P(a, f1, v1), E = P(c, f1, v1); if (f0 > 0) this.tri(A, B, D); this.tri(f0 > 0 ? B : A, E, D); } }
  /** Soft shadow stretched away from the light. */
  shadow(x: number, z: number, rad: number, k: number, dx = 0, dz = 0) { const N = 16, len = Math.hypot(dx, dz), ux = len ? dx / len : 1, uz = len ? dz / len : 0; for (let i = 0; i < N; i++) { const P = (q: number, f: number, v: number) => { const c = Math.cos(q), s = Math.sin(q), st = c > 0 ? 1 + len / rad : 1; const px = c * rad * f * st, pz = s * rad * f; return [x + ux * px - uz * pz, z + uz * px + ux * pz, 0, 0, 0, v]; }; const a = i / N * 6.2832, b = (i + 1) / N * 6.2832, m = 1 - k; const A = P(a, .4, m), B = P(b, .4, m), D = P(a, 1, 1), E = P(b, 1, 1); this.tri([x, z, 0, 0, 0, m], A, B); this.tri(A, B, D); this.tri(B, E, D); } }
  line(x0: number, z0: number, x1: number, z1: number, w: number, r: number, g: number, b: number) { const l = Math.hypot(x1 - x0, z1 - z0) || 1, nx = -(z1 - z0) / l * w, nz = (x1 - x0) / l * w; for (const s of [1, -1]) { const a = [x0, z0, r, g, b], c = [x1, z1, r, g, b], d = [x0 + nx * s, z0 + nz * s, 0, 0, 0], e = [x1 + nx * s, z1 + nz * s, 0, 0, 0]; this.tri(a, c, d); this.tri(c, e, d); } }
  render(r: THREE.WebGLRenderer) { const g = this.mesh.geometry; g.setDrawRange(0, this.n); (g.attributes.position as THREE.BufferAttribute).needsUpdate = true; (g.attributes.col as THREE.BufferAttribute).needsUpdate = true; const old = r.getRenderTarget(), c = new THREE.Color(); r.getClearColor(c); const a = r.getClearAlpha(); r.setRenderTarget(this.rt); r.setClearColor(0, 1); r.clear(); r.render(this.scene, this.cam); r.setRenderTarget(old); r.setClearColor(c, a); }
  dispose() { this.rt.dispose(); this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
