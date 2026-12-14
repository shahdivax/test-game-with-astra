import * as T from "three";
import { reef, points, bed } from "./reef";
import sites from "./choir.json";
import { rig } from "./rig";
import { artifact } from "./collection";
import { releaseScene } from "./budget";
import type { Inputs } from "./inputs";
import type { Score } from "./music";
import type { DiveSave } from "./save";
const V = T.Vector3,
  $ = (id: string) => document.getElementById(id)!,
  menu = () => document.querySelector("main")!;
type Buttons = Record<string, () => void>;
export function choir(
  renderer: T.WebGLRenderer,
  camera: T.PerspectiveCamera,
  input: Inputs,
  score: Score,
  panel: (a: string, b: string, c: Buttons) => void,
  home: () => void,
  store: (s: DiveSave) => void,
) {
  const scene = new T.Scene(),
    sea = reef(scene),
    hero = rig(),
    marr = rig("medic"),
    gun = artifact(8);
  gun.scale.setScalar(0.72);
  gun.rotation.set(-1.5, 0, 1.57);
  hero.hand.add(gun);
  const line = new T.Line(
    new T.BufferGeometry().setFromPoints([new V(), new V()]),
    new T.LineBasicMaterial({ color: 0xffd99b }),
  );
  line.frustumCulled = false;
  scene.add(hero.root, marr.root, line);
  const pos = new V(),
    velocity = new V(),
    forward = new V(),
    right = new V(),
    target = new V(),
    pump = points[7],
    guide = marr.root.position;
  let s: DiveSave,
    phase: "intro" | "play" | "dialog" | "outro" | "off" = "off",
    active = 0,
    t = 0,
    yaw = 0,
    pitch = 0,
    first = false,
    ride = 0,
    cool = 0,
    flash = 0,
    hp = 100,
    cycle = 0,
    armed = false,
    turned = false,
    notice = "",
    until = 0,
    clock = 0,
    beat = -1;
  const has = (i: number) => s.done.includes(i);
  function next() {
    return {
      meet: 0,
      host: 1,
      song: [2, 3, 4].find((i) => !has(i)) ?? 5,
      eda: 5,
      escort: 6,
      pump: 7,
      ending: 7,
      free: [8, 9, 10].find((i) => !has(i)) ?? 11,
    }[s.stage];
  }
  function mark(i: number, stage = s.stage) {
    if (!has(i)) s.done.push(i);
    s.stage = stage;
    s.spawn = stage === "escort" ? 5 : i;
    active = next();
    store(s);
    score.call("tap");
  }
  function say(a: string) {
    notice = a;
    until = t + 4;
  }
  function resume() {
    phase = "play";
    menu().hidden = true;
    $("hud").hidden = false;
    $("cine").hidden = true;
    input.clear();
    input.lock();
    score.mode(s.stage === "pump" ? "fight" : "orbit");
  }
  function dialog(a: string, b: string, c: Buttons) {
    phase = "dialog";
    input.clear();
    input.unlock();
    panel(a, b, c);
  }
  function leave() {
    phase = "off";
    home();
  }
  function replay() {
    dialog("Replay Deep Song", "Replace only the Act III checkpoint?", {
      "Start a fresh dive": () => {
        velocity.set(0, 0, 0);
        first = armed = turned = false;
        t = cycle = ride = flash = cool = yaw = pitch = until = 0;
        hp = 100;
        start();
        store(s);
      },
      Back: resume,
    });
  }
  function pause() {
    if (phase === "play")
      dialog(
        "The Drowned Choir",
        "WASD swim • Mouse or arrows steer • Space rise • Ctrl dive\nShift sprint • G ride current • R dodge • F anchor • X harpoon\nM chart • J journal • V view",
        { Resume: resume, "Replay Act III": replay, "Main menu": leave },
      );
  }
  function journal() {
    dialog(
      "Breakfast Tomorrow",
      sites[next()].task +
        "\n" +
        [2, 3, 4, 8, 9, 10]
          .map((i) => (has(i) ? "✓ " : "○ ") + sites[i].name)
          .join("\n") +
        (s.choice
          ? "\n" +
            (s.choice === "channel"
              ? "Eda has a vote at the hearing."
              : "The dive crew answered the beacon.")
          : ""),
      { Return: resume, Chart: map },
    );
  }
  function map() {
    const close = () => {
      $("atlas")?.remove();
      menu().classList.remove("mapping");
      resume();
    };
    dialog(
      "The Drowned Choir",
      "Choose a dive site • Gold marks the story • Depth in metres",
      { Return: close },
    );
    const c = document.createElement("canvas");
    c.id = "atlas";
    c.width = c.height = 900;
    menu().classList.add("mapping");
    $("status").before(c);
    const ctx = c.getContext("2d")!,
      xy = (n: number) => 450 + n;
    for (let x = -450; x < 450; x += 5)
      for (let z = -450; z < 450; z += 5) {
        const y = bed(x, z) + 86;
        ctx.fillStyle = "hsl(190 65% " + (10 + y * 0.65) + "%)";
        ctx.fillRect(xy(x), xy(z), 5, 5);
      }
    ctx.textAlign = "center";
    ctx.font = "bold 18px sans-serif";
    sites.forEach((p, i) => {
      const x = xy(p.x),
        y = xy(p.z);
      ctx.fillStyle = i === next() ? "#ffd170" : has(i) ? "#86aea9" : "#8effe3";
      ctx.beginPath();
      ctx.arc(x, y, i === active ? 11 : 6, 0, 7);
      ctx.fill();
      ctx.fillText(p.name, x, y - 16);
      ctx.fillText(-p.y + " m", x, y + 28);
    });
    ctx.fillStyle = "white";
    ctx.fillText("▲", xy(pos.x), xy(pos.z));
    c.onclick = (e) => {
      const r = c.getBoundingClientRect();
      const i = points.findIndex(
        (p) =>
          Math.abs(xy(p.x) - ((e.clientX - r.left) * 900) / r.width) < 82 &&
          Math.abs(xy(p.z) - ((e.clientY - r.top) * 900) / r.height) < 33,
      );
      if (i >= 0) {
        active = i;
        close();
      }
    };
  }
  function puzzle(i: number, index = 0, play = true) {
    const names =
        i === 9 ? ["Ona", "Lio", "Sen"] : ["Low", "Middle", "High", "Rest"],
      seq = sites[i].notes ?? [1, 2, 0];
    if (play && i !== 9) score.reefNotes(seq);
    const b: Buttons = {};
    names.forEach(
      (name, n) =>
        (b[name] = () => {
          if (i !== 9) score.reefNotes([n]);
          if (n !== seq[index]) {
            puzzle(i, 0);
            return;
          }
          if (index + 1 < seq.length) {
            puzzle(i, index + 1, false);
            return;
          }
          mark(
            i,
            i < 5 && [2, 3, 4].every((k) => k === i || has(k))
              ? "eda"
              : s.stage,
          );
          say(
            i === 8
              ? "The conductor doubles your current ride."
              : i === 9
                ? "Three voices return to the guest house."
                : "The reef answers in Eda’s voice.",
          );
          resume();
        }),
    );
    if (i !== 9) b["Replay Nix"] = () => puzzle(i);
    b.Return = resume;
    dialog(
      sites[i].name,
      (i === 9
        ? "Shells read L • S • O. Match each initial to a name."
        : "Nix   /   " + seq.map((n) => names[n]).join("  ·  ")) +
        "\n" +
        (index ? "✓ ".repeat(index) : "") +
        (i === 9 ? "Shell " : "Beat ") +
        (index + 1) +
        " of " +
        seq.length,
      b,
    );
  }
  function interact(i: number) {
    const p = sites[i];
    if (i === 11) {
      dialog(
        p.name,
        has(9)
          ? "Lio  /  Keep the kettle hot.\nSen  /  For how many?\nOna  /  All of us."
          : "Three beds. Three blank nameplates.",
        { Return: resume },
      );
      return;
    }
    if (has(i)) {
      say("This site is quiet.");
      return;
    }
    if (i === 8 || i === 9 || (s.stage === "song" && i >= 2 && i <= 4)) {
      puzzle(i);
      return;
    }
    if (i !== next()) {
      say("Follow the gold site on your chart.");
      return;
    }
    if (i === 0)
      dialog(p.name, p.line!, {
        "Take the harpoon": () => {
          mark(0, "host");
          resume();
          say("Aim at the lock within 38 m • X");
        },
      });
    if (i === 5)
      dialog(p.name, p.line!, {
        "Hear Ashgrave": () =>
          dialog(
            "One channel",
            "Ashgrave  /  When my father stopped speaking, I would have traded every year I had for one new sentence. She just gave you one. Tell me which of you deserves tomorrow.\n\nMarr  /  We can keep Eda on the line or reach the trapped dive crew.",
            {
              "Give Eda a voice": () => choose("channel"),
              "Send the beacon": () => choose("beacon"),
            },
          ),
      });
    if (i === 6) {
      if (guide.distanceTo(points[6]) > 23 || guide.distanceTo(pos) > 22) {
        say("Swim back to Marr. She needs you within 22 m.");
        return;
      }
      dialog(p.name, p.line!, {
        "Open the gate": () => {
          mark(6, "pump");
          resume();
        },
      });
    }
  }
  function choose(choice: DiveSave["choice"]) {
    s.choice = choice;
    guide.copy(points[5]);
    mark(5, "escort");
    resume();
    say(
      choice === "channel"
        ? "Eda  /  I’ll speak for myself."
        : "Crew  /  We see the beacon. We owe you a crossing.",
    );
  }
  function film(out: boolean) {
    phase = out ? "outro" : "intro";
    clock = 0;
    beat = -1;
    input.clear();
    input.unlock();
    menu().hidden = true;
    $("hud").hidden = true;
    $("cine").hidden = false;
    score.mode(out ? "end" : "orbit");
    score.reefNotes([4, 0, 1]);
  }
  function start(data?: DiveSave) {
    s = data ?? { stage: "meet", done: [], choice: null, valves: 0, spawn: 0 };
    active = next();
    pos.copy(points[s.stage === "escort" ? 5 : s.spawn]).z +=
      s.stage === "pump" && s.spawn === 7 ? 17 : 9;
    guide.copy(
      points[
        s.stage === "escort"
          ? 5
          : s.stage === "meet" || s.stage === "host"
            ? 0
            : 6
      ],
    );
    $("tools").hidden = true;
    if (!data || s.stage === "ending") film(!!data);
    else resume();
  }
  function cinemaEnd() {
    if (phase === "intro") {
      resume();
      say("WASD swim • Space rise • Ctrl descend • E speak • M chart");
    } else if (phase === "outro") {
      mark(7, "free");
      dialog(
        "Act III complete",
        (s.choice === "channel"
          ? "Eda will speak at the hearing."
          : "The crew lives. Their route through the March is yours.") +
          "\n\nAbove the reef, Kett taps twice. The updraft leads to Skyreach.",
        { "Roam the Choir": resume, "Main menu": leave },
      );
    }
  }
  function key(k: string) {
    if (k === "Space" && (phase === "intro" || phase === "outro")) cinemaEnd();
    else if (phase === "play") {
      if (k === "Escape" || k === "KeyP") pause();
      if (k === "KeyM") map();
      if (k === "KeyJ") journal();
    } else if (phase === "dialog" && k === "Escape" && $("atlas"))
      ($("actions").firstElementChild as HTMLElement).click();
  }
  function look(x: number, y: number) {
    if (phase === "play") {
      yaw -= x * 0.0025;
      pitch = T.MathUtils.clamp(pitch - y * 0.0025, -1.48, 1.48);
    }
  }
  function frame(dt: number) {
    if (phase === "off" || phase === "dialog") return;
    t += dt;
    hero.root.visible = line.visible = sea.warning.visible = false;
    sea.rings.forEach((g, i) => (g.visible = (i !== 7 && !has(i)) || i === 11));
    sea.pump.visible = s.stage !== "free";
    sea.valve.visible = turned;
    sea.vane.visible = !turned;
    marr.root.visible =
      s.stage === "meet" || s.stage === "escort" || s.stage === "host";
    marr.animate(
      t,
      s.stage === "escort" ? 3 : 0,
      true,
      0,
      false,
      0,
      0,
      0,
      true,
    );
    if (phase !== "play") {
      clock += dt;
      const out = phase === "outro",
        shot = Math.min(2, Math.floor(clock / 4)),
        u = (clock % 4) / 4,
        p = out ? pump : points[0];
      if (beat !== shot) {
        beat = shot;
        score.reefNotes(out ? [4, 2] : [shot]);
        if (out && shot === 2) score.call("tap");
      }
      if (out && clock - dt < 9 && clock >= 9) score.call("tap");
      camera.position
        .copy(p)
        .add(
          out
            ? new V(12 * Math.cos(clock * 0.4), -6 + clock * 2, 23 - clock)
            : shot === 0
              ? new V(0, 17 - u * 19, 26 - u * 12)
              : shot === 1
                ? new V(18 - u * 12, 6, 12)
                : new V(1, 1.2, 6 - u * 3),
        );
      camera.lookAt(p.x, p.y + (out ? clock : 1), p.z);
      if (!out && shot === 1) camera.rotateZ(Math.sin(u * Math.PI) * 0.24);
      document.querySelector("#cine span")!.textContent = (
        out
          ? [
              "The reef finds its bass again.",
              "Eda  /  Afterlight. No. Afterwake. I get those mixed up.",
              "Divax  /  Close diagnostics. There’s no fault here.",
            ]
          : [
              "III   •   DEEP SONG",
              "Nix  /  The whole cathedral is breathing.",
              "Marr  /  Can you cut a lock without waking it?",
            ]
      )[shot];
      if (clock >= 12) cinemaEnd();
    } else {
      const held = (k: string) => +input.down(k);
      look(
        (held("ArrowRight") - held("ArrowLeft")) * 600 * dt,
        (held("ArrowDown") - held("ArrowUp")) * 550 * dt,
      );
      if (input.take("KeyV")) first = !first;
      camera.rotation.set(pitch, yaw, 0, "YXZ");
      camera.getWorldDirection(forward);
      right.set(Math.cos(yaw), 0, -Math.sin(yaw));
      const fight = s.stage === "pump" && pos.distanceTo(pump) < 39;
      if (fight) {
        cycle += dt;
        if (cycle >= 13) {
          cycle = 0;
          armed = false;
          turned = false;
        }
        sea.warning.visible = cycle > 1 && cycle < 4;
        if (cycle >= 2.5 && cycle < 4) {
          if (held("KeyF")) armed = true;
          else {
            pos.lerp(pump, dt * 0.64);
            hp -= dt * 29;
          }
        }
        if (hp <= 0) {
          dialog(
            "Crushed by the current",
            "Hold F during the pull, then shoot the vane and circle behind the pump.",
            {
              Retry: () => {
                hp = 100;
                cycle = 0;
                armed = turned = false;
                pos.copy(pump).z += 18;
                resume();
              },
              "Main menu": leave,
            },
          );
          return;
        }
      }
      if (input.take("KeyG") && t >= cool && !fight) {
        ride = t + (has(8) ? 4 : 2);
        cool = ride + 3;
        score.call("nix");
      }
      const move = forward
        .clone()
        .multiplyScalar(held("KeyW") - held("KeyS"))
        .addScaledVector(right, held("KeyD") - held("KeyA"));
      move.y += held("Space") - held("ControlLeft") - held("KeyQ");
      if (t < ride && !fight) move.copy(forward);
      if (input.take("KeyR") && t >= cool) {
        velocity.addScaledVector(
          move.lengthSq() ? move.normalize() : right,
          34,
        );
        cool = t + 1;
      }
      velocity.lerp(
        move
          .normalize()
          .multiplyScalar(
            held("KeyF")
              ? 0
              : t < ride && !fight
                ? 36
                : held("ShiftLeft")
                  ? 18
                  : 9,
          ),
        1 - Math.exp(-dt * 5),
      );
      pos.addScaledVector(velocity, dt);
      pos.x = T.MathUtils.clamp(pos.x, -420, 420);
      pos.z = T.MathUtils.clamp(pos.z, -420, 420);
      pos.y = T.MathUtils.clamp(pos.y, bed(pos.x, pos.z) + 2, -2);
      if (sea.pump.visible && pos.distanceTo(pump) < 6)
        pos.sub(pump).normalize().multiplyScalar(6).add(pump);
      if (
        s.stage === "escort" &&
        guide.distanceTo(pos) < 22 &&
        guide.distanceTo(pos) > 3
      ) {
        guide.lerp(pos, Math.min(0.8, (dt * 17) / guide.distanceTo(pos)));
        marr.root.lookAt(pos);
      }
      hero.root.position.copy(pos);
      hero.root.rotation.set(0, yaw, 0);
      hero.root.rotateX(-1.22 + pitch);
      hero.root.visible = !first;
      hero.animate(
        t,
        velocity.length() * 0.4,
        true,
        Math.max(0, flash - t) * 4,
        has(0),
        0,
        0,
        0,
        true,
      );
      gun.visible = has(0);
      camera.position
        .copy(pos)
        .addScaledVector(forward, first ? 0 : -4)
        .addScaledVector(right, first ? 0 : 0.65);
      camera.position.y = Math.min(-0.35, camera.position.y + (first ? 0 : 1));
      let near = -1;
      points.forEach((p, i) => {
        if (pos.distanceTo(p) < 7) near = i;
      });
      const shoot =
        (input.take("Mouse0") || input.take("KeyX")) && t > flash && has(0);
      if (shoot) {
        flash = t + 0.24;
        score.call("nix");
        target.copy(camera.position).addScaledVector(forward, 38);
        const hit = (p: T.Vector3) => {
          const delta = p.clone().sub(camera.position);
          return (
            delta.length() < 42 &&
            delta.dot(forward) > 0 &&
            delta.cross(forward).length() < 3.4
          );
        };
        if (s.stage === "host" && hit(points[1])) {
          mark(1, "song");
          say(sites[1].line!);
        } else if (!has(10) && hit(points[10])) {
          mark(10);
          say("The keel drake will mark your crossing.");
        } else if (
          fight &&
          armed &&
          !turned &&
          pos.z > pump.z &&
          hit(sea.vane.getWorldPosition(new V()))
        ) {
          turned = true;
          cycle = 5;
          score.call("impact");
        } else if (
          fight &&
          turned &&
          pos.z < pump.z &&
          hit(sea.valve.getWorldPosition(new V()))
        ) {
          s.valves++;
          s.spawn = 7;
          cycle = 0;
          armed = turned = false;
          score.call("impact");
          if (s.valves === 3) {
            s.stage = "ending";
            film(true);
          }
          store(s);
        }
        line.geometry.setFromPoints([pos, target]);
      }
      line.visible = t < flash;
      const away = s.stage === "escort" && guide.distanceTo(pos) > 21;
      const goal = away ? guide : points[active],
        delta = goal.clone().sub(pos),
        angle = Math.atan2(delta.x, -delta.z) + yaw,
        turn = Math.atan2(Math.sin(angle), Math.cos(angle));
      $("obj").textContent =
        (away ? "Return to Marr" : sites[active].name) +
        "\n" +
        (away ? "Wait for your escort" : sites[active].task);
      $("way").textContent =
        (Math.abs(turn) < 0.16 ? "◇" : turn > 0 ? "›" : "‹") +
        " " +
        Math.round(delta.length()) +
        " m " +
        (Math.abs(delta.y) > 3
          ? (delta.y > 0 ? "↑" : "↓") + Math.round(Math.abs(delta.y))
          : "");
      $("way").style.left = 50 + T.MathUtils.clamp(turn * 44, -39, 39) + "%";
      $("vitals").textContent =
        Math.ceil(hp) + " HP  /  " + Math.round(-pos.y) + " m";
      $("side").textContent =
        t < cool ? "Current recovering" : "G • Ride current";
      $("enemy").textContent = fight
        ? "Cantor Nine  •  " + s.valves + " / 3"
        : "";
      $("message").textContent = fight
        ? turned
          ? "Circle behind • fire at the blue valve"
          : armed
            ? "Fire at the gold vane from the south"
            : cycle > 4
              ? "Regroup south of the pump"
              : cycle >= 1
                ? "Hold F • brace against suction"
                : "Watch the warning ring"
        : t < until
          ? notice
          : near >= 0 && near !== 1 && near !== 7 && near !== 10
            ? "E  •  " + sites[near].name
            : "M chart  /  J journal  /  Q dive  /  Space rise";
      if (input.take("KeyE") && near >= 0 && phase === "play") interact(near);
    }
    sea.update(t, camera.position, has(10), sea.warning.visible);
    renderer.render(scene, camera);
  }
  return {
    start,
    key,
    frame,
    look,
    pause,
    cinemaEnd,
    dispose() {
      releaseScene(scene);
    },
  };
}
