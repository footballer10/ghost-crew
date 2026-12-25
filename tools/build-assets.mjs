// Turns the downloaded KayKit packs into two small files the game loads: props.bin and people.bin.
// Usage: node tools/build-assets.mjs <folder with the cloned KayKit repositories>
// Every vertex keeps its palette cell (8x4 atlas) and its height in that cell's gradient, so the game can recolour anything.
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import { execSync } from 'child_process';
import { NodeIO } from '@gltf-transform/core'; import { KHRONOS_EXTENSIONS } from '@gltf-transform/extensions';
const sharp = createRequire(import.meta.url)('sharp');
const A = process.argv[2]; const io = new NodeIO().registerExtensions(KHRONOS_EXTENSIONS);
const chunks = []; let off = 0;
const put = arr => { const b = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength); const pad = (4 - off % 4) % 4; if (pad) { chunks.push(Buffer.alloc(pad)); off += pad; } const o = off; chunks.push(b); off += b.length; return [o, arr.length]; };
const save = (file, head) => { let j = Buffer.from(JSON.stringify(head)); j = Buffer.concat([j, Buffer.alloc((4 - j.length % 4) % 4, 32)]); const h = Buffer.alloc(4); h.writeUInt32LE(j.length); fs.writeFileSync(file, Buffer.concat([h, j, ...chunks])); console.log(file, (fs.statSync(file).size / 1024 | 0) + ' KB'); chunks.length = 0; off = 0; };
const hex = (d, o) => (d[o] << 16) | (d[o + 1] << 8) | d[o + 2];
const palettes = {};
async function palette(tex, key) { // 32 cells x 5 stops
  if (palettes[key]) return; const { data, info } = await sharp(Buffer.from(tex.getImage())).raw().toBuffer({ resolveWithObject: true });
  palettes[key] = Array.from({ length: 32 }, (_, i) => [0, 1, 2, 3, 4].map(s => { const x = ((i % 8) + .4) / 8 * info.width | 0, y = ((i >> 3) + .03 + s * .235) / 4 * info.height | 0; return hex(data, (y * info.width + x) * info.channels); }));
}
const cellOf = (u, v) => { u = Math.min(.9999, Math.max(0, u - Math.floor(u))); v = Math.min(.9999, Math.max(0, v - Math.floor(v))); return [(v * 4 | 0) * 8 + (u * 8 | 0), Math.round((v * 4 % 1) * 255)]; };
function geo(prims, scale = 1) { // [{prim, m}] -> merged arrays
  let n = 0, ni = 0; for (const { p } of prims) { n += p.getAttribute('POSITION').getCount(); ni += p.getIndices().getCount(); }
  const pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), pal = new Uint8Array(n * 2), idx = new Uint16Array(ni); let vo = 0, io2 = 0; const e = [];
  for (const { p, m } of prims) {
    const P = p.getAttribute('POSITION'), N = p.getAttribute('NORMAL'), U = p.getAttribute('TEXCOORD_0'), I = p.getIndices();
    for (let i = 0; i < P.getCount(); i++) {
      P.getElement(i, e); let [x, y, z] = e; const o = vo + i; for (let k = 0; k < 3; k++) pos[o * 3 + k] = (m[k] * x + m[4 + k] * y + m[8 + k] * z + m[12 + k]) * scale;
      N.getElement(i, e);[x, y, z] = e; const q = [0, 1, 2].map(k => m[k] * x + m[4 + k] * y + m[8 + k] * z); const l = Math.hypot(...q) || 1; for (let k = 0; k < 3; k++) nor[o * 4 + k] = Math.round(q[k] / l * 127);
      const [c, g] = U ? cellOf(...U.getElement(i, e)) : [0, 128]; pal[o * 2] = c; pal[o * 2 + 1] = g;
    }
    for (let i = 0; i < I.getCount(); i++) idx[io2 + i] = I.getScalar(i) + vo; vo += P.getCount(); io2 += I.getCount();
  }
  return { pos, nor, pal, idx };
}
const packQ = pos => { const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (let i = 0; i < pos.length; i++) { mn[i % 3] = Math.min(mn[i % 3], pos[i]); mx[i % 3] = Math.max(mx[i % 3], pos[i]); } const s = Math.max(...mx.map((v, k) => Math.max(Math.abs(v), Math.abs(mn[k])))) || 1; return { q: Int16Array.from(pos, v => Math.round(v / s * 32767)), s, mn, mx }; };

