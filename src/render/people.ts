// Characters: KayKit bodies and animations, re-dressed as thieves, guards and guests, with our own hats and gear.
import * as THREE from 'three';
import { Geo, box, lathe, cyl, ball, tube, geo, GLOSS, GLOW, dark, mix, type Col } from './kit';
import { bones, clip, part, type Swap } from './assets';
import { fix } from './material';
export interface Outfit { head: string; body: string; arms: string; legs: string; hat?: string; sw: { head?: Swap; body?: Swap; arms?: Swap; legs?: Swap; hat?: Swap }; add?: [string, Geo][]; scale?: number; wide?: number }
const B: Record<string, number> = {}; let bindW: THREE.Matrix4[] = [], bindI: THREE.Matrix4[] = [];
function rig() { if (bindW.length) return; bones().forEach((b, i) => { B[b.n] = i; bindI[i] = new THREE.Matrix4().fromArray(b.ibm); bindW[i] = bindI[i].clone().invert(); }); }
/** Where a hand holds things, in the standing pose. */
export const handPos = (side: 'l' | 'r') => { rig(); return new THREE.Vector3().setFromMatrixPosition(bindW[B['handslot.' + side]]); };

export function dress(o: Outfit): THREE.BufferGeometry {
  rig(); const g = new Geo(), si: number[] = [], sw: number[] = [];
  const put = (name: string, s?: Swap) => { const p = part(name, s, GLOSS(.22)); if (p.bone == null) { g.add(p.g); for (const v of p.si!) si.push(v); for (const v of p.sw!) sw.push(v); } else { g.add(p.g, bindW[p.bone]); for (let k = 0; k < p.g.count; k++) { si.push(p.bone, 0, 0, 0); sw.push(255, 0, 0, 0); } } };
  put(o.head, o.sw.head); put(o.body, o.sw.body); put(o.arms + '_ArmLeft', o.sw.arms); put(o.arms + '_ArmRight', o.sw.arms); put(o.legs + '_LegLeft', o.sw.legs); put(o.legs + '_LegRight', o.sw.legs); if (o.hat) put(o.hat, o.sw.hat);
  for (const [bone, a] of o.add ?? []) { g.add(a); for (let k = 0; k < a.count; k++) { si.push(B[bone], 0, 0, 0); sw.push(255, 0, 0, 0); } }
  const b = g.build(); b.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(si), 4)); b.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(sw), 4, true)); b.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.1, 0), 3); return fix(b);
}

