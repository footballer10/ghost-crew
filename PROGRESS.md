# Log of choices
- Characters: KayKit Adventurers bodies recoloured by palette cell (`tools/build-assets.mjs` -> `public/models/*.bin`), own hats and gear in `src/render/people.ts`.
- Lighting: lamps are baked per level into a top-down picture with bounce light (`light.ts`); flashlights, lasers and glows are drawn into a second one each frame. All materials read both (`material.ts`). One moon with real shadows.
- Simulation: `src/sim/world.ts`, 60 steps a second, own sin/cos so all browsers agree. Ghosts follow the recorded path and actions, wait up to 2.5 s if blocked, then fail with a reason.
- Levels are letter maps plus a key (`src/sim/level.ts`); footprints in `src/sim/props.ts`, looks in `src/render/models.ts`.
- `dev/room.html` is the posed art check scene; `tools/shot.mjs` takes screenshots (needs `npx vite --port 5173` and NODE_PATH=$(npm root -g)).

- Safe dial slowed (about 1.4 s a turn, wider green zone): the first version left people 0.05 to 0.12 s to react.
- Things changing hands (pickpocket, hand-over, catch) get a gold callout and a gold mark on the timeline.
- The film swings to the side a thief is facing and frames nearby thieves and guards together.
- Second plans use what is already there (other thief steals, clocks, fuse boxes, kicking doors) plus a few new vents, fuse boxes and a wardrobe. A finished job shows the other way as a hint.
- `src/render/decor.ts` dresses empty walls and floors by itself; the simulation never sees it.
- Thieves glow through walls. Graphics load per frame at high: about 60 to 110 draw calls, up to 310,000 triangles (`tools/weight.mjs`).
