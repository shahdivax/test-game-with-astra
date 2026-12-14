# DRIFTFALL • 2026-12-12

**Act I playtest gate.** The bible was approved and the grey-box remains reachable at ?range. Hold Act II until owner feedback. Read GAME_BIBLE.md, ART_BIBLE.md, ACTS.md, FIELD_GUIDE.md, SYSTEMS.md and DECISIONS.md for the design target. Those documents describe future work as well as implemented features.

The current slice includes the orbital attack, cargo bay, descent into Scarfall, 13 objective stages, Nix, Pebbleback, Hookjaw, relay puzzles, a story choice, the Bailiff, generated audio, journal and local checkpoint. The ship separates under an impulse. 72 simulated fragments and 360 visual streaks accompany the breach. The valley has 13 movable props. Blast effects also play on hostile impacts and machine destruction.

## Quality review

Experience First guided the frame review. Breach.jpg is a direct scene render at 14.1 seconds without the subtitle overlay. Checked again at 14.55 and 15.1 seconds for rotation, light falloff and smoke. Scarfall.jpg shows the actual offline spawn with HUD. The player rig and fauna are procedural stand-ins. Foliage relies on repeated textured planes. The valley is a single route. The full RPG progression, large-scale streaming and remaining acts are pending. The 15–20 minute goal is unverified and a direct run can be much shorter. No 60 FPS claim on integrated hardware. The offline edition loads all assets upfront.

Prove It Works guided QA. TypeScript and production bundling passed. Chromium with SwiftShader ran the unskipped offline film to the first objective, plus a skip, camera switch, Nix interaction, reload and Continue. Direct Rapier tests covered ground, jump, ramp, doorway, case fall, contact impulse, pulse displacement and blast. The scripted route uses hints and input automation. It cannot assess pacing or combat feel.

## Parallel work record

Separate Before Serializing Shared State guided isolated module ownership. The following bounded tasks ran on Codex. The lead integrated and revised their outputs.

| Task | Model | Initial responsibility |
|---|---|---|
| motion | gpt-6-luna | Rapier controller |
| view | gpt-6-luna | camera |
| scout | gpt-6-luna | telegraphed enemy |
| range | gpt-6-luna | collision course |
| inputs | gpt-6-luna | controls |
| audio | gpt-6-luna | range cues |
| biome | gpt-6.2-astra | plant instancing |
| rig | gpt-6.2-astra | animated player |
| cast | gpt-6.2-astra | wreck and landmarks |
| beasts | gpt-6.2-astra | creature rigs |
| film | gpt-6.2-astra | camera sequence |
| music | gpt-6-luna | procedural score |
| cargo | gpt-6.2-astra | dynamic cargo |
| lead | gpt-6.3-astra | lore, architecture, art direction, game loop, quest logic, UI, saves, terrain, ship, effects, integration and review |

Final checks passed for the grey-box and the offline Broadcast route through all 13 stages, boss defeat and Act I completion. The accelerated route took about 40 simulation seconds with perfect waypoint information and automatic hints. Prioritize pacing and gameplay depth during review.

## Character and movement playtest

Replaced the hero outfit, revised locomotion and the attack pose, added hand and camera equipment, refreshed the four creature and machine rigs, scout, archive devices and hanging garden. In Field Guide → 3D Collection, inspect ten models including four future weapon concepts. Pulse is the only playable weapon.

The first integration test caught incompatible geometry indexing in the suit. Fixed before packaging. The scripted Broadcast route reached Act I completion with the new rigs and attack code. After the final light, flash, marker and collection changes, the offline build passed the ten-entry collection test and the movement capture run in both perspectives. Reviewed actual images. The full route was not repeated after that cosmetic pass. Movement still uses procedural posing, with no terrain-specific foot planting, finger IK or facial performance. Some sliding and clipping can occur, especially while strafing or turning. Check feel and frame rate on the target laptop.

| Role | Provider/model |
|---|---|
| Creature, Nix and Bailiff models | codex/gpt-6.3-astra |
| Arch, cliff and garden | codex/gpt-6.3-astra |
| Scout and salvage equipment | codex/gpt-6.3-astra |
| Hero, movement, pulse, 3D collection, integration and verification | in-thread, shared animation and camera logic |

## Coastal pass • Act I remains in playtest