// ---- gear, modelled around the standing pose (head spans y 1.2 to 2.3, face looks along +z) ----
export const gear = {
  policeCap: (c: Col, band: Col, badge: Col): Geo => { const visor = lathe([[.48, 0], [.7, -.05], [.72, -.03], [.48, .05]], { c: 0x15161c, b: 0x0a0a10, k: GLOSS(.85) }, 26); return geo(geo(lathe([[.545, 1.96], [.56, 2.0], [.56, 2.12], [.55, 2.13]], { c: band, k: GLOSS(.5) }, 22), lathe([[.55, 2.12], [.63, 2.25], [.64, 2.3], [.54, 2.37], [0, 2.4]], { c, b: dark(c, .7) }, 22), cutFront(visor).at(0, 2.0, .06), ball(.08, { c: badge, k: GLOSS(1) }, 8).size(1, 1.15, .5).at(0, 2.2, .6)).rot(-.13, 0, 0).at(0, .03, .16)); },
  beret: (c: Col): Geo => geo(lathe([[.52, 2.02], [.6, 2.06], [.7, 2.16], [.6, 2.28], [.3, 2.33], [0, 2.33]], { c, b: dark(c, .7) }, 20).tf(new THREE.Matrix4().makeRotationZ(-.14)).at(.26, .04, -.02), ball(.05, dark(c, .8), 6).at(.02, 2.36, 0)),
  fedora: (c: Col, band: Col): Geo => geo(lathe([[.52, 1.93], [.88, 1.95], [.98, 2.03], [.95, 2.05], [.84, 1.99], [.53, 1.99]], { c, b: dark(c, .7) }, 26), lathe([[.55, 1.95], [.56, 2.02], [.555, 2.14]], { c: band, k: GLOSS(.5) }, 22), lathe([[.55, 2.13], [.52, 2.36], [.46, 2.46], [.3, 2.42], [0, 2.38]], { c, b: dark(c, .8) }, 22)).tf(new THREE.Matrix4().makeRotationX(-.06)).at(0, 0, .04),
  cap: (c: Col, peak: Col): Geo => geo(lathe([[.57, 1.88], [.585, 1.96], [.555, 2.14], [.42, 2.3], [.2, 2.37], [0, 2.385]], { c, b: dark(c, .72) }, 22), cutFront(lathe([[.5, 0], [.98, -.1], [1.0, -.07], [.5, .06]], { c: peak, b: dark(peak, .7) }, 26)).at(0, 1.94, .02), ball(.05, peak, 6).at(0, 2.385, 0)),
  headphones: (c: Col, glow: Col): Geo => { const pts: [number, number, number][] = []; for (let k = 0; k <= 12; k++) { const a = k / 12 * Math.PI; pts.push([Math.cos(a) * .66, 1.72 + Math.sin(a) * .72, -.03]); } const cup = (s: number) => geo(cyl(.2, .2, .13, { c, k: GLOSS(.6) }, 14).rot(0, 0, Math.PI / 2 * s).at(-.55 * s, 1.7, -.02), cyl(.12, .12, .02, { c: glow, b: glow, k: GLOW(.65) }, 12).rot(0, 0, Math.PI / 2 * s).at(-.675 * s, 1.7, -.02)); return geo(tube(pts, .06, { c, k: GLOSS(.6) }, 7), cup(1), cup(-1)); },
  visor: (c: Col): Geo => { const g = new Geo(), N = 12, y0 = 1.6, y1 = 1.86; for (let k = 0; k <= N; k++) { const a = (k / N - .5) * 2.1, x = Math.sin(a), z = Math.cos(a); for (const y of [y0, y1]) g.v(x * .56, y, z * .585 - .02, x, 0, z, c, GLOW(.55)); } for (let k = 0; k < N; k++) { const a = k * 2; g.tri(a, a + 2, a + 1); g.tri(a + 1, a + 2, a + 3); } return g; },
  goggles: (c: Col, lens: Col, y = 2.03): Geo => geo(lathe([[.575, y - .05], [.59, y], [.575, y + .05]], { c: 0x2a2326, k: GLOSS(.3) }, 20), ...[-1, 1].map(s => geo(cyl(.17, .15, .12, { c, k: GLOSS(.6) }, 14).rot(Math.PI / 2, 0, 0).at(.19 * s, y, .52), cyl(.12, .12, .02, { c: lens, b: lens, k: GLOSS(1) }, 12).rot(Math.PI / 2, 0, 0).at(.19 * s, y, .63)))),
  glasses: (c: Col): Geo => { const ring = (x: number) => { const p: [number, number, number][] = []; for (let k = 0; k <= 12; k++) { const a = k / 12 * 6.2832; p.push([x + Math.cos(a) * .15, 1.7 + Math.sin(a) * .14, .555 - Math.abs(x + Math.cos(a) * .15) * .12]); } return tube(p, .022, { c, k: GLOSS(.8) }, 5); }; return geo(ring(.21), ring(-.21), box(.13, .03, .03, c).at(0, 1.7, .55), box(.03, .03, .3, c).rot(0, -.3, 0).at(.42, 1.7, .36), box(.03, .03, .3, c).rot(0, .3, 0).at(-.42, 1.7, .36)); },
  mask: (c: Col): Geo => { const g = new Geo(), N = 14; for (let k = 0; k <= N; k++) { const a = (k / N - .5) * 2.5, x = Math.sin(a), z = Math.cos(a), h = .13 + .05 * Math.cos(a * 2.6); for (const s of [-1, 1]) g.v(x * .555, 1.7 + s * h, z * .56 - .02, x, 0, z, c, GLOSS(.4)); } for (let k = 0; k < N; k++) { const a = k * 2; g.tri(a, a + 2, a + 1); g.tri(a + 1, a + 2, a + 3); } return g; },
  tie: (c: Col): Geo => geo(box(.12, .1, .07, c).at(0, 1.1, .36), box(.15, .36, .05, { c, b: dark(c, .85) }, .03).at(0, .74, .4)),
  bow: (c: Col): Geo => geo(box(.2, .15, .08, c, .05).at(.12, 1.06, .39), box(.2, .15, .08, c, .05).at(-.12, 1.06, .39), box(.08, .09, .1, dark(c, .8), .03).at(0, 1.09, .4)),
  pack: (c: Col, trim: Col): Geo => geo(box(.58, .6, .28, { c, b: dark(c, .7) }, .09).at(0, .6, -.48), box(.42, .24, .12, trim, .05).at(0, .64, -.63), box(.46, .1, .1, dark(c, .7), .04).at(0, 1.18, -.44)),
  roll: (c: Col, strap: Col): Geo => geo(cyl(.15, .15, .72, { c, k: GLOSS(.4) }, 12).rot(0, 0, Math.PI / 2).at(.36, .62, -.44), box(.08, .33, .33, strap, .04).at(.17, .46, -.44), box(.08, .33, .33, strap, .04).at(-.17, .46, -.44)),
  badge: (c: Col): Geo => ball(.06, { c, k: GLOSS(1) }, 6).size(1, 1.2, .5).at(.2, .98, .345),
  scarf: (c: Col): Geo => geo(lathe([[.3, 1.08], [.4, 1.13], [.4, 1.22], [.3, 1.27]], c, 16), box(.16, .5, .07, c, .03).tf(new THREE.Matrix4().makeRotationX(.35)).at(-.16, .72, -.52)),
  torch: (): Geo => { const p = handPos('r'); return geo(cyl(.055, .055, .3, { c: 0x2b2d36, k: GLOSS(.7) }, 10), cyl(.06, .1, .12, { c: 0x4b4e5a, k: GLOSS(.8) }, 10).at(0, .28, 0), cyl(.085, .085, .02, { c: 0xfff2c4, b: 0xfff2c4, k: GLOW(.8) }, 10).at(0, .4, 0)).rot(Math.PI / 2, 0, 0).at(p.x, p.y, p.z + .02); },
  radio: (): Geo => geo(box(.13, .2, .09, { c: 0x23242c, k: GLOSS(.5) }, .03).at(-.24, .84, .33), cyl(.015, .015, .16, 0x23242c, 5).at(-.2, 1.02, .33)),
  apron: (c: Col): Geo => box(.5, .5, .06, c, .03).at(0, .42, .37),
  tophat: (c: Col, band: Col): Geo => geo(lathe([[.5, 1.98], [.8, 2.0], [.82, 2.04], [.5, 2.05]], { c, k: GLOSS(.6) }, 22), lathe([[.5, 2.04], [.5, 2.16]], band, 20), lathe([[.5, 2.16], [.52, 2.62], [.5, 2.65], [0, 2.65]], { c, k: GLOSS(.6) }, 20)),
};
function cutFront(g: Geo) { const o = new Geo(); o.p = g.p; o.n = g.n; o.c = g.c; for (let k = 0; k < g.i.length; k += 3) { const z = (g.p[g.i[k] * 3 + 2] + g.p[g.i[k + 1] * 3 + 2] + g.p[g.i[k + 2] * 3 + 2]) / 3; if (z > .12) o.i.push(g.i[k], g.i[k + 1], g.i[k + 2]); } return o; }

