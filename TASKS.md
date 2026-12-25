# Tasks
Done: art style, simulation, 6 thieves, 24 heists with proven solutions (`npx tsx tools/solve.ts -v`), hideout, story, film, results, stars, cash, outfits, hideout upgrades, remix, daily, contracts, Pass the Plan and film links, settings, key changes, sound, Pages Functions (`functions/api`).

## Next steps
1. Owner sets up Cloudflare Pages (steps were given in the chat). When live: test share links, leaderboards and Safari, then add the landing page card (repo footballer10/footballer10.github.io via add_repo).
2. NEXT: second workable plan for every heist. `npx tsx tools/second.ts` shows p3, p4 and v4 already work with one thief fewer; the other 21 have no proven alternative. For each, add a real alternative (another door, vent, distraction or loot route), write its script in `src/levels/second.ts`, and test it in `tests/campaign.test.ts`.
3. Real-key tests (`tools/playtest.mjs`; "auto" records a thief from the proven plan, "finale" jumps to the film and results). Played so far: m1, m2 and v1 fully, c1 and c2 in part, films and results of all six finales. Still to do: sharing screens, vents, lifts, hiding, fuse box, dogs.
4. Measure speed on a real laptop. First load is about 2.5 MB plus music.
5. Second look at darker rooms, statues, and the crew seen from behind during play.
If a rule change breaks the timing of a plan, `npx tsx tools/jitter.ts <level> [solution]` finds new waits.
