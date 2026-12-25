// One proven plan per heist, written as orders for the scripted player (src/sim/bot.ts). Tests replay them, and the time star comes from them.
export const SOLUTIONS: Record<string, string[][]> = {
  m1: [['w:2', 'g:8,6', 'use', 'g:e', 'use']],
  m2: [['g:5,4', 'face:90', 'abil', 'w:9', 'g:e', 'use'], ['g:5,5', 'until:5', 'g:13,7', 'use', 'g:5,4', 'g:e', 'use']],
  m3: [['g:7,5', 'face:90', 'abil', 'abil', 'abil', 'w:6', 'g:c', 'use', 'g:e', 'use'], ['g:6,5', 'until:6', 'run', 'g:16.5,5.3', 'use', 'g:6,5', 'g:e', 'use']],
  m4: [['g:2,7', 'use:x', 'hold:20', 'g:e', 'use'], ['g:6,5', 'g:10,9', 'use', 'sneak', 'g:21,8', 'walk', 'g:l', 'use:x', 'hold:1', 'g:21,6', 'g:k', 'use', 'g:e', 'use']],
  c1: [['g:14.4,3.5', 'face:90', 'abil:x', 'talk:13', 'g:e', 'use'], ['w:7', 'g:x', 'use', 'g:m', 'use', 'g:e', 'use']],
  c2: [['g:3,4', 'abil:x', 'talk:5', 'g:11,4', 'use', 'g:15,4', 'g:e', 'use'], ['g:e', 'use']],
  c3: [['g:e', 'use'], ['g:e', 'use'], ['g:e', 'use']],
  c4: [['g:e', 'use'], ['g:e', 'use'], ['g:e', 'use'], ['g:e', 'use']],
};
