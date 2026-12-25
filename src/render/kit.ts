// A tiny modelling kit. Everything static ends up as one vertex-coloured mesh, so a whole building is one draw call.
// Vertex colour is sRGB bytes; alpha is a material code: 0-127 = gloss, 128-255 = glow.
import * as THREE from 'three';
export const GLOSS = (g: number) => Math.round(Math.min(1, Math.max(0, g)) * 127);
export const GLOW = (g: number) => 128 + Math.round(Math.min(1, Math.max(0, g)) * 127);
export type Col = number;
export const mix = (a: Col, b: Col, t: number): Col => { const f = (s: number) => { const x = (a >> s) & 255, y = (b >> s) & 255; return Math.round(x + (y - x) * t) << s; }; return f(16) | f(8) | f(0); };
export const dark = (c: Col, k = .78): Col => mix(0x14102a, c, k); // shadows lean towards violet, like the model packs
export const lite = (c: Col, k = .2): Col => mix(c, 0xfff4dc, k);

export class Geo {
  p: number[] = []; n: number[] = []; c: number[] = []; i: number[] = [];
  get count() { return this.p.length / 3; }
  v(x: number, y: number, z: number, nx: number, ny: number, nz: number, col: Col, code = 30) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(col >> 16 & 255, col >> 8 & 255, col & 255, code); return this.count - 1; }
  tri(a: number, b: number, c: number) { this.i.push(a, b, c); }
  add(g: Geo, m?: THREE.Matrix4) {
    const o = this.count; const e = m?.elements; const neg = m ? m.determinant() < 0 : false;
    for (let k = 0; k < g.p.length; k += 3) {
      const x = g.p[k], y = g.p[k + 1], z = g.p[k + 2], a = g.n[k], b = g.n[k + 1], c = g.n[k + 2];
      if (e) {
        this.p.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]);
        const X = e[0] * a + e[4] * b + e[8] * c, Y = e[1] * a + e[5] * b + e[9] * c, Z = e[2] * a + e[6] * b + e[10] * c, l = Math.hypot(X, Y, Z) || 1; this.n.push(X / l, Y / l, Z / l);
      } else { this.p.push(x, y, z); this.n.push(a, b, c); }
    }
    for (const x of g.c) this.c.push(x);
    if (neg) for (let k = 0; k < g.i.length; k += 3) this.i.push(g.i[k] + o, g.i[k + 2] + o, g.i[k + 1] + o); else for (const x of g.i) this.i.push(x + o);
    return this;
  }
  at(x: number, y: number, z: number, ry = 0, s = 1) { return this.tf(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(s, s, s))); }
  rot(x: number, y: number, z: number) { return this.tf(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(x, y, z))); }
  size(x: number, y = x, z = x) { return this.tf(new THREE.Matrix4().makeScale(x, y, z)); }
  tf(m: THREE.Matrix4) { const g = new Geo().add(this, m); this.p = g.p; this.n = g.n; this.i = g.i; return this; }
  clone() { return new Geo().add(this); }
  code(k: number) { for (let j = 3; j < this.c.length; j += 4) this.c[j] = k; return this; }
  tint(c: Col, t = 1) { for (let j = 0; j < this.c.length; j += 4) { const o = mix(this.c[j] << 16 | this.c[j + 1] << 8 | this.c[j + 2], c, t); this.c[j] = o >> 16; this.c[j + 1] = o >> 8 & 255; this.c[j + 2] = o & 255; } return this; }
  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from(this.n, v => Math.round(v * 127)), 3, true));
    g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(this.c), 4, true)); g.setIndex(this.count > 65535 ? new THREE.BufferAttribute(new Uint32Array(this.i), 1) : new THREE.BufferAttribute(new Uint16Array(this.i), 1)); return g;
  }
}
export interface Paint { c: Col; b?: Col; k?: number } // c top colour, b bottom colour, k material code
const P = (p: Paint | Col): Required<Paint> => typeof p === 'number' ? { c: p, b: dark(p, .8), k: 30 } : { c: p.c, b: p.b ?? dark(p.c, .8), k: p.k ?? 30 };

