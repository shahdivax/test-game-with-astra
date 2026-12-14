import * as T from "three";
import { center } from "./valley";
import act from "./act.json";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import plate from "./plate.png?inline";

export function relics(scene: T.Scene) {
  const map = new T.TextureLoader().load(plate);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  const metal = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.57,
    metalness: 0.32,
    map,
    bumpMap: map,
    bumpScale: 0.012,
  });
  const glass = new T.MeshBasicMaterial({ vertexColors: true });
  const iron = 0x415364,
    rubber = 0x1e2834,
    enamel = 0xe3dac2,
    copper = 0xe48236,
    aqua = 0x88fff7,
    gold = 0xffc463;
  const prototypes = new Map<number, T.Group>();
  function build(kind: number) {
    const existing = prototypes.get(kind);
    if (existing) return existing.clone();
    const pieces: T.BufferGeometry[][] = [[], []];
    function add(
      shape: T.BufferGeometry,
      color: number,
      x: number,
      y: number,
      z: number,
      rx = 0,
      ry = 0,
      rz = 0,
    ) {
      const g = shape.index ? shape.toNonIndexed() : shape;
      g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z);
      const p = g.attributes.position,
        c = new T.Color(color),
        rgb = [],
        uv = [];
      for (let i = 0; i < p.count; i++) {
        rgb.push(c.r, c.g, c.b);
        uv.push(
          p.getX(i) * 0.88 + p.getZ(i) * 0.41,
          p.getY(i) * 0.91 + p.getZ(i) * 0.6,
        );
      }
      g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
      g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
      pieces[Number(color === aqua || color === gold)].push(g);
    }
    function block(
      c: number,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      rx = 0,
      rz = 0,
    ) {
      add(
        Math.min(w, h, d) < 0.045
          ? new T.BoxGeometry(w, h, d)
          : new RoundedBoxGeometry(w, h, d, 1, 0.032),
        c,
        x,
        y,
        z,
        rx,
        0,
        rz,
      );
    }
    const rod = (
      c: number,
      x: number,
      y: number,
      z: number,
      r: number,
      h: number,
      rx = 0,
      rz = 0,
    ) => add(new T.CylinderGeometry(r, r, h, 12), c, x, y, z, rx, 0, rz);
    const cable = (a: number[][], c: number, r: number) =>
      add(
        new T.TubeGeometry(
          new T.CatmullRomCurve3(a.map((p) => new T.Vector3(...p))),
          14,
          r,
          6,
          false,
        ),
        c,
        0,
        0,
        0,
      );
    const front = Math.PI / 2;
    if (kind === 0) {
      // Flight recorder with a ceramic spine, folding handle and audio meter.
      block(rubber, 0, 0.2, 0, 0.65, 0.4, 0.46);
      block(copper, 0, 0.31, 0, 0.54, 0.51, 0.41);
      block(iron, 0, 0.35, 0.21, 0.43, 0.31, 0.065);
      block(rubber, 0, 0.38, 0.25, 0.34, 0.18, 0.025);
      for (let i = -5; i <= 5; i++)
        block(
          aqua,
          i * 0.027,
          0.38,
          0.267,
          0.014,
          0.03 + Math.abs(Math.cos(i * 0.82)) * 0.1,
          0.009,
        );
      for (const s of [-1, 1]) {
        block(enamel, s * 0.286, 0.27, 0, 0.07, 0.47, 0.5);
        rod(iron, s * 0.28, 0.5, 0, 0.042, 0.28, 0, 0.16 * s);
        rod(copper, s * 0.27, 0.46, 0.26, 0.03, 0.04, front);
      }
      block(iron, 0, 0.63, 0, 0.56, 0.064, 0.07);
      rod(iron, -0.21, 0.78, -0.13, 0.014, 0.71);
      rod(aqua, -0.21, 1.09, -0.13, 0.023, 0.14);
      for (let i = 0; i < 4; i++)
        block(
          i === 3 ? aqua : enamel,
          0.09 - i * 0.059,
          0.238,
          0.25,
          0.038,
          0.025,
          0.015,
        );
    } else if (kind === 1 || kind === 10) {
      // Crash cases carry a removable cartridge or a slender key.
      block(iron, 0, 0.136, 0, 0.93, 0.27, 0.62);
      block(rubber, 0, 0.269, 0, 0.78, 0.044, 0.52);
      block(enamel, 0, 0.52, -0.36, 0.92, 0.55, 0.09, -0.32);
      block(iron, 0, 0.52, -0.302, 0.77, 0.41, 0.037, -0.32);
      for (const s of [-1, 1]) {
        block(copper, s * 0.32, 0.135, 0.306, 0.11, 0.25, 0.045);
        block(enamel, s * 0.435, 0.19, 0, 0.074, 0.26, 0.64);
      }
      if (kind === 1) {
        for (let i = -2; i <= 2; i++)
          rod(i % 2 ? iron : gold, i * 0.105, 0.418, 0, 0.13, 0.103, 0, front);
        for (const s of [-1, 1])
          rod(enamel, s * 0.295, 0.418, 0, 0.152, 0.095, 0, front);
      } else {
        block(copper, -0.11, 0.33, 0, 0.49, 0.08, 0.086);
        add(
          new T.TorusGeometry(0.115, 0.034, 8, 20),
          gold,
          0.2,
          0.34,
          0,
          front,
        );
      }
    } else {
      const relay = kind === 7 || kind === 8 || kind === 12;
      block(rubber, 0, 0.12, 0, 0.84, 0.24, 0.69);
      block(iron, 0, 0.58, 0, 0.56, 0.93, 0.45);
      block(copper, 0, 0.78, 0, 0.62, 0.33, 0.5);
      for (const s of [-1, 1]) {
        block(enamel, s * 0.327, 0.53, 0, 0.112, 0.98, 0.52, 0, s * 0.093);
        rod(iron, s * 0.28, 0.39, 0.267, 0.045, 0.54);
        block(iron, s * 0.34, 0.115, 0, 0.21, 0.19, 0.85);
        for (let i = 0; i < 5; i++)
          block(rubber, s * 0.163, 0.26 + i * 0.057, 0.237, 0.15, 0.028, 0.022);
      }
      block(rubber, 0, 1.043, 0.173, 0.72, 0.48, 0.17, -0.56);
      block(iron, 0, 1.08, 0.26, 0.608, 0.39, 0.04, -0.56);
      for (let j = 0; j < 5; j++)
        block(
          j === 0 ? gold : aqua,
          -0.058 + j * 0.012,
          1.21 - j * 0.052,
          0.21 + j * 0.033,
          0.4 - j * 0.042,
          0.015,
          0.016,
          -0.56,
        );
      cable(
        [
          [0.26, 0.74, 0],
          [0.52, 0.51, 0.3],
          [0.75, 0.034, 0.39],
          [1.2, 0.033, 0.2],
          [1.6, 0.01, -0.18],
        ],
        rubber,
        0.037,
      );
      if (relay) {
        rod(iron, -0.18, 1.55, -0.15, 0.05, 1.46);
        for (let i = 0; i < 4; i++)
          block(
            i === 3 ? gold : enamel,
            -0.18,
            1.55 + i * 0.19,
            -0.14,
            0.69 - i * 0.116,
            0.056,
            0.087,
            0,
            -0.21,
          );
        rod(gold, -0.18, 2.31, -0.15, 0.027, 0.17);
      } else if (kind === 2) {
        block(iron, 0, 0.1, -1.55, 3.2, 0.2, 2.3);
        for (let i = -4; i <= 4; i++)
          block(
            i % 2 === 0 ? copper : enamel,
            i * 0.32,
            0.2,
            -1.55,
            0.28,
            0.045,
            2.18,
          );
      } else {
        for (let i = 0; i < 3; i++)
          add(
            new T.TorusGeometry(0.24 + i * 0.087, 0.024, 6, 36, Math.PI * 1.72),
            i === 1 ? aqua : copper,
            0,
            1.62,
            -0.15,
            0,
            0,
            0.3 + i * 0.67,
          );
      }
    }
    const group = new T.Group();
    pieces.forEach((parts, i) => {
      const mesh = new T.Mesh(mergeGeometries(parts), i ? glass : metal);
      mesh.castShadow = mesh.receiveShadow = !i;
      group.add(mesh);
      parts.forEach((g) => g.dispose());
    });
    prototypes.set(kind, group);
    return group.clone();
  }
  function place(kind: number, x: number, z: number) {
    const g = build(kind);
    g.position.set(center(z) + x, 0, z);
    g.rotation.y = -Math.sign(x) * 0.54 + Math.sin(z) * 0.24;
    scene.add(g);
    return g;
  }
  for (const i of [1, 2, 6, 7, 8, 10, 12]) {
    const q = act.quests[i];
    place(i, +q[3], +q[2]);
  }
  const records = act.logs.map(([z, x]) => place(0, +x, +z));
  return (p: T.Vector3, t: number, found: number[]) => {
    glass.color.setScalar(0.84 + 0.16 * Math.sin(t * 4.5));
    let near = -1;
    records.forEach((g, i) => {
      g.visible = !found.includes(i);
      if (g.visible && p.distanceTo(g.position) < 3) near = i;
    });
    return near;
  };
}
