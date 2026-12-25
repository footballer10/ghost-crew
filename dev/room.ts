import { loadAssets } from '../src/render/assets'; import { parse, type LevelDef } from '../src/sim/level'; import { World, M, type Take } from '../src/sim/world'; import { Session } from '../src/game/session'; import { Hud } from '../src/ui/hud'; import '../src/ui/base.css'; import { View, QUALITY, renderer } from '../src/render/view';
const q = new URLSearchParams(location.search);
export const ROOM: LevelDef = { id: 'room', name: 'The Blue Gallery', place: 'museum', crew: ['hacker', 'acrobat', 'talker'], skylights: [[9, 5, 4, 3]],
  map: [
    '##=##=##=##=##=#=###',
    '#k..a..b..P..c...#.#',
    '#................#.#',
    '#9.t.........u...#x#',
    '#.....1.....2....D.#',
    '#.C....r.M.r...C.#s#',
    '#.....4.....3....#.#',
    '#..v.........w...###',
    '#.o....n...n...o.#  ',
    '#k..............k#  ',
    '######=#####=#####  ',
  ],
  key: { k: { t: 'lamp', n: 'lampfloor' }, a: { t: 'prop', n: 'paintingwide', look: '0', dx: .1 }, b: { t: 'prop', n: 'painting', look: '3' }, P: { t: 'prop', n: 'painting', look: '2' }, e: { t: 'prop', n: 'painting', look: '1' }, c: { t: 'prop', n: 'paintingwide', look: '7' }, t: { t: 'prop', n: 'statue' }, u: { t: 'prop', n: 'statue', look: 'thinker' }, C: { t: 'prop', n: 'column' }, D: { t: 'door', lock: 'card', card: 'gold' }, M: { t: 'glasscase', has: 'diamond', main: true }, r: { t: 'prop', n: 'rope', r: 90 }, v: { t: 'prop', n: 'vase' }, w: { t: 'prop', n: 'bust', look: 'gold' }, n: { t: 'prop', n: 'bench' }, o: { t: 'prop', n: 'planttall' }, s: { t: 'start' }, x: { t: 'exit' }, '1': { t: 'point' }, '9': { t: 'point' }, '2': { t: 'point' }, '3': { t: 'point' }, '4': { t: 'point' } },
  add: [[9, 5, { t: 'prop', n: 'rugred', s: 1.35 }], [5, 4, { t: 'guard', path: '1', r: -20, look: [-20], wait: 9 }], [2, 5, { t: 'guard', path: '9', r: 60, look: [60], wait: 9 }], [16, 1, { t: 'cam', r: 225 }], [2, 8, { t: 'laser', to: 'LB', id: 'LA' }], [2, 6, { t: 'point', id: 'LB' }], [9, 5, { t: 'lamp', c: 0xffcf90, i: .9, rad: 3 }], [2, 1, { t: 'prop', n: 'sconce', dx: .5 }], [14, 1, { t: 'prop', n: 'sconce', dx: .5 }]],
  rooms: [{ at: [1, 2], floor: 'marble' }, { at: [18, 4], floor: 'wood', wall: 0x7a5a48, low: 0x5a3a34 }] };
(async () => {
  await loadAssets('/'); const L = parse(ROOM); const mk = (role: any, f: (t: number) => [number, number], n = 900): Take => { const t: Take = { role, x: [], z: [], a: [], s: [], acts: [] }; for (let k = 0; k < n; k++) { const [x, z] = f(k), [a, b] = f(k + 1); t.x.push(x); t.z.push(z); const dx = a - x, dz = b - z; t.a.push(Math.hypot(dx, dz) > 1e-4 ? Math.atan2(dx, dz) : t.a[k - 1] ?? 0); t.s.push(M.WALK | (Math.hypot(dx, dz) > .001 ? 8 : 0)); } return t; };
  const line = (P: number[][], v: number) => (t: number): [number, number] => { let d = t * v / 60; for (let i = 0; i < P.length - 1; i++) { const l = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); if (d <= l) return [P[i][0] + (P[i + 1][0] - P[i][0]) * d / l, P[i][1] + (P[i + 1][1] - P[i][1]) * d / l]; d -= l; } return P[P.length - 1] as any; };
  const roles = ['hacker', 'acrobat', 'safe'] as any, takes = [mk('hacker', line([[13.4, 3.2], [12.9, 5.4], [11.2, 7.5]], 2.6)), mk('acrobat', line([[15.4, 4.8], [14.2, 7.2], [12.9, 9.0]], 2.9)), null];
  takes[0]!.acts = [{ t: 40, k: 'hack', e: 1, dur: 50, ok: true }, { t: 140, k: 'switch', e: 1, dur: 60, ok: true }, { t: 420, k: 'give', e: 1, dur: 20, ok: true }, { t: 800, k: 'leave', e: 0, dur: 20, ok: true }] as any; takes[1]!.acts = [{ t: 70, k: 'vent', e: 1, dur: 60, ok: true }, { t: 300, k: 'take', e: 0, dur: 20, ok: true }, { t: 640, k: 'toss', e: 0, dur: 20, ok: true }] as any;
  const s = new Session(L, roles, takes); s.record(2); const w = s.world; w.takes = takes.map(t => t && { ...t, acts: [] }) as any; const cv = document.getElementById('gl') as HTMLCanvasElement; renderer(cv); const v = new View(L, w, QUALITY[q.get('q') ?? 'high'], cv); const hud = new Hud(s, v); document.getElementById('ui')!.append(hud.el); Object.assign(window, { w, v });
  const T = w.s.th[2]; v.aim = { x: +(q.get('x') ?? 9.4), z: +(q.get('z') ?? 5), d: +(q.get('d') ?? 17) }; const n = +(q.get('t') ?? 150); T.x = 9.5; T.z = 6.75; T.a = Math.PI; w.rec!.acts.push({ t: 60, k: 'crack', e: 0, dur: 5, ok: true }); w.s.tick = 2280;
  for (let k = 0; k < n; k++) { w.step(); T.x = 9.5; T.z = 6.75; if (k > n - 40) { v.mark(); v.frame(1, 1 / 60, false); } } if (!q.has('nocrack')) T.act = { k: 'crack', p: 40, t: 0, e: L.by.M.i, dur: 1e6, ok: false, need: 3, lvl: 1, spin: .31, miss: 0 } as any; for (let k = 0; k < 14; k++) v.frame(1, 1 / 60, k === 13); if (!q.has('nohud')) hud.update(.016); document.title = 'ready';
})().catch(e => { console.error(e.stack ?? e); document.title = 'ready'; });
Object.assign(window, { dumpDyn() { const v = (window as any).v, rt = v.dyn.rt, b = new Uint16Array(rt.width * rt.height * 4); v.r.readRenderTargetPixels(rt, 0, 0, rt.width, rt.height, b); const h = (x: number) => { const e = x >> 10 & 31, m = x & 1023; return e ? (1 + m / 1024) * 2 ** (e - 15) : m / 1024 * 2 ** -14; }; const c = document.createElement('canvas'); c.width = rt.width; c.height = rt.height; const g = c.getContext('2d')!, d = g.createImageData(c.width, c.height); for (let i = 0; i < b.length; i++) d.data[i] = i % 4 === 3 ? 255 : Math.min(255, h(b[i]) * 255); g.putImageData(d, 0, 0); return c.toDataURL(); } });