// ---- wardrobe ----
const skin = { a: [0xf6c9a4, 0xe09a72], b: [0xc98a5e, 0xa2623f], c: [0x8d5a3c, 0x633a27], d: [0xffdcc0, 0xeaa98a] } as Record<string, [Col, Col]>;
const s2 = (c: Col, k = .68): [Col, Col] => [c, dark(c, k)];
export const CREW: Record<string, { col: Col; name: string; job: string; o: () => Outfit }> = {
  hacker: { col: 0x27d7f0, name: 'Pixel', job: 'Hacker', o: () => ({ head: 'Rogue_Head_Hooded', body: 'Rogue_Body', arms: 'Rogue', legs: 'Rogue', sw: { head: { 0: skin.c, 1: s2(0x1c1a24), 9: s2(0x1fb4d2, .5) }, body: { 8: s2(0x1c8fb0, .5), 9: s2(0x2fd3ea, .55), 5: s2(0x2a2f45), 6: s2(0x252a3e), 3: s2(0xd8f6ff), 15: s2(0x23283c) }, arms: { 8: s2(0x1c8fb0, .5), 21: s2(0x23283c), 5: s2(0x2a2f45), 9: s2(0x2fd3ea, .6) }, legs: { 19: s2(0xe9f4fa), 0: s2(0x2a2f45), 15: s2(0x2a2f45) } }, add: [['head', gear.visor(0x5ff2ff)], ['chest', gear.pack(0x23283c, 0x2fd3ea)]] }) },
  muscle: { col: 0xff7a2b, name: 'Tank', job: 'Muscle', o: () => ({ head: 'Barbarian_Head', body: 'Barbarian_Body', arms: 'Barbarian', legs: 'Mage', scale: 1.14, wide: 1.12, sw: { head: { 0: skin.a, 1: s2(0x8c3b1e) }, body: { 8: s2(0xe8641c, .6), 6: s2(0x33303c), 10: s2(0xf08a3c, .7), 15: s2(0x2c2a36), 3: s2(0xffd27a), 7: s2(0x2c2a36) }, arms: { 9: s2(0xe8641c, .6), 23: skin.a, 6: s2(0x33303c), 10: s2(0xf08a3c, .7), 3: s2(0xffd27a) }, legs: { 19: s2(0x33303c), 15: s2(0x3a3645) } }, add: [['head', gear.beret(0x2c2a36).tint(0x33303c, .4)]] }) },
  acrobat: { col: 0xff4fa3, name: 'Vix', job: 'Acrobat', o: () => ({ head: 'Rogue_Head', body: 'Knight_Body', arms: 'Mage', legs: 'Rogue', scale: .94, wide: .92, sw: { head: { 0: skin.d, 1: s2(0xe8347f, .55), 3: s2(0xffd36b) }, body: { 3: s2(0x2b2536), 7: s2(0xff4fa3, .7), 15: s2(0x1f1a29), 10: s2(0x3b3149), 8: s2(0xff4fa3), 9: s2(0xff9cc9), 6: s2(0xe8347f, .6) }, arms: { 8: s2(0x2b2536), 23: s2(0xff4fa3, .7), 4: s2(0xff4fa3, .7) }, legs: { 19: s2(0xff4fa3, .6), 0: s2(0x2b2536), 15: s2(0x1f1a29) } }, add: [['head', gear.mask(0x1f1a29)]] }) },
  talker: { col: 0xffc933, name: 'Duke', job: 'Talker', o: () => ({ head: 'Knight_Head', body: 'Mage_Body', arms: 'Mage', legs: 'Mage', sw: { head: { 0: skin.b, 1: s2(0x2a1c18) }, body: { 8: s2(0xf2b51d, .6), 18: s2(0x3d2c1c), 16: s2(0xffffff), 3: s2(0xfff0c2), 5: s2(0x3d2c1c), 15: s2(0x4a3520), 4: s2(0xfff0c2) }, arms: { 8: s2(0xf2b51d, .6), 23: skin.b, 4: s2(0xfff4dc) }, legs: { 19: s2(0x3a2417), 15: s2(0xb07f14, .6) } }, add: [['head', gear.fedora(0xf2b51d, 0x3a2417)], ['chest', gear.bow(0xd4242f)]] }) },
  safe: { col: 0xa67bff, name: 'Nana', job: 'Safecracker', o: () => ({ head: 'Mage_Head', body: 'Mage_Body', arms: 'Rogue', legs: 'Mage', scale: .95, sw: { head: { 0: skin.d, 1: s2(0xe4e0ee, .7), 9: s2(0xa67bff) }, body: { 8: s2(0x8a5cf0, .55), 18: s2(0x4b3568), 16: s2(0xffffff), 3: s2(0xe9dcff), 5: s2(0x4b3568), 15: s2(0x3a2a55), 4: s2(0xe9dcff) }, arms: { 8: s2(0x8a5cf0, .55), 21: s2(0x3a2a55), 5: s2(0xc8a8ff), 9: s2(0xc8a8ff) }, legs: { 19: s2(0x4b3568), 15: s2(0x5a4380) } }, add: [['head', gear.glasses(0x4b3568)], ['chest', gear.roll(0xc8a8ff, 0x4b3568)]] }) },
  driver: { col: 0x6fe04a, name: 'Gears', job: 'Driver', o: () => ({ head: 'Knight_Head', body: 'Rogue_Body', arms: 'Rogue', legs: 'Rogue', sw: { head: { 0: skin.a, 1: s2(0xb4491f, .6) }, body: { 8: s2(0x3f9b2f, .5), 9: s2(0xf4f1e2, .75), 5: s2(0x26303a), 6: s2(0x26303a), 3: s2(0xffffff), 15: s2(0x26303a) }, arms: { 8: s2(0x3f9b2f, .5), 21: s2(0x26303a), 5: s2(0xf4f1e2, .75), 9: s2(0xf4f1e2, .75) }, legs: { 19: s2(0x26303a), 0: s2(0x3a4552), 15: s2(0x3a4552) } }, add: [['head', gear.cap(0x4fc036, 0x26303a)], ['head', gear.goggles(0x26303a, 0xffd36b, 1.98)]] }) },
};
const guardSw = (coat: Col, trim: Col, sk: [Col, Col], hair: Col): Outfit['sw'] => ({ head: { 0: sk, 1: s2(hair) }, body: { 8: s2(coat, .55), 18: s2(0x2a2c38), 16: s2(0xffffff), 3: s2(trim), 5: s2(0x1b1c26), 15: s2(0x1d2030), 4: s2(trim) }, arms: { 8: s2(coat, .55), 23: sk, 4: s2(trim) }, legs: { 19: s2(0x17181f), 15: s2(0x262b40) } });
export const CAST: Record<string, () => Outfit> = {
  guard: () => ({ head: 'Knight_Head', body: 'Mage_Body', arms: 'Mage', legs: 'Mage', sw: guardSw(0x3d56a8, 0xc7d2ee, skin.a, 0x4a2e1f), add: [['head', gear.policeCap(0x33488f, 0x1b1f33, 0xffd257)], ['chest', gear.tie(0x1b1f33)], ['chest', gear.badge(0xffd257)], ['hips', gear.radio()], ['handslot.r', gear.torch()]] }),
  guard2: () => ({ head: 'Barbarian_Head', body: 'Mage_Body', arms: 'Mage', legs: 'Mage', scale: 1.04, sw: guardSw(0x3d56a8, 0xc7d2ee, skin.c, 0x2a201c), add: [['head', gear.policeCap(0x33488f, 0x1b1f33, 0xffd257)], ['chest', gear.badge(0xffd257)], ['handslot.r', gear.torch()]] }),
  elite: () => ({ head: 'Knight_Head', body: 'Knight_Body', arms: 'Knight', legs: 'Knight', scale: 1.05, sw: { head: { 0: skin.b, 1: s2(0x17181f) }, body: { 3: s2(0x2f323f), 7: s2(0xb8323c), 15: s2(0x1b1c26), 10: s2(0x4a4e60), 8: s2(0xb8323c), 9: s2(0x8b90a5), 6: s2(0x1b1c26) }, arms: { 3: s2(0x2f323f), 4: s2(0x1b1c26), 7: s2(0xb8323c), 6: s2(0x1b1c26) }, legs: { 3: s2(0x2f323f), 7: s2(0x4a4e60), 15: s2(0x1b1c26), 6: s2(0x17181f) } }, add: [['head', gear.beret(0xb8323c)], ['head', gear.mask(0x17181f)], ['handslot.r', gear.torch()]] }),
  chief: () => ({ head: 'Barbarian_Head', body: 'Mage_Body', arms: 'Mage', legs: 'Mage', scale: 1.12, wide: 1.15, sw: guardSw(0x7a2436, 0xffd257, skin.d, 0xb9b4c4), add: [['head', gear.policeCap(0x7a2436, 0x2a1018, 0xffd257)], ['chest', gear.badge(0xffd257)], ['handslot.r', gear.torch()]] }),
};
const guest = (head: string, sk: [Col, Col], hair: Col, coat: Col, trim: Col, legs: Col, add: [string, Geo][]): Outfit => ({ head, body: 'Mage_Body', arms: 'Mage', legs: 'Mage', sw: { head: { 0: sk, 1: s2(hair), 9: s2(trim), 3: s2(0xffd257) }, body: { 8: s2(coat, .6), 18: s2(dark(coat, .6)), 16: s2(0xffffff), 3: s2(trim), 5: s2(dark(legs, .8)), 15: s2(legs), 4: s2(trim) }, arms: { 8: s2(coat, .6), 23: sk, 4: s2(trim) }, legs: { 19: s2(0x1f1a22), 15: s2(legs) } }, add });
Object.assign(CAST, {
  guest1: () => guest('Rogue_Head', skin.a, 0x5a2d18, 0xc0356b, 0xffe2ee, 0x7a1f45, []), guest2: () => guest('Knight_Head', skin.c, 0x1a1418, 0x2c2c38, 0xffffff, 0x20202a, [['chest', gear.bow(0x17171d)]]),
  guest3: () => guest('Mage_Head', skin.d, 0xd9b46a, 0x2f8f86, 0xe6fff9, 0x1e5b58, []), guest4: () => guest('Barbarian_Head', skin.b, 0x6a625c, 0x6a4a9c, 0xf0e4ff, 0x3a2a55, [['head', gear.tophat(0x2a2333, 0xa67bff)]]),
  waiter: () => guest('Knight_Head', skin.d, 0xa86a34, 0xf2efe8, 0x2a2333, 0x23202b, [['chest', gear.bow(0x23202b)], ['chest', gear.apron(0x23202b)]]), scientist: () => guest('Mage_Head', skin.b, 0x2a1c18, 0xf4f8fa, 0x9fd8e6, 0x37475a, [['head', gear.glasses(0x23262f)]]),
  worker: () => guest('Barbarian_Head', skin.a, 0x7a4a24, 0xe8a02c, 0xfff0c2, 0x35507a, [['head', gear.cap(0xf4c02c, 0xf4c02c)]]), clerk: () => guest('Rogue_Head', skin.c, 0x1f171a, 0x4a6fae, 0xdce8fb, 0x2b3550, [['chest', gear.tie(0xd4242f)]]),
});