// ---- props ----
const PACK = { furn: 'KayKit-Furniture-Bits-1.0', rest: 'KayKit-Restaurant-Bits-1.0', dung: 'KayKit-Dungeon-Remastered-1.0', city: 'KayKit-City-Builder-Bits-1.0', prot: 'KayKit-Prototype-Bits-1.0', hall: 'KayKit-Halloween-Bits-1.0', space: 'KayKit-Space-Base-Bits-1.0' };
const PICK = {
  furn: /./, city: /^(bench|box_|building_._without|bush|car_|dumpster|firehydrant|streetlight|trafficlight|trash|watertower)/,
  rest: /^(bowl$|chair_|crate|cuttingb|dishrack|door_|extractor|food_(burger|dinner|stew)|fridge|jar_|ketchup|kitchen|knife|menu|mustard|oven|pan_[AB]|papertowel|plate|pot_|shelf|stove|table|towel)/,
  dung: /^(barrel|barrier|bottle|box_|candle|chair|chest|coin|column|crates|keg|key|pillar$|plate_food|rubble|sword_shield_gold|sword_shield$|trunk_|banner_(patternA|shield|thin|triple)_(red|blue|green|yellow)|table_(long|medium)_tablecloth)/,
  prot: /^(Barrel|Box|Can|Coin|Pallet|Door_|target_stand)/, hall: /^(bench|lantern|fence|tree_pine|pillar|plaque|coffin|skull)/, space: /^(cargo_|containers|solarpanel|lights|spacetruck)/,
};
const props = {};
for (const k in PACK) {
  const seen = new Set(); const files = execSync(`find "${A}/${PACK[k]}" -name '*.gl*'`).toString().trim().split('\n').sort();
  for (const f of files) {
    const n = path.basename(f).replace(/\.(gltf\.glb|gltf|glb)$/, ''); if (seen.has(n) || !PICK[k].test(n)) continue; seen.add(n);
    const d = await io.read(f); const tex = d.getRoot().listTextures()[0]; if (tex) await palette(tex, k);
    const prims = []; for (const nd of d.getRoot().listNodes()) if (nd.getMesh()) for (const p of nd.getMesh().listPrimitives()) prims.push({ p, m: nd.getWorldMatrix() });
    const g = geo(prims, .5), q = packQ(g.pos);
    props[k + '/' + n] = { p: put(q.q), s: q.s, n: put(g.nor), c: put(g.pal), i: put(g.idx), b: [...q.mn, ...q.mx].map(v => +v.toFixed(3)) };
  }
}
console.log(Object.keys(props).length, 'props'); save('public/models/props.bin', { palettes, props });

