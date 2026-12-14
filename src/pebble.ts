import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import type { beast } from "./beasts";

export function pebbleFriend(
  pet: ReturnType<typeof beast>,
  world: R.World,
  scene: T.Scene,
) {
  const p = pet.root.position,
    up = new T.Vector3(0, 1, 0);
  const to = new T.Vector3(),
    delta = new T.Vector3(),
    look = new T.Vector3();
  const ray = new R.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 });
  const ripple = new T.Mesh(
    new T.RingGeometry(0.92, 1, 48),
    new T.MeshBasicMaterial({
      color: 0x88ffdc,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  );
  ripple.rotation.x = -Math.PI / 2;
  ripple.visible = false;
  scene.add(ripple);
  const shadow = new T.Mesh(
    new T.CircleGeometry(0.51, 24),
    new T.MeshBasicMaterial({
      color: 0x0e1c15,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.y = 1.4;
  shadow.position.y = 0.018;
  pet.root.add(shadow);
  let recallUntil = 0,
    guardUntil = 0,
    readyAt = 0;
  function reset(pos: T.Vector3) {
    p.copy(pos).add(new T.Vector3(-1.24, 0, -1.65));
    pet.root.rotation.y = 1.9;
    recallUntil = guardUntil = readyAt = 0;
    ripple.visible = false;
    pet.root.visible = true;
  }
  return {
    reset,
    brace(t: number, restored: boolean) {
      if (t < readyAt) return false;
      guardUntil = t + 2.6;
      readyAt = t + (restored ? 6 : 10);
      return true;
    },
    absorb(t: number) {
      if (t >= guardUntil) return false;
      guardUntil = 0;
      return true;
    },
    call(t: number) {
      recallUntil = t + 3;
    },
    update(
      t: number,
      dt: number,
      pos: T.Vector3,
      yaw: number,
      waypoint: T.Vector3 | null,
      bonded: boolean,
    ) {
      const guarding = t < guardUntil;
      const called = t < recallUntil;
      if (waypoint) to.copy(waypoint);
      else
        to.set(
          guarding ? -0.45 : -1.2,
          0,
          guarding ? -1.6 : called ? -0.92 : -1.56,
        )
          .applyAxisAngle(up, yaw)
          .add(pos);
      delta.subVectors(to, p).y = 0;
      const d = delta.length();
      const moving = d > 0.24;
      if (moving) {
        const travel = Math.min(
          d,
          dt * Math.min(waypoint ? 6.8 : 11, 2.5 + d * 2),
        );
        p.addScaledVector(delta, travel / d);
      }
      ray.origin.x = p.x;
      ray.origin.z = p.z;
      ray.origin.y = 32;
      const ground = world.castRay(ray, 40, true, R.QueryFilterFlags.ONLY_FIXED);
      p.y = ground ? ray.origin.y - ground.timeOfImpact : pos.y;
      look.subVectors(pos, p);
      if (moving) look.copy(delta);
      const turn = Math.atan2(look.x, look.z) - pet.root.rotation.y;
      pet.root.rotation.y +=
        Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-9 * dt));
      pet.animate(t, moving, guarding);
      ripple.visible = guarding || called;
      ripple.position.copy(p).y += 0.038;
      ripple.scale.setScalar(
        guarding ? 1.35 + 0.1 * Math.sin(9 * t) : 0.5 + ((t * 1.8) % 1),
      );
      ripple.material.opacity = guarding ? 0.8 : 0.65 * (1 - ((t * 1.8) % 1));
      if (!bonded) return called ? "Pebbleback  •  Curious" : "";
      return guarding
        ? "Mica  •  Braced"
        : t < readyAt
          ? "Mica  •  " + Math.ceil(readyAt - t) + "s"
          : "Mica  •  F  Brace";
    },
  };
}
