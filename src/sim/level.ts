// Reads a hand-drawn level (rows of letters plus a key) into walls, rooms, doors, props, guards and so on.
import { PROPS } from './props';
export type Role = 'hacker' | 'muscle' | 'acrobat' | 'talker' | 'safe' | 'driver';
export const ROLES: Role[] = ['hacker', 'muscle', 'acrobat', 'talker', 'safe', 'driver'];
export type CardCol = 'red' | 'blue' | 'gold' | 'green';
type Base = { id?: string; r?: number; dx?: number; dy?: number };
export type EntDef = Base & (
  | { t: 'prop'; n: string; look?: string; s?: number; y?: number }
  | { t: 'lamp'; n?: string; c?: number; i?: number; rad?: number; g?: string; y?: number }
  | { t: 'door'; lock?: 'key' | 'card' | 'code' | 'vault' | 'shut' | 'bars'; card?: CardCol; open?: boolean; needs?: string[]; wide?: boolean; glass?: boolean; at?: number | number[]; hold?: number }
  | { t: 'guard'; path: string; kind?: 'guard' | 'elite' | 'dog' | 'chief'; wait?: number; look?: number[]; speed?: number; radio?: number; asleep?: boolean; carry?: string }
  | { t: 'civ'; path: string; wait?: number; look?: number[]; n?: string; carry?: string }
  | { t: 'cam'; sweep?: number; range?: number; g?: string; period?: number }
  | { t: 'laser'; to: string; on?: number; off?: number; ph?: number; gap?: boolean; g?: string }
  | { t: 'plate'; does: string; alarm?: boolean; heavy?: boolean; w?: number; h?: number }
  | { t: 'switch'; does: string; hold?: boolean; secs?: number }
  | { t: 'fuse'; g: string; secs?: number }
  | { t: 'term'; does: string; secs?: number }
  | { t: 'item'; n: string; v?: number; heavy?: boolean; main?: boolean; card?: CardCol; alarm?: boolean; stand?: string; opt?: boolean }
  | { t: 'safe'; has: string; v?: number; main?: boolean; hard?: number; n?: string }
  | { t: 'glasscase'; has: string; v?: number; main?: boolean; wired?: boolean }
  | { t: 'hide'; n: string }
  | { t: 'weak' }
  | { t: 'vent'; to: string }
  | { t: 'lift'; to: string; secs?: number }
  | { t: 'start' } | { t: 'exit'; w?: number; h?: number } | { t: 'point' });
