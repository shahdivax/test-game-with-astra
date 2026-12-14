import { releaseScene } from "./budget";
import { ferry } from "./ferry";
import { lagoons } from "./lagoons";
import { kett } from "./kett";
import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import { basin, height } from "./basin";
import { lanternGrove } from "./lanternGrove";
import { wildlife, hind } from "./wildlife";
import { forestMap } from "./forestMap";
import { Motion } from "./motion";
import { View } from "./view";
import { rig } from "./rig";
import { beast } from "./beasts";
import { pebbleFriend } from "./pebble";
import { artifact } from "./collection";
import type { Inputs } from "./inputs";
import type { Score } from "./music";
import type { AudioKit } from "./audio";
import type { ForestSave } from "./save";
import places from "./lantern.json";

const V = T.Vector3,
  up = new V(0, 1, 0);
const $ = (id: string) => document.getElementById(id)!;
type Actions = Record<string, () => void>;
export function forest(
  renderer: T.WebGLRenderer,
  camera: T.PerspectiveCamera,
  input: Inputs,
  score: Score,
  audio: AudioKit,
  panel: (a: string, b: string, c: Actions) => void,
  home: () => void,
  store: (s: ForestSave) => void,
  descend?: () => void,
) {
  const scene = new T.Scene(),
    world = new R.World({ x: 0, y: -24, z: 0 });
  const land = basin(scene, world),
    grove = lanternGrove(scene, height, world),
    wild = wildlife(scene, height);
  ferry(scene, height, world);
  const lagoon = lagoons(scene, height),
    drake = kett();
  scene.add(drake.root);
  const at = (x: number, z: number) => new V(x, height(x, z) + 0.08, z);
  const locations = places.map((p) => at(p.x, p.z));
  const hero = rig(),
    senn = rig("tracker"),
    pet = beast("pebble"),
    nix = beast("nix"),
    companion = pebbleFriend(pet, world, scene);
  const view = new View(camera),
    player = new Motion(world, at(0, 220)),
    pos = player.feet;
  const bow = artifact(6);
  bow.scale.setScalar(0.72);
  hero.hand.add(bow);
  const matriarch = hind();
  matriarch.scale.setScalar(1.72);
  const collar = new T.Mesh(
    new T.TorusGeometry(0.65, 0.074, 8, 30),
    new T.MeshBasicMaterial({ color: 0xff6433 }),
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 1.46, 0.58);
  matriarch.add(collar);
  const danger = new T.Mesh(
    new T.PlaneGeometry(4, 1),
    new T.MeshBasicMaterial({
      color: 0xff993b,
      opacity: 0.54,
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  );
  danger.rotation.order = "YXZ";
  danger.rotation.x = -Math.PI / 2;
  const bolt = new T.Mesh(
    new T.CylinderGeometry(0.026, 0.012, 1, 6),
    new T.MeshBasicMaterial({ color: 0x9efff0 }),
  );
  const rings = locations.map((p, i) => {
    const g = new T.Group();
    g.position.copy(p);
    scene.add(g);
    const color = new T.MeshBasicMaterial({
      color: i > 5 ? 0x6fffe5 : 0xffd28a,
    });
    const stone = new T.MeshStandardMaterial({
      color: 0x475856,
      roughness: 0.88,
    });
    for (let k = 0; k < 5; k++) {
      const shard = new T.Mesh(new T.OctahedronGeometry(1, 1), stone);
      const a = k * 2.4;
      shard.position.set(0.66 * Math.cos(a), 0.26, 0.66 * Math.sin(a));
      shard.scale.set(0.22, 0.6 + 0.28 * Math.sin(k + i), 0.29);
      shard.rotation.z = 0.32 * Math.cos(a);
      g.add(shard);
    }
    const orb = new T.Mesh(new T.OctahedronGeometry(0.21), color);
    g.add(orb);
    for (const k of [-1, 1]) {
      const r = new T.Mesh(new T.TorusGeometry(0.48, 0.012, 5, 36), color);
      r.rotation.y = k * 0.85;
      orb.add(r);
    }
    return orb;
  });
  const tether = new T.Mesh(
    new T.CylinderGeometry(0.018, 0.009, 1, 6),
    new T.MeshBasicMaterial({ color: 0x78fff2 }),
  );
  const cache = new T.Group();
  for (let i = 0; i < 3; i++) {
    const box = new T.Mesh(
      new T.BoxGeometry(0.88, 0.54, 0.71),
      new T.MeshStandardMaterial({ color: 0xbd6830 }),
    );
    box.position.set(i * 0.96, 0.27, 0);
    cache.add(box);
    const seam = new T.Mesh(
      new T.BoxGeometry(0.12, 0.56, 0.73),
      new T.MeshBasicMaterial({ color: 0xffdf75 }),
    );
    seam.position.copy(box.position);
    cache.add(seam);
  }
  cache.position.copy(at(23, -76));
  scene.add(cache, tether);
  const arrow = new T.Mesh(
    new T.CylinderGeometry(0.025, 0.015, 1.15, 8),
    new T.MeshBasicMaterial({ color: 0xffeab5 }),
  );
  arrow.rotation.x = Math.PI / 2;
  scene.add(
    arrow,
    hero.root,
    senn.root,
    pet.root,
    nix.root,
    matriarch,
    danger,
    bolt,
  );
  let state: ForestSave,
    phase: "intro" | "roam" | "dialog" | "outro" | "off" = "off";
  let t = 0,
    clock = 0,
    active = 0,
    shot = -1,
    roll = -1,
    hp = 100,
    clasp = 3,
    cycle = 0,
    lastBreak = false,
    quiet = 0,
    words = "",
    until = 0,
    roar = false,
    ride = 0;
  const lock = new V(),
    from = new V(),
    rideStart = new V(),
    rideEnd = new V();
  const has = (n: number) => state.done.includes(n);
  const ready = () => has(1) && has(2) && has(3);
  const fight = () => !!state.route && !has(4);
  function next() {
    return !has(0)
      ? 0
      : !ready()
        ? [1, 2, 3].find((i) => !has(i))!
        : !has(4)
          ? 4
          : !has(5)
            ? 5
            : ([6, 7, 8].find((i) => !has(i)) ?? 0);
  }
  function say(text: string) {
    words = text;
    until = t + 4;
  }
  function mark(i: number) {
    if (!has(i)) state.done.push(i);
    active = next();
    store(state);
    score.call("tap");
  }
  function resume() {
    phase = "roam";
    document.querySelector("main")!.hidden = true;
    $("hud").hidden = false;
    $("cine").hidden = true;
    input.clear();
    input.lock();
    score.mode(fight() ? "fight" : "wild");
  }
  function dialog(title: string, body: string, actions: Actions) {
    phase = "dialog";
    input.clear();
    input.unlock();
    panel(title, body, actions);
  }
  function leave() {
    phase = "off";
    $("atlas")?.remove();
    document.querySelector("main")!.classList.remove("mapping");
    home();
  }
  function pause() {
    if (phase === "roam")
      dialog(
        "Lanternwood",
        "M   Map     J   Journal     E   Interact     V   View\nShift   Sprint     R   Roll     X   Bow     G   Weave line",
        { Resume: resume, "Main menu": leave },
      );
  }
  function map() {
    const close = () => {
      $("atlas")?.remove();
      document.querySelector("main")!.classList.remove("mapping");
      resume();
    };
    dialog(
      "Lanternwood",
      "Select a landmark to track it. The white arrow marks your position.",
      { Return: close },
    );
    document.querySelector("main")!.classList.add("mapping");
    $("status").before(
      forestMap(pos, view.yaw, state.done, active, (i) => {
        active = i;
        close();
      }),
    );
  }
  function journal() {
    dialog(
      "Borrowed Footsteps",
      places
        .map(
          (p, i) =>
            (has(i) ? "✓ " : i === active ? "◆ " : "· ") +
            p.name +
            "   /   " +
            p.action,
        )
        .join("\n") +
        (has(16) && !has(6) ? "\nLead the Wicktail to Hindwater." : "") +
        (has(18) && !has(8) ? "\nBring the washers to Saltwind Landing." : ""),
      { Return: resume, Map: map },
    );
  }
  function resetBoss() {
    matriarch.position.copy(at(16, -95));
    cycle = 0;
    clasp = 3;
    hp = has(9) ? 150 : 100;
    danger.visible = false;
    lastBreak = false;
    roar = false;
    collar.visible = !has(4);
  }
  function start(data: ForestSave) {
    state = data;
    active = next();
    t = clock = until = ride = 0;
    view.shoulder = 1;
    shot = roll = -1;
    quiet = 0;
    resetBoss();
    view.yaw = 0;
    view.pitch = -0.07;
    view.first = false;
    const p = locations[state.spawn];
    player.reset(at(p.x, p.z + 9));
    companion.reset(pos);
    senn.root.position.copy(locations[0]).x -= 1.4;
    input.clear();
    $("tools").hidden = true;
    document.querySelector("main")!.hidden = true;
    $("hud").hidden = true;
    $("cine").hidden = false;
    phase = has(0) ? "roam" : "intro";
    score.mode("wild");
    if (has(0)) resume();
  }
  function cinemaEnd() {
    arrow.visible = false;
    if (phase === "intro") {
      resume();
      say("Senn  /  Tell me which way he fell.");
    } else if (phase === "outro") {
      state.finished = true;
      store(state);
      dialog(
        "Act II complete",
        "The matriarch is free. The ferry chart leads beneath the Drowned Choir.\n\n" +
          (state.route === "quiet"
            ? "Senn trusts you with a second mark."
            : "The Concord cache remains open."),
        {
          ...(descend
            ? {
                "Dive into the Choir": () => {
                  phase = "off";
                  descend();
                },
              }
            : {}),
          "Roam Lanternwood": resume,
          "Main menu": leave,
        },
      );
    }
  }
  function interact(i: number) {
    const p = places[i];
    if (i === 1 && has(16) && !has(6)) {
      state.spawn = i;
      mark(6);
      say("The Wicktail has found its family. Both banks answer.");
      return;
    }
    if (i === 5 && has(18) && !has(8)) {
      state.spawn = i;
      mark(8);
      say("Kett takes the smallest ring and leaves a warm shell in its place.");
      return;
    }
    if (has(i)) {
      dialog(p.name, p.line, { Return: resume });
      return;
    }
    if (i > 0 && !has(0)) {
      active = 0;
      say("Speak with Senn at the Rain Gate first.");
      return;
    }
    if (i === 4 && !ready()) {
      active = next();
      say("Find all three traces before entering the nursery.");
      return;
    }
    if (i === 5 && !has(4)) {
      active = next();
      say("The ferry is closed until the herd is safe.");
      return;
    }
    state.spawn = i;
    if (i === 4) {
      if (fight()) {
        say("Dodge the charge. Shoot the glowing collar during the turn.");
        return;
      }
      const decide = (route: string) => {
        state.route = route;
        active = 4;
        store(state);
        resetBoss();
        resume();
        say(
          route === "draw"
            ? "The glowing supply cases are east of the nursery."
            : "Senn  /  Watch the turn. I’ll mark the collar.",
        );
      };
      dialog(p.name, p.line, {
        "Darken the lamps": () => decide("quiet"),
        "Draw power": () => decide("draw"),
      });
      return;
    }
    if (i === 5) {
      mark(5);
      phase = "outro";
      clock = 0;
      input.clear();
      input.unlock();
      $("hud").hidden = true;
      $("cine").hidden = false;
      score.mode("end");
      return;
    }
    if (i === 7) {
      const decide = (v: string) => {
        state.witness = v;
        mark(7);
        resume();
      };
      dialog(p.name, p.line, {
        "Let him testify": () => decide("public"),
        "Seal the confession": () => decide("sealed"),
      });
      return;
    }
    dialog(p.name, p.line, {
      [i === 0 ? "Take the Weave bow" : "Listen"]: () => {
        mark(i === 6 || i === 8 ? i + 10 : i);
        if (i === 6) active = 1;
        if (i === 8) active = 5;
        resume();
      },
    });
  }
  function encounter(dt: number, fire: boolean, dodging: boolean) {
    const boss = matriarch.position;
    const distance = pos.distanceTo(boss);
    if (distance > 52) {
      danger.visible = false;
      cycle = 0;
      roar = false;
      return;
    }
    cycle += dt;
    if (cycle < 1.35) {
      if (cycle <= dt + 0.00001) {
        score.call("boss");
        roar = true;
        lastBreak = false;
        from.copy(boss);
      }
      if (cycle < 0.94) lock.copy(pos);
      const direction = lock.clone().sub(from);
      direction.y = 0;
      const a = Math.atan2(direction.x, direction.z);
      matriarch.rotation.y = a;
      danger.rotation.y = a;
      danger.position.lerpVectors(from, lock, 0.5);
      danger.position.y = height(danger.position.x, danger.position.z) + 0.19;
      danger.scale.y = Math.max(3, direction.length());
      danger.material.color.setHex(cycle < 0.94 ? 0xffb328 : 0xff5126);
      danger.visible = true;
    } else if (cycle < 2.04) {
      danger.visible = false;
      boss.lerpVectors(from, lock, (cycle - 1.35) / 0.69);
      boss.y = height(boss.x, boss.z);
      if (roar && pos.distanceTo(boss) < 2.35) {
        roar = false;
        if (!dodging && !companion.absorb(t)) {
          hp = Math.max(0, hp - 36);
          audio.play("hurt");
        }
      }
    } else if (cycle < 4.85) {
      matriarch.rotation.y += dt * 0.82;
      if (fire && !lastBreak && distance < 39) {
        const dir = boss
          .clone()
          .add(new V(0, 2.2, 0))
          .sub(camera.position)
          .normalize();
        if (
          dir.dot(camera.getWorldDirection(new V())) >
          Math.cos(Math.max(0.12, Math.atan2(2.8, distance)))
        ) {
          clasp--;
          lastBreak = true;
          audio.play("hit");
          say("Senn  /  A clasp broke. Give her room.");
          if (!clasp) {
            collar.visible = false;
            mark(4);
            score.mode("wild");
            say("The Bellwether kneels. A ferry knot falls into your palm.");
          }
        }
      }
    } else {
      cycle = 0;
      roar = false;
    }
    collar.material.color.setHex(
      cycle >= 2.04 && !lastBreak ? 0x75fff2 : 0xff5a26,
    );
    $("enemy").textContent =
      "Bellwether   /   " +
      clasp +
      " clasps\n" +
      (cycle < 2.04
        ? "Charge  •  R to dodge"
        : lastBreak
          ? "Move clear"
          : "Shoot the turquoise collar");
    if (hp === 0)
      dialog(
        "Signal lost",
        "Dodge sideways when the amber lane turns red. Aim for the collar during the turn.",
        {
          Retry: () => {
            resetBoss();
            player.reset(at(15, -70));
            companion.reset(pos);
            resume();
          },
          "Main menu": leave,
        },
      );
  }
  function draw(dt: number) {
    cache.visible = state.route === "draw" && !has(9);
    const dim = state.route === "quiet" || t < quiet;
    grove(t, camera, dim);
    land.update(t, camera);
    rings.forEach((r, i) => {
      r.position.y = 1.63 + Math.sin(t * 2 + i) * 0.17;
      r.rotation.y = t * 0.8;
      r.visible = !has(i) || active === i;
    });
    wild.update(t, dt, pos, t < quiet || (state.route === "draw" && !has(4)));
    if (has(16) && !has(6)) {
      wild.wick.visible = true;
      wild.wick.position
        .copy(pos)
        .add(new V(-1.3, 1.8 + 0.3 * Math.sin(t * 4), 0.42));
    }
    lagoon(t, camera);
    drake.root.visible = has(8) || phase === "outro" || has(5);
    if (drake.root.visible) {
      drake.root.position
        .copy(phase === "outro" ? locations[5] : pos)
        .add(new V(-1.8, 1.48 + 0.2 * Math.sin(t * 3), 0.24));
      drake.root.rotation.y = phase === "outro" ? 0 : view.yaw + Math.PI;
      drake.animate(t);
    }
    if (!has(0) || phase !== "roam") senn.animate(t, 0, false, 0);
    nix.animate(t, true, fight());
    renderer.render(scene, camera);
  }
  function frame(dt: number) {
    if (phase === "off" || phase === "dialog") return;
    t += dt;
    clock += dt;
    const intro = phase === "intro";
    tether.visible = false;
    arrow.visible = intro;
    hero.root.visible = pet.root.visible = nix.root.visible = phase === "roam";
    bolt.visible = danger.visible = false;
    matriarch.visible = !!state.route;
    if (phase !== "roam") {
      const u = Math.min(1, clock / 9);
      const p = intro ? locations[0] : locations[5];
      senn.root.position.copy(p);
      senn.root.position.x -= 1.3;
      senn.root.rotation.y = Math.PI;
      camera.position
        .copy(p)
        .add(
          new V(6 * Math.cos(3 * u), 3 + Math.sin(u * Math.PI) * 5, 12 - 8 * u),
        );
      camera.lookAt(p.x - 1, p.y + 1.34, p.z - 3 + u * 3);
      arrow.position.copy(p).add(new V(-0.4, 1.45, 10 - 20 * u));
      $("cine").querySelector("span")!.textContent = intro
        ? u < 0.5
          ? "ACT II    /    STRANGERS"
          : "Senn  /  Tell me which way he fell."
        : u < 0.55
          ? "Divax  /  I could have kept a copy."
          : "Senn  /  You could have.";
      draw(dt);
      if (u >= 1) cinemaEnd();
      return;
    }
    const held = (k: string) => +input.down(k);
    if (input.take("KeyV")) view.first = !view.first;
    if (input.take("KeyQ")) view.shoulder *= -1;
    view.look(
      (held("ArrowRight") - held("ArrowLeft")) * dt * 550,
      (held("ArrowDown") - held("ArrowUp")) * dt * 550,
    );
    const dir = new V(
      held("KeyD") - held("KeyA"),
      0,
      held("KeyS") - held("KeyW"),
    )
      .normalize()
      .applyAxisAngle(up, view.yaw);
    const dash =
      (input.take("KeyR") || input.take("AltLeft")) &&
      player.grounded &&
      t > roll + 0.9;
    if (dash) {
      roll = t;
      audio.play("dodge");
      if (!dir.lengthSq()) dir.set(0, 0, 1).applyAxisAngle(up, view.yaw);
    }
    if (input.take("KeyG") && has(0) && !ride && !fight()) {
      rideStart.copy(pos);
      rideEnd
        .copy(pos)
        .addScaledVector(new V(0, 0, -1).applyAxisAngle(up, view.yaw), 17);
      rideEnd.x = T.MathUtils.clamp(rideEnd.x, -289, 289);
      rideEnd.z = T.MathUtils.clamp(rideEnd.z, -289, 289);
      ride = 0.001;
      score.call("tap");
    }
    const before = pos.clone();
    if (ride) {
      ride = Math.min(1, ride + dt * 1.32);
      const p = rideStart.clone().lerp(rideEnd, ride);
      p.y = height(p.x, p.z) + 0.14 + Math.sin(ride * Math.PI) * 4;
      player.traverse(p);
      tether.visible = true;
      const anchor = rideEnd.clone().add(new V(0, 5, 0)),
        chest = pos.clone().add(new V(0, 1.24, 0));
      tether.position.lerpVectors(anchor, chest, 0.5);
      tether.scale.y = chest.distanceTo(anchor);
      tether.quaternion.setFromUnitVectors(up, anchor.sub(chest).normalize());
      if (ride === 1) ride = 0;
    } else player.step(dir, !!held("ShiftLeft"), input.take("Space"), dash, dt);
    const aim = input.down("Mouse2");
    view.update(pos, land.obstacles, aim, dt);
    camera.updateMatrixWorld();
    const fire =
      has(0) &&
      (input.take("Mouse0") || input.down("Mouse0") || input.down("KeyX")) &&
      t > shot + 0.48;
    if (fire) {
      shot = t;
      quiet = t + 3;
      audio.play("pulse");
    }
    const u = Math.min(1, (t - roll) / 0.41),
      speed = pos.distanceTo(before) / Math.max(dt, 0.001);
    hero.root.position.copy(pos);
    hero.root.visible = !view.first;
    if (dir.lengthSq() && !aim && t - shot > 0.6)
      hero.root.rotation.y = Math.atan2(-dir.x, -dir.z);
    else hero.root.rotation.y = view.yaw;
    if (
      hero.animate(
        t,
        speed,
        !player.grounded,
        Math.max(0, 1 - (t - shot) * 4),
        aim || t - shot < 0.55,
        Math.sin(Math.PI * u),
        view.pitch,
        u,
      ) &&
      player.grounded
    )
      audio.play(pos.y < 0.01 ? "splash" : "step");
    bow.visible = has(0);
    bow.rotation.set(-1.5, 0, 1.57);
    if (t - shot < 0.17) {
      bolt.visible = true;
      bolt.position
        .copy(camera.position)
        .addScaledVector(
          camera.getWorldDirection(new V()),
          7 + (t - shot) * 85,
        );
      bolt.scale.y = 8;
      bolt.quaternion.setFromUnitVectors(up, camera.getWorldDirection(new V()));
    }
    const follower = pos
      .clone()
      .add(new V(2, 0, 2).applyAxisAngle(up, view.yaw));
    if (has(0)) {
      const s = senn.root.position,
        d = s.distanceTo(follower);
      s.lerp(follower, Math.min(1, dt * 2.5));
      s.y = height(s.x, s.z);
      senn.root.rotation.y = Math.atan2(s.x - pos.x, s.z - pos.z);
      senn.animate(t, Math.min(7, d * 2.5), false, 0);
    } else senn.root.rotation.y = Math.PI;
    nix.root.position
      .copy(pos)
      .add(
        new V(1.3, 1.5 + 0.15 * Math.cos(t * 3), -0.5).applyAxisAngle(
          up,
          view.yaw,
        ),
      );
    if (input.take("KeyC")) companion.call(t);
    if (input.take("KeyF")) companion.brace(t, state.route === "quiet");
    $("petStatus").textContent = companion.update(
      t,
      dt,
      pos,
      view.yaw,
      null,
      true,
    );
    let near = -1;
    locations.forEach((p, i) => {
      if (p.distanceTo(pos) < 4.6) near = i;
    });
    const dest = locations[active],
      v = dest.clone().sub(pos).applyAxisAngle(up, -view.yaw);
    const a = Math.atan2(v.x, -v.z);
    $("way").textContent =
      (Math.abs(a) < 0.15 ? "◇" : a < 0 ? "‹" : "›") +
      " " +
      Math.round(v.length()) +
      " m";
    $("way").style.left = 50 + T.MathUtils.clamp(a * 36, -39, 39) + "%";
    $("obj").textContent =
      places[active].name +
      "\n" +
      (fight()
        ? "Release the Bellwether"
        : has(16) && !has(6) && active === 1
          ? "Guide the Wicktail home"
          : has(18) && !has(8) && active === 5
            ? "Return the stolen washers"
            : has(active)
              ? "Explore the basin"
              : places[active].action);
    $("side").textContent =
      "M   Map    /    J   Journal" + (has(0) ? "    /    G   Weave line" : "");
    $("message").textContent =
      near >= 0
        ? "E  •  " + places[near].name
        : t < until
          ? words
          : has(0)
            ? ""
            : "Find Senn at the Rain Gate";
    $("enemy").textContent = "";
    if (
      state.route === "draw" &&
      !has(9) &&
      pos.distanceTo(cache.position) < 3
    ) {
      hp = 150;
      mark(9);
      say("Concord cache  /  Shield reinforced to 150.");
    }
    if (fight()) encounter(dt, fire, t - roll < 0.26);
    $("vitals").textContent = "DIVAX   /   " + hp;
    $("vitals").style.setProperty("--health", hp + "%");
    if (phase === "roam" && input.take("KeyE") && near >= 0) interact(near);
    draw(dt);
  }
  return {
    dispose() {
      world.free();
      releaseScene(scene);
    },
    start,
    frame,
    pause,
    cinemaEnd,
    look: (x: number, y: number) => {
      if (phase === "roam") view.look(x, y);
    },
    key(code: string) {
      if (phase === "intro" || phase === "outro") {
        if (code === "Space" || code === "Escape") cinemaEnd();
        return;
      }
      if ($("atlas") && (code === "KeyM" || code === "Escape")) {
        ($("actions").firstElementChild as HTMLElement)?.click();
        return;
      }
      if (phase !== "roam") return;
      if (code === "KeyM") map();
      if (code === "KeyJ") journal();
      if (code === "KeyP" || code === "Escape") pause();
    },
  };
}
