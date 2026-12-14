import { latchkey } from "./latchkey";
import { rig } from "./rig";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export function film(): {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  frame: (t: number) => string;
  dispose: () => void;
} {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(47, 1, 0.025, 550);
  const group = (parent: THREE.Object3D) => {
    const g = new THREE.Group();
    parent.add(g);
    return g;
  };
  const space = group(scene),
    bay = group(scene),
    craft = latchkey(scene),
    ship = craft.root,
    canopy = group(scene);
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  let seed = 1721;
  const rnd = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const clamp = (u: number) => Math.max(0, Math.min(1, u));
  const ease = (u: number) => {
    u = clamp(u);
    return u * u * (3 - 2 * u);
  };
  const metal = (color: number, roughness = 0.62) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.36 });
  const glow = (color: number) => new THREE.MeshBasicMaterial({ color });
  const dark = metal(0x162b31),
    teal = metal(0x43646a),
    bone = metal(0xd3c2a1),
    copper = metal(0xbf8250),
    rust = metal(0xb44b30),
    amber = glow(0xffc671),
    ice = glow(0x96fff1),
    red = glow(0xff5634);
  const boxGeo = new THREE.BoxGeometry(),
    ballGeo = new THREE.SphereGeometry(1, 20, 13),
    cylGeo = new THREE.CylinderGeometry(1, 1, 1, 14);
  function mesh(
    p: THREE.Object3D,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    x = 0,
    y = 0,
    z = 0,
    sx = 1,
    sy = 1,
    sz = 1,
  ) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    p.add(m);
    return m;
  }
  function beam(
    p: THREE.Object3D,
    a: THREE.Vector3,
    b: THREE.Vector3,
    r: number,
    m: THREE.Material,
  ) {
    const d = b.clone().sub(a),
      mid = a.clone().lerp(b, 0.5),
      part = mesh(p, cylGeo, m, mid.x, mid.y, mid.z, r, d.length(), r);
    part.quaternion.setFromUnitVectors(v(0, 1, 0), d.normalize());
    return part;
  }
  function batch(g: THREE.Group) {
    const bins = new Map<THREE.Material, THREE.BufferGeometry[]>();
    for (const child of [...g.children])
      if (child instanceof THREE.Mesh && !Array.isArray(child.material)) {
        child.updateMatrix();
        const geom = child.geometry.index
          ? child.geometry.toNonIndexed()
          : child.geometry.clone();
        geom.applyMatrix4(child.matrix);
        const bin = bins.get(child.material) ?? [];
        bin.push(geom);
        bins.set(child.material, bin);
        g.remove(child);
      }
    for (const [mat, geoms] of bins) {
      const merged = mergeGeometries(geoms);
      if (merged) g.add(new THREE.Mesh(merged, mat));
      geoms.forEach((x) => x.dispose());
    }
  }
  const sun = new THREE.DirectionalLight(0xffddae, 3.4);
  sun.position.set(-15, 16, 10);
  scene.add(sun, new THREE.HemisphereLight(0xaccbfc, 0x31596c, 0.64));
  const rim = new THREE.DirectionalLight(0x67c8ec, 2.2);
  rim.position.set(8, -1, -8);
  scene.add(rim);
  sun.position.set(12, 6, -8);
  sun.intensity = 5.4;
  rim.position.set(-7, 3, 2);
  rim.intensity = 1.25;
  for (const mat of [dark, teal, bone, copper, rust]) {
    mat.map = craft.skin;
    mat.bumpMap = craft.skin;
    mat.bumpScale = 0.045;
  }
  const hull = group(bay);
  const orange = metal(0xff6121),
    steel = metal(0x96a4b3),
    chalk = metal(0xffeba3),
    blacksteel = metal(0x0b1219);
  for (const m of [orange, steel, blacksteel]) {
    m.map = craft.skin;
    m.bumpMap = craft.skin;
    m.bumpScale = 0.032;
  }
  const hot = glow(0xff4d1c),
    strip = glow(0xc6faff);
  const box = (
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    angle = 0,
  ) => {
    mesh(hull, boxGeo, mat, x, y, z, w, h, d).rotation.z = angle;
  };
  const cable = (points: THREE.Vector3[], r: number, m: THREE.Material) => {
    mesh(
      hull,
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(points),
        16,
        r,
        6,
        false,
      ),
      m,
    );
  };
  for (let j = 0; j < 11; j++) {
    const z = 3 - 2.5 * j;
    box(dark, 0, -1.58, z, 7.6, 0.22, 2.51);
    box(blacksteel, 0, 2.95, z, 7.6, 0.22, 2.51);
    box(teal, 0, 2.77, z, 1.25, 0.18, 2.42);
    box(steel, 0, 2.64, z, 3.95, 0.14, 0.28);
    for (let n = 0; n < 9; n++) {
      box(blacksteel, 0, 2.668, z - 1 + n * 0.23, 0.83, 0.048, 0.083);
      box(blacksteel, 0, -1.445, z - 1 + n * 0.23, 0.47, 0.062, 0.105);
    }
    for (const s of [-1, 1]) {
      box(teal, 3.73 * s, 0.5, z, 0.2, 4.7, 2.51);
      box(steel, 3.17 * s, 2.15, z, 1.85, 0.19, 2.45, -s * 0.81);
      box(blacksteel, 2.92 * s, 1.98, z, 1.62, 0.16, 0.44, -s * 0.84);
      box(steel, 2.88 * s, 1.92, z, 1.51, 0.09, 0.24, -s * 0.84);
      box(dark, s * 2, 2.61, z, 0.71, 0.34, 2.46);
      box(ice, s * 1.83, 2.415, z, 0.114, 0.048, 1.99);
      box(strip, s * 1.94, 2.415, z, 0.034, 0.048, 1.99);
      for (let k = 0; k < 3; k++)
        beam(
          hull,
          v(s * (0.81 + 0.21 * k), 2.59, z - 1.25),
          v(s * (0.81 + 0.21 * k), 2.59, z + 1.25),
          0.076,
          k === 0 ? copper : steel,
        );
      box(blacksteel, s * 2.38, 0.01, z, 0.36, 3.15, 0.42);
      box(steel, s * 2.19, 0.03, z, 0.075, 3.07, 0.27);
      box(orange, s * 2.13, 0.16, z, 0.055, 1.66, 0.28);
      box(blacksteel, s * 2.08, 1.11, z, 0.12, 0.66, 0.42);
      box(hot, s * 2, 1.11, z, 0.07, 0.39, 0.12);
      box(hot, s * 2.08, 1.11, z + 0.225, 0.15, 0.39, 0.042);
      box(blacksteel, s * 2.17, 1.98, z, 0.38, 1.64, 0.42, -s * 0.67);
      box(steel, s * 2.03, 1.87, z, 0.12, 1.56, 0.46, -s * 0.67);
      box(steel, s * 0.88, -1.465, z, 1.21, 0.08, 2.44);
      box(teal, s * 0.88, -1.418, z, 0.94, 0.028, 1.95);
      box(chalk, s * 1.56, -1.42, z, 0.055, 0.03, 2.42);
      box(orange, s * 1.72, -1.42, z, 0.18, 0.03, 2.42);
      for (let k = 0; k < 10; k++) {
        mesh(
          hull,
          boxGeo,
          blacksteel,
          s * 1.72,
          -1.399,
          z - 1.1 + k * 0.24,
          0.224,
          0.019,
          0.113,
        ).rotation.y = s * 0.55;
        box(
          blacksteel,
          s * 0.38,
          -1.397,
          z - 1.1 + k * 0.24,
          0.11,
          0.01,
          0.053,
        );
      }
      if ((j + (s === 1 ? 1 : 0)) % 3 === 0) {
        for (let k = 0; k < 3; k++) {
          const p = z - 0.46 - 0.62 * k;
          beam(
            hull,
            v(s * 2.91, -1.26, p),
            v(s * 2.91, 1.32, p),
            0.28,
            k === 1 ? orange : bone,
          );
          for (const h of [-1, -0.86, 0.57, 0.74, 1.23])
            beam(
              hull,
              v(s * 2.91, h, p),
              v(s * 2.91, h + 0.08, p),
              0.304,
              blacksteel,
            );
          cable(
            [
              v(s * 2.91, 1.32, p),
              v(s * 2.89, 1.63, p),
              v(s * 2.39, 1.73, p - 0.12),
              v(s * 2.23, 2.43, p - 0.24),
            ],
            0.045,
            copper,
          );
        }
        for (const h of [-0.67, 0.2])
          box(steel, s * 2.48, h, z - 1.25, 0.09, 0.093, 2.48);
      } else {
        for (let k = 0; k < 2; k++) {
          const y = -0.78 + k * 1.22;
          box(k === 0 ? rust : bone, s * 2.98, y, z - 1.25, 1.14, 1.17, 1.98);
          box(dark, s * 2.39, y, z - 1.25, 0.043, 0.86, 1.69);
          box(k ? teal : orange, s * 2.344, y, z - 1.25, 0.055, 0.68, 1.55);
          box(chalk, s * 2.307, y + 0.15, z - 1.1, 0.017, 0.107, 0.49);
        }
        for (let k = 0; k < 6; k++) {
          const p = z - 0.29 - k * 0.38;
          beam(
            hull,
            v(s * 2.31, -1.41, p),
            v(s * 2.31, 1.15, p),
            0.022,
            blacksteel,
          );
        }
        for (let k = 0; k < 7; k++) {
          const h = -1.31 + k * 0.396;
          beam(
            hull,
            v(s * 2.29, h, z - 0.19),
            v(s * 2.29, h, z - 2.31),
            0.022,
            k === 3 ? orange : blacksteel,
          );
        }
        for (const a of [-1, 1])
          beam(
            hull,
            v(s * 2.263, -1.32, z - 1.25 + a),
            v(s * 2.263, 1.03, z - 1.25 - a),
            0.036,
            copper,
          );
      }
    }
  }
  const bulkhead = new THREE.Shape();
  bulkhead.moveTo(-3.81, -1.98);
  bulkhead.lineTo(3.81, -1.98);
  bulkhead.lineTo(3.81, 2.63);
  bulkhead.lineTo(-3.81, 2.63);
  bulkhead.closePath();
  const hole = new THREE.Path();
  hole.absarc(0, 0, 1.48, 0, Math.PI * 2, true);
  bulkhead.holes.push(hole);
  mesh(hull, new THREE.ShapeGeometry(bulkhead, 48), steel, 0, 0.35, -21.93);
  for (let i = 0; i < 6; i++)
    mesh(
      hull,
      new THREE.TorusGeometry(1.48 + i * 0.09, 0.077, 8, 64),
      [steel, blacksteel, orange, blacksteel, teal, copper][i],
      0,
      0.35,
      -21.81,
    );
  for (let i = 0; i < 36; i++) {
    const a = (i * Math.PI) / 18;
    box(
      i % 3 === 0 ? hot : dark,
      Math.cos(a) * 1.72,
      0.35 + Math.sin(a) * 1.72,
      -21.68,
      0.24,
      0.085,
      0.12,
      a,
    );
  }
  for (const s of [-1, 1]) {
    cable(
      [
        v(s * 1.42, 2.53, -8),
        v(s * 1.37, 1.39, -9),
        v(s * 1.73, 1.25, -10),
        v(s * 1.48, 2.5, -12),
      ],
      0.032,
      blacksteel,
    );
    cable(
      [
        v(s * 1.42, 2.53, -16),
        v(s * 1.48, 1.21, -17.8),
        v(s * 1.64, 1.31, -19),
        v(s * 1.42, 2.5, -20),
      ],
      0.04,
      copper,
    );
  }
  batch(hull);
  const debris = Array.from({ length: 38 }, (_, i) => {
    const m = mesh(
      bay,
      boxGeo,
      i % 4 === 0 ? orange : i % 3 === 0 ? bone : steel,
      0,
      0,
      0,
      0.044 + rnd() * 0.114,
      0.008 + rnd() * 0.028,
      0.06 + rnd() * 0.142,
    );
    return {
      m,
      x: (rnd() - 0.5) * 3.2,
      y: rnd() * 2.7 - 1.02,
      offset: rnd(),
      speed: 0.104 + rnd() * 0.089,
    };
  });
  const pool = new THREE.PointLight(0x55cdff, 32, 9);
  const alarm = new THREE.PointLight(0xff3111, 18, 8);
  const backlight = new THREE.PointLight(0x8cdfff, 48, 11);
  backlight.position.set(0.6, 1, -20);
  bay.add(pool, alarm, backlight);
  const engineer = rig(),
    person = engineer.root;
  bay.add(person);
  person.position.set(-1.05, -1.4, -7.4);
  person.rotation.y = 0.28;
  const washer = mesh(
    bay,
    new THREE.TorusGeometry(0.135, 0.032, 12, 48),
    copper,
  );
  const sparkGeo = new THREE.BufferGeometry(),
    sparkPos = new Float32Array(360),
    vel = Array.from({ length: 120 }, () =>
      v((rnd() - 0.5) * 5, (rnd() - 0.5) * 3, rnd() * 5),
    );
  sparkGeo.setAttribute("position", new THREE.BufferAttribute(sparkPos, 3));
  const sparks = new THREE.Points(
    sparkGeo,
    new THREE.PointsMaterial({ color: 0xffb764, size: 0.067 }),
  );
  sparks.frustumCulled = false;
  bay.add(sparks);
  const flash = new THREE.PointLight(0xff5427, 0, 24);
  flash.position.set(-2, 1, -12);
  bay.add(flash);
  // Cockpit struts frame the oncoming atmosphere and hand-cut fern silhouettes.
  const cockpit = group(canopy);
  for (const s of [-1, 1])
    beam(cockpit, v(s * 1.9, -1.2, -1.7), v(s * 0.85, 1.4, -1.95), 0.085, dark);
  mesh(cockpit, boxGeo, teal, 0, -1.04, -1.56, 4, 0.5, 0.5);
  for (let i = 0; i < 18; i++)
    mesh(
      cockpit,
      boxGeo,
      i % 4 ? amber : ice,
      (i - 9) * 0.14,
      -0.76,
      -1.54,
      0.08,
      0.035,
      0.14,
    );
  batch(cockpit);
  const leaves: number[] = [],
    leafColors: number[] = [];
  function triangle(
    a: THREE.Vector3,
    b: THREE.Vector3,
    c: THREE.Vector3,
    col: THREE.Color,
  ) {
    leaves.push(...a.toArray(), ...b.toArray(), ...c.toArray());
    leafColors.push(
      col.r * 0.7,
      col.g * 0.7,
      col.b * 0.7,
      col.r,
      col.g,
      col.b,
      col.r * 0.8,
      col.g * 0.8,
      col.b * 0.8,
    );
  }
  for (let i = 0; i < 390; i++) {
    const root = v((rnd() - 0.5) * 62, -3 - rnd() * 6, -rnd() * 79 - 3),
      h = 2 + rnd() * 11,
      dx = (rnd() - 0.5) * h * 1.2,
      dz = (rnd() - 0.5) * h;
    const c = new THREE.Color().setHSL(
      0.36 + rnd() * 0.12,
      0.32 + rnd() * 0.3,
      0.17 + rnd() * 0.36,
    );
    const point = (u: number) =>
      root.clone().add(v(dx * u * u, h * (u - 0.37 * u * u), dz * u * u));
    for (let j = 1; j <= 10; j++) {
      const u = j / 11,
        a = point(u),
        b = point(u + 0.085),
        w = h * 0.25 * Math.sin(u * Math.PI);
      for (const s of [-1, 1])
        triangle(a, b, a.clone().add(v(w * s, h * 0.11, -w * 0.32)), c);
    }
  }
  const fernGeo = new THREE.BufferGeometry();
  fernGeo.setAttribute("position", new THREE.Float32BufferAttribute(leaves, 3));
  fernGeo.setAttribute(
    "color",
    new THREE.Float32BufferAttribute(leafColors, 3),
  );
  mesh(
    canopy,
    fernGeo,
    new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }),
  );
  const branch = beam(canopy, v(-5, -2, -61), v(3.4, 2.4, -65), 0.24, dark);
  const black = new THREE.Color(0),
    night = new THREE.Color(0x09151f),
    dawn = new THREE.Color(0xf8c48a),
    mist = new THREE.FogExp2(0xc2b990, 0.042);
  const interiorFog = new THREE.FogExp2(0x262e39, 0.032);
  function frame(t: number) {
    t = Math.max(0, Math.min(32, t));
    const exterior = t < 15.4,
      interior = t >= 15.4 && t < 26.5,
      fall = t >= 26.5 && t < 31.55;
    space.visible = false;
    bay.visible = interior;
    canopy.visible = fall;
    ship.visible = exterior;
    scene.background = fall ? dawn : t >= 31.55 ? black : craft.background;
    scene.fog = fall ? mist : interior ? interiorFog : null;
    sun.intensity = interior ? 0.33 : 5.4;
    rim.intensity = interior ? 0.58 : 1.25;
    camera.up.set(0, 1, 0);
    camera.fov = 47;
    let subtitle = "";
    if (exterior) {
      const u = t / 15.4,
        hit = Math.max(0, t - 13.75);
      craft.update(t);
      ship.position.set(-1.7 + u * 2, -0.18 + u * 0.79 - hit * hit * 0.55, 0);
      ship.rotation.set(
        0.03 + 0.08 * u - hit * 0.22,
        -1.27 + 0.78 * u,
        0.14 - 0.22 * u - hit * 0.39,
      );
      camera.position.set(-8 + u * 14, 7.8 - u * 4.2, 23.5 - u * 6.4);
      camera.lookAt(
        0.65 + Math.sin(hit * 32) * 0.17,
        0.45 + Math.sin(hit * 18) * 0.12,
        0,
      );
      subtitle =
        t < 2.2
          ? "[Two taps on the pressure line]"
          : t < 4.35
            ? "[Anik answers with one]"
            : t > 13.75
              ? "Nix  /  Hull breach!"
              : "";
    } else if (interior) {
      const tau = t - 15.4,
        track = ease(tau / 5.7),
        free = clamp((tau - 4.5) / 6.6),
        gravity = ease((tau - 9.2) / 1.8);
      flash.intensity = 175 * Math.exp(-tau * 3) + 45 * (1 + Math.sin(tau * 9));
      pool.position.set(-1.3, 1.87, -4 - track * 3.75 - free * 6.4);
      alarm.position.set(1.58, 1.18, -4.8 - track * 3.75 - free * 6.4);
      const strobe = Math.pow(0.5 + 0.5 * Math.cos(tau * 7), 3);
      alarm.intensity = 7 + strobe * 43;
      hot.color.setRGB(0.42 + strobe * 1.4, 0.014 + 0.04 * strobe, 0.004);
      for (const { m, x, y, offset, speed } of debris) {
        const a = (tau * speed + offset) % 1;
        m.position.set(
          x * (1 - a * a),
          y * (1 - a) + 0.38 * a + 0.19 * Math.sin(tau * 2 + x),
          -1 - 23 * (0.39 * a + 0.61 * a * a),
        );
        m.rotation.set(tau * speed * 19 + x, a * 19 + y, tau * 1.5);
        m.visible = tau < 9.2 || a > 0.49;
      }
      const shake = Math.exp(-tau * 2) * 0.14;
      washer.position.set(
        0.62 * Math.cos(free * 3),
        0.75 + 0.39 * Math.sin(free * 3) - gravity * 2.5,
        -9 - free * 6.3,
      );
      washer.rotation.set(t * 1.8, t * 2.1, 0.7);
      camera.position.set(
        0.36 + shake * Math.sin(t * 81),
        0.48 + track * 0.38,
        1.1 - track * 8.5 - free * 6.4,
      );
      camera.up.set(0.18 * Math.sin(tau * 0.73), 1, 0);
      camera.lookAt(
        THREE.MathUtils.lerp(
          -0.92,
          washer.position.x,
          ease((tau - 3.34) / 1.63),
        ),
        THREE.MathUtils.lerp(
          0.04,
          washer.position.y,
          ease((tau - 3.34) / 1.63),
        ),
        -10 - free * 6.2,
      );
      engineer.animate(t, 0, tau > 2 && tau < 9.2, 0);
      person.rotation.z = -0.18 * track;
      person.position.y = -1.4 + 0.28 * track;
      for (let i = 0; i < vel.length; i++) {
        const age = (tau + i * 0.021) % 2.5;
        sparkPos[i * 3] = -1.6 + vel[i].x * age;
        sparkPos[i * 3 + 1] = 0.8 + vel[i].y * age;
        sparkPos[i * 3 + 2] = -10 - vel[i].z * age;
      }
      sparkGeo.attributes.position.needsUpdate = true;
      subtitle =
        tau < 3
          ? "[Cargo bay pressure lost]"
          : tau > 9.2
            ? "[Gravity returns]"
            : "";
    } else if (fall) {
      const u = (t - 26.5) / 5.05,
        z = -62 * Math.pow(u, 1.45);
      camera.position.set(
        Math.sin(u * 8) * 0.55,
        8 * (1 - u) * (1 - u) + 0.4,
        z,
      );
      camera.up.set(0.22 * Math.sin(u * 8), 1, 0);
      camera.lookAt(0, camera.position.y - 1.4 * (1 - u), z - 9);
      camera.fov = 57 + u * 8;
      cockpit.position.copy(camera.position);
      cockpit.quaternion.copy(camera.quaternion);
      branch.rotation.z = -ease((u - 0.97) / 0.03) * 0.5;
    }
    camera.updateProjectionMatrix();
    return subtitle;
  }
  frame(0);
  return { scene, camera, frame, dispose: craft.dispose };
}