Experience First guided the choice to correct visible foot contact before expanding the map. Prove It Works led to testing the six shores with the actual Rapier controller, capturing the coastline and closing camera, walking to Ona through browser inputs, accepting her task and checking J. The scene harness also exercised both jobs and reloaded both recruited states from IndexedDB. The harder Broadcast route cleared all stages before the final roll tuck, wading audio and ripple pass. Production build, physics assertions and offline movement and firing capture passed. Companion healing and damage bonuses have not been playtested in a recruited boss fight.

Remaining limits include procedural faces and animation, approximated collisions for props, cosmetic vegetation, companions following the player's trail, a bounded coast with wading only, sky-only reflections, repeated rock shapes, and unmeasured hardware frame rate and playtime. The extra quests are optional. No Act II work.

| Role | Provider/model |
|---|---|
| Shore, collision, mountains and water | codex/gpt-6.3-astra |
| Fauna surfaces, markings and anatomy | codex/gpt-6.3-astra |
| Hero, medic and tracker outfits | codex/gpt-6.3-astra |
| Side quests, saves, combat, dodge, wakes and verification | in-thread, shared game state |

## Ridge expansion and pet pass

The initial terrain, suit and bay workers hit their usage limits before submitting reports. Their edits were present. The lead inspected and integrated the files and completed the ridge routes, map, memories, pet and checks in-thread. Experience First informed the walkable ford and forgiving shallows. Prove It Works guided the movement checks using the actual Rapier controller.

The production build passed. Chromium inspected five cargo bay frames and both gameplay perspectives. The offline map opened and closed, and the bonded pet appeared on a post-scout checkpoint, braced and recovered. The final ground ray adjustment raises the probe on high terrain. All six ridge crossings reached the upper shelf in simulation. The four site positions passed the memory proximity checks. The current pass did not replay the entire boss route or verify the four-site cooldown reward through human play. Previous campaign results refer to the earlier build. The game remains a bounded Act I slice. Trees are often cards, some terrain dressing lacks collision, partner movement can clip and the pet's ground following is approximate. No measured target-device frame rate.

Dispatch for the interrupted pass, all Codex gpt-6.3-astra
- Terrain worker wrote the layered trail shader and static contact shading.
- Character worker redesigned the outfit, helmet and pack.
- Film worker rebuilt the pressure bay.
- Lead completed the world, gameplay and artifact checks in-thread.

## Lanternwood playtest

Implemented a second region, Senn and the Weave bow, three independent leads, three optional errands, nursery choice, Bellwether encounter, Saltwind ending and free roam. The short scenes and dialogue compress the bible storyline. No full escort or stealth system, diving or mounted flight. Acts III–VII remain design work.

Native Codex GPT-6.3-astra work split across basin (terrain and lagoons), canopy (grove and ferry), herds (roaming animals and Kett). Lead Codex GPT-6.3-astra handled story, gameplay, map, lifecycle, saves, integration and QA. Recovered saved work after interruption.

Checked offline entry, map, Rain Gate, journal and save reload in Chromium. Staged both nursery paths and boss completion with the renderer stubbed. Traversal between distant objectives and integrated GPU performance still need a human playtest.
Offline Chromium also passed the seeded Act I mast checkpoint → finale → Lanternwood → main menu → Scarfall return test.

## Act III • Deep Song playtest

Playable from the chapter menu or the Act II end panel. Includes a skippable descent and ending, swim strokes, current riding, twelve charted sites, three optional tasks, the three-part song, Eda's channel decision, Marr's escort, Cantor Nine and post-story roaming. The save tracks the choice for later acts. Acts IV–VII remain unimplemented.

Production build passed. The offline Chromium check covered opening, chart, swimming to Marr, harpoon, persistence and switching to Act II. The separate controller script swam both routes without teleporting, completed the three optional tasks and released all valves. That script replaces drawing and audio. No full real-time human playthrough or integrated-GPU frame-rate guarantee. The sea creatures follow procedural paths, decorative geometry is permeable and the short cinematic shots simplify the original storyboards. Follow-up art work includes more detailed fauna and bespoke character acting.

Model the Domain led to a single campaign stage with a separate discovery list. Prove It Works led to both offline and scripted controller checks. Work stayed in-thread with the configured Claude provider unavailable and no git checkout for separate worktrees.
