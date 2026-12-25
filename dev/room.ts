import { loadAssets } from '../src/render/assets'; import { parse, type LevelDef } from '../src/sim/level'; import { World, M, type Take } from '../src/sim/world'; import { View, QUALITY, renderer } from '../src/render/view';
const q = new URLSearchParams(location.search);
export const ROOM: LevelDef = { id: 'room', name: 'The Blue Gallery', place: 'museum', crew: ['hacker', 'acrobat', 'talker'], skylights: [[9, 5, 4, 3]],
  map: [
    '##=###=##=##=###=###',
    '#k..a.b..P..e.c..#.#',
    '#................#.#',
    '#..t.........u...#x#',
    '#.....1.....2....D.#',
    '#.C....r.M.r...C.#s#',
    '#.....4.....3....#.#',
    '#..v.........w...###',
    '#.o....n...n...o.#  ',
    '#k..............k#  ',
    '######=#####=#####  ',
  ],
  key: { k: { t: 'lamp', n: 'lampfloor' }, a: { t: 'prop', n: 'paintingwide', look: '0', dx: .1 }, b: { t: 'prop', n: 'painting', look: '3' }, P: { t: 'prop', n: 'painting', look: '2' }, e: { t: 'prop', n: 'painting', look: '1' }, c: { t: 'prop', n: 'paintingwide', look: '7' }, t: { t: 'prop', n: 'statue' }, u: { t: 'prop', n: 'statue', look: 'thinker' }, C: { t: 'prop', n: 'column' }, D: { t: 'door', lock: 'card', card: 'gold' }, M: { t: 'glasscase', has: 'diamond', main: true }, r: { t: 'prop', n: 'rope', r: 90 }, v: { t: 'prop', n: 'vase' }, w: { t: 'prop', n: 'bust', look: 'gold' }, n: { t: 'prop', n: 'bench' }, o: { t: 'prop', n: 'planttall' }, s: { t: 'start' }, x: { t: 'exit' }, '1': { t: 'point' }, '2': { t: 'point' }, '3': { t: 'point' }, '4': { t: 'point' } },
  add: [[9, 5, { t: 'prop', n: 'rugred', s: 1.35 }], [14, 3, { t: 'guard', path: '2431', r: 200, wait: 0 }], [16, 1, { t: 'cam', r: 225 }], [2, 8, { t: 'laser', to: 'LB', id: 'LA' }], [2, 6, { t: 'point', id: 'LB' }], [9, 5, { t: 'lamp', c: 0xffcf90, i: .9, rad: 3 }], [7, 1, { t: 'prop', n: 'sconce', dx: .1 }], [11, 1, { t: 'prop', n: 'sconce', dx: 0 }]],
  rooms: [{ at: [1, 2], floor: 'marble' }, { at: [18, 4], floor: 'wood', wall: 0x7a5a48, low: 0x5a3a34 }] };
(async () => {
  await loadAssets('/'); const L = parse(ROOM); const mk = (role: any, f: (t: number) => [number, number], n = 900): Take => { const t: Take = { role, x: [], z: [], a: [], s: [], acts: [] }; for (let k = 0; k < n; k++) { const [x, z] = f(k), [a, b] = f(k + 1); t.x.push(x); t.z.push(z); const dx = a - x, dz = b - z; t.a.push(Math.hypot(dx, dz) > 1e-4 ? Math.atan2(dx, dz) : t.a[k - 1] ?? 0); t.s.push(M.WALK | (Math.hypot(dx, dz) > .001 ? 8 : 0)); } return t; };
  const line = (P: number[][], v: number) => (t: number): [number, number] => { let d = t * v / 60; for (let i = 0; i < P.length - 1; i++) { const l = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); if (d <= l) return [P[i][0] + (P[i + 1][0] - P[i][0]) * d / l, P[i][1] + (P[i + 1][1] - P[i][1]) * d / l]; d -= l; } return P[P.length - 1] as any; };
  const w = new World(L, [mk('hacker', line([[3.5, 9], [5, 7.2], [7.4, 6.9]], 2.1)), mk('acrobat', line([[15, 9.2], [12.6, 8.6], [11.6, 7]], 3.4)), null], ['hacker', 'acrobat', 'safe'], 2);
  console.warn("sim", performance.now() | 0); const T = w.s.th[2]; T.x = 9.5; T.z = 6.75; T.a = Math.PI; const cv = document.getElementById('c') as HTMLCanvasElement; renderer(cv); const v = new View(L, w, QUALITY[q.get('q') ?? 'high'], cv); Object.assign(window, { w, v });
  console.warn("view", performance.now() | 0); v.aim = { x: +(q.get('x') ?? 9.6), z: +(q.get('z') ?? 5.2), d: +(q.get('d') ?? 21) }; const n = +(q.get('t') ?? 150); for (let k = 0; k < n; k++) { w.step(); if (k > n - 40) { v.mark(); v.frame(1, 1 / 60, false); } }
  T.act = { k: 'crack', p: 40, t: 0, e: 0, dur: 99, ok: false } as any; for (let k = 0; k < 14; k++) v.frame(1, 1 / 60, k === 13); console.warn("draw", performance.now() | 0); document.title = 'ready'; if (q.has('live')) { let l = performance.now(); const go = (t: number) => { w.step(); v.mark(); v.frame(1, Math.min(.05, (t - l) / 1000)); l = t; requestAnimationFrame(go); }; requestAnimationFrame(go); }
})().catch(e => { console.error(e.stack ?? e); document.title = 'ready'; });
Object.assign(window, { dumpDyn() { const v = (window as any).v, rt = v.dyn.rt, b = new Uint16Array(rt.width * rt.height * 4); v.r.readRenderTargetPixels(rt, 0, 0, rt.width, rt.height, b); const h = (x: number) => { const e = x >> 10 & 31, m = x & 1023; return e ? (1 + m / 1024) * 2 ** (e - 15) : m / 1024 * 2 ** -14; }; const c = document.createElement('canvas'); c.width = rt.width; c.height = rt.height; const g = c.getContext('2d')!, d = g.createImageData(c.width, c.height); for (let i = 0; i < b.length; i++) d.data[i] = i % 4 === 3 ? 255 : Math.min(255, h(b[i]) * 255); g.putImageData(d, 0, 0); return c.toDataURL(); } });
