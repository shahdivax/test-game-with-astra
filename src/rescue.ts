import * as T from "three";
import { rig } from "./rig";
import data from "./rescue.json";
import type { Save } from "./save";
import { center } from "./valley";

const point = ([x, z]: number[]) => new T.Vector3(center(z) + x, 0, z);
export function rescue(scene: T.Scene) {
  const trail: T.Vector3[] = [];
  const crew = data.map((q, i) => {
    const person = rig(i === 0 ? "medic" : "tracker");
    const base = point(q.start),
      target = point(q.goal);
    const beacon = new T.Group(),
      item = new T.Group();
    const light = new T.MeshBasicMaterial({ color: i ? 0xffba58 : 0x7dffce });
    const ring = new T.Mesh(new T.TorusGeometry(0.16, 0.014, 6, 32), light);
    beacon.add(ring);
    const spark = new T.Mesh(new T.OctahedronGeometry(0.072), light);
    beacon.add(spark);
    const core = new T.Mesh(new T.IcosahedronGeometry(0.18, 2), light);
    item.add(core);
    for (const s of [-1, 1]) {
      const cuff = new T.Mesh(
        new T.CylinderGeometry(0.24, 0.2, 0.21, 12),
        new T.MeshStandardMaterial({ color: 0x805939, metalness: 0.42 }),
      );
      cuff.position.y = s * 0.17;
      item.add(cuff);
    }
    item.position.copy(target);
    item.position.y = 0.4;
    person.root.position.copy(base);
    person.root.rotation.y = Math.PI;
    person.root.traverse((o) => {
      if (o instanceof T.Mesh) o.castShadow = true;
    });
    scene.add(person.root, beacon, item);
    return { q, base, target, person, beacon, item };
  });
  function status(save: Save, i: number) {
    return save.jobs?.[i] ?? 0;
  }
  function description(save: Save, i: number) {
    const q = data[i];
    return [`Meet ${q.name}`, q.task, `Return to ${q.name}`, q.reward][
      status(save, i)
    ];
  }
  return {
    reset() {
      trail.length = 0;
    },
    journal(save: Save) {
      return data
        .map((q, i) => q.title + "  /  " + description(save, i))
        .join("\n");
    },
    update(save: Save, pos: T.Vector3, t: number, dt: number, cam: T.Camera) {
      if (!trail.length || trail[0].distanceTo(pos) > 0.35)
        trail.unshift(pos.clone());
      if (trail.length > 14) trail.pop();
      let near = -1,
        guide = "",
        best = Infinity;
      crew.forEach(({ q, base, target, person, beacon, item }, i) => {
        const state = status(save, i),
          following = state === 3;
        item.visible = state === 1;
        item.rotation.y = t * 1.8;
        const p = person.root.position;
        const dest = following
          ? (trail.length<4 ? pos.clone().add(new T.Vector3(i?1.5:-1.5,0,1.4)) : trail[Math.min(7 + 5 * i, trail.length - 1)])
          : base;
        const distance = p.distanceTo(dest);
        const speed = following ? Math.min(9, distance * 6) : 0;
        if (distance > 14 || !following) p.copy(dest);
        else if (distance > 0.05)
          p.lerp(dest, Math.min(1, (speed * dt) / distance));
        const face = following && speed > 1 ? dest : pos;
        person.root.rotation.y = Math.atan2(p.x - face.x, p.z - face.z);
        person.animate(t + i * 0.37, speed, false, 0);
        beacon.visible = !following;
        if (following) return;
        const goal = state === 1 ? target : base;
        beacon.position.copy(goal);
        beacon.position.y = (state === 1 ? 1 : 2.2) + 0.08 * Math.sin(t * 3);
        beacon.quaternion.copy(cam.quaternion);
        const d = pos.distanceTo(goal);
        if (d < 3) near = i;
        const rank = d + (state === 0 ? 45 : 0);
        if ((state > 0 || d < 28) && rank < best) {
          best = rank;
          const v = goal
            .clone()
            .sub(pos)
            .applyQuaternion(cam.quaternion.clone().invert());
          guide =
            (v.z > 0 ? "Behind  " : v.x < 0 ? "‹  " : "›  ") +
            description(save, i) +
            "  ·  " +
            Math.round(d) +
            " m";
        }
      });
      return { near, guide, prompt: near < 0 ? "" : description(save, near) };
    },
    talk(save: Save, i: number) {
      const q = data[i],
        state = status(save, i);
      return {
        title: q.title,
        text: q.name + "  /  " + [q.ask, q.pickup, q.thanks][state],
        action: ["I’ll help", "Take it", "Join me"][state],
        accept() {
          save.jobs ??= [0, 0];
          save.jobs[i] = state + 1;
        },
      };
    },
  };
}
