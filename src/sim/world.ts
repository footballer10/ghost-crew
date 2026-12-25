// The whole heist as a fixed 60-steps-a-second simulation. Same level + same takes = exactly the same result, every time.
import { C, ray, type Box, type Ent, type EntDef, type Level, type Role, T as WALLT } from './level';
import { ITEMS } from './items';
import { angTo, clamp, cos, hyp, PI, rng, sin, turn, wrap } from './dmath';
export const HZ = 60, DT = 1 / HZ, R = .24;
export const SPEED = { sneak: 1.15, walk: 2.15, run: 3.55 }; export const enum M { SNEAK, WALK, RUN }
export interface Input { mx: number; mz: number; mode: M; use: boolean; abil: boolean; toss: boolean }
export const NOIN: Input = { mx: 0, mz: 0, mode: M.WALK, use: false, abil: false, toss: false };
export type ActK = 'take' | 'give' | 'unlock' | 'pick' | 'crack' | 'smash' | 'ko' | 'drag' | 'drop' | 'toss' | 'hack' | 'talk' | 'vent' | 'lift' | 'hide' | 'switch' | 'fuse' | 'term' | 'case' | 'dash' | 'rc' | 'honk' | 'clock' | 'leave' | 'stash';
export interface Act { t: number; k: ActK; e: number; dur: number; ok: boolean; a?: number; n?: number }
/** What one thief did: where they were each step, and every action. */
export interface Take { role: Role; x: number[]; z: number[]; a: number[]; s: number[]; acts: Act[]; car?: { t: number; x: number[]; z: number[] }[]; rewinds?: number }
export interface Thief { role: Role; live: boolean; x: number; z: number; a: number; v: number; mode: M; act: (Act & { p: number; need?: number; lvl?: number; spin?: number; miss?: number }) | null; carry: number[]; heavy: number; body: number; hid: number; out: boolean; caught: number; cur: number; ai: number; lag: number; broken: string; brokenT: number; dash: number; cool: number; uses: number; car: { x: number; z: number; a: number; t: number } | null; shown: number; seenBy: number; dx: number; dz: number; blend: number }
export type GS = 'patrol' | 'wait' | 'hm' | 'look' | 'chase' | 'search' | 'talk' | 'ko' | 'eat' | 'fix' | 'sleep' | 'flee';
export interface Guard { e: number; civ: boolean; kind: string; x: number; z: number; a: number; v: number; st: GS; pi: number; path: number[]; pp: number; t: number; sus: number[]; tgt: number; lx: number; lz: number; back: number; talkCd: number; radio: number; alert: number; hidden: boolean; carry: number; look: number }
export interface Item { e: number; st: 0 | 1 | 2 | 3 | 4; by: number; x: number; z: number; y: number; vx: number; vz: number; vy: number; from: number; ring: number; hx: number; hz: number }
export interface ES { on: number; off: number; open: number; lock: boolean; a: number; sus: number[]; hold: boolean; t: number }
export interface Ev { k: string; x?: number; z?: number; r?: number; who?: number; by?: number; e?: number; s?: string }
export interface Log { t: number; k: 'seen' | 'alarm' | 'caught' | 'broken' | 'ko' | 'loot' | 'got' | 'out' | 'noise' | 'trip'; who?: number; by?: number; x: number; z: number; s?: string }
export interface State { tick: number; th: Thief[]; g: Guard[]; it: Item[]; es: ES[]; alarm: number; alarms: number; spotted: boolean; touched: boolean; dark: Record<string, number>; log: Log[]; seed: number; loot: number; lost: boolean }
export interface Mods { fast?: number; sharp?: number; noGadgets?: boolean }

