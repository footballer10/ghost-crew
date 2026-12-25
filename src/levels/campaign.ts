// The whole campaign: buildings, what unlocks when, the story and the hideout.
import type { EntDef, LevelDef, Role } from '../sim/level'; import { MUSEUM } from './museum'; import { CASINO } from './casino'; import { TRAIN } from './train'; import { MANSION } from './mansion'; import { TOWER } from './tower'; import { VAULT } from './vault'; import PARS from './pars.json';
export interface Building { id: string; name: string; line: string; levels: LevelDef[]; need: number; col: string }
export const BUILDINGS: Building[] = [
  { id: 'museum', name: 'Bellweather Museum', line: 'Old things, badly guarded', levels: MUSEUM, need: 0, col: '#2f6f7c' }, { id: 'casino', name: 'The Lucky Baron', line: 'The house always wins. Not tonight', levels: CASINO, need: 5, col: '#a02a5e' }, { id: 'train', name: 'The Midnight Express', line: 'Eleven carriages, no brakes', levels: TRAIN, need: 12, col: '#8a4a26' },
  { id: 'mansion', name: 'Percival Hall', line: 'You are not on the guest list', levels: MANSION, need: 20, col: '#3f7a4e' }, { id: 'tower', name: 'Bellweather Tower', line: 'Forty floors of bad ideas', levels: TOWER, need: 29, col: '#3a5fb8' }, { id: 'vault', name: 'The Deep Vault', line: 'Nobody has ever got in. Or out', levels: VAULT, need: 38, col: '#6a4ab0' },
];
export const ALL = BUILDINGS.flatMap(b => b.levels); for (const l of ALL) l.par = (PARS as Record<string, number>)[l.id] ?? 60; export const byId = (id: string) => ALL.find(l => l.id === id);
export interface Line { who: string; t: string }
/** Scenes in the hideout. Key: shown before this heist, or after it with "!" in front. */
export const SCENES: Record<string, Line[]> = {
  m1: [{ who: 'safe', t: 'Sixty years I cracked safes. Never once was I robbed.' }, { who: 'safe', t: 'Until Lord Percival Bellweather took Mr. Buttons.' }, { who: 'hacker', t: 'Nana. Mr. Buttons is a teddy bear.' }, { who: 'safe', t: 'MY teddy bear. Get your coat, Pixel.' }],
  m2: [{ who: 'acrobat', t: 'I heard you need someone who fits through a letterbox.' }, { who: 'hacker', t: 'You came in through our letterbox.' }, { who: 'acrobat', t: "So that's a yes." }],
  m4: [{ who: 'hacker', t: 'Good news. Bellweather keeps a list of everything he stole.' }, { who: 'safe', t: 'And the bad news?' }, { who: 'hacker', t: "It's under a dinosaur." }],
  '!m4': [{ who: 'hacker', t: 'The list says "One bear, sold to the casino."' }, { who: 'safe', t: 'Sold? He SOLD Mr. Buttons?' }],
  c1: [{ who: 'talker', t: 'Duke. Charmer, singer, wanted in four counties.' }, { who: 'acrobat', t: 'What can you do?' }, { who: 'talker', t: "You've been smiling for a minute, haven't you?" }],
  c3: [{ who: 'safe', t: 'They bought a new safe. A Lockwell Nine.' }, { who: 'talker', t: 'Is that bad?' }, { who: 'safe', t: "It's adorable. I'm coming with you." }],
  '!c4': [{ who: 'talker', t: 'The bear left this morning. By train. First class.' }, { who: 'safe', t: 'At least he is comfortable.' }],
  t1: [{ who: 'muscle', t: 'Hello. I am Tank. I lift things.' }, { who: 'talker', t: 'What sort of things?' }, { who: 'muscle', t: 'Yes.' }],
  '!t4': [{ who: 'hacker', t: 'The bear went to his house. There is a party tonight.' }, { who: 'talker', t: 'I will need a bigger hat.' }],
  p1: [{ who: 'driver', t: "I'm Gears. I'm the getaway. Also I brought a toy car." }, { who: 'muscle', t: 'Can I drive it?' }, { who: 'driver', t: 'No.' }],
  '!p4': [{ who: 'driver', t: 'Percival talked in his sleep. The bear is in the tower.' }, { who: 'acrobat', t: 'How do you know what he says in his sleep?' }, { who: 'driver', t: 'I was in the wardrobe. Long story.' }],
  s1: [{ who: 'hacker', t: 'Forty floors, lasers, cameras, and a very strict cleaner.' }, { who: 'safe', t: 'I like the cleaner already.' }],
  '!s4': [{ who: 'hacker', t: 'It was never here. He moved it to the Deep Vault.' }, { who: 'talker', t: 'Why would anyone lock up a bear that well?' }, { who: 'safe', t: '...I may have left something inside him.' }],
  v1: [{ who: 'safe', t: 'In 1968 I sewed a small key into Mr. Buttons.' }, { who: 'muscle', t: 'A key to what?' }, { who: 'safe', t: 'To the Deep Vault, dear. I built it.' }],
  v4: [{ who: 'safe', t: 'One last door. Everybody goes.' }, { who: 'driver', t: 'Engine is running.' }, { who: 'muscle', t: 'For Mr. Buttons.' }],
  '!v4': [{ who: 'safe', t: 'There you are, Mr. Buttons.' }, { who: 'hacker', t: 'So what does the key open, really?' }, { who: 'safe', t: 'My biscuit tin.' }, { who: 'muscle', t: 'Worth it.' }],
};
export const UPGRADES: { id: string; name: string; cost: number; add: [number, number, EntDef][] }[] = [
  { id: 'rug', name: 'Proper rug', cost: 2000, add: [[6, 5, { t: 'prop', n: 'rugred', s: 1.2 }]] }, { id: 'lamps', name: 'Warm lamps', cost: 4000, add: [[1, 6, { t: 'lamp', n: 'lampfloor' }], [12, 6, { t: 'lamp', n: 'lampfloor' }]] }, { id: 'plants', name: 'Some greenery', cost: 5000, add: [[1, 2, { t: 'prop', n: 'planttall' }], [12, 1, { t: 'prop', n: 'planttall' }], [4, 7, { t: 'prop', n: 'plant' }]] }, { id: 'piano', name: "Duke's piano", cost: 15000, add: [[11, 2, { t: 'prop', n: 'piano', r: -30 }]] }, { id: 'fire', name: 'Fireplace', cost: 20000, add: [[6, 1, { t: 'prop', n: 'fireplace', dx: .5, dy: -.05 }]] }, { id: 'art', name: 'Borrowed art', cost: 25000, add: [[3, 1, { t: 'prop', n: 'paintingwide', look: '0' }], [10, 1, { t: 'prop', n: 'painting', look: '2' }], [2, 4, { t: 'prop', n: 'statue' }]] }, { id: 'gold', name: 'A pile of gold', cost: 80000, add: [[9, 7, { t: 'prop', n: 'goldpile' }]] },
];
const p = (n: string, r = 0, look?: string): EntDef => ({ t: 'prop', n, r, look });
export const hq = (own: string[]): LevelDef => ({ id: 'hq', name: 'Hideout', place: 'hq', crew: ['hacker', 'acrobat', 'talker', 'safe', 'muscle', 'driver'] as Role[], moon: .8, skylights: [[8, 3, 2, 2]],
  map: ['####=####=####', '#............#', '#............#', '#....2.3.....#', '#............#', '#...1...4....#', '#............#', '#..6......5..#', '#............#', '##############'],
  key: { '1': { t: 'start', r: 40 }, '2': { t: 'start', r: 10 }, '3': { t: 'start', r: -10 }, '4': { t: 'start', r: -40 }, '5': { t: 'start', r: -30 }, '6': { t: 'start', r: 30 } },
  add: [[6, 5, { t: 'prop', n: 'tablelow', dx: .5, s: 1.1 }], [2, 1, p('whiteboard')], [11, 4, p('crates')], [1, 8, p('barrels')], [12, 8, p('crate', 12)], [8, 1, p('bookcase')], [9, 6, p('stool')], [6, 5, { t: 'lamp', c: 0xffb45e, i: .95, rad: 4.6 }], [2, 2, { t: 'lamp', c: 0xffb45e, i: .4, rad: 3 }], [11, 7, { t: 'lamp', c: 0xffb45e, i: .4, rad: 3 }], ...UPGRADES.filter(u => own.includes(u.id)).flatMap(u => u.add)], rooms: [{ at: [1, 1], floor: 'wooddark' }] });
