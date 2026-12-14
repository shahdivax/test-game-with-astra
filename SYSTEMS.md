# DRIFTFALL • Play and production specification

Everything here is a design target. Timing, budgets and costs are starting values for testing.

## The player loop

Read a landmark → observe a creature or patrol → pick a route and companion command → fight, evade or repair → decide whether to spend local life for immediate power → return to a refuge and see the consequence. A refuge offers crafting, practice, dialogue, skill reassignment, manual saves and a return route. Main quests work with the starting loadout plus guaranteed story unlocks. Level grinding never gates a story scene.

### Movement and view

WASD moves relative to view. Mouse controls aim. V switches between first person and a shoulder camera without changing where the player aims. Use a camera sweep against walls, fade obstructing leaves and let Q swap shoulders outside combat aiming. Shift sprints, Space jumps or rises, C crouches or dives, Alt dodges, left click uses the equipped action, right click aims or guards, E interacts, F issues the companion command, Tab opens the journal. Hold F for the command wheel. In flight, Space climbs, C descends, A/D bank and Shift spends stamina. Double tap E at a perch to offer Kett a ride. All bindings are remappable. Offer hold/toggle, reduced motion, independent field of view, subtitle size, mono cues and combat timing assists.

Target immediate directional response with a short stop, a forgiving ledge window and jump buffering. Keep aim stable over footsteps. Ground speed and contact sounds follow the actual surface. Swimming supports free pitch and current drift. Air pockets and mantas refill breath. A missed breath window returns the player to the last safe pocket with a health cost. Never load a save into suffocation.

### Combat grammar

Health, stamina and resonance have separate shapes. Sprint, dodge and charge use stamina. Resonance builds from timed defenses, repairs and team actions. Spend it on cuff pulses or shared counters. A basic attack remains available at zero resonance.

Every hostile move declares anticipation, direction or area, commitment, recovery, interruption rules and an accessible cue. Standard attacks start with 0.55 seconds of visible anticipation, heavy attacks with 1.1. The earliest 0.2 seconds of a guard can parry. Dodge gives 0.22 seconds of protection. Tune against player input in the grey-box. Enemy aim locks before release. Limit simultaneous committed melee attacks to two. An offscreen attack needs a directional marker and distinct sound. UI colour never carries the entire warning.

A weak point is a moving shape with a different material and a physical reaction. A scan adds an outline. A hit there fills stagger faster. Full stagger interrupts the current action and opens a short team follow-up. A heavy sweep with a broken-circle warning must be evaded. A closing diamond can be parried. Boss windups appear in the shot book. The cue remains visible with effects reduced.

| Concord role | Tell | Counter and recovery |
|---|---|---|
| Scout | Shoulder light draws a narrow line, then a sharp click | Cross the locked line. The scanning lens opens after the burst. |
| Ward carrier | Feet set wide and a shield scallop opens | Sidestep the shove. Mark the exposed side seam. |
| Surveyor | Three rising tones and a contracting ground stencil | Leave the stencil or interrupt the hovering lens. |
| Glider | Wings fold into a V and cast a moving stripe | Bank across the stripe. Its sail opens wide to brake. |

### Equipment

Each tool has three mutually exclusive specializations. At a refuge, spend a recovered pattern to select one. Swap freely there after discovery. Paths change the decision a player makes in combat. No real equipment specifications are needed.

| Tool and role | Path one | Path two | Path three |
|---|---|---|---|
| Salvaged rifle · mobile midrange | Survey marks a weak point after steady aim | Relay shares a mark with Nix | Reprieve refunds charge after a dodge |
| Weave bow · quiet control | Latch holds a limb | Seed grows concealment at impact | Chorus shares a stagger between marked targets |
| Resonance blade · close defense | Mirror returns a pulse | Breaker rewards committed strikes against stagger | Mercy converts a finisher to ally healing |
| Harpoon · submerged traversal | Anchor resists suction | Tow pulls Divax along a current | Chime interrupts an underwater call |
| Seed-pod grenades · area control | Canopy grows a temporary shelter | Drowse calms frightened wildlife | Bloom restores a small patch of dim ground |