export interface RoomDef { at: [number, number]; name?: string; floor?: string; wall?: number; trim?: number; low?: number; restricted?: boolean; out?: boolean; noisy?: boolean; dark?: number }
export interface LevelDef {
  id: string; name: string; place: string; map: string[]; key: Record<string, EntDef | EntDef[]>; add?: [number, number, EntDef][]; rooms: RoomDef[];
  crew: Role[]; par?: number; limit?: number; intro?: string; tip?: string[]; skylights?: [number, number, number, number][]; night?: number; twist?: string; moon?: number;
}
export const enum C { VOID, FLOOR, WALL, DOOR, WINDOW }
export interface Box { x0: number; z0: number; x1: number; z1: number; h: number; sight: boolean; walk: boolean; ent?: number }
export interface Ent { id: string; x: number; z: number; r: number; cx: number; cy: number; d: EntDef; horiz?: boolean; i: number }
export interface Level { def: LevelDef; w: number; h: number; cell: Uint8Array; room: Int16Array; rooms: RoomDef[]; ents: Ent[]; by: Record<string, Ent>; solids: Box[]; grid: number[][]; points: Record<string, [number, number]>; tall: Uint8Array }
export const T = .15; // half wall thickness
export function parse(def: LevelDef): Level {
  const h = def.map.length, w = Math.max(...def.map.map(r => r.length)); const cell = new Uint8Array(w * h), room = new Int16Array(w * h).fill(-1), tall = new Uint8Array(w * h); const ents: Ent[] = [], points: Record<string, [number, number]> = {};
  const put = (x: number, y: number, d: EntDef, ch: string) => { const n = ents.filter(e => e.id === ch || e.id.startsWith(ch + '_')).length; ents.push({ id: d.id ?? (n ? ch + '_' + n : ch), x: x + .5 + (d.dx ?? 0), z: y + .5 + (d.dy ?? 0), r: (d.r ?? 0) * Math.PI / 180, cx: x, cy: y, d, i: ents.length }); };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const ch = def.map[y][x] ?? ' ', k = y * w + x; if (ch === ' ') continue; if (ch === '#') { cell[k] = C.WALL; continue; } if (ch === '=') { cell[k] = C.WINDOW; continue; } cell[k] = C.FLOOR; if (ch === '.') continue;
    const e = def.key[ch]; if (!e) throw new Error(`${def.id}: no key for "${ch}" at ${x},${y}`); points[ch] ??= [x + .5, y + .5];
    for (const d of Array.isArray(e) ? e : [e]) { if (d.t === 'door') cell[k] = C.DOOR; if (d.t === 'weak' || d.t === 'cam' && d.dx === undefined && false) cell[k] = C.WALL; put(x, y, d, ch); }
  }
  for (const [x, y, d] of def.add ?? []) put(x, y, d, d.t);
  for (const e of ents) if (e.d.t === 'laser' && e.id.includes('_')) e.d = { ...e.d, to: e.d.to + e.id.slice(e.id.indexOf('_')) };
  for (const e of ents) if (e.d.t === 'point' && e.d.id?.length === 1) points[e.d.id] ??= [e.x, e.z];
  for (const e of [...ents]) if (e.d.t === 'safe' || e.d.t === 'glasscase') { const d = e.d; ents.push({ id: e.id + '_loot', x: e.x, z: e.z, r: 0, cx: e.cx, cy: e.cy, i: ents.length, d: { t: 'item', n: d.has, v: d.v, main: d.main, inside: e.id } as EntDef }); }
  const at = (x: number, y: number) => x < 0 || y < 0 || x >= w || y >= h ? C.VOID : cell[y * w + x]; const wallish = (x: number, y: number) => { const c = at(x, y); return c === C.WALL || c === C.WINDOW || c === C.DOOR; };
  def.rooms.forEach((r, i) => { const st = [r.at]; while (st.length) { const [x, y] = st.pop()!; if (at(x, y) !== C.FLOOR || room[y * w + x] >= 0) continue; room[y * w + x] = i; st.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]); } });
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (cell[y * w + x] === C.FLOOR && room[y * w + x] < 0) throw new Error(`${def.id}: floor at ${x},${y} belongs to no room`);
  // tall back walls: nothing but void (or outdoors) above them
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (wallish(x, y)) { let open = true; for (let k = y - 1; k >= 0 && open; k--) if (at(x, k) !== C.VOID) open = false; if (open && (at(x, y + 1) === C.FLOOR || wallish(x - 1, y) || wallish(x + 1, y))) tall[y * w + x] = 1; }
  const solids: Box[] = []; const arms = (x: number, y: number, b: Omit<Box, 'x0' | 'x1' | 'z0' | 'z1'>) => { const cx = x + .5, cz = y + .5; const l = wallish(x - 1, y), r = wallish(x + 1, y), u = wallish(x, y - 1), d = wallish(x, y + 1); if (l || r || !(u || d)) solids.push({ x0: l ? x : cx - T, x1: r ? x + 1 : cx + T, z0: cz - T, z1: cz + T, ...b }); if (u || d) solids.push({ x0: cx - T, x1: cx + T, z0: u ? y : cz - T, z1: d ? y + 1 : cz + T, ...b }); };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = cell[y * w + x]; if (c === C.WALL && !ents.some(e => e.d.t === 'weak' && e.cx === x && e.cy === y)) arms(x, y, { h: 1.2, sight: true, walk: true }); else if (c === C.WINDOW) arms(x, y, { h: 1.2, sight: false, walk: true }); }
  for (const e of ents) {
    const d = e.d; const foot = (n: string, s = 1, ent?: number) => { const p = PROPS[n]; if (!p) throw new Error(`${def.id}: no prop ${n}`); if (!p.solid) return; const q = Math.round(e.r / (Math.PI / 2)) & 1, W = (q ? p.d : p.w) * s / 2 * .94, D = (q ? p.w : p.d) * s / 2 * .94; solids.push({ x0: e.x - W, x1: e.x + W, z0: e.z - D, z1: e.z + D, h: p.h, sight: p.h > .9, walk: true, ent }); };
    if (d.t === 'door' || d.t === 'weak') { e.horiz = wallish(e.cx - 1, e.cy) && wallish(e.cx + 1, e.cy); solids.push(e.horiz ? { x0: e.cx, x1: e.cx + 1, z0: e.z - T, z1: e.z + T, h: 1.2, sight: !(d.t === 'door' && (d.glass || d.lock === 'bars')), walk: true, ent: e.i } : { x0: e.x - T, x1: e.x + T, z0: e.cy, z1: e.cy + 1, h: 1.2, sight: !(d.t === 'door' && (d.glass || d.lock === 'bars')), walk: true, ent: e.i }); }
    else if (d.t === 'prop') foot(d.n, d.s); else if (d.t === 'hide') foot(d.n, 1); else if (d.t === 'lamp' && d.n) foot(d.n); else if (d.t === 'safe') foot(d.n ?? 'cabinet'); else if (d.t === 'glasscase') foot('case'); else if (d.t === 'item' && d.stand) foot(d.stand);
  }
  const grid: number[][] = Array.from({ length: w * h }, () => []); solids.forEach((s, i) => { for (let y = Math.max(0, Math.floor(s.z0)); y <= Math.min(h - 1, Math.floor(s.z1 - 1e-6)); y++) for (let x = Math.max(0, Math.floor(s.x0)); x <= Math.min(w - 1, Math.floor(s.x1 - 1e-6)); x++) grid[y * w + x].push(i); });
  const by: Record<string, Ent> = {}; for (const e of ents) by[e.id] = e; return { def, w, h, cell, room, rooms: def.rooms, ents, by, solids, grid, points, tall };
}
/** First thing a ray hits. off(i) says which solids to ignore right now (open doors, broken walls). */
export function ray(L: Level, x: number, z: number, dx: number, dz: number, max: number, off: (b: Box) => boolean): number {
  let cx = Math.floor(x), cy = Math.floor(z); const sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1, ix = dx === 0 ? 1e12 : 1 / Math.abs(dx), iz = dz === 0 ? 1e12 : 1 / Math.abs(dz); let tx = (dx > 0 ? cx + 1 - x : x - cx) * ix, tz = (dz > 0 ? cy + 1 - z : z - cy) * iz, best = max;
  for (let n = 0; n < 200; n++) {
    if (cx < 0 || cy < 0 || cx >= L.w || cy >= L.h) return Math.min(best, max);
    for (const i of L.grid[cy * L.w + cx]) { const b = L.solids[i]; if (!b.sight || off(b)) continue; const ax = ((dx > 0 ? b.x0 : b.x1) - x) * (dx === 0 ? 1e12 : 1 / dx), bx = ((dx > 0 ? b.x1 : b.x0) - x) * (dx === 0 ? 1e12 : 1 / dx), az = ((dz > 0 ? b.z0 : b.z1) - z) * (dz === 0 ? 1e12 : 1 / dz), bz = ((dz > 0 ? b.z1 : b.z0) - z) * (dz === 0 ? 1e12 : 1 / dz); if (dx === 0 && (x < b.x0 || x > b.x1) || dz === 0 && (z < b.z0 || z > b.z1)) continue; const t0 = dx === 0 ? az : dz === 0 ? ax : Math.max(ax, az), t1 = dx === 0 ? bz : dz === 0 ? bx : Math.min(bx, bz); if (t0 <= t1 && t1 > 0 && t0 < best) best = Math.max(0, t0); }
    const t = Math.min(tx, tz); if (t >= best || t >= max) return Math.min(best, max); if (tx < tz) { cx += sx; tx += ix; } else { cy += sz; tz += iz; }
  }
  return best;
}
