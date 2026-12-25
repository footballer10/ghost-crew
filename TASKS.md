# Tasks
Legend: [x] done, [~] in progress, [ ] to do

1. [x] Art check: one museum room at final quality, screenshots to the owner
2. [~] Simulation: fixed 60 Hz step, takes, ghosts, rewind, timeline, fail markers
3. [ ] Thieves (6), guards, dogs, cameras, lasers, plates, switches, keycards, vaults, fuses, glass, lifts, hiding, civilians, alarms
4. [ ] Campaign: 24 heists in 6 buildings, each with a recorded solution replayed by a test
5. [ ] Interface: title, map, planning board, HUD, timeline, results, movie, settings, key remap
6. [ ] Sound and layered music
7. [ ] Story scenes, tutorial, stars, challenges, cash, gadgets, outfits, hideout
8. [ ] Remix, daily heist, endless contracts, Pass the Plan, share links, leaderboards (Pages Functions + D1)
9. [ ] Hosting steps to the owner, landing page card, final checks

## Next step
- Play heist 2 ("Two of a Kind") in the browser with real keys: record Pixel, then Vix beside Pixel's ghost. Only the scripted player has done it so far.
- Then: heist 3 and 4 of the museum, tests for each guard/dog/camera/laser/switch/vent/safe mechanic (written in world.ts but mostly untested), saves, sound.
- Then give the owner the Cloudflare Pages steps once about 4 heists are worth playing.
- `tools/playtest.mjs <folder>` plays heist 1 with real keys; `src/sim/bot.ts` proves levels from short scripts.