// ---- posing ----
const F: Record<string, number> = {}; const Q = new THREE.Quaternion(), R = new THREE.Quaternion(), V = new THREE.Vector3(), W = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0);
export class Rig {
  group = new THREE.Group(); bones: THREE.Bone[] = []; skel: THREE.Skeleton; meshes: THREE.SkinnedMesh[] = []; crouch = 0; lean = 0; headTurn = 0;
  constructor(geom: THREE.BufferGeometry, mats: THREE.Material[], scale = 1, wide = 1) {
    rig(); const bs = bones(); for (const b of bs) { const x = new THREE.Bone(); x.position.fromArray(b.t); x.quaternion.fromArray(b.r); this.bones.push(x); } bs.forEach((b, i) => { if (b.p >= 0) this.bones[b.p].add(this.bones[i]); });
    this.skel = new THREE.Skeleton(this.bones, bindI.map(m => m.clone())); this.group.add(this.bones[0]);
    for (const m of mats) { const s = new THREE.SkinnedMesh(geom, m); s.bind(this.skel, new THREE.Matrix4()); s.frustumCulled = false; this.meshes.push(s); this.group.add(s); } this.group.scale.set(.52 * scale * wide, .52 * scale, .52 * scale * wide);
  }
  /** Blend a list of [clip, seconds, weight, loop?, upper body only?] into the bones. */
  pose(list: [string, number, number, boolean?, boolean?][]) {
    const N = this.bones.length; let first = true, acc = 0;
    for (const [name, time, w, loop = true, upper = false] of list) {
      if (w <= .001) continue; const c = clip(name), len = c.f - 1; let f = time * 30; f = loop ? ((f % len) + len) % len : Math.min(len, Math.max(0, f)); const a = Math.min(len, Math.floor(f)), b = Math.min(len, a + 1), k = f - a; const t = first ? 1 : upper ? w : w / (acc + w); if (!upper) acc += w;
      for (let i = 0; i < N; i++) { if (upper && (i < 2 || i > 14)) continue; const o = (a * N + i) * 4, p = (b * N + i) * 4; Q.set(c.rot[o] / 32767, c.rot[o + 1] / 32767, c.rot[o + 2] / 32767, c.rot[o + 3] / 32767).normalize(); R.set(c.rot[p] / 32767, c.rot[p + 1] / 32767, c.rot[p + 2] / 32767, c.rot[p + 3] / 32767).normalize(); Q.slerp(R, k); if (first) this.bones[i].quaternion.copy(Q); else this.bones[i].quaternion.slerp(Q, t); }
      for (let i = 0; i < N; i++) { if (upper && (i < 2 || i > 14)) continue; const j = c.tb.indexOf(i); if (j >= 0) { const o = (a * c.tb.length + j) * 3, p = (b * c.tb.length + j) * 3; V.set(c.tr[o], c.tr[o + 1], c.tr[o + 2]).lerp(W.set(c.tr[p], c.tr[p + 1], c.tr[p + 2]), k); } else V.fromArray(bones()[i].t); if (first) this.bones[i].position.copy(V); else this.bones[i].position.lerp(V, t); } first = false;
    }
    if (this.crouch > .01) { const k = this.crouch; const b = (n: string, a: number) => this.bones[B[n]].quaternion.multiply(Q.setFromAxisAngle(X, a * k)); this.bones[1].position.y -= .13 * k; b('spine', .3); b('chest', .28); b('head', -.42); b('upperleg.l', -.55); b('upperleg.r', -.55); b('lowerleg.l', .95); b('lowerleg.r', .95); b('foot.l', -.4); b('foot.r', -.4); }
    if (this.headTurn) this.bones[B.head].quaternion.multiply(Q.setFromAxisAngle(V.set(0, 1, 0), this.headTurn));
  }
  hand(side: 'l' | 'r', out: THREE.Vector3) { return out.setFromMatrixPosition(this.bones[B['handslot.' + side]].matrixWorld); }
  dispose() { this.skel.dispose(); }
}
export const clipLen = (n: string) => F[n] ??= (clip(n).f - 1) / 30;

