// One heist in progress: the takes recorded so far, the live run, rewinding and scrubbing.
import { HZ, NOIN, World, type Input, type Log, type Mods, type Take } from '../sim/world';
import type { Level, Role } from '../sim/level';
export type Phase = 'ready' | 'live' | 'caught' | 'back' | 'watch' | 'won' | 'stuck';
interface Snap { tick: number; s: string; n: number; acts: string; car: string }
export const SNAP = 15; export const copyTake = (t: Take): Take => ({ ...t, x: [...t.x], z: [...t.z], a: [...t.a], s: [...t.s], acts: t.acts.map(a => ({ ...a })), car: t.car?.map(c => ({ ...c, x: [...c.x], z: [...c.z] })) });
export class Session {
  takes: (Take | null)[]; world!: World; live = -1; phase: Phase = 'watch'; snaps: Snap[] = []; acc = 0; onStep: (() => void) | null = null; onSwap: (() => void) | null = null; onPhase: ((p: Phase) => void) | null = null; backTo = 0; backT = 0; limit: number; old: Take | null = null; rewinds: number[]; last: { log: Log[]; result: ReturnType<World['result']>; end: number } | null = null; playing = true;
  constructor(public L: Level, public roles: Role[], takes?: (Take | null)[], public mods: Mods = {}) { this.takes = takes ?? roles.map(() => null); this.rewinds = roles.map(() => 0); this.limit = (L.def.limit ?? 90) * HZ; this.review(); }
  private set(p: Phase) { if (this.phase === p) return; this.phase = p; this.onPhase?.(p); }
  /** Begin recording thief i. Everyone already recorded plays along. */
  record(i: number) { this.old = this.takes[i]; this.takes[i] = null; this.live = i; this.rewinds[i] = 0; this.world = new World(this.L, this.takes, this.roles, i, this.mods); this.snaps = []; this.acc = 0; this.snap(); this.phase = 'watch'; this.onSwap?.(); this.set('ready'); }
  /** Give up on this take and bring back the old one. */
  cancel() { if (this.live >= 0 && !this.takes[this.live]) this.takes[this.live] = this.old; this.review(); }
  private snap() { const r = this.world.rec; this.snaps.push({ tick: this.world.s.tick, s: this.world.save(), n: r?.x.length ?? 0, acts: JSON.stringify(r?.acts ?? []), car: JSON.stringify(r?.car?.map(c => [c.t, c.x.length]) ?? null) }); }
  /** Play back everything so far without recording. */
  review(tick = 0) { this.live = -1; this.world = new World(this.L, this.takes, this.roles, -1, this.mods); this.snaps = []; this.snap(); this.last = null; this.onSwap?.(); this.phase = 'live'; this.set('watch'); if (tick) this.seek(tick); }
  private restore(k: Snap) { this.world.load(k.s); const r = this.world.rec; if (r && this.live >= 0) { r.x.length = r.z.length = r.a.length = r.s.length = k.n; r.acts = JSON.parse(k.acts); const c = JSON.parse(k.car) as [number, number][] | null; r.car = c ? c.map(([t, n], i) => ({ t, x: r.car![i].x.slice(0, n), z: r.car![i].z.slice(0, n) })) : undefined; } this.world.ev.length = 0; }
  /** Jump to any moment while watching. */
  seek(tick: number) { tick = Math.max(0, Math.min(tick, this.length())); let k = this.snaps[0]; for (const s of this.snaps) if (s.tick <= tick) k = s; const w = this.world; if (tick < w.s.tick || k.tick > w.s.tick) this.restore(k); while (w.s.tick < tick) { w.step(); if (w.s.tick % SNAP === 0 && w.s.tick > this.snaps[this.snaps.length - 1].tick) this.snap(); } w.ev.length = 0; this.onStep?.(); this.onStep?.(); }
  length() { return Math.max(HZ, ...this.takes.map(t => t?.x.length ?? 0)); }
  /** Rewind the live take a few seconds; time waits until the player moves again. */
  rewind(secs = 5) { if (this.live < 0 || this.phase === 'back' || this.phase === 'ready' && this.world.s.tick === 0) return; const t = Math.max(0, this.world.s.tick - secs * HZ); while (this.snaps.length > 1 && this.snaps[this.snaps.length - 2].tick >= t) { this.backQ.push(this.snaps.pop()!); } this.backQ.push(...(this.snaps.length > 1 ? [this.snaps.pop()!] : [this.snaps[0]])); this.rewinds[this.live]++; this.backT = 0; this.set('back'); }
  private backQ: Snap[] = [];
  update(dt: number, input: () => Input, wants: () => boolean, speed = 1): number {
    const w = this.world;
    if (this.phase === 'back') { this.backT += dt; const n = Math.max(1, Math.ceil(this.backQ.length * Math.min(1, dt / Math.max(.05, .55 - this.backT)))); let k: Snap | undefined; for (let i = 0; i < n && this.backQ.length; i++) k = this.backQ.shift(); if (k) { this.restore(k); this.onStep?.(); } if (!this.backQ.length && k) { if (this.snaps[this.snaps.length - 1]?.tick !== k.tick) this.snaps.push(k); this.onStep?.(); this.acc = 0; this.set('ready'); } return 1; }
    if (this.phase === 'ready') { if (!wants()) return 1; this.set('live'); }
    if (this.phase === 'caught' || this.phase === 'stuck' || this.phase === 'won') return 1; if (this.phase === 'watch' && !this.playing) return 1;
    this.acc += Math.min(.1, dt) * HZ * speed; let first = true; while (this.acc >= 1) {
      this.acc--; if (this.live >= 0) { w.step(first ? input() : { ...input(), use: false, abil: false, toss: false }); first = false; } else { if (w.s.tick >= this.length() + 40) { this.finish(); return 1; } w.step(NOIN); } if (w.s.tick % SNAP === 0 && w.s.tick > this.snaps[this.snaps.length - 1].tick) this.snap(); this.onStep?.();
      if (this.live >= 0) { const t = w.s.th[this.live]; if (t.caught) { this.set('caught'); return 1; } if (t.out) { this.keep(); return 1; } if (w.s.tick >= this.limit) { this.set('stuck'); return 1; } }
    } return this.acc;
  }
  /** Keep the live recording as this thief's take. */
  keep() { const r = this.world.rec!; r.rewinds = this.rewinds[this.live]; this.takes[this.live] = r; const i = this.live; this.live = -1; this.old = null; if (this.takes.every(Boolean)) { this.check(); } this.done = i; this.set(this.last?.result.out && this.last.result.main ? 'won' : 'watch'); }
  done = -1;
  private finish() { this.last = { log: this.world.s.log, result: this.world.result(), end: this.world.s.tick }; if (this.last.result.out && this.last.result.main) this.set('won'); else { this.playing = false; } }
  /** Run the complete plan silently from the start. */
  check() { this.last = run(this.L, this.roles, this.takes, this.mods); return this.last; }
}
export function run(L: Level, roles: Role[], takes: (Take | null)[], mods: Mods = {}) { const w = new World(L, takes, roles, -1, mods); const n = Math.max(HZ, ...takes.map(t => t?.x.length ?? 0)) + 200; while (w.s.tick < n && !w.s.th.every(t => t.out)) w.step(); return { log: w.s.log, result: w.result(), end: w.s.tick, state: w.s }; }
