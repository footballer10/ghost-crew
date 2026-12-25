import { expect, test } from 'vitest'; import { parse } from '../src/sim/level'; import { World } from '../src/sim/world'; import { play } from '../src/sim/bot'; import { MUSEUM } from '../src/levels/museum';
test('first heist can be done and always replays the same', () => {
  const L = parse(MUSEUM[0]); const r = play(L, ['hacker'], [null], 0, ['w:2', 'g:8,6', 'use', 'g:e', 'use']); console.log(r.why, r.end, r.take.acts.map(a => a.k + a.t)); expect(r.why).toBe('');
  const go = () => { const w = new World(L, [r.take], ['hacker']); for (let k = 0; k < r.end + 60; k++) w.step(); return w; }; const a = go(), b = go(); expect(a.result().out).toBe(true); expect(a.result().main).toBe(true); expect(a.save()).toBe(b.save());
});
test('second heist needs both thieves', () => {
  const L = parse(MUSEUM[1]), roles = MUSEUM[1].crew; const a = play(L, roles, [null, null], 0, ['g:5,4', 'face:90', 'abil', 'w:9', 'g:e', 'use']); console.log(a.why, a.end); expect(a.why).toBe('');
  const b = play(L, roles, [a.take, null], 1, ['g:5,5', 'until:5', 'g:13,7', 'use', 'g:5,4', 'g:e', 'use']); console.log(b.why, b.end); expect(b.why).toBe('');
});
