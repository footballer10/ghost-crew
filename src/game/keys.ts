// Keyboard only. Every action can be changed by the player; nothing uses Shift or browser shortcuts.
import { M, type Input } from '../sim/world';
export type Action = 'up' | 'down' | 'left' | 'right' | 'use' | 'abil' | 'toss' | 'sneak' | 'run' | 'rewind' | 'map' | 'speed' | 'pause' | 'finish';
export const ACTIONS: [Action, string, string[]][] = [['up', 'Move up', ['KeyW', 'ArrowUp']], ['left', 'Move left', ['KeyA', 'ArrowLeft']], ['down', 'Move down', ['KeyS', 'ArrowDown']], ['right', 'Move right', ['KeyD', 'ArrowRight']], ['use', 'Use, take, hand over', ['KeyE', 'Enter']], ['abil', 'Special ability', ['Space']], ['toss', 'Throw or put down', ['KeyQ']], ['sneak', 'Sneak on or off', ['KeyC']], ['run', 'Run on or off', ['KeyF']], ['rewind', 'Rewind 5 seconds', ['KeyR']], ['map', 'See the whole building', ['KeyM']], ['speed', 'Fast forward (hold)', ['KeyV']], ['pause', 'Pause', ['Escape', 'KeyP']], ['finish', 'End this take here', ['KeyX']]];
const KEY = 'ghostcrew.keys'; export const binds: Record<Action, string[]> = Object.fromEntries(ACTIONS.map(a => [a[0], [...a[2]]])) as any;
try { Object.assign(binds, JSON.parse(localStorage.getItem(KEY) ?? '{}')); } catch { /* private window */ }
export const saveBinds = () => { try { localStorage.setItem(KEY, JSON.stringify(binds)); } catch { /* fine */ } };
export const resetBinds = () => { for (const a of ACTIONS) binds[a[0]] = [...a[2]]; saveBinds(); };
export function rebind(a: Action, code: string) { for (const k in binds) if (k !== a) binds[k as Action] = binds[k as Action].filter(c => c !== code); binds[a] = [code, ...binds[a].filter(c => c !== code)].slice(0, 2); saveBinds(); }
export const keyName = (c: string) => c.replace(/^Key|^Digit/, '').replace('ArrowUp', '↑').replace('ArrowDown', '↓').replace('ArrowLeft', '←').replace('ArrowRight', '→').replace('Escape', 'Esc').replace('Space', 'Space').replace('Comma', ',').replace('Period', '.').replace('Slash', '/').replace('Semicolon', ';').replace('Quote', "'").replace('BracketLeft', '[').replace('BracketRight', ']').replace('Backquote', '`');
export const label = (a: Action) => keyName(binds[a][0] ?? '?');
export const down = new Set<string>(); const hits = new Set<Action>(); let mode: M = M.WALK; export const keysOn = { v: false };
export const held = (a: Action) => binds[a].some(c => down.has(c));
export const which = (code: string): Action | null => { for (const a in binds) if (binds[a as Action].includes(code)) return a as Action; return null; };
let hook: ((a: Action) => boolean) | null = null; export const onAction = (f: typeof hook) => { hook = f; };
addEventListener('keydown', e => { if (!keysOn.v || e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement)?.tagName === 'INPUT') return; const a = which(e.code); if (a || e.code === 'Tab') e.preventDefault(); down.add(e.code); if (!a || e.repeat) return; if (hook?.(a)) { e.stopImmediatePropagation(); return; } if (a === 'sneak') mode = mode === M.SNEAK ? M.WALK : M.SNEAK; else if (a === 'run') mode = mode === M.RUN ? M.WALK : M.RUN; else hits.add(a); });
addEventListener('keyup', e => { down.delete(e.code); }); addEventListener('blur', () => { down.clear(); });
export const gait = () => mode; export const setGait = (m: M) => { mode = m; }; export const clearHits = () => { hits.clear(); };
export function read(): Input { const mx = (held('right') ? 1 : 0) - (held('left') ? 1 : 0), mz = (held('down') ? 1 : 0) - (held('up') ? 1 : 0); const o = { mx, mz, mode, use: hits.has('use'), abil: hits.has('abil'), toss: hits.has('toss') }; hits.clear(); return o; }
export const anyMove = () => held('up') || held('down') || held('left') || held('right') || hits.size > 0;
