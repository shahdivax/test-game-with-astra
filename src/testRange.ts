import { frameDue, resolution } from "./budget";
import "./style.css";
import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import { AudioKit } from "./audio";
import { View } from "./view";
import { Motion } from "./motion";
import { Inputs } from "./inputs";
import { range } from "./range";
import { Scout } from "./scout";

const $ = (id: string) => document.getElementById(id)!;
const canvas = $("world") as HTMLCanvasElement,
  menu = document.querySelector("main")!;
const audio = new AudioKit(),
  V = T.Vector3;
function panel(
  title: string,
  desc: string,
  actions: Record<string, () => void>,
) {
  menu.hidden = false;
  $("hud").hidden = true;
  menu.querySelector("h1")!.textContent = title;
  $("status").textContent = desc;
  $("actions").replaceChildren();
  for (const [label, fn] of Object.entries(actions)) {
    const b = document.createElement("button");
    b.textContent = label;
    b.onclick = () => {
      audio.unlock();
      audio.play("click");
      fn();
    };
    $("actions").append(b);
  }
}
export async function initRange() {
  await R.init();
  const renderer = new T.WebGLRenderer({ canvas, antialias: true });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(66, 1, 0.04, 1100);
  const world = new R.World({ x: 0, y: -24, z: 0 });
  scene.background = new T.Color(0x9ecfd7);
  scene.add(new T.HemisphereLight(0xeaffff, 0xa2a09a, 1.7));
  const sun = new T.DirectionalLight(0xffedd1, 2.2);
  sun.position.set(13, 25, 10);
  scene.add(sun);
  const obstacles = range(scene, world),
    spawn = new V(0, 0.06, 10),
    target = new V(0, 0, -8);
  const player = new Motion(world, spawn),
    scout = new Scout(scene, target),
    view = new View(camera);
  const input = new Inputs(canvas, (x, y) => {
    if (active) view.look(x, y);
  });
  const hero = new T.Group();
  scene.add(hero);
  const block = new T.Mesh(
    new T.BoxGeometry(0.61, 1.72, 0.46),
    new T.MeshStandardMaterial({ color: 0x12434b }),
  );
  block.position.y = 0.88;
  hero.add(block);
  const ray = new T.Raycaster();
  ray.params.Line.threshold = 0;
  const direction = new V(),
    up = new V(0, 1, 0);
  let hp = 100,
    active = false,
    time = 0,
    last = performance.now(),
    shot = 0,
    foot = 0,
    dodge = 0;
  function resize() {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(resolution(innerWidth, innerHeight));
    renderer.setSize(innerWidth, innerHeight);
  }
  resize();
  window.addEventListener("resize", resize);
  function resume() {
    menu.hidden = true;
    $("hud").hidden = false;
    input.clear();
    input.lock();
    last = performance.now();
    active = true;
  }
  function reset() {
    hp = 100;
    player.reset(spawn);
    scout.reset(target);
    view.yaw = view.pitch = 0;
    view.first = false;
    view.update(spawn, obstacles, false, 1);
    resume();
  }
  function stop() {
    active = false;
    input.clear();
    input.unlock();
  }
  function pause() {
    if (!active) return;
    stop();
    panel(
      "Paused",
      "WASD move · Mouse look · Click pulse · V view · Shift sprint · Space jump · Alt dodge",
      {
        Resume: resume,
        Restart: reset,
        "Main menu": () => {
          location.search = "";
        },
      },
    );
  }
  window.addEventListener("blur", pause);
  window.addEventListener("keydown", (e) => {
    if (e.code === "Escape" || e.code === "KeyP") pause();
  });
  scene.updateMatrixWorld(true);
  view.update(spawn, obstacles, false, 1);
  renderer.render(scene, camera);
  panel("DRIFTFALL", "Movement range · V camera · WASD move · Click pulse", {
    "Enter range": reset,
  });
  renderer.setAnimationLoop((now) => {
    if (!active || !frameDue(now, last)) return;
    const dt = Math.min(0.1, Math.max(0, (now - last) * 0.001));
    last = now;
    time += dt;
    const held = (key: string) => +input.down(key);
    if (input.take("KeyV")) view.first = !view.first;
    if (input.take("KeyQ")) view.shoulder *= -1;
    view.look(
      (held("ArrowRight") - held("ArrowLeft")) * dt * 550,
      (held("ArrowDown") - held("ArrowUp")) * dt * 550,
    );
    direction
      .set(held("KeyD") - held("KeyA"), 0, held("KeyS") - held("KeyW"))
      .normalize()
      .applyAxisAngle(up, view.yaw);
    const jump = input.take("Space"),
      dash = input.take("AltLeft") && time > dodge;
    if (jump && player.grounded) audio.play("jump");
    if (dash) {
      dodge = time + 0.9;
      audio.play("dodge");
    }
    player.step(direction, !!held("ShiftLeft"), jump, dash, dt);
    if (player.grounded && direction.lengthSq() && time > foot) {
      audio.play("step");
      foot = time + (held("ShiftLeft") ? 0.28 : 0.43);
    }
    hero.position.copy(player.feet);
    hero.rotation.y = view.yaw;
    hero.visible = !view.first;
    view.update(player.feet, obstacles, input.down("Mouse2"), dt);
    camera.updateMatrixWorld();
    const warn = scout.warning;
    const damage = scout.update(player.feet, obstacles, dt);
    if (scout.warning && !warn) audio.play("warn");
    if (damage && time > dodge - 0.68) {
      hp = Math.max(0, hp - damage);
      audio.play("hurt");
    }
    if (
      (input.take("Mouse0") || input.down("Mouse0") || input.down("KeyX")) &&
      time >= shot
    ) {
      shot = time + 0.21;
      audio.play("pulse");
      ray.setFromCamera(new T.Vector2(), camera);
      const hit = ray.intersectObjects([
        ...obstacles,
        ...scout.root.children.filter((c) => c instanceof T.Mesh),
      ])[0];
      if (hit?.object.parent === scout.root) {
        scout.hit(25);
        audio.play("hit");
        $("aim").classList.add("hit");
        setTimeout(() => $("aim").classList.remove("hit"), 115);
      }
    }
    $("vitals").textContent = "DIVAX   " + hp + "   /   100";
    $("obj").textContent = view.first ? "First person" : "Third person";
    $("enemy").textContent = "Scout  " + scout.hp;
    $("message").textContent = scout.warning
      ? "Incoming pulse  ·  Move to evade"
      : "";
    renderer.render(scene, camera);
    if (!hp || !scout.hp) {
      stop();
      panel(hp ? "Range clear" : "Signal lost", "Movement range", {
        Retry: reset,
        "Main menu": () => {
          location.search = "";
        },
      });
    }
  });
}
