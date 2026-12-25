import type { EntDef, LevelDef } from '../sim/level';
const p = (n: string, r = 0, look?: string): EntDef => ({ t: 'prop', n, r, look }); const pt: EntDef = { t: 'point' };
const lamp: EntDef = { t: 'lamp', n: 'lampfloor' }, sc = p('sconce'); const start: EntDef = { t: 'start' }, exit: EntDef = { t: 'exit', w: 2, h: 1 };
const art: Record<string, EntDef> = { '!': p('paintingwide', 0, '0'), '"': p('painting', 0, '2'), '$': p('painting', 0, '3'), '%': p('painting', 0, '1'), '&': p('paintingwide', 0, '7'), '~': sc, L: lamp, o: p('planttall'), n: p('bench'), S: p('statue'), T: p('statue', 0, 'thinker'), B: p('bust'), C: p('column'), v: p('vase') };
export const MUSEUM: LevelDef[] = [
  { id: 'm1', name: 'Easy Does It', place: 'museum', crew: ['hacker'], par: 12, skylights: [[7, 4, 3, 2]],
    map: ['##=#==#==#=##=###', '#L"..!~..&..%.L.#', '#...............#', '#..S........T...#', '#......r.r......#', '#1......I......2#', '#......r.r......#', '#..n....n....n..#', '#o.............o#', '######.D.########'.replace('.D.', '#D#'), '     #...#       ', '     #ae.#       ', '     #####       '],
    key: { ...art, r: p('ropepost'), I: { t: 'item', n: 'idol', stand: 'pedestal', main: true }, D: { t: 'door' }, a: start, e: { t: 'exit' }, '1': pt, '2': pt }, add: [[7, 10, { t: 'lamp', i: .55, rad: 4 }], [2, 5, { t: 'guard', path: '12', wait: 3, look: [-90, 90] }]],
    rooms: [{ at: [2, 2], floor: 'marble' }, { at: [6, 10], floor: 'wood', wall: 0x7a5a48, low: 0x5a3a34 }] },
  { id: 'm2', name: 'Two of a Kind', place: 'museum', crew: ['hacker', 'acrobat'], par: 22, skylights: [[12, 3, 3, 2]],
    map: ['##=##=#######=##=##', '#L"..L.#L.!..~.&.L#', '#......#..........#', '#..S...#..S....T..#', '#......D..........#', '#......#1...r.r..2#', '#.n..n.#.....I....#', '#......#....r.r...#', '#o....o#o........o#', '###E###############'.slice(0, 19), '  #...#', '  #ae.#', '  #####'],
    key: { ...art, r: p('ropepost'), I: { t: 'item', n: 'mask', stand: 'pedestal', main: true }, D: { t: 'door', lock: 'code' }, E: { t: 'door' }, a: start, e: { t: 'exit' }, '1': pt, '2': pt },
    add: [[4, 10, { t: 'lamp', i: .55, rad: 4 }], [9, 5, { t: 'guard', path: '12', wait: 2, look: [-90, 90] }]], rooms: [{ at: [2, 2], floor: 'herring', wall: 0x7c3b46, low: 0x54283a }, { at: [9, 2], floor: 'marble' }, { at: [4, 10], floor: 'wood', wall: 0x7a5a48, low: 0x5a3a34 }] },
];
