// Moving people: turns what the simulation says into blended animation.
import * as THREE from 'three';
import { CAST, CREW, Rig, clipLen, dress, type Outfit } from './people';
import { ghostMat, worldMat } from './material';
import { M, type Guard, type Thief } from '../sim/world';
import { wrap } from '../sim/dmath';
import { Geo, box, ball, lathe, tube, cyl, geo, GLOSS, dark, type Col } from './kit';
import { fix } from './material';
const strides: Record<string, number> = {};
/** How far one loop of a walk really carries the feet, so they never slide. */
function stride(name: string, geom: THREE.BufferGeometry) { if (strides[name]) return strides[name]; const r = new Rig(geom, []); let lo = 9, hi = -9; const v = new THREE.Vector3(); for (let k = 0; k < 24; k++) { r.pose([[name, k / 24 * clipLen(name), 1]]); r.group.updateMatrixWorld(true); v.setFromMatrixPosition(r.bones[17].matrixWorld); lo = Math.min(lo, v.z); hi = Math.max(hi, v.z); } return strides[name] = Math.max(.35, (hi - lo) * (name.startsWith('Run') ? 2.5 : 2)); }
const geoms = new Map<string, THREE.BufferGeometry>(); const geomOf = (k: string, o: () => Outfit) => { let g = geoms.get(k); if (!g) geoms.set(k, g = dress(o())); return g; };
const ACT: Record<string, [string, boolean, number]> = { take: ['PickUp', false, 1.6], give: ['Use_Item', false, 2.2], unlock: ['Interact', false, 2.4], pick: ['Interact', true, .8], crack: ['Interact', true, .7], case: ['Interact', false, 1.2], smash: ['2H_Melee_Attack_Chop', false, 1.9], ko: ['Unarmed_Melee_Attack_Punch_A', false, 2.6], toss: ['Throw', false, 2.6], hack: ['Spellcasting', true, 1.2], term: ['Spellcasting', true, 1.4], talk: ['Cheer', true, .55], switch: ['1H_Ranged_Aiming', true, 1], fuse: ['Interact', true, 1.4], drop: ['PickUp', false, 2.4], clock: ['PickUp', false, 2], drag: ['PickUp', false, 2], stash: ['PickUp', false, 2], hide: ['Dodge_Forward', false, 1.5], leave: ['Cheer', false, 1.4], vent: ['Dodge_Forward', false, .6], dash: ['Dodge_Forward', false, 1] };
export class Actor {
  rig: Rig; g: THREE.Group; x = 0; z = 0; a = 0; px = 0; pz = 0; pa = 0; ph = 0; w = { idle: 1, walk: 0, run: 0 }; aw = 0; acName = ''; acT = 0; crouch = 0; idleT = Math.random() * 3; flash = { value: 0 }; rim: THREE.Color; first = true; vis = 1; fade = { value: 1 }; upW = 0; geom: THREE.BufferGeometry; speed = 0;
  constructor(public key: string, public ghost: boolean, col: Col, public thief = false) {
    const mk = thief ? CREW[key].o : CAST[key]; const o = mk(); this.geom = geomOf((thief ? 't:' : 'c:') + key, mk); const c = new THREE.Color(col); this.rim = ghost ? c : c.clone().multiplyScalar(thief ? .38 : .3); let mats: THREE.Material[];
    if (ghost) { const gm = ghostMat(c.clone().multiplyScalar(1.15), this.fade), pre = ghostMat(c, this.fade); pre.colorWrite = false; pre.depthWrite = true; mats = [pre, gm]; } else mats = [worldMat({ rim: this.rim, flash: this.flash })];
    this.rig = new Rig(this.geom, mats, o.scale, o.wide); this.g = this.rig.group; if (ghost) { this.rig.meshes[0].renderOrder = 4; this.rig.meshes[1].renderOrder = 5; } else for (const m of this.rig.meshes) { m.castShadow = true; m.receiveShadow = true; }
  }
  /** New simulation step: remember where we were. */
  mark(x: number, z: number, a: number) { if (this.first || Math.hypot(x - this.x, z - this.z) > 1.2) { this.px = x; this.pz = z; this.pa = a; this.first = false; } else { this.px = this.x; this.pz = this.z; this.pa = this.a; } this.x = x; this.z = z; this.a = a; }
  place(f: number, dt: number, act: { name: string; t: number; loop: boolean } | null, o: { crouch?: number; upper?: string; fall?: number; sit?: boolean; lie?: number; hide?: boolean; lift?: number; steady?: boolean } = {}) {
    const x = this.px + (this.x - this.px) * f, z = this.pz + (this.z - this.pz) * f, a = this.pa + wrap(this.a - this.pa) * f; const g = this.g; const d = Math.hypot(x - g.position.x, z - g.position.z); const v = d > 1 || dt <= 0 ? 0 : d / dt; this.speed += (Math.min(v, 6) - this.speed) * Math.min(1, dt * 14);
    g.position.set(x, o.lift ?? 0, z); g.rotation.y = a; const k = Math.min(1, dt * 11), run = this.speed > 2.75 ? 1 : 0, walk = this.speed > .25 && !run ? 1 : 0; this.w.run += (run - this.w.run) * k; this.w.walk += (walk - this.w.walk) * k; this.w.idle += (1 - run - walk - this.w.idle) * k; this.crouch += ((o.crouch ?? 0) - this.crouch) * k; this.rig.crouch = this.crouch; this.idleT += dt;
    const sc = this.g.scale.y / .52, sw = stride('Walking_A', this.geom), sr = stride('Running_A', this.geom); if (d < 1) this.ph += d / ((this.w.run > .5 ? sr : sw) * sc); const L: [string, number, number, boolean?, boolean?][] = [['Idle', this.idleT, Math.max(.001, this.w.idle)], ['Walking_A', this.ph * clipLen('Walking_A'), this.w.walk], ['Running_A', this.ph * clipLen('Running_A'), this.w.run]];
    if (act) { if (act.name !== this.acName) { this.acName = act.name; } this.acT = act.t; this.aw += (1 - this.aw) * Math.min(1, dt * 16); } else this.aw += (0 - this.aw) * Math.min(1, dt * 9);
    this.upW += ((o.upper ? 1 : 0) - this.upW) * k; if (o.upper) L.push([o.upper, o.steady ? .4 : this.idleT * .4, this.upW, true, true]); let list = L; if (this.aw > .02 && this.acName) { const rest = 1 - this.aw; list = L.map(q => [q[0], q[1], q[2] * (q[4] ? rest : rest), q[3], q[4]] as any); list.splice(3, 0, [this.acName, this.acT, this.aw, act?.loop ?? false]); }
    if (o.fall != null) list = [['Death_A', o.fall, 1, false]]; if (o.lie != null) list = [['Lie_Idle', o.lie, 1]]; if (o.sit) list = [['Sit_Floor_Idle', this.idleT, 1]]; this.rig.pose(list); g.visible = !o.hide;
  }
  dispose() { this.rig.dispose(); for (const m of this.rig.meshes) (m.material as THREE.Material).dispose(); }
}
export function thiefPose(a: Actor, t: Thief, tick: number, f: number, dt: number) {
  let act: { name: string; t: number; loop: boolean } | null = null; if (t.act && ACT[t.act.k]) { const [n, loop, sp] = ACT[t.act.k]; act = { name: n, t: (t.act.p + f) / 60 * sp, loop }; } if (t.dash > 0) act = { name: 'Dodge_Forward', t: (27 - t.dash + f) / 60, loop: false }; if (t.caught) act = { name: 'Sit_Floor_Idle', t: tick / 60, loop: true }; if (t.car) act = { name: '2H_Ranged_Aiming', t: tick / 60, loop: true }; if (t.broken) act = { name: 'Hit_B', t: ((tick - t.brokenT) / 60 * .8) % 1.6, loop: true };
  a.place(f, dt, act, { crouch: t.mode === M.SNEAK || t.act?.k === 'crack' ? 1 : 0, upper: t.heavy >= 0 || t.body >= 0 ? '2H_Ranged_Aiming' : undefined, hide: t.out || t.hid >= 0 || (t.act?.k === 'vent' && t.act.p > 22) });
}
export function guardPose(a: Actor, g: Guard, tick: number, f: number, dt: number) {
  let act: { name: string; t: number; loop: boolean } | null = null; if (g.st === 'talk') act = { name: 'Cheer', t: tick / 60 * .4, loop: true }; if (g.st === 'fix' && g.v === 0 && g.t > 0) act = { name: 'Interact', t: g.t / 60, loop: true }; if (g.st === 'chase' && g.t < 26) act = { name: 'Hit_A', t: g.t / 60 * 1.4, loop: false };
  a.place(f, dt, act, { fall: g.st === 'ko' ? 3 : undefined, sit: g.st === 'sleep', hide: g.hidden, upper: !g.civ && !act && g.st !== 'ko' ? '1H_Ranged_Aiming' : undefined, steady: true });
}
/** A chunky guard dog, animated by hand (the packs have none). */
export class Dog {
  g = new THREE.Group(); parts: Record<string, THREE.Object3D> = {}; x = 0; z = 0; a = 0; px = 0; pz = 0; pa = 0; ph = 0; first = true; speed = 0; mat = worldMat({ rim: new THREE.Color(.25, .2, .15) }); dead: THREE.BufferGeometry[] = []; key = 'dog'; ghost = false;
  constructor() {
    const fur = { c: 0x6a4230, b: 0x3a241f, k: GLOSS(.25) }, tan = { c: 0xd9995a, b: 0x9a6236, k: GLOSS(.25) }, blk = { c: 0x2a2028, k: GLOSS(.5) }; const mk = (n: string, q: Geo, x: number, y: number, z: number, par: THREE.Object3D = this.g) => { const b = fix(q.build()); this.dead.push(b); const o = new THREE.Mesh(b, this.mat); o.castShadow = o.receiveShadow = true; const h = new THREE.Group(); h.position.set(x, y, z); h.add(o); par.add(h); this.parts[n] = h; return h; };
    const body = mk('body', geo(box(.26, .25, .52, fur, .1, 2).at(0, -.12, 0), box(.22, .12, .44, tan, .05).at(0, -.14, .03), lathe([[.135, 0], [.145, .02], [.135, .045]], { c: 0xd4243c, k: GLOSS(.6) }, 14).rot(1.2, 0, 0).at(0, .1, .22), ball(.035, { c: 0xffd05a, k: GLOSS(1) }, 7).at(0, -.02, .32)), 0, .36, 0);
    const head = mk('head', geo(box(.25, .23, .23, fur, .08, 2).at(0, -.05, .04), box(.14, .11, .17, tan, .045, 2).at(0, -.05, .2), ball(.032, blk, 8).at(0, .04, .3), ...[-1, 1].map(s => geo(ball(.024, blk, 7).at(.07 * s, .1, .145), ball(.028, tan, 7).size(1, .6, .5).at(.07 * s, .145, .14), lathe([[.055, 0], [.045, .07], [0, .15]], fur, 6).size(1, 1, .5).rot(-.15, 0, -.2 * s).at(.085 * s, .15, .02)))), 0, .16, .27, body); void head;
    mk('tail', tube([[0, 0, 0], [0, .08, -.09], [0, .2, -.12]], .032, fur, 7), 0, .06, -.25, body); for (const [n, x, z] of [['fl', .085, .17], ['fr', -.085, .17], ['bl', .085, -.18], ['br', -.085, -.18]] as const) mk(n, geo(cyl(.05, .055, .25, fur, 9).at(0, -.25, 0), box(.095, .06, .12, tan, .025).at(0, -.27, .02)), x, .27, z);
    this.g.scale.setScalar(1.12);
  }
  mark(x: number, z: number, a: number) { if (this.first || Math.hypot(x - this.x, z - this.z) > 1.2) { this.px = x; this.pz = z; this.pa = a; this.first = false; } else { this.px = this.x; this.pz = this.z; this.pa = this.a; } this.x = x; this.z = z; this.a = a; }
  pose(gd: Guard, tick: number, f: number, dt: number) { const x = this.px + (this.x - this.px) * f, z = this.pz + (this.z - this.pz) * f; const d = Math.hypot(x - this.g.position.x, z - this.g.position.z); if (d < 1) { this.ph += d * 7.5; this.speed += (Math.min(6, dt > 0 ? d / dt : 0) - this.speed) * Math.min(1, dt * 12); } this.g.position.set(x, 0, z); this.g.rotation.y = this.pa + wrap(this.a - this.pa) * f; const P = this.parts, k = Math.min(1, this.speed / 1.2), run = this.speed > 2.5, t = tick / 60, A = run ? .95 : .55; P.fl.rotation.x = Math.sin(this.ph) * A * k; P.br.rotation.x = Math.sin(this.ph + (run ? .6 : 0)) * A * k; P.fr.rotation.x = Math.sin(this.ph + (run ? .4 : Math.PI)) * A * k; P.bl.rotation.x = Math.sin(this.ph + (run ? 1 : Math.PI)) * A * k; P.body.position.y = .36 + Math.abs(Math.sin(this.ph)) * .03 * k; P.body.rotation.x = run ? Math.sin(this.ph) * .12 : 0; P.tail.rotation.z = Math.sin(t * (gd.st === 'eat' ? 22 : 7)) * .5; P.head.rotation.x = gd.st === 'eat' && gd.v === 0 ? .9 + Math.sin(t * 12) * .15 : gd.st === 'sleep' ? .6 : Math.sin(t * 1.7) * .06; P.head.rotation.y = gd.st === 'search' || gd.st === 'hm' ? Math.sin(t * 5) * .5 : Math.sin(t * .9) * .2 * (1 - k); this.g.visible = !gd.hidden; if (gd.st === 'sleep') { P.body.position.y = .17; for (const n of ['fl', 'fr', 'bl', 'br']) P[n].rotation.x = 1.35; } }
  dispose() { this.dead.forEach(d => d.dispose()); this.mat.dispose(); }
}
void dark;