**Skills.** One point for each act before VII and three from regional trials. Each tree has four sequential nodes. Nine points cannot buy all twelve. Reassign at a refuge without cost.

- **Survivor** gains a longer ledge catch, stamina on a clean evade, improved recovery at air pockets, then one rescue from a lethal hit per rest.
- **Engineer** gains a second survey tag, faster decoy recall, a free repair after a stagger, then a decoy that repeats the last companion command once.
- **Weaver** senses a recent trail, gains resonance from calming wildlife, links two allies for healing, then carries a full pulse across a region boundary.

**Inventory and crafting.** Equip two quick tools and one pod type. Quest items and traversal tools have dedicated slots. Store 12 stacks of field materials with a limit of 20 per stack. Preview overflow and send excess to refuge storage. A torn wrap and one resin make a field dressing. Two husks and one dew sac grow a pod after Act V's unlock. A lens shard and a copper thread repair a decoy. Show outcome, exact cost and capacity before committing. One transaction consumes materials and grants the result. Save only the completed transaction.

### Bonds, dialogue and reputation

Choose one active companion command plus a contextual travel action. Tap F to execute the selected order on the highlighted target. Orders show their result, reach and cooldown. If the target becomes invalid, refund the order. Senn marks or hushes a route. Marr moves to stabilize or plants a pool. Nix distracts or surveys. Kett retrieves, catches or carries. Each bond advances on witnessed choices and shared tasks. No gift farming. Kett's optional rescue never gates mandatory flight.

Dialogue options describe the action in Divax's words. A small symbol marks a remembered choice. Give irreversible choices a review step and pause danger during dialogue. The journal records the words selected, the witness, the visible outcome and unresolved obligations. Track one main and two optional objectives. Players may hide markers and follow landmark sketches, sound and local directions. Distinguish failed, deferred and completed outcomes.

Each region stores a vitality value from 0 to 100 plus named flags. Begin healthy regions at 65 and the March at 12. Repairing a spring gives 15 once. Draining a node for immediate charge costs 20 and depletes it. Violence locally closes leaves and dampens sound for 90 seconds. Harming protected wildlife also costs 8 regional vitality. Hostile encounters required by the story do not permanently punish the player.

| State | Image | Sound and ecology | Mechanical consequence |
|---|---|---|---|
| 0–29 drained | Exposed pale roots, coarse ash | No pollinator layer, scavengers approach | Fewer natural refills, emergency supplies at refuge |
| 30–69 recovering | Light pulses travel in short segments | Isolated calls, intermittent grazing | Standard trails and supplies |
| 70–100 flourishing | Connected canopy light, clear streams | Full ambient harmony, herds return | Root shortcuts and extra safe perches |

Use a five-point buffer before reversing a state change. At the end of V, subtract 25 from every connected region once and permanently mark the lost guest house. Healing land cannot recover people. The two endings read these regional flags separately from the final decision.

## Technical plan

**Stack.** TypeScript in strict mode, Vite, Three.js with WebGL2 and Rapier 3D via WebAssembly. Blender is the source of authored meshes, rigs, baked lighting and animations. Run Rapier at a fixed 60 Hz with bounded catch-up and interpolated rendering. A kinematic character controller owns movement, slope handling and grounded state. Capsule sweeps handle camera and fast traversal. Use simple static colliders separate from art. Pause cleanly on tab suspension.

**Ownership.** The simulation owns world time, actors, inventory, quests, bonds, choices and vitality. Input produces commands. Rendering, audio, UI and saves consume simulation events. A cutscene owns the view temporarily. Its terminal event commits story changes exactly once, whether skipped or watched. Never put quest rewards in animation callbacks.

