// Maths that gives the same answer in every browser (Math.sin and friends may differ in the last digits).
export const PI = Math.PI, TAU = PI * 2;
export const wrap = (a: number) => { a = a % TAU; return a > PI ? a - TAU : a <= -PI ? a + TAU : a; };
export function sin(a: number) { a = wrap(a); if (a > PI / 2) a = PI - a; else if (a < -PI / 2) a = -PI - a; const s = a * a; return a * (1 + s * (-1 / 6 + s * (1 / 120 + s * (-1 / 5040 + s * (1 / 362880 - s / 39916800))))); }
export const cos = (a: number) => sin(a + PI / 2);
export function atan2(y: number, x: number) {
  if (x === 0 && y === 0) return 0; const ax = Math.abs(x), ay = Math.abs(y), sw = ay > ax; let t = sw ? ax / ay : ay / ax, add = 0;
  if (t > .41421356) { t = (t - 1) / (t + 1); add = PI / 4; } const s = t * t; let r = add + t * (1 + s * (-1 / 3 + s * (1 / 5 + s * (-1 / 7 + s * (1 / 9 + s * (-1 / 11 + s / 13)))))); if (sw) r = PI / 2 - r; if (x < 0) r = PI - r; return y < 0 ? -r : r;
}
/** Facing: 0 looks down the screen (+z), positive turns towards +x. */
export const angTo = (dx: number, dz: number) => atan2(dx, dz);
export const turn = (a: number, b: number, max: number) => { const d = wrap(b - a); return wrap(a + (d > max ? max : d < -max ? -max : d)); };
export const clamp = (v: number, a: number, b: number) => v < a ? a : v > b ? b : v;
export const hyp = (x: number, y: number) => Math.sqrt(x * x + y * y);
/** Small repeatable random numbers. */
export const rng = (s: number) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
