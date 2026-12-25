# Log of choices
- Characters: KayKit Adventurers bodies recoloured by palette cell (`tools/build-assets.mjs` -> `public/models/*.bin`), own hats and gear in `src/render/people.ts`.
- Lighting: lamps are baked per level into a top-down picture with bounce light (`light.ts`); flashlights, lasers and glows are drawn into a second one each frame. All materials read both (`material.ts`). One moon with real shadows.
- Simulation: `src/sim/world.ts`, 60 steps a second, own sin/cos so all browsers agree. Ghosts follow the recorded path and actions, wait up to 2.5 s if blocked, then fail with a reason.
- Levels are letter maps plus a key (`src/sim/level.ts`); footprints in `src/sim/props.ts`, looks in `src/render/models.ts`.
- `dev/room.html` is the posed art check scene; `tools/shot.mjs` takes screenshots (needs `npx vite --port 5173` and NODE_PATH=$(npm root -g)).