**JSON contracts.** Validate required fields, stable IDs, references, conditions and reachable conclusions at build time. Load only the current chapter and shared indexes. No executable script strings in data.

| Collection | Required content |
|---|---|
| acts | ID, region, entry scene, main chain, optional quest IDs, unlock, boss, exit and successor |
| quests | ID, dependencies, ordered or branching objectives, landmarks, completion events, rewards, fallback and failure state |
| dialogue | ID, speaker, localized line key, options, conditions, next nodes, effects and subtitle timing |
| items | ID, kind, stack limit, tags, icon, unlock, recipe and specialization references |
| enemies | ID, role, rig, sensing, movement, weak points, attacks with tells and recovery, stagger and drops |
| regions, fauna and scenes | Chunk manifest, palette, vitality variants, habitats, schedules, camera tracks, cues, captions and terminal events |

**Persistence.** IndexedDB holds three manual slots, a rotating autosave and a last-known-good backup. Save a version, content revision, region and checkpoint, stable actor IDs, seeds, encounter state, upgrades, inventory, journal, flags, bond and ecology deltas. Never serialize live GPU or physics objects. Validate and migrate into a new record before replacing a working save. Offer export/import and warn when storage is unavailable. Autosave on refuge arrival, act changes, boss phase changes and before the ending choice. On load, restore a safe pose before releasing input. Test both endings from the same pre-choice slot.

### Scale and performance

Use seven large, connected, independently streamed regions. Hide loads in a descent, ferry crossing, passage or ring shadow with a visible fallback when loading runs long. Keep an approaching landmark's low-detail silhouette resident. Stream the next cells before the player reaches them, at maximum flight speed. If they are late, extend a circling approach with an option to return. A uniformly detailed, seamless planet and full simulation of distant animals are outside the initial web budget.

**Development hardware.** The current machine reports 62 GiB RAM, Intel integrated graphics and Blender 5.3.1. Actual browser acceleration and frame rates remain unverified. CPU baking and offline renders are viable. Shared RAM does not remove GPU bandwidth limits.

**Targets, not measured results.** Aim for 60 FPS on a representative mid-range laptop, a 16.7 ms frame. Begin local testing at 1280 × 720 with an economy profile and a 30 FPS fallback. Prioritize input response, silhouettes, face detail, shadow contact and readable tells. Reduce reflection resolution, distant density, shadow range and shafts before lowering character quality. Cap pixel ratio and permit dynamic resolution with a manual override. Avoid real-time path tracing and full-resolution volumetric clouds.

Use mesh LODs with hysteresis, instanced foliage by cell, mipmapped compressed textures, baked occlusion and pooled effects. Lazy-load rigs and audio. Release unused GPU resources after transitions. Keep near creatures fully animated and distant herds on cheap paths. Record CPU and GPU frame times where available, long frames, draw counts, texture memory estimates and streaming stalls on a repeated route through the wreck, combat, water and canopy. Report browser, renderer, resolution and settings. Software rendering validates behavior only. If hardware WebGL2 is unavailable, provide a diagnostic screen and use Blender CPU previews for art review.

### Milestones and checks

1. **Bible approval.** Review the world rules, loss, endings, art gate and technical constraints. No game exists at this gate.
2. **Grey-box.** Only movement, view toggle, one rifle and one telegraphed scout in a primitive test space. Check stop/start feel, slopes, steps, a tight doorway, shoulder collision, aim parity, hit feedback, retry and frame pacing on actual hardware. No scenery to hide poor controls.
3. **Act I slice.** Target 15–20 minutes. Wreck and mast, two species, one boss, sound, save/load and skippable opening and closing. Test the first kill, death and retry, losing focus, save reload, skip parity and a complete cold start. Record a continuous capture and stop for the user's playtest.
4. **Acts II–VII.** One playable act at a time. Run the game after each milestone, replay the prior transition, test every new consequence and log what is real, broken or provisional. Do not start the next act until the current one works.
