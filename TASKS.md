# Tasks
Done: art style, simulation, 6 thieves, 24 heists with proven solutions (`npx tsx tools/solve.ts -v`), hideout, story, film, results, stars, cash, outfits, hideout upgrades, remix, daily, contracts, Pass the Plan and film links, settings, key changes, sound, Pages Functions (`functions/api`).

## Next steps
1. LIVE at https://playghostcrew.pages.dev (Cloudflare Pages project `playghostcrew`, D1 `ghostcrew` bound as `DB`; every push to `main` deploys). `tools/live.mjs` plays it with real keys and checks share links. The landing page has the card. Still to check: Safari.
2. DONE: every heist has a proven second plan (`src/levels/second.ts`, checked by `npx tsx tools/second.ts`, hints in `hints.ts`).
3. Real-key tests done: walking, chat, pickpocket, throw, catch, smash, knock-out, dial, vent, switch, lift, hiding, dog, toy car, sharing (`tools/share.mjs`). Still to do by hand: whole heists beyond m1, m2, v1.
4. Measure speed on a real laptop. First load is about 2.5 MB plus music.
5. Second look at darker rooms, statues, and the crew seen from behind during play.
If a rule change breaks the timing of a plan, `npx tsx tools/jitter.ts <level> [solution]` finds new waits.
