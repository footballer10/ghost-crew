// The colours and mood of each building.
import type { Pal } from './models';
export interface Place { name: string; pal: Pal; floor: string; lamp: number; amb: [number, number, number]; moon: number; moonI: number; moonDir: [number, number, number]; fill: [number, number, number]; bg: [number, number]; tintS: [number, number, number]; tintH: [number, number, number] }
const P = (o: Partial<Pal>): Pal => ({ wall: 0x3f5f86, low: 0x2c4468, trim: 0xc9a66a, cap: 0x2a3150, wood: 0x9a5a36, fab: 0x9c2f4a, fab2: 0xe0a83c, metal: 0xb9c4d6, stone: 0xb8b4c8, accent: 0xd0643a, plant: 0x4fa85a, glow: 0xffc87a, ...o });
export const PLACES: Record<string, Place> = {
  museum: { name: 'The Bellweather Museum', pal: P({ wall: 0x2f6f7c, low: 0x24485e, trim: 0xd9b36c, cap: 0x232a48, fab: 0xa82f48, stone: 0xb9b6cc, accent: 0xc8553a, wood: 0x8a4a30 }), floor: 'marble', lamp: 0xffc07a, amb: [.05, .065, .12], moon: 0x9dbcff, moonI: 3.4, moonDir: [-.42, -.74, .62], fill: [.05, .07, .14], bg: [0x141a36, 0x070914], tintS: [.9, .97, 1.14], tintH: [1.05, 1, .93] },
};