/** Rounded box standing on y = 0, centred on x and z. */
export function box(w: number, h: number, d: number, paint: Paint | Col, r = Math.min(w, h, d) * .16, seg = 1): Geo {
  const g = new Geo(), q = P(paint), H = [w / 2, h / 2, d / 2]; r = Math.min(r, ...H); const o: [number, number][] = [];
  for (let k = 0; k <= seg; k++) o.push([-1, -Math.tan((1 - k / seg) * Math.PI / 4)]); for (let k = 0; k <= seg; k++) o.push([1, Math.tan(k / seg * Math.PI / 4)]);
  for (let ax = 0; ax < 3; ax++) for (const s of [-1, 1]) {
    const u = (ax + 1) % 3, v = (ax + 2) % 3, base = g.count, N = o.length;
    for (const [sv, ov] of o) for (const [su, ou] of o) {
      const dir = [0, 0, 0], p = [0, 0, 0]; dir[ax] = s; dir[u] = ou; dir[v] = ov; const l = Math.hypot(...dir); for (let k = 0; k < 3; k++) dir[k] /= l;
      p[ax] = s * (H[ax] - r) + dir[ax] * r; p[u] = su * (H[u] - r) + dir[u] * r; p[v] = sv * (H[v] - r) + dir[v] * r;
      g.v(p[0], p[1] + H[1], p[2], dir[0], dir[1], dir[2], mix(q.b, q.c, (p[1] + H[1]) / h), q.k);
    }
    for (let y = 0; y < N - 1; y++) for (let x = 0; x < N - 1; x++) { const a = base + y * N + x, b = a + 1, c = a + N, e = c + 1; if (s > 0) { g.tri(a, b, e); g.tri(a, e, c); } else { g.tri(a, e, b); g.tri(a, c, e); } }
  }
  return g;
}
/** Spin a profile [radius, y, colour?] round the y axis. Repeat a point for a hard edge. */
export function lathe(prof: [number, number, Col?][], paint: Paint | Col, n = 16): Geo {
  const g = new Geo(), q = P(paint), y0 = Math.min(...prof.map(p => p[1])), y1 = Math.max(...prof.map(p => p[1]));
  for (let k = 0; k < prof.length - 1; k++) {
    const [r0, a0, c0] = prof[k], [r1, a1, c1] = prof[k + 1]; if (r0 === r1 && a0 === a1) continue;
    const nrm = (i: number): [number, number] => { const [ra, ya] = prof[i], [rb, yb] = prof[i + 1]; const l = Math.hypot(rb - ra, yb - ya) || 1; return [(yb - ya) / l, -(rb - ra) / l]; };
    const s = nrm(k), pv = k > 0 && !(prof[k - 1][0] === r0 && prof[k - 1][1] === a0) ? nrm(k - 1) : s, nx = k < prof.length - 2 && !(prof[k + 2][0] === r1 && prof[k + 2][1] === a1) ? nrm(k + 1) : s;
    const sm = (a: [number, number], b: [number, number]) => { if (a[0] * b[0] + a[1] * b[1] < .35) return a; const X = a[0] + b[0], Y = a[1] + b[1], l = Math.hypot(X, Y) || 1; return [X / l, Y / l] as [number, number]; };
    const n0 = sm(s, pv), n1 = sm(s, nx), base = g.count;
    for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, C = Math.cos(a), S = Math.sin(a); g.v(r0 * C, a0, r0 * S, n0[0] * C, n0[1], n0[0] * S, c0 ?? mix(q.b, q.c, (a0 - y0) / (y1 - y0 || 1)), q.k); g.v(r1 * C, a1, r1 * S, n1[0] * C, n1[1], n1[0] * S, c1 ?? c0 ?? mix(q.b, q.c, (a1 - y0) / (y1 - y0 || 1)), q.k); }
    for (let i = 0; i < n; i++) { const a = base + i * 2; if (r0 > 0) g.tri(a, a + 1, a + 2); if (r1 > 0) g.tri(a + 1, a + 3, a + 2); }
  }
  return g;
}
export function cyl(r0: number, r1: number, h: number, paint: Paint | Col, n = 14, bev = Math.min(r0, r1, h / 2) * .2): Geo {
  return lathe([[0, 0], [Math.max(0, r0 - bev), 0], [r0, bev], [r1, h - bev], [Math.max(0, r1 - bev), h], [0, h]], paint, n);
}
export function ball(r: number, paint: Paint | Col, n = 14, sy = 1): Geo { const pr: [number, number][] = []; const m = Math.max(6, n / 2 | 0); for (let k = 0; k <= m; k++) { const a = -Math.PI / 2 + k / m * Math.PI; pr.push([Math.max(0, Math.cos(a) * r), Math.sin(a) * r * sy]); } pr[0][0] = 0; pr[m][0] = 0; return lathe(pr, paint, n); }
export function tube(pts: [number, number, number][], r: number, paint: Paint | Col, n = 6): Geo {
  const g = new Geo(), q = P(paint); const V = pts.map(p => new THREE.Vector3(...p)); const up = new THREE.Vector3(.123, .97, .21).normalize();
  V.forEach((p, i) => { const t = V[Math.min(V.length - 1, i + 1)].clone().sub(V[Math.max(0, i - 1)]).normalize(), a = t.clone().cross(up).normalize(), b = a.clone().cross(t); for (let k = 0; k <= n; k++) { const an = k / n * Math.PI * 2, x = a.clone().multiplyScalar(Math.cos(an)).addScaledVector(b, Math.sin(an)); g.v(p.x + x.x * r, p.y + x.y * r, p.z + x.z * r, x.x, x.y, x.z, mix(q.b, q.c, x.y * .5 + .5), q.k); } });
  for (let i = 0; i < V.length - 1; i++) for (let k = 0; k < n; k++) { const a = i * (n + 1) + k, b = a + n + 1; g.tri(a, a + 1, b); g.tri(a + 1, b + 1, b); }
  return g;
}
/** Flat rectangle on the floor (y up). */
export function slab(w: number, d: number, c: Col, k = 30, y = 0): Geo { const g = new Geo(); const a = g.v(-w / 2, y, -d / 2, 0, 1, 0, c, k); g.v(w / 2, y, -d / 2, 0, 1, 0, c, k); g.v(w / 2, y, d / 2, 0, 1, 0, c, k); g.v(-w / 2, y, d / 2, 0, 1, 0, c, k); g.tri(a, a + 2, a + 1); g.tri(a, a + 3, a + 2); return g; }
export function geo(...gs: Geo[]) { const g = new Geo(); for (const x of gs) g.add(x); return g; }