// ---- people ----
for (const k in palettes) delete palettes[k];
const C = path.join(A, 'KayKit-Character-Pack-Adventures-1.0/addons/kaykit_character_pack_adventures/Characters/gltf/');
const BONES = 'root hips spine chest upperarm.l lowerarm.l wrist.l hand.l handslot.l upperarm.r lowerarm.r wrist.r hand.r handslot.r head upperleg.l lowerleg.l foot.l toes.l upperleg.r lowerleg.r foot.r toes.r'.split(' ');
const parts = {}, clips = {}; let bones;
for (const n of ['Knight', 'Barbarian', 'Mage', 'Rogue', 'Rogue_Hooded']) {
  const d = await io.read(C + n + '.glb'), R = d.getRoot(); await palette(R.listTextures()[0], n); const skin = R.listSkins()[0], joints = skin.listJoints(), jn = joints.map(j => j.getName());
  if (!bones) { const ibm = skin.getInverseBindMatrices(); bones = BONES.map(b => { const i = jn.indexOf(b), j = joints[i]; return { n: b, p: BONES.indexOf(j.getParentNode().getName()), t: j.getTranslation(), r: j.getRotation(), ibm: Array.from(ibm.getElement(i, [])).map(v => +v.toFixed(6)) }; }); }
  for (const nd of R.listNodes()) {
    const m = nd.getMesh(); if (!m || !/(Head|Body|Arm|Leg|Hat|Helmet|Cape)/.test(nd.getName())) continue; const p = m.listPrimitives()[0]; const g = geo([{ p, m: nd.getSkin() ? [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] : nd.getMatrix() }]); const q = packQ(g.pos); const cnt = g.pos.length / 3;
    const si = new Uint8Array(cnt * 4), sw = new Uint8Array(cnt * 4);
    if (nd.getSkin()) { const J = p.getAttribute('JOINTS_0'), W = p.getAttribute('WEIGHTS_0'), a = [], b = []; for (let i = 0; i < cnt; i++) { J.getElement(i, a); W.getElement(i, b); const t = b[0] + b[1] + b[2] + b[3]; let mx = 0, sum = 0; for (let k = 0; k < 4; k++) { const bi = BONES.indexOf(jn[a[k]]); if (bi < 0 && b[k] > .01) console.log('lost weight', n, jn[a[k]]); si[i * 4 + k] = Math.max(0, bi); sum += sw[i * 4 + k] = Math.round(b[k] / t * 255); if (b[k] > b[mx]) mx = k; } sw[i * 4 + mx] += 255 - sum; } }
    parts[nd.getName()] = { pal: n, bone: nd.getSkin() ? null : BONES.indexOf(nd.getParentNode().getName()), p: put(q.q), s: q.s, n: put(g.nor), c: put(g.pal), i: put(g.idx), si: nd.getSkin() ? put(si) : null, sw: nd.getSkin() ? put(sw) : null };
  }
  if (n === 'Rogue') {
    const want = 'Idle Unarmed_Idle Walking_A Walking_B Walking_C Walking_Backwards Running_A Running_B Interact PickUp Use_Item Throw Cheer Hit_A Hit_B Death_A Death_B Lie_Idle Lie_StandUp Sit_Chair_Idle Sit_Chair_Down Sit_Chair_StandUp Sit_Floor_Idle Sit_Floor_Down Sit_Floor_StandUp Jump_Start Jump_Idle Jump_Land Jump_Full_Short Jump_Full_Long 1H_Ranged_Aiming 2H_Ranged_Aiming Spellcasting Spellcast_Raise Spellcast_Shoot Unarmed_Melee_Attack_Punch_A Unarmed_Melee_Attack_Kick Dodge_Forward Blocking 2H_Melee_Idle 1H_Melee_Attack_Chop 2H_Melee_Attack_Chop'.split(' ');
    const slerp = (a, b, t) => { let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]; const s = d < 0 ? -1 : 1; const r = a.map((v, i) => v + (b[i] * s - v) * t); const l = Math.hypot(...r); return r.map(v => v / l); };
    for (const an of R.listAnimations()) {
      if (!want.includes(an.getName())) continue; const ch = {}; let dur = 0;
      for (const c of an.listChannels()) { const t = c.getTargetNode().getName(), b = BONES.indexOf(t); if (b < 0) continue; const s = c.getSampler(), inp = s.getInput().getArray(); dur = Math.max(dur, inp[inp.length - 1]); (ch[b] ??= {})[c.getTargetPath()] = { inp, out: s.getOutput(), step: s.getInterpolation() === 'STEP' }; }
      const F = Math.max(2, Math.round(dur * 30) + 1); const val = (c, t, def) => { if (!c) return def; const { inp, out, step } = c; if (t <= inp[0]) return out.getElement(0, []); for (let i = 1; i < inp.length; i++) if (t <= inp[i]) { const a = out.getElement(i - 1, []), b = out.getElement(i, []); if (step) return a; const f = (t - inp[i - 1]) / (inp[i] - inp[i - 1]); return a.length === 4 ? slerp(a, b, f) : a.map((v, k) => v + (b[k] - v) * f); } return out.getElement(inp.length - 1, []); };
      const rot = new Int16Array(F * BONES.length * 4), tb = []; for (let b = 0; b < BONES.length; b++) { const c = ch[b]?.translation; if (c) { let v = 0; for (let f = 0; f < F; f++) { const e = val(c, f / 30, bones[b].t); v = Math.max(v, ...e.map((x, k) => Math.abs(x - bones[b].t[k]))); } if (v > .004) tb.push(b); } }
      const tr = new Float32Array(F * tb.length * 3);
      for (let f = 0; f < F; f++) for (let b = 0; b < BONES.length; b++) { val(ch[b]?.rotation, f / 30, bones[b].r).forEach((v, k) => rot[(f * BONES.length + b) * 4 + k] = Math.round(v * 32767)); const ti = tb.indexOf(b); if (ti >= 0) val(ch[b].translation, f / 30, bones[b].t).forEach((v, k) => tr[(f * tb.length + ti) * 3 + k] = v); }
      clips[an.getName()] = { f: F, r: put(rot), tb, t: put(tr) };
    }
  }
}
console.log(Object.entries(clips).map(([k, c]) => k + ':' + (c.f / 30).toFixed(2) + '/' + c.tb.length).join(' ')); console.log(Object.keys(parts).length, 'parts'); save('public/models/people.bin', { palettes, bones, parts, clips });
