# Ghost Crew: brief and rules for every Claude session

GHOST CREW (working title) is a heist game for the browser where one player is the whole crew. You rob a building as one thief, rewind time, then play the next thief while your earlier runs play out beside you. The finished heist looks like a perfectly timed movie job.

## How to work
- Build the full game described here. Don't stop at a small demo and ask whether to continue.
- One art check comes first: finish ONE room to final visual quality (lighting, characters, guard, props, interface) and send the owner screenshots. Keep improving until it looks like a game people would pay for, then build everything else in that style. Don't wait for a reply; keep going.
- The owner does not read .md files. Tell them anything they need to know or do in the chat, in full, in plain words.
- Commit and push to `main` often (standing permission from the owner). Keep the task list in `TASKS.md` and a short log of choices in `PROGRESS.md` so any new session can carry on.
- Speed: work continuously. Independent parts may be built in parallel with subagents, with clear file ownership so they don't collide. Never trade quality for speed, and don't waste usage on huge files or repeated slow tests.
- The usage limit is shared with the owner's other game chats. If a limit is close, push everything, write the next step in `TASKS.md`, use `send_later` to carry on just after the reset, and tell the owner in one line.
- Owner's rule: never use more than 80% of the session usage limit. Stop before that, push, and carry on after the reset.
- After each stage, play it in a real browser with real key presses and look at the screenshots. Tell the owner plainly what still looks or feels weak.
- You have full discretion to add mechanics, levels, modes and polish beyond this brief, and to change anything here that turns out not to be fun. Tell the owner what you changed. Protect quality first: cut a feature before shipping it ugly or broken.
- This repository is public. Never commit secrets or personal details.

## Don't build from scratch what already exists
- Look online first for free models, animations, sounds, music, fonts and libraries. Use whatever gives a better result or saves usage.
- Suggested base: three.js, TypeScript and Vite. Build command `npm run build`, output `dist`.
- Models to check: KayKit packs (github.com/KayKit-Game-Assets has Adventurers characters, Furniture Bits, Restaurant Bits, City Builder Bits and Prototype Bits), Kenney, Quaternius, Poly Haven.
- The owner's game Boostyard (github.com/footballer10/Boostyard-, public) already has working hosting, a leaderboard database, saves, quality settings and menus. Reuse its approach and code where it fits.
- Only use assets whose licence allows this. Record source and licence in `CREDITS.md`.
- Pick one main art family so everything matches. Recolour and relight assets so the game has its own identity.

