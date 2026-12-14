# DRIFTFALL • Act I asset register

The owner provided the brief. Codex drafted the design and implementation. An earlier codex/gpt-6-luna fauna draft informed the seven helper species. See PROGRESS.md for implementation roles.

## Original project inputs

OpenAI ImageGen generated these PNGs for this project. The files in src are the source artwork. The offline build embeds them without an external image service.

| Source | Use |
|---|---|
| cover.png | Menu illustration |
| orbit.png | Orbital backdrop |
| sky.png | Valley sky |
| soil.png | Terrain surface |
| cliff.png | Rock surface |
| plate.png | Industrial hull surfaces |
| grove.png | Tree stands |
| leaf.png | Fronds |
| bloom.png | Flower clusters |

Three.js geometry, shaders and animation are authored in src, including the Latchkey, crash site, character, fauna, machinery, interface and explosion. audio.ts and music.ts synthesize the sound and score with Web Audio. No external recordings, performances or downloaded model packs are included.

## Third-party runtime

- Three.js and addons, MIT, licenses/three.txt
- Dimforge Rapier 3D compat, Apache-2.0, licenses/rapier3d-compat.txt
- Fontsource Cinzel and Manrope, SIL OFL 1.1, licenses/cinzel.txt and licenses/manrope.txt

The HTML contains these notices. package-lock.json records exact versions and package sources including build and test tools (Vite, TypeScript and Playwright). Dependencies retain their own licences. Original work and generated images have no selected public redistribution licence yet. Confirm terms and choose project licences before publication. This is a private playtest.

The pressure suit, equipment collection, pulse effect, shell patterning, updated fauna, scout, salvage technology and arch gardens use original procedural geometry, runtime-generated textures and the existing registered PNGs. Fauna.jpg is a separate Three.js inspection render with normalized scale. Pulse.jpg, FirstPerson.jpg and Scarfall.jpg are gameplay captures.

The coastal pass reuses the existing sky, soil, cliff, canopy and plate artwork with procedural surface maps, wave shading, markings and geometry. Ona.jpg, Coast.jpg and Tower.jpg are staged renders from the Three.js scene in coast-check.mjs. They omit the HUD. They are not concept paintings.

The Borrowed Morning uses the existing project textures with procedural ridges, plants, landmarks, map, props, cargo bay and textiles. Bay.jpg and Airlock.jpg are sampled film frames. Crossing.jpg, Orchard.jpg and Ridge.jpg are staged views from the scene harness. Mica.jpg and Map.jpg are offline playtest captures. No external models or recordings were added.

## Act II

Original procedural Lanternwood terrain, grove, settlements, lagoon flora, wildlife and juvenile drake created for DRIFTFALL. Uses the existing project art, Three.js, Rapier and Web Audio. No additional third-party art packs.

## Act III

The procedural Drowned Choir, caustic and surface shaders, ray shafts, corals, fauna, pump, dive animations, story and synthesised note sequences are original project work. Reuses the project hero, medic and harpoon models. No new external media.
