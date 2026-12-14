import R from "@dimforge/rapier3d-compat";
import { eruption } from "./impact";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import plate from "./plate.png?inline";
import orbit from "./orbit.png?inline";
export function surface(url: string) {
  const m = new T.TextureLoader().load(url);
  m.colorSpace = T.SRGBColorSpace;
  m.wrapS = m.wrapT = T.RepeatWrapping;
  m.anisotropy = 4;
  return m;
}
const V = T.Vector3;
export function latchkey(scene: T.Scene) {
  const background = surface(orbit),
    skin = surface(plate);
  const root = new T.Group();
  scene.add(root);
  const metal = (color: number, metalness = 0.52, roughness = 0.55) =>
    new T.MeshStandardMaterial({
      color,
      metalness,
      roughness,
      map: skin,
      bumpMap: skin,
      bumpScale: 0.03,
      side: T.DoubleSide,
    });
  const porcelain = metal(0xd9ddd9, 0.31),
    steel = metal(0x34434c),
    engine = metal(0x19212a, 0.66),
    orange = metal(0xff571a, 0.28),
    foil = metal(0xd4a467, 0.48),
    window = new T.MeshStandardMaterial({
      color: 0x10232c,
      metalness: 0.45,
      roughness: 0.14,
      emissive: 0x042437,
      side: T.DoubleSide,
    });
  const blue = new T.MeshBasicMaterial({ color: 0x78faff }),
    white = new T.MeshBasicMaterial({ color: 0xfffbdf }),
    amber = new T.MeshBasicMaterial({ color: 0xff660f });
  const attached = new Map<T.Material, T.BufferGeometry[]>(),
    detached = new Map<T.Material, T.BufferGeometry[]>();
  let bins = attached;
  const wingBody = new T.Group(),
    wingParts = new T.Group(),
    pivot = new V(4.5, 0, 2);
  wingBody.position.copy(pivot);
  wingParts.position.copy(pivot).negate();
  wingBody.add(wingParts);
  root.add(wingBody);
  const simulation = new R.World({ x: 0, y: 0, z: 0 });
  const body = simulation.createRigidBody(R.RigidBodyDesc.dynamic());
  simulation.createCollider(
    R.ColliderDesc.cuboid(2.5, 0.5, 3).setMass(16),
    body,
  );
  let step = -1;
  function part(
    g: T.BufferGeometry,
    m: T.Material,
    x: number,
    y: number,
    z: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    const data = g.index ? g.toNonIndexed() : g;
    data.rotateX(rx);
    data.rotateY(ry);
    data.rotateZ(rz);
    data.translate(x, y, z);
    if (!bins.has(m)) bins.set(m, []);
    bins.get(m)!.push(data);
  }
  function box(
    m: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rz = 0,
    ry = 0,
    r = 0,
  ) {
    part(
      r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d),
      m,
      x,
      y,
      z,
      0,
      ry,
      rz,
    );
  }
  function tube(
    m: T.Material,
    x: number,
    y: number,
    z: number,
    r: number,
    d: number,
    r2 = r,
  ) {
    part(new T.CylinderGeometry(r, r2, d, 36), m, x, y, z, Math.PI / 2);
  }
  // Each station describes a distinct cross-section through the pressure shell.
  function hull(m: T.Material, stations: number[][], cx = 0) {
    const ps: number[] = [],
      uv: number[] = [];
    const points = stations.map(([z, w, h, y]) =>
      [
        [-0.56, 1],
        [0.56, 1],
        [1, 0.37],
        [1, -0.35],
        [0.65, -1],
        [-0.65, -1],
        [-1, -0.35],
        [-1, 0.37],
      ].map(([u, v]) => [cx + u * w, y + h * v, z]),
    );
    for (let i = 1; i < points.length; i++)
      for (let j = 0; j < 8; j++) {
        for (const [u, v] of [
          [0, 0],
          [1, 0],
          [1, 1],
          [1, 1],
          [0, 1],
          [0, 0],
        ]) {
          const p = points[i - 1 + u][(j + v) % 8];
          ps.push(...p);
          uv.push((j + v) * 0.22, p[2] * 0.174);
        }
      }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(ps, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    part(g, m, 0, 0, 0);
  }
  hull(steel, [
    [-9, 0.04, 0.07, -0.4],
    [-8.6, 0.68, 0.38, -0.4],
    [-5, 1.74, 0.96, -0.14],
    [-1, 2.05, 1.33, 0],
    [4, 1.8, 1, 0],
    [6.8, 1, 0.6, 0],
    [6.9, 0.01, 0.01, 0],
  ]);
  hull(porcelain, [
    [-9.1, 0.08, 0.09, -0.38],
    [-8.4, 0.8, 0.48, -0.36],
    [-6.4, 1.5, 0.83, -0.15],
    [-4, 1.86, 1.16, 0],
    [-2.6, 1.83, 1.21, 0],
  ]);
  hull(window, [
    [-7.6, 0.62, 0.14, 0.18],
    [-5.34, 1.28, 0.69, 0.56],
    [-3.93, 1.43, 0.7, 0.59],
  ]);
  hull(porcelain, [
    [-4.12, 1.46, 0.74, 0.6],
    [-2, 1.76, 0.75, 0.66],
    [1.9, 1.62, 0.61, 0.66],
    [4.42, 1.29, 0.52, 0.43],
  ]);
  for (const s of [-1, 1]) {
    box(steel, s * 0.56, 0.875, -6, 0.072, 0.1, 2.43, 0, -s * 0.15);
    box(steel, s * 1.45, -0.18, -5.5, 0.3, 0.52, 4.8, 0, -s * 0.16, 0.11);
    box(blue, s * 1.62, 0.02, -5.2, 0.05, 0.05, 1.27, 0, -s * 0.16);
    for (let j = 0; j < 5; j++) {
      const z = -2.07 + j * 1.36;
      box(
        j === 1 ? orange : porcelain,
        s * 1.8,
        0.01,
        z,
        0.94,
        1.98,
        1.26,
        0,
        0,
        0.16,
      );
      box(engine, s * 2.26, -0.07, z, 0.085, 1.17, 0.9);
      for (let k = -2; k <= 2; k++)
        box(steel, s * 2.318, k * 0.2, z, 0.09, 0.105, 0.78);
      box(amber, s * 2.34, 0.72, z, 0.05, 0.038, 0.51);
      box(steel, s * 0.91, 1.26, z, 0.62, 0.26, 1.24, 0, 0, 0.07);
    }
    if (s === 1) bins = detached;
    // Swept delta lifting bodies and dorsal fins, separated from the engine jackets.
    const blade = new T.Shape();
    blade.moveTo(1.1, -4.4);
    blade.lineTo(7.72, 3.73);
    blade.lineTo(7.5, 4.68);
    blade.lineTo(2, 3.4);
    blade.closePath();
    const wing = new T.ExtrudeGeometry(blade, {
      depth: 0.22,
      bevelThickness: 0.09,
      bevelSize: 0.09,
      bevelSegments: 2,
    });
    wing.rotateX(Math.PI / 2);
    wing.scale(s, 1, 1);
    part(wing, porcelain, 0, 0.12, 0);
    box(orange, 6.78 * s, 0.02, 3.26, 0.48, 0.31, 2.6, 0, 0, 0.07);
    box(engine, s * 7.48, 0.14, 3.93, 0.35, 0.5, 2.45, 0, 0, 0.12);
    box(s === 1 ? blue : amber, s * 7.48, 0.19, 5.16, 0.28, 0.19, 0.1);
    for (const [x, z, r] of [
      [3.58, 2, 1.13],
      [5.47, 3.12, 0.61],
    ]) {
      const X = s * x;
      tube(steel, X, 0, z, r, 4.57, r * 0.84);
      for (let j = 0; j < 4; j++)
        tube(
          j === 1 ? orange : porcelain,
          X,
          0,
          z - 1.82 + j * 0.96,
          r * (0.96 + j * 0.033),
          0.88,
          r * (0.92 + j * 0.033),
        );
      tube(engine, X, 0, z - 2.3, r * 0.83, 0.3);
      tube(engine, X, 0, z + 2.23, r * 0.92, 1.2, r);
      for (let j = 0; j < 7; j++)
        tube(
          j === 1 ? foil : steel,
          X,
          0,
          z + 1.84 + j * 0.145,
          r * (1.04 - j * 0.009),
          0.067,
        );
      for (let j = 0; j < 16; j++) {
        const a = (j * Math.PI) / 8;
        box(
          engine,
          X + Math.cos(a) * r * 0.88,
          Math.sin(a) * r * 0.88,
          z + 2.99,
          0.14,
          r * 0.29,
          0.78,
          a,
        );
      }
      tube(blue, X, 0, z + 3.31, r * 0.78, 0.05);
      tube(white, X, 0, z + 3.345, r * 0.63, 0.03);
    }
    box(steel, s * 3.64, 1.4, 3.41, 0.15, 2.9, 1.44, -s * 0.4, 0, 0.07);
    box(orange, s * 4.13, 2.56, 3.42, 0.17, 0.43, 1.47, -s * 0.4);
    for (let j = 0; j < 3; j++)
      tube(
        j === 1 ? foil : engine,
        s * (2.42 + j * 0.12),
        0.53,
        0.76,
        0.064,
        6.4,
      );
  }
  bins = attached;
  for (let j = 0; j < 15; j++)
    box(engine, 0, 1.42, 1.9 - j * 0.21, 1.02, 0.072, 0.12);
  for (const s of [-1, 1]) {
    tube(engine, s * 0.66, 0.02, 5.36, 0.6, 2.7);
    tube(blue, s * 0.66, 0.02, 6.75, 0.45, 0.12);
  }
  for (const map of [attached, detached])
    for (const [m, geos] of map) {
      const geo = mergeGeometries(geos);
      (map === attached ? root : wingParts).add(new T.Mesh(geo, m));
      geos.forEach((g) => g.dispose());
    }
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d")!,
    gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [radius, alpha] of [
    [0, 1],
    [0.16, 0.88],
    [0.42, 0.21],
    [1, 0],
  ])
    gradient.addColorStop(radius, "rgba(255,255,255," + alpha + ")");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  const glow = new T.CanvasTexture(c);
  const sprite = (
    parent: T.Object3D,
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
  ) => {
    const a = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        color,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    );
    a.position.set(x, y, z);
    a.scale.set(w, h, 1);
    parent.add(a);
    return a;
  };
  for (const s of [-1, 1]) {
    for (const [x, z, size] of [
      [3.58, 5.55, 4.8],
      [5.47, 6.7, 2.7],
      [0.66, 6.96, 1.9],
    ]) {
      sprite(
        s === 1 && x > 1 ? wingParts : root,
        0x31bcff,
        s * x,
        0,
        z,
        size,
        size,
      );
      sprite(
        s === 1 && x > 1 ? wingParts : root,
        0x85dbff,
        s * x,
        0,
        z + 0.12,
        size * 1.9,
        0.13,
      );
    }
  }
  const breach = eruption(root, true);
  breach.group.position.set(3.55, 0.76, 3.52);
  const flare = sprite(root, 0xff8334, 3.65, 1.15, 4.2, 1, 1);
  return {
    root,
    background,
    skin,
    dispose() {
      simulation.free();
      breach.dispose();
      background.dispose();
    },
    update(t: number) {
      const age = t - 13.75;
      if (age < 0) {
        step = -1;
        wingBody.position.copy(pivot);
        wingBody.quaternion.identity();
      } else {
        if (step < 0) {
          body.setTranslation(pivot, true);
          body.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
          body.setLinvel({ x: 0, y: 0, z: 0 }, true);
          body.setAngvel({ x: 0, y: 0, z: 0 }, true);
          body.applyImpulseAtPoint(
            { x: 63, y: -34, z: 21 },
            { x: 3.3, y: 0.8, z: 3.7 },
            true,
          );
          body.applyTorqueImpulse({ x: 19, y: 4, z: -28 }, true);
          step = 0;
        }
        while (step < Math.floor(age * 60)) {
          simulation.step();
          step++;
        }
        wingBody.position.copy(body.translation());
        wingBody.quaternion.copy(body.rotation());
      }
      breach.show(age);
      flare.visible = age >= 0;
      flare.scale.set(
        44 * Math.exp(-Math.max(age, 0) * 2.8),
        4 * Math.exp(-Math.max(age, 0) * 3),
        1,
      );
    },
  };
}
