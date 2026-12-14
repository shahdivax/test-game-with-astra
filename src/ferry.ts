import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import cliff from "./cliff.png?inline";
const V = T.Vector3;
export function ferry(
  scene: T.Scene,
  height: (x: number, z: number) => number,
  world: R.World,
): void {
  const map = new T.TextureLoader().load(cliff);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  const wood = new T.MeshStandardMaterial({
    map,
    vertexColors: true,
    roughness: 0.88,
    side: T.DoubleSide,
  });
  const silk = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.82,
  });
  const lamp = new T.MeshBasicMaterial({ vertexColors: true });
  const bins = new Map<T.Material, T.BufferGeometry[]>();
  const bark = 0xdc9462,
    gold = 0xffbc65,
    blue = 0x68ffe0;
  function add(shape: T.BufferGeometry, col: number, mat: T.Material = wood) {
    const g = shape.index ? shape.toNonIndexed() : shape;
    const c = new T.Color(col),
      a = new Float32Array(3 * g.attributes.position.count);
    for (let j = 0; j < a.length; j += 3) c.toArray(a, j);
    g.setAttribute("color", new T.BufferAttribute(a, 3));
    if (!bins.has(mat)) bins.set(mat, []);
    bins.get(mat)!.push(g);
  }
  function flush() {
    for (const [mat, parts] of bins) {
      const m = new T.Mesh(mergeGeometries(parts), mat);
      m.receiveShadow = true;
      scene.add(m);
      parts.forEach((g) => g.dispose());
    }
    bins.clear();
  }
  function beam(a: T.Vector3, b: T.Vector3, r = 0.1, col = bark) {
    const axis = b.clone().sub(a),
      m = a.clone().lerp(b, 0.5);
    add(
      new T.CylinderGeometry(r * 0.83, r, axis.length(), 7)
        .applyQuaternion(
          new T.Quaternion().setFromUnitVectors(
            new V(0, 1, 0),
            axis.normalize(),
          ),
        )
        .translate(m.x, m.y, m.z),
      col,
    );
  }
  function pearl(p: T.Vector3, r = 0.25, col = gold) {
    add(
      new T.SphereGeometry(r, 8, 5)
        .scale(0.72, 1.6, 0.72)
        .translate(p.x, p.y, p.z),
      col,
      lamp,
    );
  }
  function cord(a: T.Vector3, b: T.Vector3, sag: number) {
    const f = (t: number) =>
      a
        .clone()
        .lerp(b, t)
        .add(new V(0, -4 * sag * t * (1 - t), 0));
    let prev = a;
    for (let j = 1; j <= 16; j++) {
      const p = f(j / 16);
      beam(prev, p, 0.046);
      if (j % 2 === 1) {
        const end = p.clone().add(new V(0, -0.35 - 0.35 * Math.sin(j * 2), 0));
        beam(p, end, 0.024);
        pearl(end, 0.14, j % 4 === 1 ? blue : gold);
      }
      prev = p;
    }
  }
  function lodge(x: number, z: number, r: number, lift: number, dye: number) {
    const y = height(x, z) + lift;
    const at = (a: number, d: number, h: number) =>
      new V(x + d * Math.sin(a), y + h, z + d * Math.cos(a));
    const deck = at(0, 0, 0);
    add(new T.CylinderGeometry(r, r * 0.78, 0.44, 16).translate(x, y, z), bark);
    world.createCollider(
      R.ColliderDesc.cylinder(0.22, r).setTranslation(x, y, z),
    );
    for (let k = 0; k < 12; k++) {
      const a = (k * Math.PI) / 6;
      const base = at(a, r * 0.72, 0);
      base.y = height(base.x, base.z) - 0.5;
      const tip = at(a, r * 1.17, r * 0.96);
      beam(base, tip, 0.14);
      if (k % 3 === 0)
        world.createCollider(
          R.ColliderDesc.cylinder((y - base.y) / 2, 0.13).setTranslation(
            base.x,
            (y + base.y) / 2,
            base.z,
          ),
        );
      beam(tip, at(a, r * 0.46, r * 1.52), 0.091);
      const edge = at(a, r, 0.12);
      if (k % 2 === 0) pearl(at(a, r * 1.13, r * 0.87), 0.22);
      if (k !== 0 && k !== 11) beam(edge, at(a + Math.PI / 6, r, 0.12), 0.12);
    }
    add(
      new T.CylinderGeometry(
        r * 0.56,
        r * 0.76,
        r * 0.77,
        12,
        1,
        true,
      ).translate(x, y + 0.4 * r, z),
      0xc67746,
    );
    for (let k = 0; k < 12; k++) {
      const a = (k * Math.PI) / 6;
      const window = at(a, r * 0.67, r * 0.41);
      add(
        new T.BoxGeometry(r * 0.205, r * 0.33, 0.04)
          .rotateY(a)
          .translate(window.x, window.y, window.z),
        k % 3 ? gold : blue,
        lamp,
      );
    }
    for (let j = 0; j < 3; j++) {
      const lower = r * (1.26 - j * 0.31),
        h = y + r * (1 + j * 0.31);
      add(
        new T.CylinderGeometry(
          lower * 0.34,
          lower,
          0.49 * r,
          12,
          3,
          true,
        ).translate(x, h, z),
        j === 1 ? 0xcf6334 : dye,
        silk,
      );
      add(
        new T.TorusGeometry(lower, 0.058, 4, 24)
          .rotateX(Math.PI / 2)
          .translate(x, h - 0.24 * r, z),
        gold,
        silk,
      );
    }
    beam(deck, at(0, 0, r * 2.43), 0.17);
    const top = at(0, 0, r * 2.46);
    pearl(top, 0.39);
    return top;
  }
  const huts = [
    lodge(-187, -46, 4.6, 3, 0x22796e),
    lodge(-181, -58, 4, 6, 0x307f8a),
    lodge(-166, -55, 5.4, 4, 0x9a4462),
    lodge(-166, -34, 3.2, 2.7, 0x226e71),
    lodge(-183, -28, 4.7, 4.3, 0x376c80),
  ];
  huts.forEach((p, i) => cord(p, huts[(i + 1) % huts.length], 3.3));
  flush();
  const towers = [
    lodge(145, -147, 3.5, 3.1, 0x943d58),
    lodge(166, -148, 4.4, 3, 0x226f80),
    lodge(164, -127, 3.8, 4, 0x297682),
  ];
  cord(towers[0], towers[1], 4);
  cord(towers[1], towers[2], 2);
  flush();
  for (let i = 0; i < 60; i++) {
    const z = -103 + i * 0.49;
    add(
      new T.BoxGeometry(3.68 + 0.12 * Math.sin(i), 0.19, 0.462).translate(
        149,
        0.49,
        z,
      ),
      i % 3 ? bark : 0xb47c4f,
    );
    if (i % 9 === 0)
      for (const s of [-1, 1]) {
        const x = 149 + 1.73 * s;
        beam(new V(x, -1, z), new V(x, 1.62, z), 0.115);
        pearl(new V(x, 1.7, z), 0.12);
      }
  }
  world.createCollider(
    R.ColliderDesc.cuboid(1.84, 0.096, 14.72).setTranslation(149, 0.49, -88.55),
  );
  for (const [x, z, size, c] of [
    [145, -80, 1, 0xa2364d],
    [153, -86, 0.8, 0xe08b40],
    [137, -68, 1.25, 0x176e77],
  ]) {
    const foot = new V(x, 0.17, z),
      tip = new V(x, 0.17 + size * 8, z);
    add(
      new T.SphereGeometry(1, 20, 10)
        .scale(size, 0.6 * size, 4.3 * size)
        .translate(x, 0, z),
      bark,
    );
    beam(foot, tip, 0.096);
    for (const s of [-1, 1]) {
      const sail = new T.PlaneGeometry(1, 1, 8, 12),
        p = sail.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const u = p.getX(i) + 0.5,
          v = p.getY(i) + 0.5;
        const breadth = (0.37 + 0.76 * Math.sin(Math.PI * v)) * (1 - 0.3 * v);
        p.setXYZ(
          i,
          x + s * (0.11 + u * breadth * 2.45 * size),
          1 + (v * 6.8 + 0.6 * u) * size,
          z + size * Math.sin(u * Math.PI) * 0.72 + u * size,
        );
      }
      sail.computeVertexNormals();
      add(sail, s === 1 ? c : 0xf0bc76, silk);
      beam(tip, new V(x, 0.34, z + s * 4 * size), 0.034);
    }
    pearl(tip, 0.22, blue);
  }
  flush();
}