// ---- bought outfits: the same cut in new cloth ----
export const wear: Record<string, string | undefined> = {};
export const OUTFITS: { id: string; name: string; cost: number }[] = [{ id: '', name: 'Work clothes', cost: 0 }, { id: 'midnight', name: 'Midnight', cost: 6000 }, { id: 'ivory', name: 'Ivory gala', cost: 12000 }, { id: 'ruby', name: 'Ruby velvet', cost: 18000 }, { id: 'gold', name: 'Solid gold', cost: 60000 }];
export function variant(o: Outfit, v?: string): Outfit { if (!v) return o; const f = (c: Col): Col => { const l = ((c >> 16 & 255) * .3 + (c >> 8 & 255) * .6 + (c & 255) * .1) / 255; if (v === 'midnight') return l > .62 ? c : mix(c, 0x1a1828, .82); if (v === 'ivory') return l < .3 ? mix(c, 0x5a5568, .7) : mix(c, 0xf6f0e2, .8); if (v === 'ruby') return l > .75 ? 0xffd88a : mix(0x3a0818, 0xc8203c, Math.min(1, l * 1.6)); return mix(0x7a4410, 0xffd75a, Math.min(1, l * 1.5 + .15)); }; const w = (s?: Swap): Swap | undefined => s && Object.fromEntries(Object.entries(s).map(([k, [a, b, g]]) => [k, [f(a), b == null ? undefined : f(b), v === 'gold' ? GLOSS(.85) : g]])) as Swap; return { ...o, sw: { ...o.sw, body: w(o.sw.body), arms: { ...w(o.sw.arms), ...(o.arms === 'Rogue' ? {} : { 23: o.sw.arms![23]! } as Swap) }, legs: w(o.sw.legs) } }; }
