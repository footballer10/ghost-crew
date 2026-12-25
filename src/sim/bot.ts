// Plays a heist from a short script, using the same inputs a person has. Used to prove every level can be finished.
// Commands: "g:X" walk to letter or "g:x,y"; "use" ; "abil"; "toss:deg"; "w:secs"; "sneak" "walk" "run"; "until:TICKSECS"; "talk:secs"; "hold:secs"; "crack".
import { M, NOIN, World, HZ, type Input, type Mods, type Take } from './world';
import type { Level, Role } from './level';
import { hyp } from './dmath';
export type Script = string[];
export interface BotOut { take: Take; ok: boolean; why: string; end: number }
export function play(L: Level, roles: Role[], takes: (Take | null)[], i: number, script: Script, mods: Mods = {}): BotOut {
  const w = new World(L, takes, roles, i, mods); const t = () => w.s.th[i]; let mode = M.WALK; const lim = (L.def.limit ?? 90) * HZ; let why = '', nope = '';
  const step = (o: Partial<Input> = {}) => { w.step({ ...NOIN, mode, ...o }); for (const e of w.ev) if (e.k === 'nope' && e.who === i) nope = e.s ?? ''; if (t().caught) why = `caught at ${(w.s.tick / HZ).toFixed(1)}s`; else if (w.s.tick >= lim) why = 'out of time'; return !why && !t().out; };
  const settle = () => { let n = 0; while (t().act && t().act!.dur < 1e5 && n++ < 1200) { if (!step()) return false; } return !why; };
  const spot = (s: string): [number, number] => { if (s.includes(',')) { const [a, b] = s.split(',').map(Number); return [Number.isInteger(a) ? a + .5 : a, Number.isInteger(b) ? b + .5 : b]; } const p = L.by[s] ? [L.by[s].x, L.by[s].z] as [number, number] : L.points[s]; if (!p) throw new Error(`${L.def.id}: script: no spot ${s}`); return p; };
  const go = (x: number, z: number): boolean => {
    let path = w.find(t().x, t().z, x, z), k = 0, stuck = 0, lx = t().x, lz = t().z; const open = w.pass[Math.floor(z) * L.w + Math.floor(x)] > 0; if (!path.length) { why = `no way to ${x},${z}`; return false; }
    for (let n = 0; n < 3600; n++) { const last = k >= path.length - 1; let tx = path[k] % L.w + .5, tz = Math.floor(path[k] / L.w) + .5; if (last && open) { tx = x; tz = z; } const d = hyp(tx - t().x, tz - t().z); if (d < (last ? .1 : .16)) { if (last) return true; k++; continue; } if (!step({ mx: (tx - t().x) / d, mz: (tz - t().z) / d })) return false; if (n % 40 === 39) { if (hyp(t().x - lx, t().z - lz) < .08) { if (last && d < .6) return true; if (++stuck > 4) { why = `stuck at ${t().x.toFixed(1)},${t().z.toFixed(1)} going to ${x},${z}`; return false; } path = w.find(t().x, t().z, x, z); k = 0; } lx = t().x; lz = t().z; } } why = 'walked too long'; return false;
  };
  for (const raw of script) {
    const [c, a = ''] = raw.split(':'); let good = true; nope = '';
    if (c === 'g') good = go(...spot(a)); else if (c === 'i') { const it = w.s.it.find(q => q.e >= 0 && L.ents[q.e].id === a)!; good = go(it.x, it.z); } else if (c === 'sneak') mode = M.SNEAK; else if (c === 'walk') mode = M.WALK; else if (c === 'run') mode = M.RUN;
    else if (c === 'w') { for (let n = 0; n < +a * HZ && good; n++) good = step(); } else if (c === 'until') { while (w.s.tick < +a * HZ && good) good = step(); }
    else if (c === 'face') { const r = +a * Math.PI / 180; for (let n = 0; n < 3 && good; n++) good = step({ mx: Math.sin(r), mz: Math.cos(r) }); }
    else if (c === 'use' || c === 'abil') { good = step(c === 'use' ? { use: true } : { abil: true }); if (nope) { why = `"${raw}" refused: ${nope}`; break; } if (!t().act && !t().out && !w.rec!.car) { const last = w.rec!.acts[w.rec!.acts.length - 1]; if (!last || last.t < w.s.tick - 2) { why = `"${raw}" did nothing at ${t().x.toFixed(1)},${t().z.toFixed(1)}`; break; } } if (t().act?.k === 'crack') { let n = 0; while (good && t().act?.k === 'crack' && n++ < 2400) { const q = t().act!, z = w.dial(i), f = Math.abs(((q.spin! + .021 + .008 * q.lvl! - z + 1.5) % 1) - .5); good = step({ use: q.p > 14 && f < .03 }); } } else if (good && !a) good = settle(); }
    else if (c === 'drive') { const [x, z] = spot(a); let path = w.find(t().car!.x, t().car!.z, x, z), k = 0; for (let n = 0; n < 900 && good && t().car; n++) { const q = t().car!, last = k >= path.length - 1, tx = last ? x : path[k] % L.w + .5, tz = last ? z : Math.floor(path[k] / L.w) + .5, d = hyp(tx - q.x, tz - q.z); if (d < .2) { if (last) break; k++; continue; } good = step({ mx: (tx - q.x) / d, mz: (tz - q.z) / d }); } void path; }
    else if (c === 'honk') good = step({ abil: true });
    else if (c === 'park') good = step({ use: true });
    else if (c === 'chase') { let n = 0; while (good && !t().act && n++ < 1500) { const o = w.power(i); if (o && !o.no && o.k === 'ko') { good = step({ abil: true }); break; } let b = null as any, bd = 1e9; for (const g of w.s.g) if (!g.civ && g.st !== 'ko') { const d = hyp(g.x - t().x, g.z - t().z); if (d < bd) { bd = d; b = g; } } const q = w.find(t().x, t().z, b.x, b.z), k = q[q.length > 1 && hyp(q[0] % L.w + .5 - t().x, Math.floor(q[0] / L.w) + .5 - t().z) < .3 ? 1 : 0]; const tx = q.length < 2 ? b.x : k % L.w + .5, tz = q.length < 2 ? b.z : Math.floor(k / L.w) + .5, d = hyp(tx - t().x, tz - t().z) || 1; good = step({ mx: (tx - t().x) / d, mz: (tz - t().z) / d }); } good = good && settle(); }
    else if (c === 'chat') { let n = 0; while (good && !t().act && n++ < 900) { const o = w.power(i); good = step(o && !o.no && o.k === 'talk' ? { abil: true } : {}); } if (good && !t().act) { why = 'nobody to chat to'; good = false; } for (let k = 0; k < +a * HZ && good && t().act; k++) good = step(); if (good && t().act) for (let k = 0; k < 12 && good && t().act; k++) good = step({ mz: 1 }); }
    else if (c === 'hold' || c === 'talk') { for (let n = 0; n < +a * HZ && good; n++) good = step(); if (good && t().act) { for (let n = 0; n < 12 && good && t().act; n++) good = step({ mz: 1 }); } }
    else if (c === 'toss') { if (a) { const r = +a * Math.PI / 180; for (let n = 0; n < 10; n++) step({ mx: Math.sin(r) * .3, mz: Math.cos(r) * .3 }); } good = step({ toss: true }) && settle(); } else throw new Error('script: ' + raw);
    if (t().out) break; if (!good || why) { why = `"${raw}": ${why}`; break; }
  }
  if (!why && !t().out) why = 'never left'; return { take: w.rec!, ok: t().out, why, end: w.s.tick };
}
