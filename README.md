# DRIFTFALL • Acts I–III playtest

![The ship breaks apart over Ilvara](Breach.jpg)

| Act I · Scarfall | Act II · Lanternwood | Act III · Deep Song |
|---|---|---|
| ![Scarfall](Scarfall.jpg) | ![Lanternwood](Lanternwood.jpg) | ![The Drowned Choir](Choir.jpg) |
| ![Coastline](Coast.jpg) | ![Lanternwood map](BasinMap.jpg) | ![Ridge crossing](Crossing.jpg) |

| Combat | Companions | Creatures |
|---|---|---|
| ![Pulse rifle](Pulse.jpg) | ![Divax and Mica](Mica.jpg) | ![Creature lineup](Fauna.jpg) |

Open DRIFTFALL.html in a modern desktop browser with WebGL 2 and choose New Game. Keep the file in place and use the same browser profile for Continue. Local file storage policies vary. If persistence is blocked, use the development server.

Move with WASD, look with mouse or arrows, sprint with Shift, jump with Space and dodge with R. E interacts, click or X sends a pulse, right click aims. V changes perspective, Q swaps shoulders, J opens the journal, P pauses. Space skips film sequences.

## Source

Use Node 22.12+ and Python 3. Run `npm ci` then `npm run dev` and open http://localhost:5180/. Add ?range for the movement test arena. Run `npm run build && python3 bundle.py` to create the single-file edition. The large initial download includes the art, fonts, engine and physics runtime.

## Checks

Install Chromium with `npx playwright install chromium`. With Vite running, `npm test` runs the arena checks. Run `npx --yes tsx physics.mts` for movement and cargo assertions. Run `node play.mjs`, `node opening.mjs` and `node campaign.mjs` separately. Each accepts an optional absolute file URL for offline QA. The route test reads pose telemetry, sends game inputs, uses puzzle hints and chooses Broadcast. It measures reachability only.

See PROGRESS.md for scope and CREDITS.md for rights status.

Open Field Guide → 3D Collection. Drag to rotate, use Previous / Next or the left and right arrows to browse, and Escape to exit. The four future weapons are preview models only. Run `node collection-check.mjs` and `node motion-check.mjs` for the collection and camera captures. Both accept an offline file URL. With Vite running, `node cast-check.mjs` renders the four companion and enemy models at normalized sizes.

## Coastal rescues

After the cargo hatch, turn left toward the first beach for Ona. After the scout fight, look on the right at the second inlet for Tavi. Approach the floating signal and press E, then use J to check the journal. Return each recovered item to recruit its owner. Hold a movement direction and press R or left Alt to roll. Standing still triggers a backward roll. Sprinting slows in water.

With Vite running, `node coast-check.mjs` inspects the beach, tower and both rescue state transitions in an isolated browser profile. `node rescue-check.mjs` walks from the hatch checkpoint to Ona and checks the journal.

## Ridge routes and Mica

Press M to see the route map. Follow the central trail from the wreck, then turn toward either bank at one of the three inlets. The middle ford is walkable. For the other crossings, line up with the luminous stone rims and use Shift, movement and Space. If you miss, wade beside the stones. Explore both ridges and press E at the four suspended lights to hear The Borrowed Morning. J shows discoveries.

The Pebbleback appears beside the wreck. Follow her after opening the hatch and help secure the den to bond with Mica. C calls her. F braces against one incoming hit for 2.6 seconds. The cooldown drops from ten seconds to six after all four discoveries. Use the same browser profile and path to keep local checkpoints.

With Vite running, use node bayrev.mjs for interior camera samples, node pet-check.mjs for the map and bonded companion, and node coast-check.mjs for the crossings, recruitment states and memory proximity checks. The pet script also accepts the offline file URL.

## Act II · Lanternwood

Choose Act II · Lanternwood on the title screen to start or resume this chapter, or enter after the Scarfall transmission. Continue loads Act I. Speak to Senn at the Rain Gate, then pick any of three leads. Open M and click a location to track it. J opens the journal. Click or X fires the bow, G pulls you along a Weave line and R rolls. Watch for amber at the nursery. The collar opens during turns.

Keep Economy selected on integrated graphics. Run one tab. The render budget is 518,400 pixels in Economy with shadows disabled and a 30 FPS ceiling. Detail increases the budget to 1,440,000 and enables shadows. The single-file build embeds all assets, so initial loading can still take time.

For QA use node lantern-check.mjs and node transition-check.mjs separately with the dev server running and Playwright Chromium installed. forest-route.mjs stages both routes by moving the player between objectives with rendering stubbed.

## Act III · Deep Song

Choose Act III · Deep Song on the title screen or Dive into the Choir after the Lanternwood finale. This chapter resumes its own save. Pause and choose Replay Act III to start over after confirmation.

Steer with mouse or arrows. W swims where you look, Space rises and Q or left Ctrl dives. Shift accelerates. G rides a current, R dodges and F anchors. Click or X fires the harpoon after meeting Marr. E interacts, M opens the chart, J shows your journal and V changes view. Select any site on the chart to track it. Depth arrows show the vertical distance to the target.

Match the named pitches in order. The three main reefs can be visited in any order. Stay close to Marr on the way to the floodgate. At Cantor Nine, brace as the bubbles reverse. Shoot the gold vane from the south and circle to the blue valve on the far side. Repeat for all three valves.

Run node choir-check.mjs with a dev server or pass an absolute file URL for the offline build. Run node choir-route.mjs with the server on port 5180 for scripted swims through both choices. Run checks sequentially.
# test-game-with-astra