const D = (e: Ent) => e.d as any;
export class World {
  s!: State; ev: Ev[] = []; dyn: number[] = []; pass: Uint8Array; items: number[] = []; ents: Ent[]; takes: (Take | null)[]; live = -1; rec: Take | null = null; sprung = 1;
  constructor(public L: Level, takes: (Take | null)[], roles: Role[], live = -1, public mods: Mods = {}) {
    this.ents = L.ents; this.takes = takes; this.live = live; L.solids.forEach((b, i) => { if (b.ent != null) this.dyn.push(i); });
    this.pass = new Uint8Array(L.w * L.h); for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) { const c = L.cell[y * L.w + x]; if (c === C.FLOOR) this.pass[y * L.w + x] = this.fits(x + .5, y + .5, .2, true) ? 1 : 0; else if (c === C.DOOR) this.pass[y * L.w + x] = 2; }
    for (const e of L.ents) if (e.d.t === 'weak') this.pass[e.cy * L.w + e.cx] = 2;
    const es: ES[] = this.ents.map(() => ({ on: 0, off: 0, open: 0, lock: false, a: 0, sus: roles.map(() => 0), hold: false, t: 0 })); const it: Item[] = [], g: Guard[] = [];
    const item = (e: Ent, st: 0 | 4) => { this.items.push(e.i); it.push({ e: e.i, st, by: -1, x: e.x, z: e.z, y: D(e).stand ? 1 : 0, vx: 0, vz: 0, vy: 0, from: -1, ring: 0, hx: e.x, hz: e.z }); };
    for (const e of this.ents) {
      const d = e.d; if (d.t === 'door') { es[e.i].lock = !!d.lock && !d.open; if (d.open) es[e.i].hold = d.lock === 'bars' || d.lock === 'shut'; } if (d.t === 'item') item(e, (d as any).inside != null ? 4 : 0);
      if (d.t === 'guard' || d.t === 'civ') { const p = d.path.replace(/[^\w*]/g, '').split('').map(ch => { const q = L.points[ch]; if (!q) throw new Error(`${L.def.id}: no point ${ch}`); return Math.floor(q[1]) * L.w + Math.floor(q[0]); }); const x = p[0] % L.w + .5, z = Math.floor(p[0] / L.w) + .5; g.push({ e: e.i, civ: d.t === 'civ', kind: d.t === 'civ' ? 'civ' : d.kind ?? 'guard', x, z, a: e.r, v: 0, st: d.t === 'guard' && d.asleep ? 'sleep' : 'wait', pi: 0, path: [], pp: 0, t: Math.round((d.wait ?? 1) * HZ), sus: roles.map(() => 0), tgt: -1, lx: x, lz: z, back: 0, talkCd: 0, radio: d.t === 'guard' && d.radio ? Math.round(d.radio * HZ) : 0, alert: 0, hidden: false, carry: -1, look: 0 }); this.route.push(p); }
      if (d.t === 'cam') es[e.i].a = e.r;
    }
    g.forEach((q, gi) => { const c = D(this.ents[q.e]).carry; if (c) { const n = it.findIndex(i => this.ents[i.e].id === c); if (n < 0) throw new Error(`${L.def.id}: guard carries unknown ${c}`); it[n].st = 1; it[n].by = -2 - gi; q.carry = n; } });
    const starts = this.ents.filter(e => e.d.t === 'start'); if (!starts.length) throw new Error(L.def.id + ': no start');
    const th = roles.map((role, i): Thief => { const s = starts[i % starts.length], tk = takes[i]; const x = tk?.x.length ? tk.x[0] : s.x + (i >= starts.length ? .35 : 0), z = tk?.z.length ? tk.z[0] : s.z; return { role, live: i === live, x, z, a: s.r, v: 0, mode: M.WALK, act: null, carry: [], heavy: -1, body: -1, hid: -1, out: false, caught: 0, cur: 0, ai: 0, lag: 0, broken: '', brokenT: 0, dash: 0, cool: 0, uses: role === 'safe' ? 2 : role === 'driver' ? 2 : 99, car: null, shown: 0, seenBy: -1, dx: 0, dz: 0, blend: 0 }; });
    if (live >= 0) this.rec = { role: roles[live], x: [], z: [], a: [], s: [], acts: [] };
    this.s = { tick: 0, th, g, it, es, alarm: 0, alarms: 0, spotted: false, touched: false, dark: {}, log: [], seed: 7, loot: 0, lost: false };
  }
  route: number[][] = [];
  // ---------- space ----------
  off = (b: Box) => b.ent != null && this.passable(b.ent);
  passable(i: number) { const d = this.ents[i].d, e = this.s.es[i]; return d.t === 'door' ? e.open > 0 || e.hold : d.t === 'weak' ? e.on > 0 : false; }
  fits(x: number, z: number, r: number, still = false, low = 0) {
    const L = this.L; const x0 = Math.max(0, Math.floor(x - r)), x1 = Math.min(L.w - 1, Math.floor(x + r)), y0 = Math.max(0, Math.floor(z - r)), y1 = Math.min(L.h - 1, Math.floor(z + r));
    for (let y = y0; y <= y1; y++) for (let q = x0; q <= x1; q++) { if (L.cell[y * L.w + q] === C.VOID) return false; for (const i of L.grid[y * L.w + q]) { const b = L.solids[i]; if (b.h <= low || (b.ent != null && (still ? this.isGate(b.ent) : this.off(b)))) continue; const dx = x - clamp(x, b.x0, b.x1), dz = z - clamp(z, b.z0, b.z1); if (dx * dx + dz * dz < r * r) return false; } } return true;
  }
  isGate(i: number) { const t = this.ents[i].d.t; return t === 'door' || t === 'weak'; }
  /** Slide a circle out of everything solid. */
  push(o: { x: number; z: number }, r: number, low = 0) {
    const L = this.L; for (let n = 0; n < 3; n++) { let hit = false; const x0 = Math.max(0, Math.floor(o.x - r)), x1 = Math.min(L.w - 1, Math.floor(o.x + r)), y0 = Math.max(0, Math.floor(o.z - r)), y1 = Math.min(L.h - 1, Math.floor(o.z + r));
      for (let y = y0; y <= y1; y++) for (let q = x0; q <= x1; q++) { if (L.cell[y * L.w + q] === C.VOID) { const dx = o.x - clamp(o.x, q, q + 1), dz = o.z - clamp(o.z, y, y + 1), d = dx * dx + dz * dz; if (d < r * r && d > 0) { const l = Math.sqrt(d); o.x += dx / l * (r - l); o.z += dz / l * (r - l); hit = true; } } for (const i of L.grid[y * L.w + q]) { const b = L.solids[i]; if (b.h <= low || this.off(b)) continue; const nx = clamp(o.x, b.x0, b.x1), nz = clamp(o.z, b.z0, b.z1); let dx = o.x - nx, dz = o.z - nz; const d2 = dx * dx + dz * dz; if (d2 >= r * r) continue; hit = true; if (d2 > 1e-9) { const l = Math.sqrt(d2); o.x = nx + dx / l * r; o.z = nz + dz / l * r; } else { const a = o.x - b.x0, c = b.x1 - o.x, e = o.z - b.z0, f = b.z1 - o.z, m = Math.min(a, c, e, f); if (m === a) o.x = b.x0 - r; else if (m === c) o.x = b.x1 + r; else if (m === e) o.z = b.z0 - r; else o.z = b.z1 + r; } } } if (!hit) break; }
  }
  sees(x0: number, z0: number, x1: number, z1: number, crouch = false) {
    const dx = x1 - x0, dz = z1 - z0, d = hyp(dx, dz); if (d < .01) return true; if (ray(this.L, x0, z0, dx / d, dz / d, d, this.off) < d - .01) return false;
    if (crouch) for (const b of this.L.solids) { if (b.sight || b.h < .45 || this.off(b)) continue; if (Math.abs(x1 - (b.x0 + b.x1) / 2) > 2 + (b.x1 - b.x0) / 2 || Math.abs(z1 - (b.z0 + b.z1) / 2) > 2 + (b.z1 - b.z0) / 2) continue; if (this.cross(x0, z0, x1, z1, b)) return false; } return true;
  }
  private cross(x0: number, z0: number, x1: number, z1: number, b: Box) { let a = 0, c = 1; for (const [p, d, l, h] of [[x0, x1 - x0, b.x0, b.x1], [z0, z1 - z0, b.z0, b.z1]]) { if (Math.abs(d) < 1e-9) { if (p < l || p > h) return false; continue; } let t0 = (l - p) / d, t1 = (h - p) / d; if (t0 > t1) [t0, t1] = [t1, t0]; a = Math.max(a, t0); c = Math.min(c, t1); if (a > c) return false; } return true; }
  roomAt(x: number, z: number) { const L = this.L, i = L.room[clamp(Math.floor(z), 0, L.h - 1) * L.w + clamp(Math.floor(x), 0, L.w - 1)]; return i < 0 ? null : L.rooms[i]; }
  isDark(x: number, z: number) { const r: any = this.roomAt(x, z); return !!r && ((r.g && this.s.dark[r.g] > 0) || r.unlit); }
  /** Shortest walk over cells; returns cells after the first. */
  find(x0: number, z0: number, x1: number, z1: number, dog = false): number[] {
    const L = this.L, W = L.w, st = Math.floor(z0) * W + Math.floor(x0); let gl = Math.floor(z1) * W + Math.floor(x1); if (!this.pass[gl]) { let b = 1e9, bi = gl; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) { const k = gl + y * W + x; if (this.pass[k]) { const d = (k % W + .5 - x1) ** 2 + (Math.floor(k / W) + .5 - z1) ** 2; if (d < b) { b = d; bi = k; } } } gl = bi; } if (st === gl) return [gl];
    const open = (k: number) => { if (!this.pass[k]) return false; if (this.pass[k] === 1) return true; const e = L.grid[k].map(i => L.solids[i].ent).find(i => i != null); if (e == null) return true; const d = D(this.ents[e]); if (this.passable(e)) return true; if (d.t === 'weak') return false; return !dog && d.lock !== 'vault' && d.lock !== 'shut' && d.lock !== 'bars'; };
    const cost = new Map<number, number>([[st, 0]]), from = new Map<number, number>(), h = (k: number) => { const dx = Math.abs(k % W - gl % W), dy = Math.abs(Math.floor(k / W) - Math.floor(gl / W)); return Math.max(dx, dy) + .41 * Math.min(dx, dy); }; const q: [number, number][] = [[h(st), st]]; let n = 0;
    while (q.length && n++ < 4000) { let bi = 0; for (let i = 1; i < q.length; i++) if (q[i][0] < q[bi][0]) bi = i; const [, k] = q.splice(bi, 1)[0]; if (k === gl) { const out = [gl]; let c = gl; while (from.has(c)) { c = from.get(c)!; if (c !== st) out.push(c); } return out.reverse(); } const c0 = cost.get(k)!, x = k % W, y = Math.floor(k / W); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= L.h) continue; const t = Y * W + X; if (!open(t) || (dx && dy && (this.pass[y * W + X] !== 1 || this.pass[Y * W + x] !== 1 || this.pass[t] === 2 || this.pass[k] === 2))) continue; const c = c0 + (dx && dy ? 1.41 : 1); if (c < (cost.get(t) ?? 1e9)) { cost.set(t, c); from.set(t, k); q.push([c + h(t) * 1.001, t]); } } } return [];
  }
  // ---------- what can this thief do here? ----------
  /** Best thing for the Use key, or null. */
  option(ti: number): { k: ActK; e: number; label: string; dur: number; x: number; z: number; no?: string } | null {
    const s = this.s, t = s.th[ti]; if (t.out || t.caught || t.act || t.hid >= 0 || t.car) return null; let best: any = null, bs = 1e9; const fx = sin(t.a), fz = cos(t.a);
    const cand = (x: number, z: number, reach: number, k: ActK, e: number, label: string, dur: number, no?: string, pri = 0) => { const dx = x - t.x, dz = z - t.z, d = hyp(dx, dz); if (d > reach) return; const f = d > .05 ? (dx * fx + dz * fz) / d : 1; const sc = d - f * .5 - pri + (no ? .8 : 0); if (sc < bs) { bs = sc; best = { k, e, label, dur, x, z, no }; } };
    const near = (e: Ent) => { let w = .5, d = .5; const b = this.L.solids.find(q => q.ent == null && e.x > q.x0 - .01 && e.x < q.x1 + .01 && e.z > q.z0 - .01 && e.z < q.z1 + .01 && q.h > .2 && q.h !== 1.2); if (b) { w = (b.x1 - b.x0) / 2; d = (b.z1 - b.z0) / 2; } return [clamp(t.x, e.x - w, e.x + w), clamp(t.z, e.z - d, e.z + d)]; };
    if (t.body >= 0) { const hd = this.ents.find(e => e.d.t === 'hide' && hyp(e.x - t.x, e.z - t.z) < 1.3); return hd ? { k: 'stash', e: hd.i, label: 'Hide the guard', dur: 30, x: hd.x, z: hd.z } : { k: 'drop', e: -1, label: 'Put down', dur: 12, x: t.x, z: t.z }; }
    s.it.forEach((it, i) => { if (it.e < 0) return; const d = D(this.ents[it.e]); if (it.st === 0) { const df = ITEMS[d.n]; const hv = !!(df.heavy || d.heavy); if (hv && t.role !== 'muscle') cand(it.x, it.z, 1.15, 'take', i, 'Too heavy', 0, 'Only the Muscle can lift this'); else if (hv ? t.heavy >= 0 : t.carry.length >= 3) cand(it.x, it.z, 1.15, 'take', i, 'Hands full', 0, 'Hands full'); else cand(it.x, it.z, 1.15, 'take', i, 'Take ' + this.name(i), hv ? 45 : 16, undefined, .25); } });
    for (const e of this.ents) {
      const d = D(e), q = s.es[e.i]; if (hyp(e.x - t.x, e.z - t.z) > 2.4) continue;
      switch (d.t) {
        case 'door': if (q.lock && !q.hold && q.open <= 0) { if (d.lock === 'card') { const has = t.carry.find(c => D(this.ents[s.it[c].e]).card === (d.card ?? 'blue')); if (has != null) cand(e.x, e.z, 1.2, 'unlock', e.i, 'Swipe the ' + (d.card ?? 'blue') + ' card', 24); else cand(e.x, e.z, 1.2, 'unlock', e.i, 'Locked', 0, `Needs the ${d.card ?? 'blue'} keycard`); } else if (d.lock === 'key') { const has = t.carry.find(c => D(this.ents[s.it[c].e]).n === 'key'); if (has != null) cand(e.x, e.z, 1.2, 'unlock', e.i, 'Unlock', 24); else if (t.role === 'safe') cand(e.x, e.z, 1.2, 'pick', e.i, 'Pick the lock', 130); else cand(e.x, e.z, 1.2, 'unlock', e.i, 'Locked', 0, 'The Safecracker can pick this'); } else if (d.lock === 'code') cand(e.x, e.z, 1.2, 'unlock', e.i, 'Electronic lock', 0, 'The Hacker can open this'); else if (d.lock === 'vault') { if (t.role === 'safe') cand(e.x, e.z, 1.2, 'crack', e.i, 'Crack the vault', 0); else cand(e.x, e.z, 1.2, 'crack', e.i, 'Vault door', 0, 'The Safecracker can crack this'); } else cand(e.x, e.z, 1.2, 'unlock', e.i, 'Shut tight', 0, d.needs ? 'Two switches at the same time' : 'Something else opens this'); } break;
        case 'safe': if (!q.on) { const [x, z] = near(e); if (t.role === 'safe') cand(x, z, .9, 'crack', e.i, 'Crack the safe', 0); else cand(x, z, .9, 'crack', e.i, 'Safe', 0, 'The Safecracker can crack this'); } break;
        case 'glasscase': if (!q.on) { const [x, z] = near(e); if (t.role === 'safe') cand(x, z, .9, 'case', e.i, 'Open the case quietly', 75); else cand(x, z, .9, 'case', e.i, 'Smash the glass', 14); } break;
        case 'switch': cand(e.x, e.z, 1.05, 'switch', e.i, d.hold ? 'Hold the lever' : 'Pull the switch', d.hold ? 0 : 18); break;
        case 'fuse': if (!(s.dark[d.g] > 0)) cand(e.x, e.z, 1.05, 'fuse', e.i, 'Cut the power', 40); break;
        case 'term': if (!q.on) cand(e.x, e.z, 1.15, 'term', e.i, t.role === 'hacker' ? 'Hack the computer' : 'Computer', t.role === 'hacker' ? 90 : 0, t.role === 'hacker' ? undefined : 'The Hacker can use this'); break;
        case 'vent': cand(e.x, e.z, .95, 'vent', e.i, t.role === 'acrobat' ? 'Crawl in' : 'Air vent', t.role === 'acrobat' ? 60 : 0, t.role !== 'acrobat' ? 'Only the Acrobat fits' : t.heavy >= 0 ? 'Hands full' : undefined); break;
        case 'lift': cand(e.x, e.z, .8, 'lift', e.i, 'Take the lift', Math.round((d.secs ?? 2) * HZ)); break;
        case 'hide': if (t.heavy < 0 && !s.th.some((o, i) => i !== ti && o.hid === e.i)) { const [x, z] = near(e); cand(x, z, .95, 'hide', e.i, 'Hide', 14, undefined, -.3); } break;
        case 'weak': if (!q.on) cand(e.x, e.z, 1.2, 'smash', e.i, 'Cracked wall', 0, t.role === 'muscle' ? 'Use your ability to smash it' : 'The Muscle can break this'); break;
        case 'exit': if ((s.tick > 150 || t.carry.length) && Math.abs(e.x - t.x) < (d.w ?? 1) / 2 + .35 && Math.abs(e.z - t.z) < (d.h ?? 1) / 2 + .35) cand(t.x, t.z, 9, 'leave', e.i, t.carry.length || t.heavy >= 0 ? 'Escape with the loot' : 'Leave the building', 20, undefined, .3); break;
      }
    }
    s.th.forEach((o, i) => { if (i === ti || o.out || o.caught || o.hid >= 0 || !t.carry.length || o.carry.length >= 3) return; cand(o.x, o.z, 1.25, 'give', i, `Hand over ${this.name(t.carry[t.carry.length - 1])}`, 14, undefined, .1); });
    if (t.role === 'muscle' && t.heavy < 0) s.g.forEach((g, i) => { if (g.st === 'ko' && !g.hidden && g.kind !== 'dog') cand(g.x, g.z, 1, 'drag', i, 'Drag the guard', 24); });
    return best;
  }
  name(i: number) { const d = D(this.ents[this.s.it[i].e]); return d.n === 'card' ? `the ${d.card ?? 'blue'} keycard` : ITEMS[d.n].label; }
  /** What the ability key would do right now. */
  power(ti: number): { k: ActK; e: number; label: string; dur: number; x: number; z: number; no?: string } | null {
    const s = this.s, t = s.th[ti]; if (t.out || t.caught || t.act || t.hid >= 0 || t.body >= 0) return null; const fx = sin(t.a), fz = cos(t.a); let best: any = null, bs = 1e9; const cand = (x: number, z: number, reach: number, k: ActK, e: number, label: string, dur: number, wide = -.2) => { const dx = x - t.x, dz = z - t.z, d = hyp(dx, dz); if (d > reach) return; const f = d > .05 ? (dx * fx + dz * fz) / d : 1; if (f < wide && d > .9) return; const sc = d - f * 1.6; if (sc < bs) { bs = sc; best = { k, e, label, dur, x, z }; } };
    if (t.role === 'hacker') { for (const e of this.ents) { const d = D(e), q = s.es[e.i]; if (d.t === 'cam' && q.off < 30) cand(e.x, e.z, 6.5, 'hack', e.i, 'Loop the camera', 50); else if (d.t === 'laser' && q.off < 30) cand((e.x + this.L.by[d.to].x) / 2, (e.z + this.L.by[d.to].z) / 2, 6, 'hack', e.i, 'Kill the laser', 50); else if (d.t === 'door' && d.lock === 'code' && q.lock && q.open <= 0) cand(e.x, e.z, 6, 'hack', e.i, 'Open the lock', 60); } return best ?? { k: 'hack', e: -1, label: 'Hack', dur: 0, x: t.x, z: t.z, no: 'Nothing to hack nearby' }; }
    if (t.role === 'muscle') { if (t.heavy >= 0) return { k: 'ko', e: -1, label: 'Hands full', dur: 0, x: t.x, z: t.z, no: 'Hands full' }; s.g.forEach((g, i) => { if (g.st !== 'ko' && g.kind !== 'dog' && !g.hidden) cand(g.x, g.z, 1.15, 'ko', i, g.civ ? 'Bonk' : 'Knock out', 16, .1); }); for (const e of this.ents) { const d = D(e), q = s.es[e.i]; if (d.t === 'weak' && !q.on) cand(e.x, e.z, 1.35, 'smash', e.i, 'Smash the wall', 40); else if (d.t === 'door' && d.lock === 'key' && q.lock && q.open <= 0) cand(e.x, e.z, 1.35, 'smash', e.i, 'Kick the door in', 26); } return best ?? { k: 'ko', e: -1, label: 'Knock out', dur: 0, x: t.x, z: t.z, no: 'Get right behind a guard' }; }
    if (t.role === 'acrobat') return { k: 'dash', e: -1, label: 'Dive roll', dur: 27, x: t.x, z: t.z, no: t.heavy >= 0 ? 'Hands full' : t.cool > 0 ? 'Catching breath' : undefined };
    if (t.role === 'talker') { s.g.forEach((g, i) => { if (g.kind !== 'dog' && g.talkCd <= 0 && !['ko', 'chase', 'talk', 'sleep', 'flee'].includes(g.st) && this.sees(t.x, t.z, g.x, g.z)) cand(g.x, g.z, 2.1, 'talk', i, 'Chat them up', 900, -.7); }); return best ?? { k: 'talk', e: -1, label: 'Chat', dur: 0, x: t.x, z: t.z, no: 'Get close to someone calm' }; }
    if (t.role === 'safe') return { k: 'clock', e: -1, label: `Alarm clock (${t.uses})`, dur: 26, x: t.x, z: t.z, no: t.uses > 0 ? undefined : 'No clocks left' };
    if (t.car) return { k: 'honk', e: -1, label: 'Honk', dur: 0, x: t.car.x, z: t.car.z };
    return { k: 'rc', e: -1, label: `Toy car (${t.uses})`, dur: 0, x: t.x, z: t.z, no: t.uses > 0 ? undefined : 'No cars left' };
  }
  // ---------- one step ----------
  step(inp: Input = NOIN) {
    const s = this.s; this.ev.length = 0; for (let i = 0; i < s.th.length; i++) { const t = s.th[i]; if (t.out || t.caught) continue; if (t.live) this.human(i, inp); else if (this.takes[i]) this.ghost(i); }
    this.things(); for (let i = 0; i < s.g.length; i++) this.guard(i); this.watch(); s.tick++;
    if (this.rec && this.live >= 0) { const t = s.th[this.live], r = this.rec; if (r.x.length < s.tick && !t.caught) { r.x.push(Math.round(t.x * 512) / 512); r.z.push(Math.round(t.z * 512) / 512); r.a.push(Math.round(t.a * 40) / 40); r.s.push(t.mode | (t.dash > 0 ? 4 : 0) | (t.v > .1 ? 8 : 0)); t.x = r.x[r.x.length - 1]; t.z = r.z[r.z.length - 1]; } }
  }
  noise(x: number, z: number, r: number, who = -1, why = '') {
    if (r <= 0) return; const s = this.s; this.ev.push({ k: 'noise', x, z, r, who, s: why });
    for (const g of s.g) { if (g.st === 'ko' || g.hidden) continue; let d = hyp(g.x - x, g.z - z); if (d > .8 && ray(this.L, g.x, g.z, (x - g.x) / d, (z - g.z) / d, d, this.off) < d - .02) d *= 1.7; if (g.kind === 'dog') d *= .7; if (d > r) continue; if (g.st === 'sleep') { if (d > r * .45) continue; g.st = 'wait'; g.t = 60; continue; } if (g.st === 'chase' || g.st === 'talk' || g.st === 'eat' || g.st === 'flee') continue; if (g.civ) { if (why === 'break' || why === 'alarm') this.panic(g, x, z); else { g.a = angTo(x - g.x, z - g.z); } continue; } g.lx = x; g.lz = z; if (g.st !== 'hm') { g.st = 'hm'; g.t = 30; this.ev.push({ k: 'huh', x: g.x, z: g.z }); } g.path = []; }
  }
  alarmOn(x: number, z: number, why: string, who = -1) { const s = this.s; if (s.alarm <= 0) { s.alarms++; this.ev.push({ k: 'alarm', x, z, s: why }); s.log.push({ t: s.tick, k: 'alarm', x, z, who, s: why }); } s.alarm = 20 * HZ; s.spotted = true; for (const g of s.g) { if (g.st === 'sleep') { g.st = 'wait'; g.t = 20; } if (g.civ && g.st !== 'ko') this.panic(g, x, z); else if (!g.civ && ['patrol', 'wait', 'hm', 'look'].includes(g.st)) { const d = hyp(g.x - x, g.z - z); if (d < 9 || g.kind === 'chief') { g.st = 'look'; g.lx = x; g.lz = z; g.path = []; g.t = 0; } g.alert = 25 * HZ; } } }
  panic(g: Guard, x: number, z: number) { if (g.st === 'flee' || g.st === 'ko') return; g.st = 'flee'; g.t = 8 * HZ; g.lx = x; g.lz = z; g.path = []; this.ev.push({ k: 'scream', x: g.x, z: g.z }); }
  private startAct(ti: number, o: { k: ActK; e: number; dur: number }) { const t = this.s.th[ti]; const a: Act = { t: this.s.tick, k: o.k, e: o.e, dur: o.dur, ok: false }; t.act = { ...a, p: 0 }; if (o.k === 'crack') { const d = D(this.ents[o.e]); t.act.need = 2 + (d.hard ?? 1); t.act.lvl = 0; t.act.spin = 0; t.act.miss = 0; t.act.dur = 1e6; } if (o.k === 'switch' && D(this.ents[o.e]).hold) t.act.dur = 1e6; return a; }
  private human(i: number, inp: Input) {
    const s = this.s, t = s.th[i], r = this.rec!; if (t.cool > 0) t.cool--;
    let mx = inp.mx, mz = inp.mz; const l = hyp(mx, mz); if (l > 1) { mx /= l; mz /= l; } const moving = l > .15;
    if (t.car) { this.drive(i, mx, mz, inp); t.v = 0; return; }
    if (t.dash > 0) { t.dash--; const v = 5.4 * DT * (t.dash > 6 ? 1 : .5); t.x += t.dx * v; t.z += t.dz * v; this.push(t, R, .56); if (t.dash === 0) { this.push(t, R); this.endAct(i, true); } t.v = 5; return; }
    if (t.act) {
      const a = t.act; const lock = ['take', 'give', 'toss', 'vent', 'lift', 'ko', 'leave', 'smash', 'drop', 'clock', 'stash', 'drag'].includes(a.k); a.p++;
      if (moving && !lock && a.p > 8) { this.endAct(i, a.k === 'talk' || a.k === 'switch' && a.dur > 1e5); } else {
        if (a.k === 'crack') { const zone = this.dial(i); a.spin = (a.spin! + .012 + .003 * a.lvl!) % 1; if (inp.use && a.p > 12) { const d = Math.abs(((a.spin! - zone + 1.5) % 1) - .5); if (d < .09) { a.lvl!++; this.ev.push({ k: 'tick', x: t.x, z: t.z, r: a.lvl }); if (a.lvl! >= a.need!) this.endAct(i, true); } else { a.miss!++; this.ev.push({ k: 'miss', x: t.x, z: t.z }); this.noise(t.x, t.z, 2.2, i); if (a.lvl! > 0) a.lvl!--; } } }
        else if (a.k === 'talk') { const g = s.g[a.e]; this.pocket(i, a); if (g.st !== 'talk' || a.p >= a.dur) this.endAct(i, true); }
        else if (a.p >= a.dur) this.endAct(i, true);
        t.v = 0; return;
      }
    }
    if (t.hid >= 0) { if (moving) { t.hid = -1; this.ev.push({ k: 'unhide', x: t.x, z: t.z }); } else { t.v = 0; return; } }
    if (inp.use) { const o = this.option(i); if (o) { if (o.no) { this.ev.push({ k: 'nope', x: t.x, z: t.z, s: o.no, who: i }); } else { r.acts.push(this.startAct(i, o)); this.begin(i); return; } } }
    if (inp.abil) { const o = this.power(i); if (o) { if (o.no) this.ev.push({ k: 'nope', x: t.x, z: t.z, s: o.no, who: i }); else { const a = this.startAct(i, o); if (o.k === 'dash') { t.dx = moving ? mx / Math.min(1, l) : sin(t.a); t.dz = moving ? mz / Math.min(1, l) : cos(t.a); const q = hyp(t.dx, t.dz); t.dx /= q; t.dz /= q; t.a = angTo(t.dx, t.dz); t.dash = 27; t.cool = 55; } r.acts.push(a); this.begin(i); return; } } }
    if (inp.toss && (t.carry.length || t.heavy >= 0)) { const a = this.startAct(i, { k: t.heavy >= 0 ? 'drop' : 'toss', e: -1, dur: t.heavy >= 0 ? 20 : 14 }); a.a = t.a; t.act!.a = t.a; r.acts.push(a); return; }
    t.mode = (t.heavy >= 0 || t.body >= 0) && inp.mode === M.RUN ? M.WALK : inp.mode; let v = moving ? (t.mode === M.SNEAK ? SPEED.sneak : t.mode === M.RUN ? SPEED.run : SPEED.walk) : 0; if (t.role === 'acrobat') v *= 1.08; if (t.heavy >= 0) v *= .8; if (t.body >= 0) v *= .6;
    t.v += (v - t.v) * .3; if (moving) t.a = turn(t.a, angTo(mx, mz), .24); if (t.v > .05 && moving) { const q = t.v * DT; t.x += mx * q / Math.max(.001, hyp(mx, mz)); t.z += mz * q / Math.max(.001, hyp(mx, mz)); this.push(t, R); } this.steps(i);
  }
  /** Three seconds of charm and whatever the guard carries is ours. */
  private pocket(i: number, a: { p: number; e: number }) { const g = this.s.g[a.e], t = this.s.th[i]; if (a.p !== 180 || g.st !== 'talk' || g.carry < 0 || t.carry.length >= 3) return; const n = g.carry; g.carry = -1; this.s.it[n].by = i; t.carry.push(n); this.swap('pocket', n, i, i, t.x, t.z); }
  /** Something changed hands: a sparkle, a line on screen and a gold mark on the timeline. */
  private swap(k: string, n: number, who: number, by: number, x: number, z: number) { const s = ITEMS[D(this.ents[this.s.it[n].e]).n].label; this.ev.push({ k, x, z, who, by, s }); this.s.log.push({ t: this.s.tick, k: 'got', who, x, z, s }); }
  /** Where the sweet spot of the lock dial is for the current pin. */
  dial(i: number) { const a = this.s.th[i].act!; return ((a.e * 37 + a.lvl! * 61 + 23) % 100) / 100; }
  private steps(i: number) { const s = this.s, t = s.th[i]; if (t.v < .3) return; if (s.tick % (t.mode === M.RUN ? 16 : 24) === 0) { const rm = this.roomAt(t.x, t.z); let r = t.mode === M.RUN ? 4.2 : t.mode === M.WALK ? 1.5 : 0; if (rm?.noisy) r = t.mode === M.SNEAK ? 1.8 : r * 1.7 + 1; else if (rm?.floor?.startsWith('carpet')) r *= .55; if (t.role === 'acrobat') r *= .6; if (t.heavy >= 0) r += 1; this.ev.push({ k: 'step', x: t.x, z: t.z, r: t.mode, who: i, s: rm?.floor }); if (r > 0) this.noise(t.x, t.z, r, i, 'step'); } }
  /** Things that take effect as soon as an action starts. */
  private begin(i: number) { const s = this.s, t = s.th[i], a = t.act!; const face = (x: number, z: number) => { if (hyp(x - t.x, z - t.z) > .05) t.a = angTo(x - t.x, z - t.z); };
    if (a.k === 'take') { const it = s.it[a.e]; if (it) face(it.x, it.z); } else if (['give'].includes(a.k)) face(s.th[a.e].x, s.th[a.e].z); else if (['talk', 'ko', 'drag'].includes(a.k)) { const g = s.g[a.e]; face(g.x, g.z); if (a.k === 'talk') { g.st = 'talk'; g.tgt = i; g.path = []; g.sus[i] = 0; g.t = a.dur; } } else if (!['toss', 'dash', 'leave', 'clock', 'rc', 'drop', 'vent', 'lift', 'honk'].includes(a.k) && a.e >= 0) face(this.ents[a.e].x, this.ents[a.e].z);
    if (a.k === 'rc') { t.uses--; t.car = { x: t.x + sin(t.a) * .35, z: t.z + cos(t.a) * .35, a: t.a, t: 15 * HZ }; if (t.live) { (this.rec!.car ??= []).push({ t: s.tick, x: [], z: [] }); this.endAct(i, true); } } if (a.k === 'clock') t.uses--; this.ev.push({ k: 'act', s: a.k, x: t.x, z: t.z, who: i, e: a.e }); }
  private endAct(i: number, ok: boolean) { const s = this.s, t = s.th[i], a = t.act!; t.act = null; if (t.live && this.rec) { const r = this.rec.acts[this.rec.acts.length - 1]; r.dur = Math.max(1, s.tick - r.t); r.ok = ok; } if (ok) this.apply(i, a); else this.ev.push({ k: 'cancel', x: t.x, z: t.z, who: i }); if (a.k === 'talk') { const g = s.g[a.e]; if (g.st === 'talk' && g.tgt === i) { g.st = 'wait'; g.t = 50; g.talkCd = 8 * HZ; g.tgt = -1; } } if (a.k === 'switch') s.es[a.e].on = D(this.ents[a.e]).hold ? 0 : s.es[a.e].on; }
  private does(ids: string, on: boolean, secs = 0) { for (const id of ids.split(/[ ,]+/)) { const e = this.L.by[id]; if (!e) throw new Error(`${this.L.def.id}: nothing called ${id}`); const q = this.s.es[e.i], d = D(e); if (d.t === 'door') { if (d.lock === 'shut' || d.lock === 'bars' || d.lock === 'vault' || secs === 0) { if (secs) q.open = Math.max(q.open, secs); else q.hold = on; } else if (on) q.open = Math.max(q.open, secs || 30); } else if (d.t === 'laser' || d.t === 'cam') q.off = on ? Math.max(q.off, secs || 2) : q.off; else if (d.t === 'lamp' && d.g) this.s.dark[d.g] = on ? secs || 2 : 0; } }
  /** An action finished: change the world. */
  private apply(i: number, a: Act) {
    const s = this.s, t = s.th[i], e = a.e >= 0 ? this.ents[a.e] : null, q = a.e >= 0 ? s.es[a.e] : null; this.ev.push({ k: 'done', s: a.k, x: t.x, z: t.z, who: i, e: a.e });
    switch (a.k) {
      case 'take': { const it = s.it[a.e], d = D(this.ents[it.e]); it.st = 1; it.by = i; if (ITEMS[d.n].heavy || d.heavy) t.heavy = a.e; else t.carry.push(a.e); if (d.alarm && t.role !== 'safe') this.alarmOn(t.x, t.z, 'The stand was wired', i); if (ITEMS[d.n].v) s.log.push({ t: s.tick, k: 'loot', who: i, x: t.x, z: t.z, s: this.name(a.e) }); break; }
      case 'give': { const o = s.th[a.e]; const n = t.carry.pop(); if (n != null && !o.out) { o.carry.push(n); s.it[n].by = a.e; this.swap('handoff', n, a.e, i, (t.x + o.x) / 2, (t.z + o.z) / 2); } break; }
      case 'toss': { const n = t.carry.pop(); if (n != null) { const it = s.it[n], an = a.a ?? t.a; it.st = 2; it.by = -1; it.from = i; it.x = t.x; it.z = t.z; it.y = .8; it.vx = sin(an) * 6.2; it.vz = cos(an) * 6.2; it.vy = 2.5; } break; }
      case 'drop': if (t.body >= 0) { s.g[t.body].hidden = false; t.body = -1; } else if (t.heavy >= 0) { const it = s.it[t.heavy]; it.st = 0; it.by = -1; it.x = t.x + sin(t.a) * .3; it.z = t.z + cos(t.a) * .3; it.y = 0; this.push(it, .15); t.heavy = -1; this.noise(t.x, t.z, 2.5, i); } break;
      case 'unlock': case 'pick': q!.lock = false; q!.open = 60; break;
      case 'crack': if (e!.d.t === 'door') { q!.lock = false; q!.hold = true; } else { q!.on = 1; this.spill(e!); } break;
      case 'case': q!.on = 1; this.spill(e!); if (t.role !== 'safe') { this.noise(e!.x, e!.z, 6, i, 'break'); q!.on = 2; this.ev.push({ k: 'glass', x: e!.x, z: e!.z }); if (D(e!).wired) this.alarmOn(e!.x, e!.z, 'The case was wired', i); } break;
      case 'smash': q!.on = 1; q!.lock = false; if (e!.d.t === 'door') q!.hold = true; this.noise(e!.x, e!.z, e!.d.t === 'door' ? 5 : 6.5, i, 'break'); this.ev.push({ k: 'crash', x: e!.x, z: e!.z, e: a.e }); break;
      case 'ko': { const g = s.g[a.e]; if (hyp(g.x - t.x, g.z - t.z) < 1.5 && g.st !== 'ko') { g.st = 'ko'; g.t = 45 * HZ; g.v = 0; g.path = []; g.sus.fill(0); s.touched = true; s.log.push({ t: s.tick, k: 'ko', who: i, x: g.x, z: g.z }); this.noise(t.x, t.z, 1.8, i); this.ev.push({ k: 'bonk', x: g.x, z: g.z, by: a.e }); if (g.carry >= 0) { const it = s.it[g.carry]; it.st = 0; it.by = -1; it.x = g.x; it.z = g.z; it.y = 0; g.carry = -1; } } break; }
      case 'drag': t.body = a.e; break;
      case 'stash': s.g[t.body].hidden = true; s.g[t.body].t = 1e9; s.g[t.body].x = e!.x; s.g[t.body].z = e!.z; t.body = -1; break;
      case 'hack': { const d = D(e!), n = 10 * HZ; if (d.t === 'door') q!.open = Math.max(q!.open, n); else q!.off = n; break; }
      case 'vent': case 'lift': { const o = this.L.by[D(e!).to]; if (!o) throw new Error(this.L.def.id + ': vent leads nowhere'); t.x = o.x; t.z = o.z; if (a.k === 'lift') { const oz = this.L.cell[(o.cy + 1) * this.L.w + o.cx] === C.FLOOR ? .1 : 0; t.z += oz; } this.push(t, R); break; }
      case 'hide': t.hid = a.e; break;
      case 'switch': { const d = D(e!); if (!d.hold) { q!.on = Math.round((d.secs ?? 8) * HZ); this.does(d.does, true, q!.on); } break; }
      case 'fuse': { const d = D(e!); s.dark[d.g] = Math.round((d.secs ?? 18) * HZ); for (const o of this.ents) if ((o.d.t === 'cam' || o.d.t === 'laser') && (o.d as any).g === d.g) s.es[o.i].off = Math.max(s.es[o.i].off, s.dark[d.g]); let bg = -1, b = 14; s.g.forEach((g, n) => { const dd = hyp(g.x - e!.x, g.z - e!.z); if (!g.civ && g.kind !== 'dog' && ['patrol', 'wait', 'hm', 'look'].includes(g.st) && dd < b) { b = dd; bg = n; } }); if (bg >= 0) { const g = s.g[bg]; g.st = 'fix'; g.lx = e!.x; g.lz = e!.z; g.path = []; g.t = 0; } this.ev.push({ k: 'dark', x: e!.x, z: e!.z }); break; }
      case 'term': { const d = D(e!); q!.on = 1; this.does(d.does, true, d.secs ? d.secs * HZ : 0); break; }
      case 'clock': { s.it.push({ e: -1, st: 0, by: -1, x: t.x, z: t.z, y: 0, vx: 0, vz: 0, vy: 0, from: i, ring: 6 * HZ, hx: 0, hz: 0 }); break; }
      case 'leave': { t.out = true; for (const n of [...t.carry, t.heavy]) if (n >= 0) { const it = s.it[n]; it.st = 3; const d = D(this.ents[it.e]); s.loot += d.v ?? ITEMS[d.n].v; } s.log.push({ t: s.tick, k: 'out', who: i, x: t.x, z: t.z }); this.ev.push({ k: 'out', x: t.x, z: t.z, who: i }); break; }
    }
  }
  private spill(e: Ent) { const s = this.s; for (const it of s.it) if (it.e >= 0 && (this.ents[it.e].d as any).inside === e.id && it.st === 4) { it.st = 0; it.y = .6; } }
  private drive(i: number, mx: number, mz: number, inp: Input) {
    const s = this.s, t = s.th[i], c = t.car!, r = this.rec!.car![this.rec!.car!.length - 1]; c.t--; if (hyp(mx, mz) > .15) { c.a = turn(c.a, angTo(mx, mz), .2); c.x += sin(c.a) * 3.6 * DT; c.z += cos(c.a) * 3.6 * DT; this.push(c, .13); if (s.tick % 20 === 0) this.noise(c.x, c.z, 1.4, -1, 'car'); } r.x.push(Math.round(c.x * 512) / 512); r.z.push(Math.round(c.z * 512) / 512); c.x = r.x[r.x.length - 1]; c.z = r.z[r.z.length - 1];
    if (inp.abil || inp.toss) { this.rec!.acts.push({ t: s.tick, k: 'honk', e: -1, dur: 1, ok: true }); this.honk(c); } if (inp.use || c.t <= 0) { t.car = null; this.ev.push({ k: 'carend', x: c.x, z: c.z }); }
  }
  private honk(c: { x: number; z: number }) { this.ev.push({ k: 'honk', x: c.x, z: c.z }); this.noise(c.x, c.z, 7, -1, 'honk'); }
  // ---------- ghosts ----------
  private fail(i: number, why: string) { const s = this.s, t = s.th[i]; t.broken = why; t.brokenT = s.tick; t.v = 0; t.act = null; s.log.push({ t: s.tick, k: 'broken', who: i, x: t.x, z: t.z, s: why }); this.ev.push({ k: 'broken', x: t.x, z: t.z, who: i, s: why }); }
  /** Can this recorded action happen right now? Empty string means yes. */
  private why(i: number, a: Act): string {
    const s = this.s, t = s.th[i]; const e = a.e >= 0 && a.e < this.ents.length ? this.ents[a.e] : null, q = e && s.es[a.e];
    switch (a.k) {
      case 'take': { const it = s.it[a.e]; if (!it) return 'It was not there'; if (it.st !== 0 || hyp(it.x - t.x, it.z - t.z) > 1.6) return `${cap(this.name(a.e))} was not there`; return ''; }
      case 'give': { const o = s.th[a.e]; if (!t.carry.length) return 'Had nothing to hand over'; return o.out || hyp(o.x - t.x, o.z - t.z) > 1.7 ? 'Nobody was there to take it' : ''; }
      case 'toss': return t.carry.length ? '' : 'Had nothing to throw';
      case 'unlock': { if (!q!.lock) return ''; const d = D(e!); return t.carry.some(c => { const n = D(this.ents[s.it[c].e]); return d.lock === 'key' ? n.n === 'key' : n.card === (d.card ?? 'blue'); }) ? '' : `Did not have the ${d.lock === 'key' ? 'key' : (d.card ?? 'blue') + ' keycard'}`; }
      case 'ko': { const g = s.g[a.e]; return g.st === 'ko' ? '' : hyp(g.x - t.x, g.z - t.z) > 1.6 ? 'The guard was not there' : ''; }
      case 'talk': { const g = s.g[a.e]; return g.st === 'ko' ? '' : hyp(g.x - t.x, g.z - t.z) > 2.9 || g.st === 'chase' ? 'Nobody there to talk to' : ''; }
      case 'drag': { const g = s.g[a.e]; return g.st !== 'ko' || hyp(g.x - t.x, g.z - t.z) > 1.7 ? 'There was no guard to drag' : ''; }
      case 'stash': return t.body < 0 ? 'Had no guard to hide' : ''; case 'hide': return s.th.some((o, n) => n !== i && o.hid === a.e) ? 'Someone was already hiding there' : ''; default: return '';
    }
  }
  private ghost(i: number) {
    const s = this.s, t = s.th[i], k = this.takes[i]!; if (t.broken) { t.v = 0; return; } if (t.cool > 0) t.cool--; let n = t.cur < s.tick ? 2 : 1; if (t.cur >= k.x.length) { t.v = 0; if (!t.out && t.cur === k.x.length) { t.cur++; } return; }
    t.v = 0; while (n-- > 0 && t.cur < k.x.length && !t.out) {
      const c = t.cur; if (t.act) { t.act.p++; if (t.act.k === 'talk') this.pocket(i, t.act); if (c >= t.act.t + t.act.dur) { const a = t.act; t.act = null; if (a.k === 'talk') { const g = s.g[a.e]; if (g.st === 'talk' && g.tgt === i) { g.st = 'wait'; g.t = 50; g.talkCd = 8 * HZ; g.tgt = -1; } } if (a.k === 'switch') s.es[a.e].on = 0; if (a.ok) this.apply(i, a); if (t.out) return; } }
      const a = k.acts[t.ai]; if (a && c >= a.t && !t.act) { const no = this.why(i, a); if (no) { if (++t.lag > 150) this.fail(i, no); return; } t.lag = 0; t.ai++; if (a.k === 'honk') { if (t.car) this.honk(t.car); } else { t.act = { ...a, p: 0 }; if (a.k === 'dash') t.dash = a.dur; this.begin(i); if (a.k === 'rc') t.act = null; } }
      const nx = k.x[c], nz = k.z[c], sb = k.s[c], d = hyp(nx - t.x, nz - t.z); if (d > .0005 && d < 1 && !(sb & 4)) { let hit = -1; for (const q of this.dyn) { const b = this.L.solids[q]; if (this.off(b)) continue; const dx = nx - clamp(nx, b.x0, b.x1), dz = nz - clamp(nz, b.z0, b.z1); if (dx * dx + dz * dz < (R - .06) ** 2) hit = b.ent!; } if (hit >= 0) { if (++t.lag > 150) this.fail(i, this.ents[hit].d.t === 'door' ? 'The door was locked' : 'The wall was still there'); return; } } t.lag = 0;
      if (t.hid >= 0 && d > .01) t.hid = -1; t.x = nx; t.z = nz; t.a = k.a[c]; t.mode = (sb & 3) as M; t.dash = sb & 4 ? Math.max(1, t.dash - 1) : 0; t.v = sb & 8 ? (sb & 4 ? 5 : t.mode === M.SNEAK ? SPEED.sneak : t.mode === M.RUN ? SPEED.run : SPEED.walk) : 0; t.cur++;
      if (k.car) { const m = k.car.find(q => c >= q.t && c < q.t + q.x.length); if (m) { const j = c - m.t; t.car ??= { x: m.x[0], z: m.z[0], a: t.a, t: 1 }; const dx = m.x[j] - t.car.x, dz = m.z[j] - t.car.z; if (hyp(dx, dz) > .01) t.car.a = angTo(dx, dz); t.car.x = m.x[j]; t.car.z = m.z[j]; } else if (t.car && !k.car.some(q => q.t === c)) t.car = null; }
    } this.steps(i);
  }
  // ---------- doors, cameras, lasers, plates, thrown things ----------
  private things() {
    const s = this.s, L = this.L; if (s.alarm > 0) { s.alarm--; if (s.alarm === 0) this.ev.push({ k: 'calm' }); } for (const g in s.dark) if (s.dark[g] > 0 && --s.dark[g] === 0) this.ev.push({ k: 'light' });
    for (const e of this.ents) { const d = D(e), q = s.es[e.i]; if (q.off > 0) q.off--;
      if (d.t === 'door') {
        if (d.lock === 'bars' && d.open) { q.hold = s.alarm <= 0; if (s.alarm > 0) q.lock = true; }
        if (q.open > 0) { q.open--; if (q.open === 0 && [...s.th.filter(t => !t.out && t.hid < 0), ...s.g].some(o => Math.abs(o.x - e.x) < (e.horiz ? .75 : .5) && Math.abs(o.z - e.z) < (e.horiz ? .5 : .75))) q.open = 8; if (q.open === 0) this.ev.push({ k: 'shut', x: e.x, z: e.z }); }
        const near = (o: { x: number; z: number; v: number }) => o.v > .1 && Math.abs(o.x - e.x) < (e.horiz ? .62 : .72) && Math.abs(o.z - e.z) < (e.horiz ? .72 : .62); if (!q.hold) { let who = -1; if (!q.lock) for (let i = 0; i < s.th.length; i++) { if (!s.th[i].out && near(s.th[i])) who = i; const c = s.th[i].car; if (c && near({ x: c.x, z: c.z, v: 1 })) who = i; } const gd = !['vault', 'shut', 'bars'].includes(d.lock) && s.g.some(g => g.st !== 'ko' && g.kind !== 'dog' && near(g)); if (who >= 0 || gd) { if (q.open <= 0) { this.ev.push({ k: 'open', x: e.x, z: e.z }); if (who >= 0 && s.th[who].mode === M.RUN) this.noise(e.x, e.z, 3, who); } q.open = Math.max(q.open, 36); } }
        if (d.needs && !q.hold && d.needs.every((n: string) => s.es[L.by[n].i].on > 0)) { q.hold = true; q.lock = false; this.ev.push({ k: 'clunk', x: e.x, z: e.z }); } if (d.at && (Array.isArray(d.at) ? d.at : [d.at]).some((q: number) => s.tick === q * HZ)) { q.open = Math.round((d.hold ?? 12) * HZ); this.ev.push({ k: 'clunk', x: e.x, z: e.z }); }
      } else if (d.t === 'cam') { if (q.off <= 0) { const sw = (d.sweep ?? 80) * PI / 360, p = (d.period ?? 6) * HZ; q.t++; const u = (q.t % p) / p, tri = u < .5 ? u * 4 - 1 : 3 - u * 4; q.a = wrap(e.r + sw * clamp(tri * 1.35, -1, 1)); } }
      else if (d.t === 'laser') { const on = this.laserOn(e.i); if (on) { const o = L.by[d.to]; s.th.forEach((t, i) => { if (t.out || t.caught || t.hid >= 0 || t.dash > 0) return; const vx = o.x - e.x, vz = o.z - e.z, l2 = vx * vx + vz * vz, u = clamp(((t.x - e.x) * vx + (t.z - e.z) * vz) / l2, 0, 1); if (hyp(t.x - e.x - vx * u, t.z - e.z - vz * u) < .2) { if (q.t <= 0) { s.log.push({ t: s.tick, k: 'trip', who: i, x: t.x, z: t.z, s: 'Touched a laser' }); this.alarmOn(t.x, t.z, 'A laser was tripped', i); this.ev.push({ k: 'zap', x: t.x, z: t.z }); } q.t = 60; } }); } if (q.t > 0) q.t--; }
      else if (d.t === 'plate') { const w = (d.w ?? 1) / 2, h = (d.h ?? 1) / 2; let who = -1, kg = 0; s.th.forEach((t, i) => { if (!t.out && t.hid < 0 && t.dash <= 0 && Math.abs(t.x - e.x) < w && Math.abs(t.z - e.z) < h) { who = i; kg += t.role === 'muscle' || t.heavy >= 0 ? 2 : 1; } if (t.car && Math.abs(t.car.x - e.x) < w && Math.abs(t.car.z - e.z) < h) kg++; }); for (const it of s.it) if (it.st === 0 && it.e >= 0 && Math.abs(it.x - e.x) < w && Math.abs(it.z - e.z) < h) kg += ITEMS[D(this.ents[it.e]).n].heavy ? 2 : 1; for (const g of s.g) if (!g.hidden && Math.abs(g.x - e.x) < w && Math.abs(g.z - e.z) < h && !d.alarm) kg += 2; const dn = kg >= (d.heavy ? 2 : 1) ? 1 : 0; if (dn !== q.on) { q.on = dn; this.ev.push({ k: dn ? 'plate' : 'plateup', x: e.x, z: e.z }); if (d.alarm) { if (dn) this.alarmOn(e.x, e.z, 'A pressure plate was stepped on', who); } } if (!d.alarm) { if (dn || q.a) this.does(d.does, !!dn); q.a = dn; } }
      else if (d.t === 'switch') { if (d.hold) { const by = s.th.some(t => t.act?.k === 'switch' && t.act.e === e.i); if (by || q.on) { q.on = by ? 1 : 0; if (d.does && L.by[d.does.split(/[ ,]+/)[0]].d && !(D(L.by[d.does.split(/[ ,]+/)[0]]).needs)) this.does(d.does, by); } } else if (q.on > 0) q.on--; }
    }
    s.it.forEach((it, n) => { if (it.ring > 0 && --it.ring < 150) { if (it.ring % 30 === 0) { this.noise(it.x, it.z, 6.5, -1, 'ring'); this.ev.push({ k: 'ring', x: it.x, z: it.z }); } if (it.ring === 0) it.st = 3; }
      if (it.st === 1) { const c = it.by >= 0 ? s.th[it.by] : it.by <= -2 ? s.g[-2 - it.by] : null; if (c) { it.x = c.x; it.z = c.z; if (it.by >= 0 && s.th[it.by].caught) { it.st = 0; it.y = 0; it.by = -1; } } }
      if (it.st === 2) { it.vy -= 9 * DT; it.y += it.vy * DT; const px = it.x, pz = it.z; it.x += it.vx * DT; it.z += it.vz * DT; if (!this.fits(it.x, it.z, .1, false, it.y)) { if (this.fits(px, it.z, .1, false, it.y)) { it.x = px; it.vx *= -.35; } else if (this.fits(it.x, pz, .1, false, it.y)) { it.z = pz; it.vz *= -.35; } else { it.x = px; it.z = pz; it.vx *= -.35; it.vz *= -.35; } } const h = hyp(it.vx, it.vz); for (let i = 0; i < s.th.length; i++) { const t = s.th[i]; if (i === it.from && it.vy > -1.5 || t.out || t.caught || t.act || t.hid >= 0 || t.car || t.carry.length >= 3) continue; if (hyp(t.x - it.x, t.z - it.z) < .62 && it.y < 1.5 && h > 1) { it.st = 1; it.by = i; t.carry.push(n); this.swap('catch', n, i, it.from, t.x, t.z); return; } }
        for (const g of s.g) if (g.st !== 'ko' && hyp(g.x - it.x, g.z - it.z) < .4 && it.y < 1 && g.st !== 'chase') { it.vx = it.vz = 0; } if (it.y <= 0) { it.y = 0; it.st = 0; const df = ITEMS[D(this.ents[it.e]).n]; this.noise(it.x, it.z, df.noise ?? 4, -1, 'thud'); this.ev.push({ k: 'thud', x: it.x, z: it.z, s: D(this.ents[it.e]).n }); if (D(this.ents[it.e]).n === 'bottle') { it.st = 3; this.ev.push({ k: 'glass', x: it.x, z: it.z }); } else { this.push(it, .12); it.vx = it.vz = 0; } } }
    });
  }
  laserOn(i: number) { const d = D(this.ents[i]), q = this.s.es[i]; if (q.off > 0) return false; if (d.on) { const p = Math.round((d.on + (d.off ?? 1.5)) * HZ); return (this.s.tick + Math.round((d.ph ?? 0) * HZ)) % p < d.on * HZ; } return true; }
  // ---------- guards ----------
  static eye(kind: string) { return kind === 'dog' ? { r: 3.4, f: 1.5 } : kind === 'elite' ? { r: 6.4, f: .74 } : kind === 'chief' ? { r: 6.8, f: .8 } : kind === 'civ' ? { r: 3.4, f: .8 } : { r: 5.4, f: .66 }; }
  /** How far this guard can see now (darkness halves it). */
  reach(g: Guard) { const e = World.eye(g.kind); return e.r * (this.isDark(g.x, g.z) ? .55 : 1) * (this.mods.sharp ?? 1); }
  /** Is this thief doing anything wrong right now? The Talker's disguise hides a calm walk. */
  shady(i: number) { const t = this.s.th[i]; if (t.role !== 'talker') return true; const r = this.roomAt(t.x, t.z); return this.s.alarm > 0 || t.mode !== M.WALK && t.v > .2 || !!r?.restricted || t.heavy >= 0 || !!t.act && !['talk', 'give', 'leave', 'take', 'lift'].includes(t.act.k); }
  private canSee(x: number, z: number, a: number, r: number, f: number, t: Thief, close = 1.1) { const dx = t.x - x, dz = t.z - z, d = hyp(dx, dz); if (d > r) return 0; if (d > close && Math.abs(wrap(angTo(dx, dz) - a)) > f) return 0; if (d <= close && Math.abs(wrap(angTo(dx, dz) - a)) > 1.9) return 0; if (!this.sees(x, z, t.x, t.z, t.mode === M.SNEAK || t.act?.k === 'crack')) return 0; return 1 - d / r; }
  private guard(gi: number) {
    const s = this.s, g = s.g[gi], d = D(this.ents[g.e]); if (g.hidden) return; if (g.talkCd > 0) g.talkCd--; if (g.alert > 0) g.alert--;
    if (g.radio > 0 && d.radio) { if (--g.radio === 0) { g.radio = Math.round(d.radio * HZ); this.ev.push({ k: 'radio', x: g.x, z: g.z }); if (g.st === 'ko') this.alarmOn(g.x, g.z, 'A guard missed the radio check'); } }
    if (g.st === 'ko') { g.v = 0; const by = s.th.find(t => t.body === gi); if (by) { g.x = by.x - sin(by.a) * .45; g.z = by.z - cos(by.a) * .45; g.a = by.a; } if (--g.t <= 0) { g.st = 'search'; g.t = 6 * HZ; g.lx = g.x; g.lz = g.z; g.path = []; this.alarmOn(g.x, g.z, 'A guard woke up'); if (by) by.body = -1; } return; }
    if (g.st === 'sleep') { g.v = 0; s.th.forEach((t, i) => { if (!t.out && !t.caught && hyp(t.x - g.x, t.z - g.z) < .55) { g.st = 'chase'; g.tgt = i; g.sus[i] = 1; } }); return; }
    // looking at thieves
    const e = World.eye(g.kind), rch = this.reach(g); let top = -1, tv = 0;
    if (g.st !== 'talk') s.th.forEach((t, i) => {
      if (t.out || t.caught) { g.sus[i] = 0; return; } let v = 0; if (t.hid < 0 && t.shown <= 0) { v = this.canSee(g.x, g.z, g.a, rch, e.f, t); if (g.kind === 'dog') { const dd = hyp(t.x - g.x, t.z - g.z); if (dd < 2.1 && this.sees(g.x, g.z, t.x, t.z)) v = Math.max(v, .45); } if (g.st === 'eat' && hyp(t.x - g.x, t.z - g.z) > .8) v = 0; if (v > 0 && g.kind !== 'dog' && !this.shady(i)) v = 0; if (v > 0 && g.civ && !(t.heavy >= 0 || t.body >= 0 || t.mode === M.RUN && t.v > .2 || t.act && !['talk', 'give', 'take', 'leave', 'lift', 'hide'].includes(t.act.k))) v = 0; }
      if (v > 0) { const k = (.5 + 3.4 * v * v + (v > .72 ? 6 : 0)) * (t.mode === M.SNEAK ? .7 : t.mode === M.RUN && t.v > .2 ? 1.6 : 1) * (g.alert > 0 || g.st === 'search' ? 1.7 : 1); g.sus[i] = Math.min(1, g.sus[i] + k * DT); if (g.sus[i] >= tv) { tv = g.sus[i]; top = i; } } else g.sus[i] = Math.max(0, g.sus[i] - (g.st === 'chase' ? 0 : .3) * DT);
      if (v > 0) t.seenBy = gi;
    });
    if (top >= 0) { const t = s.th[top]; if (g.sus[top] >= 1) { if (g.civ) { if (g.st !== 'flee') { this.panic(g, t.x, t.z); s.spotted = true; s.log.push({ t: s.tick, k: 'seen', who: top, by: gi, x: t.x, z: t.z }); this.ev.push({ k: 'spot', x: g.x, z: g.z, who: top, by: gi }); } } else { if (g.st !== 'chase') { this.ev.push({ k: 'spot', x: g.x, z: g.z, who: top, by: gi }); s.log.push({ t: s.tick, k: 'seen', who: top, by: gi, x: t.x, z: t.z }); s.spotted = true; g.t = 0; g.path = []; } g.st = 'chase'; g.tgt = top; g.back = 0; g.lx = t.x; g.lz = t.z; } } else if (g.sus[top] > .4 && !g.civ && ['patrol', 'wait', 'look', 'search'].includes(g.st)) { if (g.st !== 'search') { g.st = 'hm'; g.t = 24; this.ev.push({ k: 'huh', x: g.x, z: g.z }); } g.lx = t.x; g.lz = t.z; g.path = []; } else if (g.st === 'hm' && g.sus[top] > .3) { g.lx = t.x; g.lz = t.z; } }
    // bodies, broken walls
    if (g.st !== 'chase' && g.kind !== 'dog' && s.tick % 6 === gi % 6) { for (let k = 0; k < s.g.length; k++) { const o = s.g[k]; if (k === gi || o.st !== 'ko' || o.hidden) continue; const dx = o.x - g.x, dz = o.z - g.z, dd = hyp(dx, dz); if (dd < rch * .9 && Math.abs(wrap(angTo(dx, dz) - g.a)) < e.f && this.sees(g.x, g.z, o.x, o.z)) { if (g.civ) this.panic(g, o.x, o.z); if (dd < 4 || !g.civ) { if (s.alarm <= 0) this.alarmOn(o.x, o.z, g.civ ? 'A guest saw a knocked-out guard' : 'A guard found a knocked-out friend'); if (!g.civ && dd < 1.2) o.t = Math.min(o.t, 20); } } } }
    if (g.kind === 'dog' && g.st !== 'eat') s.it.forEach(it => { if (it.st === 0 && it.e >= 0 && D(this.ents[it.e]).n === 'steak' && hyp(it.x - g.x, it.z - g.z) < 6.5) { g.st = 'eat'; g.lx = it.x; g.lz = it.z; g.t = 14 * HZ; g.path = []; this.ev.push({ k: 'yum', x: g.x, z: g.z }); } });
    const base = (d.speed ?? 1.25) * (this.mods.fast ?? 1); const go = (x: number, z: number, v: number) => this.walk(g, x, z, v);
    switch (g.st) {
      case 'wait': { g.v = 0; const lk = d.look as number[] | undefined; const w = Math.max(1, Math.round((d.wait ?? 1) * HZ)); if (this.route[gi].length === 1) { const c = lk ?? [this.ents[g.e].r * 180 / PI]; const n = Math.floor(s.tick / Math.max(60, w)) % c.length; if (hyp(g.x - (this.route[gi][0] % this.L.w + .5), g.z - (Math.floor(this.route[gi][0] / this.L.w) + .5)) > .5) { g.st = 'patrol'; break; } g.a = turn(g.a, c[n] * PI / 180, .045); break; } if (lk) { const c = lk[g.pi % lk.length]; if (c != null && c !== 999) g.a = turn(g.a, c * PI / 180, .06); } if (--g.t <= 0) { g.st = 'patrol'; g.pi = (g.pi + 1) % this.route[gi].length; g.path = []; } break; }
      case 'patrol': { const c = this.route[gi][g.pi % this.route[gi].length]; if (go(c % this.L.w + .5, Math.floor(c / this.L.w) + .5, base * (g.alert > 0 ? 1.35 : 1))) { g.st = 'wait'; g.t = Math.max(1, Math.round((d.wait ?? 1) * HZ)); } break; }
      case 'hm': { g.v = 0; g.a = turn(g.a, angTo(g.lx - g.x, g.lz - g.z), .09); if (--g.t <= 0) { g.st = 'look'; g.path = []; g.t = 0; } break; }
      case 'look': if (go(g.lx, g.lz, base * 1.25)) { g.st = 'search'; g.t = 3.2 * HZ; g.look = g.a; } break;
      case 'search': { g.v = 0; g.t--; g.a = turn(g.a, wrap(g.look + 1.15 * sin((3.2 * HZ - g.t) * .045)), .07); if (g.t <= 0) { g.st = 'patrol'; g.path = []; this.ev.push({ k: 'meh', x: g.x, z: g.z }); } break; }
      case 'fix': if (go(g.lx, g.lz, base * 1.4)) { g.v = 0; g.a = turn(g.a, angTo(g.lx - g.x, g.lz - g.z), .1); if (++g.t > 5 * HZ) { for (const o of this.ents) if (o.d.t === 'fuse' && hyp(o.x - g.lx, o.z - g.lz) < .1 && s.dark[(o.d as any).g] > 0) { s.dark[(o.d as any).g] = 1; } g.st = 'patrol'; g.path = []; } } break;
      case 'eat': if (go(g.lx, g.lz, 3)) { g.v = 0; if (--g.t === 13 * HZ) for (const it of s.it) if (it.st === 0 && it.e >= 0 && D(this.ents[it.e]).n === 'steak' && hyp(it.x - g.x, it.z - g.z) < 1) it.st = 3; if (g.t <= 0) g.st = 'sleep'; } break;
      case 'talk': { g.v = 0; const t = s.th[g.tgt]; if (!t || t.act?.k !== 'talk') { g.st = 'wait'; g.t = 50; g.talkCd = 8 * HZ; break; } g.a = turn(g.a, angTo(t.x - g.x, t.z - g.z), .12); break; }
      case 'flee': { let b = -1, bd = 1e9; s.g.forEach((o, i) => { if (!o.civ && o.st !== 'ko' && o.kind !== 'dog') { const dd = hyp(o.x - g.x, o.z - g.z); if (dd < bd) { bd = dd; b = i; } } }); if (b >= 0 && bd > 1.3) go(s.g[b].x, s.g[b].z, 2.6); else { g.v = 0; if (b >= 0 && s.g[b].st !== 'chase' && s.alarm <= 0) { this.alarmOn(g.lx, g.lz, 'A guest told the guards'); } } if (--g.t <= 0) { g.st = 'patrol'; g.path = []; } break; }
      case 'chase': { const t = s.th[g.tgt]; const see = t && !t.out && !t.caught && t.hid < 0 && this.sees(g.x, g.z, t.x, t.z) && hyp(t.x - g.x, t.z - g.z) < 9; if (see) { g.lx = t.x; g.lz = t.z; g.back = 0; } else g.back++; g.t++; if (g.t === 3 * HZ && !this.ents.some(q => (q.d as any).t === 'cam' && false)) this.alarmOn(g.lx, g.lz, 'A guard called it in', g.tgt); const v = g.kind === 'dog' ? 3.95 : g.kind === 'elite' ? 3.4 : 3.05; if (s.tick % 12 === 0) g.path = []; const at = go(g.lx, g.lz, g.t < 26 ? 0 : v);
        if (see && hyp(t.x - g.x, t.z - g.z) < .62 && g.t > 20) { t.caught = s.tick || 1; t.act = null; t.v = 0; t.car = null; s.lost = true; s.log.push({ t: s.tick, k: 'caught', who: g.tgt, by: gi, x: t.x, z: t.z }); this.ev.push({ k: 'caught', x: t.x, z: t.z, who: g.tgt, by: gi }); g.st = 'search'; g.t = 200; g.look = g.a; g.sus.fill(0); if (t.body >= 0) t.body = -1; if (t.heavy >= 0) { s.it[t.heavy].st = 0; s.it[t.heavy].y = 0; s.it[t.heavy].by = -1; } }
        else if (!see && (at || g.back > 4 * HZ)) { const hd = t && t.hid >= 0 && g.back < 90; if (hd && hyp(this.ents[t.hid].x - g.x, this.ents[t.hid].z - g.z) < 1.6) { t.hid = -1; } else if (g.back > 50) { g.st = 'search'; g.t = 5 * HZ; g.look = g.a; g.alert = 15 * HZ; g.sus.fill(0); } } break; }
    }
  }
  /** Walk towards a spot along the shortest path; true when there. */
  private walk(g: Guard, x: number, z: number, v: number): boolean {
    const W = this.L.w; if (hyp(x - g.x, z - g.z) < .12) { g.v = 0; g.path = []; return true; }
    if (!g.path.length) { g.path = this.find(g.x, g.z, x, z, g.kind === 'dog'); g.pp = 0; if (!g.path.length) { g.v = 0; return true; } } let tx: number, tz: number; const last = g.path.length - 1; const pt = (k: number): [number, number] => k >= last && this.fits(x, z, .2, true) ? [x, z] : [g.path[k] % W + .5, Math.floor(g.path[k] / W) + .5];
    while (g.pp < last && this.clear(g.x, g.z, ...pt(g.pp + 1)) && this.pass[g.path[g.pp]] !== 2 && hyp(pt(g.pp)[0] - g.x, pt(g.pp)[1] - g.z) < 3) g.pp++; [tx, tz] = pt(g.pp); const d = hyp(tx - g.x, tz - g.z); if (d < .1) { if (g.pp >= last) { g.v = 0; g.path = []; return true; } g.pp++;[tx, tz] = pt(g.pp); }
    const a = angTo(tx - g.x, tz - g.z), da = Math.abs(wrap(a - g.a)); g.a = turn(g.a, a, v > 2 ? .2 : .1); const q = v * (da > 1.2 ? .15 : da > .5 ? .6 : 1); g.v += (q - g.v) * .2; const dd = hyp(tx - g.x, tz - g.z) || 1, st = Math.min(dd, g.v * DT); g.x += (tx - g.x) / dd * st; g.z += (tz - g.z) / dd * st; return false;
  }
  private clear(x0: number, z0: number, x1: number, z1: number) { const d = hyp(x1 - x0, z1 - z0), n = Math.ceil(d / .25); if (d > 5) return false; for (let k = 1; k <= n; k++) { const x = x0 + (x1 - x0) * k / n, z = z0 + (z1 - z0) * k / n; if (this.L.cell[Math.floor(z) * this.L.w + Math.floor(x)] !== C.FLOOR || !this.fits(x, z, .22, true)) return false; } return true; }
  private watch() { // cameras
    const s = this.s; for (const e of this.ents) { const d = D(e); if (d.t !== 'cam') continue; const q = s.es[e.i]; if (q.off > 0) { q.sus.fill(0); continue; } s.th.forEach((t, i) => { let v = 0; if (!t.out && !t.caught && t.hid < 0) v = this.canSee(e.x + sin(e.r) * .2, e.z + cos(e.r) * .2, q.a, (d.range ?? 5) * (this.isDark(t.x, t.z) ? .7 : 1), .46, t, 0); if (v > 0 && !this.shady(i)) v = 0; if (v > 0) { q.sus[i] = Math.min(1, q.sus[i] + (.75 + 1.4 * v) * (t.mode === M.SNEAK ? .8 : 1) * DT); if (q.sus[i] >= 1 && s.alarm < 19 * HZ) { if (s.alarm <= 0) { s.log.push({ t: s.tick, k: 'seen', who: i, by: -1, x: t.x, z: t.z, s: 'camera' }); this.ev.push({ k: 'spot', x: e.x, z: e.z, who: i, by: -1 }); } this.alarmOn(t.x, t.z, 'A camera got a clear look', i); } } else q.sus[i] = Math.max(0, q.sus[i] - .5 * DT); }); }
  }
  /** Everyone out, main loot banked? */
  result() { const s = this.s; const main = s.it.filter(i => i.e >= 0 && D(this.ents[i.e]).main); const all = s.it.filter(i => i.e >= 0 && (D(this.ents[i.e]).v ?? ITEMS[D(this.ents[i.e]).n].v) > 0); return { out: s.th.every(t => t.out), main: main.every(i => i.st === 3), got: all.filter(i => i.st === 3).length, all: all.length, loot: s.loot, time: s.tick, stealth: !s.spotted && !s.alarms, touched: s.touched }; }
  save(): string { return JSON.stringify(this.s); } load(j: string) { this.s = JSON.parse(j); }
}
const cap = (s: string) => s[0].toUpperCase() + s.slice(1); void WALLT; void rng; export type { EntDef };
