// Loads props.bin and people.bin (made by tools/build-assets.mjs).
import { Geo, GLOSS, GLOW, type Col } from './kit';
type Ref = [number, number];
interface PropRec { p: Ref; s: number; n: Ref; c: Ref; i: Ref; b: number[] }
export interface PartRec extends PropRec { pal: string; bone: number | null; si: Ref | null; sw: Ref | null }
export interface ClipRec { f: number; r: Ref; tb: number[]; t: Ref }
export interface BoneRec { n: string; p: number; t: number[]; r: number[]; ibm: number[] }
type Pal = Record<string, number[][]>;
interface Pack { buf: ArrayBuffer; off: number; head: any }
let props: Pack, people: Pack;
const load = async (url: string, onp?: (f: number) => void): Promise<Pack> => { const r = await fetch(url); if (!r.ok) throw new Error('could not load ' + url); const buf = await r.arrayBuffer(); onp?.(1); const n = new DataView(buf).getUint32(0, true); return { buf, off: 4 + n, head: JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))) }; };
export async function loadAssets(base = import.meta.env.BASE_URL, tick?: () => void) { if (props) return; [props, people] = await Promise.all([load(base + 'models/props.bin', tick), load(base + 'models/people.bin', tick)]); }
const arr = <T>(K: any, a: Pack, r: Ref): T => new K(a.buf, a.off + r[0], r[1]);
const stops = (s: number[], t: number): Col => { const x = Math.min(3.999, Math.max(0, t) * 4), k = x | 0, f = x - k, a = s[k], b = s[k + 1]; const m = (h: number) => Math.round((a >> h & 255) + ((b >> h & 255) - (a >> h & 255)) * f) << h; return m(16) | m(8) | m(0); };
/** Colour swap: palette cell -> [top colour, bottom colour, material code]. */
export type Swap = Record<number, [Col, Col?, number?]>;
function colours(c: Uint8Array, pal: number[][], swap: Swap | undefined, out: number[], gloss: number) {
  for (let k = 0; k < c.length; k += 2) { const s = swap?.[c[k]]; let col: Col; if (s) { const b = s[1] ?? s[0]; const m = (h: number) => Math.round((s[0] >> h & 255) + ((b >> h & 255) - (s[0] >> h & 255)) * c[k + 1] / 255) << h; col = m(16) | m(8) | m(0); } else col = stops(pal[c[k]], c[k + 1] / 255); out.push(col >> 16 & 255, col >> 8 & 255, col & 255, s?.[2] ?? gloss); }
}
const cache = new Map<string, Geo>();
export const hasProp = (n: string) => !!props.head.props[n];
export const propNames = () => Object.keys(props.head.props) as string[];
export function prop(name: string, swap?: Swap, gloss = GLOSS(.3)): Geo {
  const key = name + (swap ? JSON.stringify(swap) : ''); const hit = cache.get(key); if (hit) return hit;
  const r: PropRec = props.head.props[name]; if (!r) throw new Error('no prop ' + name); const g = new Geo();
  const p = arr<Int16Array>(Int16Array, props, r.p), n = arr<Int8Array>(Int8Array, props, r.n), c = arr<Uint8Array>(Uint8Array, props, r.c), i = arr<Uint16Array>(Uint16Array, props, r.i);
  for (const v of p) g.p.push(v / 32767 * r.s); for (let k = 0; k < n.length; k++) if (k % 4 < 3) g.n.push(n[k] / 127); for (const v of i) g.i.push(v); colours(c, (props.head.palettes as Pal)[name.split('/')[0]], swap, g.c, gloss);
  cache.set(key, g); return g;
}
export const propBounds = (n: string): number[] => props.head.props[n].b;
export interface SkinGeo extends Geo { si: number[]; sw: number[] }
export function part(name: string, swap: Swap | undefined, gloss: number): { g: Geo; si: Uint8Array | null; sw: Uint8Array | null; bone: number | null } {
  const r: PartRec = people.head.parts[name]; const g = new Geo(); for (const v of arr<Int16Array>(Int16Array, people, r.p)) g.p.push(v / 32767 * r.s);
  const n = arr<Int8Array>(Int8Array, people, r.n); for (let k = 0; k < n.length; k++) if (k % 4 < 3) g.n.push(n[k] / 127); for (const v of arr<Uint16Array>(Uint16Array, people, r.i)) g.i.push(v);
  colours(arr<Uint8Array>(Uint8Array, people, r.c), (people.head.palettes as Pal)[r.pal], swap, g.c, gloss);
  return { g, si: r.si && arr<Uint8Array>(Uint8Array, people, r.si), sw: r.sw && arr<Uint8Array>(Uint8Array, people, r.sw), bone: r.bone };
}
export const bones = (): BoneRec[] => people.head.bones;
const clipCache = new Map<string, { f: number; rot: Int16Array; tb: number[]; tr: Float32Array }>();
export function clip(name: string) { let c = clipCache.get(name); if (!c) { const r: ClipRec = people.head.clips[name]; if (!r) throw new Error('no clip ' + name); c = { f: r.f, rot: arr<Int16Array>(Int16Array, people, r.r), tb: r.tb, tr: arr<Float32Array>(Float32Array, people, r.t) }; clipCache.set(name, c); } return c; }
export { GLOSS, GLOW };