## Look
- A stylised 3D miniature: rooms seen from a fixed high angle, like a detailed dollhouse with the roof removed. Characters are small, chunky and full of personality.
- No realistic humans, close-up faces or attempts at realism. (The owner's soccer game looked bad because it tried realistic people.) Beauty comes from lighting, colour, composition and animation.
- Night-time heist mood: warm pools of lamp light, cool moonlight through windows, visible guard flashlight cones, glowing lasers, soft shadows, reflective floors, a little bloom.
- Each building has its own colours, props and landmark room.
- Each thief has a bold colour and a clear silhouette. Ghosts are translucent in that colour with a light trail, always readable in a crowd.
- Use ready-made rigged animations and blend between them. No sliding feet or stiff poses.
- Clean, stylish interface: planning-board look, strong type, very little text during play.

## Core loop
1. See the building, target, guards' routes and optional goals.
2. Choose the crew and the order they go in.
3. Play the first thief in a take of about 60 to 90 seconds.
4. Rewind. Play the next thief while earlier takes repeat live.
5. Re-record any thief at any time without losing the others.
6. When everyone escapes with the loot, watch the whole heist as an automatic movie with good camera cuts.

## Rules that must be solid
- Everything runs on a fixed-step, repeatable simulation, so the same takes always give the same result.
- A ghost repeats its recorded path and timed actions. If the world has changed so an action can't happen (a door is now locked), the ghost visibly fails there, a clear marker appears on the timeline, and the player can fix it.
- Guards, cameras and alarms react to ghosts exactly as they do to the live thief.
- Show a timeline of every thief's key actions. Let the player scrub it, rewind 5 seconds during a take, pause, and fast-forward.
- The player must always understand why something failed. Highlight who was seen, by whom and when.

## Crew (6 thieves, unlocked over the campaign)
- Hacker: disables cameras and opens electronic locks from a distance for a limited time.
- Muscle: carries heavy loot, breaks weak walls, drags knocked-out guards.
- Acrobat: vents, ledges, laser gaps, quiet movement.
- Talker: disguise, distracts guards in conversation.
- Safecracker: opens safes and vaults with a short skill-based minigame.
- Driver: remote gadgets, noise makers, and the getaway.

Every thief can walk, sneak, run, pick up, throw, use and hand items to another thief. Handing an item to your own ghost, or catching one it throws, should be a signature moment.

## World mechanics
Guards with vision cones, hearing, suspicion, search and radio check-ins; dogs; cameras; lasers; pressure plates; two-person switches; keycards; timed vaults; lights and fuse boxes; glass and noisy floors; elevators; hiding spots; civilians; alarms that change the building instead of ending the run immediately. Introduce them one at a time and combine them in surprising ways.

## Content
- Campaign of 24 handmade heists across 6 buildings, such as an art museum, casino, moving train, mansion party, skyscraper and secure vault. Each building ends with a big memorable job that has a twist.
- A light, funny story told in short scenes using the game's own characters.
- The first three heists teach by playing, with almost no text.
- Each heist has at least two workable plans.
- Every heist ships with a recorded working solution that an automated test replays, so no level is ever impossible.

## Reasons to replay
- Three stars per heist: time, stealth, and all the loot.
- Optional challenges: fewer thieves, no gadgets, nobody touched, one take each.
- Cash buys gadgets, outfits, and hideout upgrades you can see.
- Remix versions of finished heists with new guards, locks and loot.
- Daily Heist: the same job for everyone, with a leaderboard.
- Endless contracts assembled from tested room pieces and modifiers.
- Pass the Plan: record one thief, send friends a link, they record the next, then everyone watches the result. This works through the database; friends take turns and don't need to be online together.
- Save and share the final movie by link.

## Controls
Laptop keyboard and trackpad only. Nobody has a mouse. The whole game works on the keyboard: WASD or arrows to move, plus a few easy keys for sneak, run, use, ability, rewind and timeline. Don't rely on holding or tapping Shift (Windows accessibility pop-ups) or on browser shortcuts. Show keys on screen in context and let players change them. The trackpad may help with menus and scrubbing.

## Sound
A tense, jazzy heist score that adds layers as suspicion rises and hits hard on the escape. Good footsteps, locks, alarms and guard reactions. Use free licensed music and sounds.

## Performance
Most players have a MacBook Air (M1 or newer), some have ordinary Windows laptops. Aim for a steady 60 fps on an M1 Air without it getting hot, with automatic quality settings for weaker laptops. The first load is quick, with later buildings loading in the background. Must work in Chrome, Safari and Edge.

## Hosting and the landing page
- Cloudflare Pages connected to this repository, updating on every push to `main`. A normal name.pages.dev address is fine. Pages Functions with a D1 database (binding `DB`) for leaderboards, daily heists, share links and Pass the Plan. Boostyard is set up this way. The game still works alone if the online parts are down.
- As soon as the first version is worth playing, give the owner the exact Cloudflare steps in the chat so they can try it, and keep building while they test.
- When the game is live and tested, add it to the landing page: repository footballer10/footballer10.github.io, file `index.html`. Copy an existing card, with an 8:5 screenshot of exciting gameplay in `img`, the title, a one or two sentence description and the link. Check that the card opens the game.

## Finished means
All 24 heists can be completed, progress saves, the tutorial makes sense to a new player, there are no placeholder graphics, and it is live.
