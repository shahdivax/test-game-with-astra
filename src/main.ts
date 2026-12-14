import { choir } from "./choir";
import { frameDue, resolution, releaseScene } from "./budget";
import { forest } from "./forest";
import type { ForestSave } from "./save";
import { atlas } from "./atlas";
import echoes from "./echoes.json";
import { pebbleFriend } from "./pebble";
import { rescue } from "./rescue";
import { collection } from "./collection";
import { pulseTool } from "./pulse";
import { eruption } from "./impact";
import { cargo } from "./cargo";
import { relay } from "./relay";
import { relics } from "./relics";
import "./style.css";
import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import { AudioKit } from "./audio";
import { View } from "./view";
import { Motion } from "./motion";
import { Inputs } from "./inputs";
import { Scout } from "./scout";
import { Score } from "./music";
import { film } from "./film";
import { rig } from "./rig";
import { beast } from "./beasts";
import { valley, center } from "./valley";
import act from "./act.json";
import { checkpoint, type Save } from "./save";
import { initRange } from "./testRange";

const $ = (id: string) => document.getElementById(id)!;
const canvas = $("world") as HTMLCanvasElement,
  menu = document.querySelector("main")!,
  caption = $("cine").querySelector("span")!;
const audio = new AudioKit(),
  score = new Score(),
  V = T.Vector3;
let muted = false,
  selected = 0,
  saved: Save | undefined,
  storage = true;
type Mode = "title" | "dialog" | "orbit" | "play" | "end" | "loading";
let mode: Mode = "title";
function unlock() {
  audio.unlock();
  score.start();
}
function select(i: number) {
  const list = Array.from($("actions").children);
  selected = (i + list.length) % list.length;
  list.forEach((el, j) => el.classList.toggle("selected", j === selected));
}
function panel(
  title: string,
  desc: string,
  actions: Record<string, () => void>,
  front = false,
) {
  mode = front ? "title" : "dialog";
  menu.hidden = false;
  menu.classList.toggle("title", front);
  $("hud").hidden = $("cine").hidden = true;
  $("tools").hidden = !front;
  menu.querySelector("h1")!.textContent = title;
  $("status").textContent = desc;
  $("actions").replaceChildren();
  for (const [label, fn] of Object.entries(actions)) {
    const b = document.createElement("button");
    b.textContent = label;
    b.onclick = () => {
      unlock();
      audio.play("click");
      fn();
    };
    b.onmouseenter = () => select(Array.from($("actions").children).indexOf(b));
    $("actions").append(b);
  }
  select(0);
}
const controls =
  "WASD   Move     /     Mouse or arrows   Look     /     V   View\nShift   Sprint     /     R or Alt   Dodge     /     Space   Jump\nE   Interact     /     Click or X   Pulse     /     Right click   Aim\nC   Call pet     /     F   Brace     /     Q   Shoulder\nM   Map     /     J   Journal     /     P or Esc   Pause";
