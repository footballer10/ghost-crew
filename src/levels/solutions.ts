// One proven plan per heist, written as orders for the scripted player (src/sim/bot.ts). Tests replay them, and the time star comes from them.
export const SOLUTIONS: Record<string, string[][]> = {
  m1: [['run', 'g:8,6', 'use', 'g:e', 'use']],
  m2: [['g:5,4', 'face:90', 'abil', 'w:9', 'g:e', 'use'], ['g:5,5', 'until:5', 'g:13,7', 'use', 'g:5,4', 'g:e', 'use']],
  m3: [['g:7,5', 'w:5', 'face:90', 'abil', 'abil', 'g:7,2', 'face:90', 'abil', 'w:6', 'g:c', 'use', 'g:e', 'use'], ['g:6,5', 'until:11.6', 'run', 'g:17.5,5.4', 'use', 'g:6,5', 'g:e', 'use']],
  m4: [['g:2,7', 'use:x', 'hold:20', 'g:e', 'use'], ['g:6,5', 'g:10,9', 'use', 'sneak', 'g:21,8', 'walk', 'g:l', 'use:x', 'hold:1', 'g:21,6', 'g:k', 'use', 'g:e', 'use']],
  c1: [['g:14.4,3.5', 'face:90', 'abil:x', 'talk:14', 'g:e', 'use'], ['w:4.5', 'g:15,5', 'g:x', 'use', 'g:e', 'use']],
  c2: [['g:4,4', 'face:270', 'chat:4', 'g:12,4', 'use', 'toss:90', 'g:e', 'use'], ['g:12,5', 'until:14', 'i:rc', 'use', 'g:15,8', 'g:17.5,8.5', 'use', 'g:i', 'use', 'g:16,8', 'until:24', 'g:e', 'use']],
  c3: [['w:4', 'g:9,4', 'g:13,3', 'face:90', 'chat:14', 'g:e', 'use'], ['w:8', 'g:10,9', 'g:14,8', 'until:12.3', 'run', 'g:14,5.5', 'g:18,5', 'g:18,4', 'use', 'g:22,4', 'use', 'use', 'g:14,8', 'walk', 'g:e', 'use'], ['g:e', 'use']],
  c4: [['w:5', 'g:11.5,3.5', 'face:90', 'abil', 'w:10.2', 'abil', 'w:10.2', 'abil', 'w:2', 'g:e', 'use'], ['w:3', 'g:12,9', 'until:8', 'g:14,9', 'use', 'g:12,9', 'g:e', 'use'], ['g:11,5', 'until:10', 'g:14,3', 'face:90', 'chat:14', 'g:12,4', 'g:e', 'use'], ['w:4', 'g:11,5', 'until:13.4', 'run', 'g:15,5', 'g:20,3.7', 'use', 'g:X', 'use', 'g:15,5', 'g:12,4', 'walk', 'g:e', 'use']],
  t1: [['g:10.6,3.5', 'chat:10', 'g:e', 'use'], ['until:17', 'g:9.5,4', 'chase', 'g:20,3', 'face:90', 'abil', 'g:X', 'use', 'g:e', 'use']],
  t2: [['g:v', 'use', 'w:.5', 'sneak', 'g:I', 'use', 'g:w', 'use', 'walk', 'g:e', 'use'], ['g:e', 'use'], ['g:e', 'use']],
  t3: [['g:7,3', 'g:11,4', 'face:90', 'abil', 'w:10.2', 'abil', 'w:10.2', 'abil', 'w:3', 'g:e', 'use'], ['g:7,3', 'until:20', 'g:14,3', 'chase', 'g:e', 'use'], ['g:7,2', 'until:25', 'g:20,3', 'use', 'g:22,3', 'g:22,4', 'use', 'use', 'g:16,3', 'g:e', 'use']],
  t4: [['until:20.3', 'g:4,7', 'g:e', 'use'], ['until:20.3', 'g:4,7', 'g:e', 'use'], ['until:20.1', 'run', 'g:4,7', 'g:23,7', 'g:23,5', 'g:X', 'use', 'g:23,7', 'g:e', 'use'], ['until:20.3', 'g:4,7', 'g:e', 'use']],
  p1: [['g:x', 'use', 'g:3,4', 'toss:0', 'w:1.5', 'g:12,4', 'g:15.4,4.5', 'face:90', 'chat:14', 'g:e', 'use'], ['w:9', 'g:12,4', 'g:15,2', 'g:21,3', 'g:V', 'use', 'g:15,2', 'g:e', 'use']],
  p2: [['until:5', 'sneak', 'g:4,3', 'g:10,2', 'g:14.8,2.3', 'use', 'use', 'g:10,2', 'g:4,3', 'until:52', 'g:4,8', 'walk', 'g:e', 'use'], ['g:e', 'use']],
  p3: [['g:5,9', 'abil', 'drive:4,5', 'honk', 'park', 'g:e', 'use'], ['until:1', 'g:6,4', 'g:11,4', 'sneak', 'chase', 'walk', 'g:15,3', 'face:90', 'abil', 'g:X', 'use', 'g:e', 'use'], ['g:e', 'use']],
  p4: [['g:12,10', 'g:14,8', 'until:15.5', 'g:18,3', 'g:22.5,3.6', 'use', 'g:x', 'use', 'g:e', 'use'], ['g:e', 'use'], ['g:12,10', 'until:20', 'g:11,5', 'g:X', 'use', 'g:12,8', 'g:e', 'use'], ['g:e', 'use']],
};
