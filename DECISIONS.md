# DRIFTFALL • Decision record

2026-12-12 • Bible 01 • Proposed for approval

| Decision | Reason | Revisit when |
|---|---|---|
| Use DRIFTFALL, Ilvara, Divax and Corvin Ashgrave. | The latest master brief expressly names them and supersedes the old hidden-name request. The earlier project was removed with permission. | The author changes canon. |
| Make memory a biological resource with finite capacity. | One rule ties combat, grief, animal migration and Ashgrave's political case together. | A quest needs a miracle that evades the cost. |
| Give an awake patient independent agency. | Eda can learn and object. The player must hear someone whose future is on the line. | Playtesters miss her ability to change. |
| Fix the archive loss in V. Vary the rescue and hearing. | Marr makes an autonomous choice. The game must never imply that a faster player could have saved that recording. | Players interpret the loss as a failed objective. |
| Keep both endings accessible. | The last decision tests conviction. Prior actions shape the cost and witnesses. | Either option becomes an obviously superior reward. |
| Build layered painterly landscapes with reachable landmarks. | Art quality must hold up while walking and turning. A pre-rendered vista alone cannot carry the game. | The live hatch-to-ravine review fails. |
| Develop on integrated graphics with a scalable rendering profile. | Blender CPU baking moves expensive light work out of the frame. Preserve art direction at modest resolution. | Real browser timings justify more expensive effects or a different runtime. |
| Stream connected regions. | A travelling drake creates a predictable loading problem. Cell and region boundaries bound memory and simulation costs. | Maximum-speed traversal exposes stalls or visible seams. |
| Use original or redistribution-cleared inputs. | The intended public source release needs editable assets and traceable rights. | Before any external asset enters the project. |
| Stop after the bible. | The user owns the approval gate, then the Act I playtest. | Explicit approval of step 1. |

## Act I implementation decisions • 2026-12-12

The owner approved proceeding beyond the bible. Keep the grey-box available at ?range and stop at the Act I playtest.

- Preserve the silhouette and cold engine light of the Latchkey. Use a lit three-dimensional hull against an orbital background. Cut to the bay after the near wing passes camera. Time the flash to the break so the source of the impulse reads clearly.
- Simulate the wing and fragments on fixed steps in separate local Rapier worlds for replayable timing. The wing cannot collide with individual shards. Fire and smoke use animated shader layers. The ship trajectory remains directed.
- Use the gameplay physics world for loose cases and wheels. Contact, pulse and blast forces make the same objects useful for testing physical response.
- Keep the opening route compact until movement, pacing and readability pass review. Revisit character art, canopy depth and ground contact before extending the world.
- Deliver a self-contained HTML for local playtesting. Use the editable project for iteration. Revisit streaming before expanding to multiple regions.

## Character and movement pass

- Keep the red scarf and add a striped ceramic pressure helmet, twin hoses, chest pack and circular Weave light. The helmet obscures the face. Character acting currently depends on body motion.
- Drive stride phase from horizontal travel. Use a two-link leg solve and trigger sound at half cycles. Free movement turns the character toward travel. Aim and firing turn the body toward the reticle.
- The same pulse model follows the right hand in third person and the camera in first person. Damage uses the reticle. The beam connects the animated emitter to the camera ray.
- Make the four later equipment designs inspectable in the Field Guide. Reserve their mechanics for progression. Retain the prototype's ability to test a pulse before the rifle pickup.

## Coastal playtest

Replace the horizontal collision box with the same vertices and indices used to draw the terrain. Let the capsule wade through the beach shallows. Keep a boundary beyond the surf until swimming exists. Sample the orbital sky for ocean reflections. Use local ripples and a splash sound to signal footsteps through water.

Ona and Tavi are Scarfall survivors. They join without displacing Senn or Iven in subsequent acts. Each job advances from introduction through retrieval and return to recruitment. They follow recent player positions. Ona treats low health, Tavi increases pulse damage and Nix links a bonus hit every four seconds.

Keep the main route intact and widen three inlets for optional exploration. A roll travels along the movement input or backward from the camera, briefly protects the player and prevents firing until the recovery. The Hookjaw closes on its marked point over time. Amber changes to red when a strike locks.

## The Borrowed Morning

The valley is the main quest route. Two wooded ridges offer optional trips and a return path to other inlets. A ford gives players an alternative to the luminous steps. Missed jumps land in shallows. The two ferrymen’s routes were here before Concord.

A bell remembers a survivor as dead. A hospital patient remembers a stranger's shore. Anik hears a crash ahead of its timestamp. Ashgrave still hears his daughter. Keep the recordings in any order and leave open whether the planet anticipates loss or the archive has altered its own dates. Mica learns the interval between echoes and recovers Brace earlier.

The Pebbleback is curious before the den and joins afterward. Use existing den progress for older saves. Keep Kett’s introduction for Act II.

## Lanternwood

Use a 600 m square terrain and a height-derived chart. The player can investigate herd, ferry and leaves in any order. The nursery decision changes available support and wildlife. Keep title access and independent checkpoints during playtesting. Later regions remain gated on playable chapters.

On integrated graphics, create only the chosen region. Share the renderer, unload the outgoing scene and physics, cap pixels and frames, suspend hidden rendering and check GPU completion without blocking. Limit wildlife updates by distance. This trades distant behaviour and fine detail for responsiveness. Embedded assets still occupy memory.

## III • Deep Song storyboard
Opening, 12 seconds. Descend through the sunlit water, bank beside the bell manta, then push toward Marr at the transfer station. Close on the question about the lock. The closing camera follows the pulse up the nave ribs, turns back to Eda's light as she corrects herself and resolves on two taps. Both sequences allow Space. The dive uses a separate save, a continuous water column and a single campaign stage plus optional discoveries.

The dive uses an 840 m square navigation area with depth, drag, current riding and a seabed height function. The chapter uses kinematic swimming and pump collision. Reef decorations have no solid collision. A separate choir slot stores campaign stage, discoveries, channel choice, spawn site and valves. Music challenges display pitch names for muted play. Side quests change ride duration, guest-house dialogue and the drake's route. The choice is recorded for later chapters.