window.addEventListener("keydown", (e) => {
  if (menu.hidden || e.repeat || menu.querySelector(".circuit")) return;
  if (["ArrowDown", "ArrowUp", "Enter"].includes(e.code)) {
    e.preventDefault();
    if (e.code === "Enter")
      ($("actions").children[selected] as HTMLElement)?.click();
    else select(selected + (e.code === "ArrowDown" ? 1 : -1));
  }
});
$("sound").onclick = () => {
  unlock();
  muted = !muted;
  score.mute(muted);
  audio.mute(muted);
  $("waves").setAttribute(
    "d",
    muted ? "M16 9l6 6m0-6-6 6" : "M16 8Q20 12 16 16M19 5Q26 12 19 19",
  );
  $("sound").ariaLabel = muted ? "Enable sound" : "Mute sound";
};
$("full").onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen();
function home() {
  score.mode("title");
  const actions: Record<string, () => void> = {};
  if (saved) actions.Continue = () => launch(true);
  actions["New Game"] = () =>
    saved
      ? panel("New journey", "Replace the current Act I checkpoint?", {
          Begin: () => launch(false),
          Back: home,
        })
      : launch(false);
  actions["Act II · Lanternwood"] = () => enterForest();
  actions["Act III · Deep Song"] = enterChoir;
  actions["Field Guide"] = () =>
    panel(
      "The Scarfall",
      "Ilvara • Crash valley\n\nFollow the gold signal. Listen for two knocks among the ferns. Pebblebacks repeat the last footsteps they heard. A Hookjaw goes still just before it leaps.\n\nAmber signals a warning. Move clear before it turns red.",
      {
        "3D Collection": () => {
          panel("Collection", "", {
            Previous: () => {},
            Next: () => {},
            Back: home,
          });
          collection(menu, home);
        },
        Controls: guide,
        Back: home,
      },
    );
  actions["Settings"] = () => settings(home);
  panel("DRIFTFALL", "Ilvara   •   Acts I–III", actions, true);
}
let scale = 0.7;
function settings(back: () => void) {
  panel(
    "Settings",
    "Economy caps rendering at 540p and disables shadows. Both modes target up to 30 FPS.",
    {
      [muted ? "Enable sound" : "Mute sound"]: () => {
        $("sound").click();
        settings(back);
      },
      [scale === 1 ? "Resolution  ·  Detail" : "Resolution  ·  Economy"]:
        () => {
          scale = scale === 1 ? 0.7 : 1;
          window.dispatchEvent(new Event("resize"));
          settings(back);
        },
      Controls: () =>
        panel("Controls", controls, { Back: () => settings(back) }),
      "Movement range": () => {
        location.search = "range";
      },
      Back: back,
    },
  );
}
function guide() {
  panel("Controls", controls, { Back: home });
}
let game: ReturnType<typeof create> | undefined;
async function launch(load: boolean) {
  mode = "loading";
  $("tools").hidden = true;
  $("actions").replaceChildren();
  $("status").textContent = "Entering Ilvara";
  try {
    if (!game) {
      await R.init();
      game = create();
    }
    game.start(load ? saved : undefined);
  } catch (e) {
    panel("Startup failed", String(e), { Back: home });
    console.error(e);
  }
}
async function enterForest(previous?: Save) {
  mode = "loading";
  $("actions").replaceChildren();
  $("status").textContent = "Crossing into Lanternwood";
  try {
    const old = await checkpoint(undefined, "lantern").catch(() => undefined);
    const data = old?.forest ?? {
      done: [],
      route: "",
      witness: "",
      spawn: 0,
      finished: false,
    };
    if (!game) {
      await R.init();
      game = create();
    }
    game.beginForest(data, previous ?? old ?? saved);
  } catch (e) {
    console.error(e);
    panel("Lanternwood unavailable", String(e), { Back: home });
  }
}
async function enterChoir() {
  mode = "loading";
  $("actions").replaceChildren();
  $("status").textContent = "Descending to the Drowned Choir";
  try {
    const data = await checkpoint(undefined, "choir").catch(() => undefined);
    if (!game) {
      await R.init();
      game = create();
    }
    game.beginDive(data?.dive);
  } catch (e) {
    console.error(e);
    panel("Dive unavailable", String(e), { Back: home });
  }
}
function create() {
  let dive: ReturnType<typeof choir> | undefined;
  function surface() {
    dive?.dispose();
    dive = undefined;
  }
  function beginDive(data?: Save["dive"]) {
    fall?.dispose();
    fall = undefined;
    region?.dispose();
    region = undefined;
    surface();
    reset();
    dive = choir(renderer, camera, input, score, panel, home, (s) => {
      checkpoint(
        {
          stage: 0,
          choice: "",
          den: false,
          found: [],
          dive: structuredClone(s),
        },
        "choir",
      ).catch(() => {
        $("side").textContent = "Session save only";
      });
    });
    dive.start(data);
  }

  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: false,
    powerPreference: "low-power",
  });
  renderer.shadowMap.type = T.PCFShadowMap;
  const camera = new T.PerspectiveCamera(63, 1, 0.045, 1100);
  let fall: ReturnType<typeof scarfall> | undefined,
    region: ReturnType<typeof forest> | undefined;
  let last = 0,
    prior: Save | undefined;
  const gl = renderer.getContext() as WebGL2RenderingContext;
  let fence: WebGLSync | null = null;
  function gpuReady() {
    if (!fence) return true;
    if (gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED) return false;
    gl.deleteSync(fence);
    fence = null;
    return true;
  }
  const input = new Inputs(canvas, (x, y) => {
    if (dive) dive.look(x, y);
    else if (region) region.look(x, y);
    else fall?.look(x, y);
  });
  function resize() {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.shadowMap.enabled = scale === 1;
    renderer.setPixelRatio(resolution(innerWidth, innerHeight, scale === 1));
    renderer.setSize(innerWidth, innerHeight);
    fall?.resize();
  }
  resize();
  window.addEventListener("resize", resize);
  function reset() {
    input.clear();
    input.unlock();
    camera.position.set(0, 0, 0);
    camera.up.set(0, 1, 0);
    camera.fov = 63;
    camera.updateProjectionMatrix();
    renderer.renderLists.dispose();
    last = performance.now();
    for (const id of [
      "side",
      "way",
      "petStatus",
      "message",
      "enemy",
      "vitals",
      "obj",
    ])
      $(id).textContent = "";
  }
  function start(data?: Save) {
    surface();
    if (region) {
      region.dispose();
      region = undefined;
    }
    reset();
    fall ??= scarfall(renderer, camera, input);
    fall.start(data);
  }
  function beginForest(data: ForestSave, origin?: Save) {
    surface();
    if (fall) {
      fall.dispose();
      fall = undefined;
    }
    reset();
    prior = origin;
    mode = "dialog";
    region ??= forest(
      renderer,
      camera,
      input,
      score,
      audio,
      panel,
      home,
      (s) => {
        const record: Save = {
          ...(prior ?? { stage: 0, choice: "", den: true, found: [] }),
          forest: s,
        };
        checkpoint(structuredClone(record), "lantern").catch(() => {
          storage = false;
          $("side").textContent = "Session save only";
        });
      },
      enterChoir,
    );
    region.start(data);
  }
  $("skip").onclick = () =>
    dive ? dive.cinemaEnd() : region ? region.cinemaEnd() : fall?.skip();
  window.addEventListener("keydown", (e) => {
    if (e.repeat) return;
    if (dive) dive.key(e.code);
    else if (region) region.key(e.code);
    else fall?.key(e);
  });
  function pause() {
    input.clear();
    if (dive) dive.pause();
    else if (region) region.pause();
    else fall?.pause();
  }
  window.addEventListener("blur", pause);
  document.addEventListener("visibilitychange", () => {
    last = performance.now();
    if (document.hidden) pause();
  });
  renderer.setAnimationLoop((now) => {
    if (!frameDue(now, last) || !gpuReady()) return;
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (dive) dive.frame(dt);
    else if (region) region.frame(dt);
    else fall?.tick(now);
    if (menu.hidden) fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  });
  return { start, beginForest, beginDive };
}
function scarfall(
  renderer: T.WebGLRenderer,
  camera: T.PerspectiveCamera,
  input: Inputs,
) {
  const scene = new T.Scene();
  const world = new R.World({ x: 0, y: -24, z: 0 });
  const land = valley(scene, world),
    obstacles = land.obstacles;
  const findLog = relics(scene);
  const debris = cargo(scene, world);
  const impact = eruption(scene, false);
  let blastAt = -100;
  function detonate(point: T.Vector3, scale: number) {
    blastAt = t;
    impact.group.position.copy(point);
    impact.group.scale.setScalar(scale);
    impact.show(-1);
    debris.shock(point);
    score.call("impact");
  }
  const intro = film(),
    divax = rig(),
    nix = beast("nix"),
    pet = beast("pebble"),
    hook = beast("hook"),
    boss = beast("boss");
  scene.add(divax.root, nix.root, pet.root, hook.root, boss.root);
  const at = (i: number) => {
    const [, , z, x] = act.quests[i];
    return new V(center(+z) + Number(x), 0, +z);
  };
  for (const g of [divax.root, nix.root, pet.root, boss.root, hook.root])
    g.traverse((m) => {
      if (m instanceof T.Mesh) {
        m.castShadow = true;
        m.receiveShadow = true;
      }
    });
  const player = new Motion(world, new V(0, 0.08, 0)),
    scout = new Scout(scene, at(5)),
    view = new View(camera);
  const up = new V(0, 1, 0),
    dir = new V(),
    ray = new T.Raycaster();
  const gem = new T.Mesh(
    new T.RingGeometry(0.102, 0.122, 4),
    new T.MeshBasicMaterial({ color: 0xffcf67, side: T.DoubleSide }),
  );
  const ring = new T.Mesh(
    new T.RingGeometry(0.94, 1, 64),
    new T.MeshBasicMaterial({ color: 0xfecb74, side: T.DoubleSide }),
  );
  const alert = ring.clone();
  alert.material = ring.material.clone();
  alert.material.color.set(0xff451b);
  const tool = pulseTool(),
    endpoint = new V(),
    rotation = new T.Quaternion();
  const flare = document.createElement("canvas");
  flare.width = flare.height = 128;
  const brush = flare.getContext("2d")!;
  const halo = brush.createRadialGradient(64, 64, 0, 64, 64, 64);
  halo.addColorStop(0, "#ffffff");
  halo.addColorStop(0.11, "#baffff");
  halo.addColorStop(0.33, "#33eadfa0");
  halo.addColorStop(1, "#00dcc000");
  brush.fillStyle = halo;
  brush.fillRect(0, 0, 128, 128);
  const flash = new T.Sprite(
    new T.SpriteMaterial({
      map: new T.CanvasTexture(flare),
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const spill = new T.PointLight(0x53fff0, 0, 2.8);
  flash.add(spill);
  const rim = new T.DirectionalLight(0xffedce, 1.15);
  rim.position.set(4, 3, 2);
  scene.add(rim);
  scene.add(camera, flash);
  flash.visible = false;
  let lastFire = -10,
    heading = 0;
  const bolt = new T.Mesh(
    new T.CylinderGeometry(0.01, 0.009, 1, 6),
    new T.MeshBasicMaterial({ color: 0x9ffff6 }),
  );
  const shade = new T.Mesh(
    new T.CircleGeometry(0.57, 32),
    new T.MeshBasicMaterial({
      color: 0x041617,
      transparent: true,
      opacity: 0.28,
    }),
  );
  scene.add(gem, ring, alert, bolt, shade);
  alert.rotation.x = ring.rotation.x = shade.rotation.x = -Math.PI / 2;
  const friend = pebbleFriend(pet, world, scene);
  const petStatus = $("petStatus");
  const team = rescue(scene);
  const side = $("side");

  let healAt = 0,
    assistAt = 0,
    rollHeading = 0;
  const marker = $("way");
  let progress: Save = { stage: 0, choice: "", den: false, found: [] },
    hp = 100,
    last = 0,
    t = 0,
    clock = 0,
    shot = 0,
    dodge = 0,
    enemyHP = 0,
    timer = 0,
    words = "",
    until = 0,
    alarm = false;
  const report = location.search.includes("telemetry");
  const pos = player.feet,
    lock = new V();
  function resize() {
    intro.camera.aspect = camera.aspect;
    intro.camera.updateProjectionMatrix();
  }
  resize();
  const say = (line: string, seconds = 4) => {
    words = line;
    until = t + seconds;
  };
  function save() {
    saved = {
      ...progress,
      jobs: progress.jobs?.slice(),
      echoes: progress.echoes?.slice(),
      found: [...progress.found],
    };
    checkpoint(saved).catch(() => {
      storage = false;
      say("Storage unavailable • checkpoint kept for this session");
    });
  }
  function stage() {
    const i = progress.stage;
    hp = progress.found.filter((n) => n >= 3 && n < 6).length === 3 ? 125 : 100;
    timer = 0;
    alarm = false;
    alert.visible = false;
    scout.reset(at(5));
    scout.hp = act.enemies.scout;
    scout.root.visible = i === 5;
    hook.root.position.copy(at(9));
    boss.root.position.copy(at(11));
    hook.root.visible = i === 9;
    boss.root.visible = i >= 10 && i <= 11;
    pet.root.visible = true;
    enemyHP =
      i === 5
        ? act.enemies.scout
        : i === 9
          ? act.enemies.hook
          : i === 11
            ? act.enemies.boss
            : 0;
    score.mode(enemyHP ? "fight" : "wild");
  }
  function resume() {
    mode = "play";
    menu.hidden = $("cine").hidden = true;
    $("hud").hidden = false;
    input.clear();
    input.lock();
    last = performance.now();
  }
  function stop() {
    input.clear();
    input.unlock();
    $("hud").hidden = true;
  }
  function retry() {
    team.reset();
    healAt = assistAt = dodge = 0;
    heading = divax.root.rotation.y = 0;
    lastFire = -10;
    flash.visible = bolt.visible = false;
    debris.reset();
    blastAt = -100;
    impact.show(-1);
    const z = progress.stage
      ? Number(act.quests[progress.stage - 1][2]) + 1
      : 0;
    player.reset(new V(center(z), 0.06, z));
    friend.reset(pos);
    if (progress.stage === 3) pet.root.position.copy(at(3));
    view.yaw = 0;
    view.pitch = 0.028;
    view.update(pos, obstacles, false, 1);
    stage();
    resume();
  }
  function pause() {
    if (mode !== "play") return;
    stop();
    panel("Paused", controls, {
      Resume: resume,
      "Restart checkpoint": retry,
      Settings: () => settings(pauseMenu),
      "Main menu": home,
    });
  }
  function pauseMenu() {
    mode = "play";
    pause();
  }
  function closeAtlas() {
    $("atlas")?.remove();
    menu.classList.remove("mapping");
    resume();
  }
  function openAtlas() {
    stop();
    panel(
      "The Scarfall",
      "You  ▲     •     Gold objective     •     Hollow memories",
      { Return: closeAtlas },
    );
    menu.classList.add("mapping");
    $("status").before(atlas(pos, view.yaw, progress, at(progress.stage)));
  }
  function journal() {
    stop();
    const i = progress.stage;
    const tracks = ["Warranty Void", "A Small Weight", "Unsent"].map(
      (name, j) =>
        name +
        "  " +
        progress.found.filter((v) => Math.floor(v / 3) === j).length +
        "/3",
    );
    panel(
      "Anyone Receiving?",
      String(act.quests[i][1]) +
        "\n\nFind teal recorders along the trail.\n" +
        tracks.join("\n") +
        "\n\nCoastal rescues\n" +
        team.journal(progress) +
        "\n\nThe Borrowed Morning   " +
        (progress.echoes?.length ?? 0) +
        "/4\nCross the middle inlet on foot or jump the glowing stones.\n" +
        (progress.echoes ?? []).map((k) => echoes[k].name).join("   •   ") +
        (progress.den
          ? "\n\nMica   /   C  Call     F  Brace against one hit"
          : "\n\nPebbleback   /   Help at the den to earn its trust.") +
        "\n\n" +
        (storage ? "Autosave at each objective" : "Session save only") +
        (progress.choice ? "   •   " + progress.choice : ""),
      { Return: resume },
    );
  }
  function advance() {
    const i = progress.stage;
    say(String(act.quests[i][4]), 5);
    audio.play("win");
    if (i === 12) {
      stop();
      caption.textContent = "";
      mode = "end";
      clock = 0;
      $("cine").hidden = false;
      score.mode("end");
      return;
    }
    progress.stage++;
    stage();
    save();
  }
  function puzzle(i: number) {
    stop();
    panel(
      i === 2 ? "Cargo hatch" : "Relay " + (i === 7 ? "West" : "East"),
      "Rotate the joints to connect the teal source to the amber outlet.",
      { Leave: resume },
    );
    relay(
      [2, 7, 8].indexOf(i),
      $("actions"),
      () => score.call("tap"),
      () => {
        resume();
        advance();
      },
    );
  }
  function log(n: number) {
    stop();
    progress.found.push(n);
    save();
    const entry = act.logs[n],
      group = Math.floor(n / 3);
    const done =
      progress.found.filter((v) => Math.floor(v / 3) === group).length === 3;
    const bonus = [
      "Pulse amplifier restored. Faster pulse recovery.",
      "Den protected. Your shield now holds 125 points.",
      "Nix plays a single answering knock. The final transmission will carry it home.",
    ];
    if (done && group === 1) hp = 125;
    score.call(done ? "tap" : "nix");
    panel(
      String(entry[2]),
      String(entry[3]) + (done ? "\n\n" + bonus[group] : ""),
      { "Close log": resume },
    );
  }
  function interact(i: number) {
    if (i === 2 || i === 7 || i === 8) return puzzle(i);
    if (i === 4) {
      progress.den = true;
      score.call("pebble");
    }
    if (i === 6) {
      stop();
      const decide = (choice: string) => {
        progress.choice = choice;
        resume();
        advance();
        say(
          choice === "Broadcast"
            ? "Nix  /  Three families answered. They sent a stronger pulse pattern."
            : "Anik  /  Two taps if you can hear me. One if you’re coming home.",
          6,
        );
      };
      return panel(
        "Unsent",
        "Anik’s log holds the passenger list. Broadcasting could bring help. Keep it private and Nix can use the spare capacity for shielding.",
        {
          "Broadcast the list": () => decide("Broadcast"),
          "Keep it private": () => decide("Private"),
        },
      );
    }
    if (i === 0) score.call("nix");
    advance();
  }
  function skip() {
    if (mode === "orbit") {
      caption.textContent = "";
      retry();
      say(
        "WASD   Move      •      Mouse   Look      •      V   View      •      J   Journal",
        7,
      );
    } else if (mode === "end") {
      panel(
        "Act I complete",
        "The signal reached Lanternwood.\n\n" +
          (progress.choice === "Broadcast"
            ? "Three families heard the names of their missing."
            : "Anik’s last message stayed with Divax.") +
          "\n\nSenn is waiting at the Rain Gate.",
        {
          "Main menu": home,
          "Enter Lanternwood": () => enterForest(progress),
          "Replay closing": () => {
            menu.hidden = true;
            mode = "end";
            clock = 0;
            $("cine").hidden = false;
          },
        },
      );
    }
  }
  function key(e: KeyboardEvent) {
    if (mode === "orbit" || mode === "end") {
      if (e.code === "Space" || e.code === "Escape") {
        e.preventDefault();
        skip();
      }
      return;
    }
    if ($("atlas") && (e.code === "KeyM" || e.code === "Escape")) {
      closeAtlas();
      return;
    }
    if (mode !== "play") return;
    if (e.code === "KeyM") {
      openAtlas();
      return;
    }
    if (e.code === "Escape" || e.code === "KeyP") pause();
    else if (e.code === "KeyJ" || e.code === "Tab") {
      e.preventDefault();
      journal();
    }
  }
  function start(data?: Save) {
    progress = data
      ? { ...data, found: [...(data.found ?? [])] }
      : { stage: 0, choice: "", den: false, found: [] };
    team.reset();
    healAt = assistAt = 0;
    menu.hidden = true;
    clock = t = shot = dodge = until = heading = 0;
    lastFire = -10;
    flash.visible = tool.root.visible = false;
    last = performance.now();
    view.first = false;
    view.shoulder = 1;
    if (data) {
      retry();
      return;
    }
    save();
    mode = "orbit";
    $("cine").hidden = false;
    score.mode("orbit");
  }
  function cinema(dt: number) {
    const old = clock;
    clock += dt;
    if (mode === "orbit") {
      for (const cue of [0.8, 1.15, 2.46, 13.75, 15.4, 24.6, 31.45])
        if (old < cue && clock >= cue) score.call(cue < 3 ? "tap" : "impact");
      caption.textContent =
        intro.frame(clock) ||
        (clock > 7 && clock < 12
          ? "LATCHKEY    /    ILVARA ORBIT"
          : clock > 27
            ? "Divax  /  Anik? Hold on!"
            : "");
      if (clock >= 26.5 && clock < 31.55) {
        const u = (clock - 26.5) / 5.05;
        const c = intro.camera;
        c.position.set(
          6 * Math.sin(u * 4),
          2.2 + 67 * (1 - u ** 1.4),
          -93 + 90 * u,
        );
        c.up.set(Math.sin(u * 9) * 0.33, 1, 0);
        c.lookAt(-5, 1, 17);
        c.fov = 70;
        c.updateProjectionMatrix();
        divax.root.visible =
          nix.root.visible =
          pet.root.visible =
          boss.root.visible =
          hook.root.visible =
          scout.root.visible =
          gem.visible =
          ring.visible =
          alert.visible =
          bolt.visible =
            false;
        land.update(clock, c);
        renderer.render(scene, c);
      } else renderer.render(intro.scene, intro.camera);
      if (clock >= 32) skip();
    } else {
      const u = clock / 14;
      tool.root.visible = flash.visible = false;
      camera.position.set(
        -2 + Math.sin(u * 3.14) * 5,
        3 + u * 34,
        -215 + u * 6,
      );
      camera.lookAt(3.5, 6 + u * 16, -237);
      land.update(t + clock, camera);
      renderer.render(scene, camera);
      if (
        old < 3.5 &&
        clock >= 3.5 &&
        progress.found.filter((n) => n >= 6).length === 3
      )
        score.call("tap");
      caption.textContent = act.closing[Math.min(3, Math.floor(clock / 3.5))];
      if (old < 7 && clock >= 7) score.call("tap");
      if (clock >= 14) skip();
    }
  }
  function combat(dt: number, i: number, fire: boolean) {
    const foe = i === 5 ? scout.root : i === 9 ? hook.root : boss.root;
    const dist = foe.position.distanceTo(pos);
    let damage = 0;
    if (i === 5) {
      damage = scout.update(pos, obstacles, dt);
      if (scout.warning && !alarm) audio.play("warn");
      alarm = scout.warning;
    } else {
      const big = i === 11,
        period = big ? 3.5 : 2.75,
        range = big ? 23 : 16;
      foe.rotation.y = Math.atan2(
        pos.x - foe.position.x,
        pos.z - foe.position.z,
      );
      if (dist < range || alarm) {
        timer += dt;
        if (timer > 0.78 && !alarm && timer < 1.85) {
          alarm = true;
          score.call(big ? "boss" : "hook");
          lock.copy(pos);
          lock.y += 0.06;
          alert.position.copy(lock);
          alert.visible = true;
          alert.scale.setScalar(big ? 3.2 : 2.1);
        }
        if (alarm && timer < 1.35) {
          lock.copy(pos);
          lock.y += 0.06;
          alert.position.copy(lock);
        }
        if (alarm) {
          alert.material.color.setHex(timer >= 1.35 ? 0xff3612 : 0xffb340);
          if (!big && timer >= 1.35) {
            foe.position.lerp(
              lock,
              Math.min(1, dt / Math.max(0.01, 1.85 - timer)),
            );
            foe.position.y =
              1.35 * Math.sin(Math.PI * Math.min(1, (timer - 1.35) / 0.5));
          }
        }
        if (timer >= 1.85 && alarm) {
          alarm = false;
          alert.visible = false;
          detonate(lock, big ? 0.68 : 0.32);
          if (pos.distanceTo(lock) < (big ? 3.2 : 2.1)) damage = big ? 52 : 36;
          if (!big) foe.position.set(lock.x, 0, lock.z);
        }
        if (timer > period) timer = 0;
      }
      if (!big && dist > 2 && dist < 26 && !alarm) {
        const delta = pos.clone().sub(foe.position);
        delta.y = 0;
        foe.position.addScaledVector(delta.normalize(), dt * 3.6);
      }
      (big ? boss : hook).animate(t, !alarm, alarm);
    }
    if (damage && t > dodge - 0.68 && friend.absorb(t)) {
      damage = 0;
      score.call("pebble");
      say("Mica caught the impact.", 2);
    }
    if (damage && t > dodge - 0.68) {
      hp = Math.max(0, hp - damage + (progress.choice === "Private" ? 9 : 0));
      audio.play("hurt");
      $("hud").animate(
        [{ boxShadow: "inset 0 0 80px #e34321" }, { boxShadow: "none" }],
        460,
      );
    }
    if (!hp) {
      stop();
      panel("Signal lost", "Return to the last checkpoint.", {
        Retry: retry,
        "Main menu": home,
      });
      return;
    }
    if (progress.jobs?.[0] === 3 && hp <= 60 && t >= healAt) {
      hp = Math.min(100, hp + 36);
      healAt = t + 16;
      score.call("nix");
      say("Ona  /  Hold still.  +36 health", 2);
    }
    const exposed = i !== 11 || timer >= 1.85;
    if (fire && dist < 32) {
      const focus = foe.position.clone();
      focus.y = i === 11 ? 2.3 : i === 9 ? 0.76 : 1.36;
      const rayTo = focus.clone().sub(camera.position),
        aim = camera.getWorldDirection(new V());
      ray.set(camera.position, rayTo.clone().normalize());
      ray.far = rayTo.length() - 0.4;
      if (
        aim.dot(rayTo.normalize()) >
          Math.cos(Math.max(0.085, Math.atan2(i === 11 ? 2 : 0.86, dist))) &&
        !ray.intersectObjects(obstacles).length &&
        exposed
      ) {
        const boost = t >= assistAt;
        const hit =
          (progress.choice === "Broadcast" ? 27 : 21) +
          (progress.jobs?.[1] === 3 ? 9 : 0) +
          (boost ? 12 : 0);
        if (boost) {
          assistAt = t + 4;
          score.call("nix");
          say("Nix  /  Linked pulse  +12", 1);
        }
        enemyHP = Math.max(0, enemyHP - hit);
        if (i === 5) scout.hit(hit);
        audio.play("hit");
        $("aim").classList.add("hit");
        setTimeout(() => $("aim").classList.remove("hit"), 115);
        if (!enemyHP) {
          if (i !== 9) detonate(foe.position, i === 11 ? 1.35 : 0.42);
          advance();
          return;
        }
      }
    }
    $("enemy").textContent =
      (i === 5 ? "Concord scout" : i === 9 ? "Hookjaw" : "The Bailiff") +
      "   " +
      enemyHP +
      "\n" +
      (alarm
        ? "Incoming • Dodge"
        : !exposed
          ? "Armoured • Draw its strike"
          : dist > 30
            ? "Move closer"
            : "Core exposed");
  }
  function frame(dt: number) {
    t += dt;
    const held = (key: string) => +input.down(key);
    if (input.take("KeyV")) view.first = !view.first;
    if (input.take("KeyQ")) view.shoulder *= -1;
    view.look(
      (held("ArrowRight") - held("ArrowLeft")) * dt * 550,
      (held("ArrowDown") - held("ArrowUp")) * dt * 550,
    );
    dir
      .set(held("KeyD") - held("KeyA"), 0, held("KeyS") - held("KeyW"))
      .normalize()
      .applyAxisAngle(up, view.yaw);
    const jump = input.take("Space"),
      dash =
        (input.take("AltLeft") || input.take("KeyR")) &&
        t > dodge &&
        player.grounded;
    if (jump && player.grounded) audio.play("jump");
    if (dash) {
      if (!dir.lengthSq()) dir.set(0, 0, 1).applyAxisAngle(up, view.yaw);
      rollHeading = Math.atan2(-dir.x, -dir.z);
      dodge = t + 0.9;
      audio.play("dodge");
    }
    const before = pos.clone();
    player.step(
      dir,
      !!held("ShiftLeft") && pos.y > -0.2,
      jump && !dash,
      dash,
      dt,
    );
    debris.update(pos, dt);
    const i = progress.stage,
      q = act.quests[i],
      goal = i === 9 ? hook.root.position.clone() : at(i),
      distance = pos.distanceTo(goal);
    const fire =
      (input.take("Mouse0") || input.down("Mouse0") || input.down("KeyX")) &&
      t >= shot &&
      t >= dodge - 0.49;
    if (fire) {
      shot =
        t + (progress.found.filter((n) => n < 3).length === 3 ? 0.16 : 0.22);
      audio.play("pulse");
    }
    view.update(pos, obstacles, input.down("Mouse2"), dt);
    camera.updateMatrixWorld();
    if (fire) {
      lastFire = t;
      const forward = camera.getWorldDirection(new V());
      debris.pulse(camera.position, forward);
      ray.set(camera.position, forward);
      ray.far = 32;
      endpoint.copy(
        ray.intersectObjects(obstacles)[0]?.point ??
          camera.position.clone().addScaledVector(forward, 32),
      );
    }
    const elapsed = t - lastFire,
      kick = Math.max(0, 1 - elapsed / 0.18) ** 2;
    const moving = before.sub(pos);
    moving.y = 0;
    const speed = moving.length() / Math.max(0.001, dt);
    const aiming =
      (input.down("Mouse2") || elapsed < 0.42) && t >= dodge - 0.49;
    if (speed > 0.25 && !aiming) heading = Math.atan2(moving.x, moving.z);
    else if (aiming) heading = view.yaw;
    const turnDelta = heading - divax.root.rotation.y;
    divax.root.rotation.y +=
      Math.atan2(Math.sin(turnDelta), Math.cos(turnDelta)) *
      (aiming ? 1 : 1 - Math.exp(-14 * dt));
    divax.root.position.copy(pos);
    divax.root.visible = !view.first && camera.position.distanceTo(pos) > 1.78;
    const dashPhase = T.MathUtils.clamp((t - dodge + 0.9) / 0.41, 0, 1);
    const step = divax.animate(
      t,
      speed,
      !player.grounded,
      kick,
      aiming,
      Math.sin(Math.PI * dashPhase),
      view.pitch,
      dashPhase,
    );
    if (dashPhase < 1) {
      const tuck = Math.sin(dashPhase * Math.PI);
      divax.root.rotation.y = heading = rollHeading;

      camera.rotateZ(0.055 * tuck * Math.sin(rollHeading - view.yaw));
    }
    if (step && dashPhase >= 1 && player.grounded && speed > 0.6)
      audio.play(pos.y < -0.24 ? "splash" : "step");
    shade.position.set(pos.x, pos.y + 0.01, pos.z);
    shade.visible = player.grounded;
    const equipped = i >= 3 || aiming;
    tool.root.visible = equipped && dashPhase >= 1;
    if (view.first) {
      if (tool.root.parent !== camera) camera.add(tool.root);
      const bob = Math.min(1, speed / 5) * 0.009;
      tool.root.position.set(
        input.down("Mouse2") ? 0.035 : 0.159,
        -0.143 + bob * Math.sin(t * 13),
        -0.31 + 0.047 * kick,
      );
      tool.root.rotation.set(0.085 + 0.11 * kick, 0.096, -0.07);
    } else {
      if (tool.root.parent !== divax.hand) divax.hand.add(tool.root);
      tool.root.position.set(0.008, -0.266, -0.073);
      tool.root.rotation.set(-Math.PI / 2, 0, 0);
      if (aiming) {
        divax.hand.getWorldQuaternion(rotation);
        tool.root.quaternion
          .copy(rotation.invert())
          .multiply(camera.quaternion);
        tool.root.rotateX(0.09 * kick);
      }
    }
    bolt.visible = flash.visible = elapsed < 0.105;
    if (bolt.visible) {
      tool.muzzle.getWorldPosition(flash.position);
      const axis = endpoint.clone().sub(flash.position);
      bolt.position.lerpVectors(flash.position, endpoint, 0.5);
      bolt.scale.set(0.32 + kick, axis.length(), 0.32 + kick);
      bolt.quaternion.setFromUnitVectors(up, axis.normalize());
      flash.scale.setScalar(0.19 + 0.37 * kick);
      spill.intensity = 0.6 + kick * 3.2;
      camera.rotateX(0.012 * kick);
    }
    if (!i) nix.root.position.copy(goal).y = 1;
    else
      nix.root.position.lerp(
        pos
          .clone()
          .add(
            new V(1.25, 1.48 + Math.sin(t * 3) * 0.18, -0.78).applyAxisAngle(
              up,
              view.yaw,
            ),
          ),
        Math.min(1, dt * 5),
      );
    nix.root.visible = true;
    nix.animate(t, true, alarm);
    if (input.take("KeyC")) {
      if (i === 3) say("Nix  /  Follow the Pebbleback to the den.");
      else {
        friend.call(t);
        score.call("pebble");
      }
    }
    if (input.take("KeyF")) {
      if (!progress.den) say("Help the Pebbleback at the den to unlock Brace.");
      else if (friend.brace(t, progress.echoes?.length === 4)) {
        score.call("pebble");
        say("Mica braces against the next strike.", 1.8);
      }
    }
    petStatus.textContent = friend.update(
      t,
      dt,
      pos,
      view.yaw,
      i === 3 ? at(3) : null,
      progress.den,
    );

    gem.visible = ring.visible = !enemyHP;
    gem.position.copy(goal).y = 2.15 + Math.sin(t * 2) * 0.15;
    gem.quaternion.copy(camera.quaternion);
    gem.visible = gem.visible && distance > 3.5;
    gem.scale.setScalar(T.MathUtils.clamp(distance * 0.057, 0.6, 4));
    ring.position.copy(goal).y = 0.06;
    ring.scale.setScalar(1 + 0.09 * Math.sin(t * 3));
    if (report) {
      const focus = i === 9 ? hook.root.position : goal;
      canvas.dataset.pose = JSON.stringify([
        i,
        pos.x,
        pos.z,
        focus.x,
        focus.z,
        view.yaw,
        view.pitch,
        enemyHP,
        alarm,
        t,
      ]);
    }
    const memory = land.heights.update(pos, t, progress.echoes ?? []);
    const job = team.update(progress, pos, t, dt, camera);
    side.textContent = enemyHP
      ? (t < dodge ? "Dodge recovering" : "R  •  Dodge ready") +
        (progress.jobs?.[1] === 3 ? "   /   Tavi marked" : "")
      : memory.hint || job.guide;
    const near = distance < 3.5,
      record = findLog(pos, t, progress.found);
    $("obj").textContent = q[0] + "\n" + q[1];
    $("enemy").textContent = "";
    const delta = goal.clone().sub(pos);
    const a = Math.atan2(-delta.x, -delta.z) - view.yaw;
    const turn = Math.atan2(Math.sin(a), Math.cos(a));
    marker.textContent =
      (Math.abs(turn) < 0.14 ? "◇" : turn > 0 ? "‹" : "›") +
      "  " +
      Math.round(distance) +
      " m";
    marker.style.left = 50 - T.MathUtils.clamp(turn * 44, -40, 40) + "%";
    $("message").textContent =
      memory.near >= 0
        ? "E   •   Listen at " + echoes[memory.near].name
        : near && !enemyHP
          ? "E   •   " + q[1]
          : job.near >= 0 && !enemyHP
            ? "E   •   " + job.prompt
            : record !== -1 && !enemyHP
              ? "E   •   Read memory ring"
              : t < until
                ? words
                : enemyHP
                  ? "Click or X   Pulse     /     R   Dodge"
                  : i === 0
                    ? "WASD   Move     /     E   Interact     /     M   Map"
                    : "";
    if (enemyHP) combat(dt, i, fire);
    const interactNow = input.take("KeyE");
    if (memory.near >= 0 && interactNow && mode === "play") {
      stop();
      const n = memory.near,
        entry = echoes[n];
      progress.echoes ??= [];
      if (!progress.echoes.includes(n)) {
        progress.echoes.push(n);
        save();
      }
      score.call("tap");
      panel(
        entry.name,
        entry.voice +
          "  /  " +
          entry.line +
          "\n\n" +
          entry.reply +
          (progress.echoes.length === 4
            ? "\n\nThe Borrowed Morning  •  Nix recovered the ferry route. Brace now recharges in six seconds."
            : ""),
        { Return: resume },
      );
    } else if (!enemyHP && interactNow && i === progress.stage) {
      if (near) interact(i);
      else if (job.near >= 0) {
        const dialog = team.talk(progress, job.near);
        stop();
        panel(dialog.title, dialog.text, {
          [dialog.action]: () => {
            dialog.accept();
            save();
            audio.play("win");
            resume();
          },
          Leave: resume,
        });
      } else if (record !== -1) log(record);
    }
    $("vitals").textContent = "DIVAX   /   " + hp;
    $("vitals").style.setProperty("--health", Math.min(100, hp) + "%");
    const age = t - blastAt;
    impact.show(age);
    if (age < 0.55)
      camera.rotateZ(0.025 * Math.sin(age * 65) * Math.exp(-age * 6));
    land.wake(pos, player.grounded ? speed : 0, dt);
    land.update(t, camera);
    renderer.render(scene, camera);
  }
  function tick(now: number) {
    const dt = Math.max(0, (now - last) / 1000);
    last = now;
    if (mode === "orbit" || mode === "end") cinema(Math.min(dt, 0.5));
    else if (mode === "play") frame(Math.min(dt, 0.1));
  }
  function dispose() {
    world.free();
    impact.dispose();
    intro.dispose();
    releaseScene(scene);
    releaseScene(intro.scene);
  }
  return {
    start,
    skip,
    key,
    pause,
    tick,
    resize,
    dispose,
    look: (x: number, y: number) => {
      if (mode === "play") view.look(x, y);
    },
  };
}
if (new URLSearchParams(location.search).has("range")) {
  menu.classList.remove("title");
  $("tools").hidden = true;
  initRange();
} else
  checkpoint()
    .then((v) => {
      saved = v;
      home();
    })
    .catch(() => {
      storage = false;
      home();
    });
