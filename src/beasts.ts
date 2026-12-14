import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

type Kind = "pebble" | "hook" | "nix" | "boss";
type Point = [number, number, number];
const teal = 0x264c49,
  dark = 0x142c31,
  slate = 0x557776,
  brass = 0xb48a51;
const sand = 0xd2ad7e,
  rust = 0x924f39,
  ivory = 0xf1cf99,
  ember = 0xff683d,
  mint = 0x91eee2;
// Periodic low-frequency pigment, fine scale boundaries and pores share a tile.
function patina(kind: "shell" | "hide" | "brushed") {
  const n = 384,
    data = new Uint8ClampedArray(n * n * 4);
  let seed = 29;
  const noise = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const grain = Float32Array.from({ length: 128 * 128 }, noise);
  const field = (x: number, y: number, period: number) => {
    const px = x * period,
      py = y * period,
      ix = Math.floor(px),
      iy = Math.floor(py);
    let u = px - ix,
      v = py - iy;
    u = u * u * (3 - 2 * u);
    v = v * v * (3 - 2 * v);
    const tap = (a: number, b: number) =>
      grain[((a + period) % period) + 128 * ((b + period) % period)];
    return (
      (1 - v) * ((1 - u) * tap(ix, iy) + u * tap(ix + 1, iy)) +
      v * ((1 - u) * tap(ix, iy + 1) + u * tap(ix + 1, iy + 1))
    );
  };
  for (let y = 0; y < n; y++) {
    const streak = noise() * 24;
    for (let x = 0; x < n; x++) {
      const u = x / n,
        v = y / n;
      const rough = field(u, v, 56) * 0.24 + field(u, v, 112) * 0.13;
      const m = field(u, v, 7) * 0.59 + field(u, v, 17) * 0.41 + rough - 0.185;
      const offset = (x + n * y) * 4;
      if (kind === "brushed") {
        let a = 120 + streak + noise() * 57 + 64 * m;
        if (m < 0.27) a *= 0.56;
        if (m > 0.74) a += 48;
        if ((x === 24 || x === 27 || y === 115 || y === 117) && m < 0.6)
          a *= 0.31;
        data.set([a, a, a * (m + 0.51), 255], offset);
        continue;
      }
      const shell = kind === "shell";
      const a = (u + 0.064 * m) * (shell ? 11 : 19),
        b = (v + 0.073 * m) * (shell ? 8 : 13);
      const row = Math.floor(b),
        dx = ((a + row * 0.5) % 1) - 0.5,
        dy = b - row - 0.5;
      const r = Math.hypot(dx, dy);
      const band = Math.sin(6 * Math.PI * (3 * u + v) + m * 5);
      const pigment = shell ? m : m * 0.7 + 0.16 * band + 0.16;
      const l =
        (0.56 + 0.43 * m + 0.19 * noise()) *
        (r > 0.455 ? 0.48 : r > 0.39 ? 1.24 : 1.0);
      const base = shell
        ? pigment < 0.4
          ? [19, 45, 52]
          : pigment < 0.57
            ? [63, 163, 152]
            : pigment < 0.69
              ? [162, 225, 119]
              : [255, 179, 68]
        : pigment < 0.36
          ? [16, 25, 53]
          : pigment < 0.53
            ? [31, 68, 94]
            : pigment < 0.67
              ? [58, 182, 208]
              : [255, 134, 34];
      data.set([base[0] * l, base[1] * l, base[2] * l, 255], offset);
    }
  }
  const tex = new THREE.DataTexture(new Uint8Array(data.buffer), n, n);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}
const hide = patina("hide"),
  shell = patina("shell"),
  brushed = patina("brushed");
const plain = new THREE.MeshStandardMaterial({
  vertexColors: true,
  map: brushed,
  roughness: 0.52,
});
function carapace(map: THREE.DataTexture) {
  return new THREE.MeshStandardMaterial({
    vertexColors: true,
    map,
    bumpMap: map,
    bumpScale: 0.022,
    roughness: 0.51,
  });
}
const plates = carapace(shell),
  scales = carapace(hide);
const metal = new THREE.MeshStandardMaterial({
  vertexColors: true,
  map: brushed,
  bumpMap: brushed,
  bumpScale: 0.004,
  roughness: 0.38,
  metalness: 0.44,
});
const light = new THREE.MeshBasicMaterial({ vertexColors: true });
const shapes = {
  peb: new THREE.IcosahedronGeometry(1, 1),
  egg: new THREE.SphereGeometry(1, 16, 10),
  box: new RoundedBoxGeometry(1, 1, 1, 1, 0.12),
  bolt: new THREE.CylinderGeometry(1, 1, 1, 24),
  cone: new THREE.ConeGeometry(1, 1, 8),
};
const pi = Math.PI;
export function beast(kind: Kind): {
  root: THREE.Group;
  animate: (t: number, moving: boolean, warning: boolean) => void;
} {
  const root = new THREE.Group();
  const skin = kind === "hook" ? scales : kind === "pebble" ? plates : plain;
  root.name = kind;
  const batch = new Map<
    THREE.Group,
    Map<THREE.Material, THREE.BufferGeometry[]>
  >();
  const group = (parent: THREE.Group, x = 0, y = 0, z = 0) => {
    const g = new THREE.Group();
    parent.add(g);
    g.position.set(x, y, z);
    return g;
  };
  const body = group(root);
  const finish = (
    g: THREE.Group,
    geom: THREE.BufferGeometry,
    color: number,
    material: THREE.Material,
    m: THREE.Matrix4,
  ) => {
    const patterned =
      material === skin &&
      (kind === "hook" || kind === "pebble") &&
      [teal, slate, dark, 0x748682, 0x347064, 0x3e8272].includes(color);
    if (material === skin && !patterned) material = plain;
    geom.applyMatrix4(m);
    const c = new THREE.Color(color);
    if (material === metal) {
      const uv = geom.attributes.uv,
        p = geom.attributes.position;
      const k = kind === "nix" ? 3 : 0.94;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          y = p.getY(i),
          z = p.getZ(i);
        uv.setXY(i, k * (x + 0.73 * z) + 0.2, k * (y - 0.42 * z) + 0.31);
      }
    }
    if (patterned) {
      c.lerp(
        new THREE.Color(0xbec6bd),
        color === dark ? 0.17 : color === teal ? 0.33 : 0.68,
      );
      const uv = geom.attributes.uv,
        p = geom.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          y = p.getY(i),
          z = p.getZ(i);
        uv.setXY(
          i,
          0.37 + x * 0.81 + z * 0.54,
          0.29 + y * 1.05 - z * 0.575 + x * 0.12,
        );
      }
    }
    const n = geom.getAttribute("position").count;
    const colors = new Float32Array(n * 3);
    const pos = geom.attributes.position,
      normal = geom.attributes.normal;
    for (let i = 0; i < n; i++) {
      const shade =
        material === light
          ? 1
          : 0.86 +
            0.18 * normal.getY(i) +
            0.05 * Math.sin(pos.getX(i) * 64 + pos.getZ(i) * 42);
      colors.set([c.r * shade, c.g * shade, c.b * shade], i * 3);
    }
    geom.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    if (!batch.has(g)) batch.set(g, new Map());
    const mats = batch.get(g)!;
    if (!mats.has(material)) mats.set(material, []);
    mats.get(material)!.push(geom);
  };
  const part = (
    g: THREE.Group,
    shape: keyof typeof shapes,
    p: Point,
    s: Point,
    color: number,
    rotation: Point = [0, 0, 0],
    mat = skin as THREE.Material,
  ) => {
    const base = shapes[shape];
    const geom = base.index ? base.toNonIndexed() : base.clone();
    finish(
      g,
      geom,
      color,
      mat,
      new THREE.Matrix4().compose(
        new THREE.Vector3(...p),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation)),
        new THREE.Vector3(...s),
      ),
    );
  };
  const link = (
    g: THREE.Group,
    a: Point,
    b: Point,
    r1: number,
    r2: number,
    color: number,
    mat: THREE.Material = skin,
  ) => {
    const start = new THREE.Vector3(...a),
      end = new THREE.Vector3(...b),
      axis = end.clone().sub(start);
    const geom = new THREE.CylinderGeometry(
      r2,
      r1,
      axis.length(),
      7,
    ).toNonIndexed();
    finish(
      g,
      geom,
      color,
      mat,
      new THREE.Matrix4().compose(
        start.lerp(end, 0.5),
        new THREE.Quaternion().setFromUnitVectors(
          new THREE.Vector3(0, 1, 0),
          axis.normalize(),
        ),
        new THREE.Vector3(1, 1, 1),
      ),
    );
  };
  const trim = (
    g: THREE.Group,
    p: Point,
    r: number,
    w: number,
    color: number,
    rotation: Point = [0, 0, 0],
    mat: THREE.Material = metal,
  ) => {
    const geo = new THREE.TorusGeometry(r, w, 6, 28).toNonIndexed();
    finish(
      g,
      geo,
      color,
      mat,
      new THREE.Matrix4()
        .makeRotationFromEuler(new THREE.Euler(...rotation))
        .setPosition(...p),
    );
  };
  const tendon = (
    g: THREE.Group,
    path: Point[],
    r: number,
    color: number,
    mat: THREE.Material = skin,
  ) => {
    const curve = new THREE.CatmullRomCurve3(
      path.map((p) => new THREE.Vector3(...p)),
    );
    finish(
      g,
      new THREE.TubeGeometry(curve, 12, r, 6, false).toNonIndexed(),
      color,
      mat,
      new THREE.Matrix4(),
    );
  };
  const limbs: { joint: THREE.Group; phase: number }[] = [];
  let head = body,
    jaw = body,
    drum = body;
  const tails: THREE.Group[] = [],
    optics: THREE.Group[] = [],
    fingers: THREE.Group[] = [];
  if (kind === "pebble") {
    part(body, "egg", [0, 0.35, 0], [0.55, 0.26, 0.76], dark);
    for (let row = 0; row < 4; row++) {
      const z = 0.46 - row * 0.32,
        scale = [0.82, 1, 0.96, 0.73][row];
      part(
        body,
        "peb",
        [0, 0.58, z],
        [0.67 * scale, 0.23, 0.39],
        row % 2 ? slate : 0x748682,
        [-0.16, 0, 0.04 * Math.sin(row)],
      );
      for (const side of [-1, 1]) {
        part(
          body,
          "peb",
          [side * 0.43 * scale, 0.47, z],
          [0.25, 0.13, 0.34],
          teal,
          [0.1, 0.13 * side, -side * 0.48],
        );
        link(
          body,
          [side * 0.15, 0.744, z],
          [side * 0.31, 0.71, z + 0.07],
          0.018,
          0.009,
          sand,
        );
      }
    }
    for (let j = 0; j < 4; j++) {
      const z = 0.46 - 0.32 * j;
      for (const side of [-1, 1]) {
        const rim: Point[] = [
          [0, 0.806, z + 0.01],
          [side * 0.22, 0.774, z + 0.04],
          [side * 0.4, 0.716, z + 0.025],
          [side * 0.55, 0.594, z - 0.04],
        ];
        tendon(body, rim, 0.018, 0xba945b);
        for (let k = 0; k < 6; k++) {
          const x = 0.12 + 0.073 * k;
          part(
            body,
            "peb",
            [side * x, 0.794 - x * x * 0.73, z - 0.08 + 0.035 * Math.sin(k)],
            [0.052, 0.024, 0.092],
            k % 3 === 0 ? 0xa6d5a1 : 0x799a6e,
            [0.17, side * 0.42, -side * x],
          );
        }
      }
    }
    head = group(body, 0, 0.34, 0.58);
    part(head, "peb", [0, 0, 0.15], [0.31, 0.21, 0.34], sand);
    for (const side of [-1, 1]) {
      part(
        head,
        "egg",
        [side * 0.218, 0.064, 0.32],
        [0.067, 0.052, 0.048],
        dark,
      );
      part(
        head,
        "egg",
        [side * 0.23, 0.075, 0.35],
        [0.029, 0.029, 0.021],
        mint,
        [0, 0, 0],
        light,
      );
      part(
        head,
        "egg",
        [side * 0.23, 0.074, 0.367],
        [0.014, 0.021, 0.01],
        dark,
      );
      part(
        head,
        "egg",
        [side * 0.225, 0.085, 0.378],
        [0.006, 0.006, 0.004],
        ivory,
        [0, 0, 0],
        light,
      );
      part(
        head,
        "egg",
        [side * 0.062, 0.004, 0.477],
        [0.019, 0.012, 0.014],
        dark,
      );
      tendon(
        head,
        [
          [side * 0.135, -0.082, 0.403],
          [side * 0.06, -0.09, 0.443],
          [0, -0.085, 0.445],
        ],
        0.009,
        rust,
      );
      tendon(
        head,
        [
          [side * 0.12, 0.105, 0.21],
          [side * 0.25, 0.338, 0.29],
          [side * 0.41, 0.35, 0.23],
        ],
        0.012,
        brass,
      );
      part(
        head,
        "egg",
        [side * 0.41, 0.35, 0.23],
        [0.04, 0.032, 0.057],
        mint,
        [0, side * 0.8, 0],
        light,
      );
      for (let j = 0; j < 7; j++) {
        const x = 0.074 + j * 0.022;
        const z = 0.15 + 0.34 * Math.sqrt(1 - (x / 0.31) ** 2 - 0.07);
        part(
          head,
          "egg",
          [side * x, -0.037 + 0.011 * Math.sin(j * 7), z],
          [0.011, 0.009, 0.012],
          j % 2 ? rust : ivory,
        );
      }
      for (let i = 0; i < 3; i++) {
        const g = group(body, side * 0.4, 0.28, 0.46 - i * 0.43);
        limbs.push({ joint: g, phase: i * pi + (side * pi) / 2 });
        link(g, [0, 0, 0], [side * 0.19, -0.16, 0.04], 0.103, 0.07, rust);
        for (let j = -1; j <= 1; j++)
          part(
            g,
            "egg",
            [side * 0.19 + j * 0.064, -0.215, 0.172],
            [0.035, 0.049, 0.083],
            ivory,
          );
        part(g, "peb", [side * 0.19, -0.19, 0.06], [0.13, 0.1, 0.17], sand);
      }
    }
  } else if (kind === "hook") {
    part(body, "egg", [0, 0.87, 0], [0.51, 0.48, 1.03], teal, [-0.1, 0, 0]);
    for (let i = 0; i < 6; i++) {
      const z = 0.65 - i * 0.26;
      part(body, "peb", [0, 1.25, z], [0.38, 0.2, 0.29], i % 2 ? slate : dark);
      link(
        body,
        [0, 1.32, z],
        [0, 1.68 - i * 0.06, z - 0.21],
        0.11,
        0.009,
        brass,
      );
    }
    head = group(body, 0, 1.06, 0.65);
    part(head, "peb", [0, 0.04, 0.47], [0.53, 0.32, 0.75], slate, [0.1, 0, 0]);
    jaw = group(head, 0, -0.13, 0.24);
    part(jaw, "peb", [0, -0.02, 0.37], [0.43, 0.13, 0.58], rust);
    for (const side of [-1, 1]) {
      link(
        jaw,
        [side * 0.31, 0, 0.62],
        [side * 0.37, 0.02, 1.0],
        0.13,
        0.088,
        ivory,
      );
      link(
        jaw,
        [side * 0.37, 0.02, 1],
        [side * 0.34, 0.26, 0.96],
        0.09,
        0.009,
        ivory,
      );
      part(
        head,
        "egg",
        [side * 0.492, 0.114, 0.57],
        [0.078, 0.049, 0.13],
        ember,
        [0.12, 0, 0],
        light,
      );
      for (let i = 0; i < 3; i++)
        link(
          head,
          [side * 0.39, 0, 0.35 - i * 0.13],
          [side * 0.57, -0.13, 0.23 - i * 0.14],
          0.04,
          0.007,
          sand,
        );
      for (let i = 0; i < 2; i++) {
        const g = group(body, side * 0.37, 0.8, 0.53 - i * 1.1);
        limbs.push({ joint: g, phase: (side * pi) / 2 + i * pi });
        link(g, [0, 0, 0], [side * 0.32, -0.28, -0.18], 0.178, 0.11, slate);
        link(
          g,
          [side * 0.32, -0.28, -0.18],
          [side * 0.27, -0.7, 0.04],
          0.12,
          0.065,
          teal,
        );
        part(g, "peb", [side * 0.27, -0.72, 0.14], [0.13, 0.09, 0.26], dark);
        for (const dx of [-0.065, 0.065])
          link(
            g,
            [side * 0.27 + dx, -0.75, 0.23],
            [side * 0.27 + dx, -0.79, 0.38],
            0.035,
            0.005,
            ivory,
          );
      }
    }
    part(head, "egg", [0, -0.124, 0.717], [0.367, 0.105, 0.468], 0x461922);
    part(jaw, "egg", [0, 0.008, 0.54], [0.306, 0.068, 0.392], 0x993a43);
    for (const side of [-1, 1]) {
      part(
        head,
        "egg",
        [side * 0.19, 0.02, 1.11],
        [0.068, 0.033, 0.055],
        dark,
        [0, side * 0.4, 0],
      );
      part(
        head,
        "egg",
        [side * 0.559, 0.115, 0.626],
        [0.028, 0.051, 0.022],
        dark,
      );
      tendon(
        head,
        [
          [side * 0.165, 0.113, 1.08],
          [side * 0.363, 0.198, 0.767],
          [side * 0.445, 0.226, 0.47],
          [side * 0.51, 0.314, 0.02],
        ],
        0.037,
        brass,
      );
      part(
        head,
        "egg",
        [side * 0.564, 0.136, 0.61],
        [0.013, 0.013, 0.013],
        ivory,
        [0, 0, 0],
        light,
      );
      for (let j = 0; j < 7; j++) {
        const z = 0.42 + j * 0.089;
        const x = 0.532 * Math.sqrt(1 - ((z - 0.47) / 0.75) ** 2 - 0.061);
        part(
          head,
          "egg",
          [side * x, -0.048 + 0.011 * Math.sin(j), z],
          [0.024, 0.019, 0.026],
          j % 3 === 0 ? mint : sand,
          [0, 0, 0],
          light,
        );
      }
      for (let j = 0; j < 8; j++) {
        const a = j / 7,
          x = side * (0.31 - 0.168 * a * a),
          z = 0.612 + a * 0.51;
        link(
          head,
          [x, -0.087, z],
          [x, -0.233 - 0.058 * Math.sin(j * 1.9), z - 0.035],
          0.039,
          0.002,
          ivory,
        );
        link(
          jaw,
          [x, 0.035, z - 0.24],
          [x, 0.13, z - 0.21],
          0.033,
          0.002,
          sand,
        );
      }
      for (let j = 0; j < 5; j++) {
        const y = 0.31 - j * 0.076;
        part(
          head,
          "egg",
          [side * 0.402, y, 0.176 - j * 0.032],
          [0.07, 0.062, 0.4 - j * 0.035],
          j % 2 ? 0xba5133 : 0xd79858,
          [-0.4 + j * 0.14, side * -0.6, 0],
        );
      }
      for (let j = 0; j < 9; j++) {
        const z = 0.57 - j * 0.14,
          w = 0.46 * Math.sqrt(1 - z * z);
        part(
          body,
          "egg",
          [side * w, 1.05, z],
          [0.078, 0.23, 0.092],
          j % 3 ? 0x3e8272 : 0xd17a47,
          [0.53, 0, side * 0.34],
        );
        part(
          body,
          "egg",
          [side * w * 1.09, 0.95, z - 0.049],
          [0.03, 0.022, 0.038],
          mint,
          [0, 0, 0],
          light,
        );
      }
    }
    for (const { joint } of limbs) {
      const s = Math.sign(joint.position.x);
      part(
        joint,
        "egg",
        [s * 0.1, 0.083, -0.036],
        [0.237, 0.345, 0.3],
        0x347064,
        [0.41, 0, s * 0.45],
      );
      tendon(
        joint,
        [
          [s * 0.17, 0.272, 0.176],
          [s * 0.293, 0.038, 0.03],
          [s * 0.404, -0.256, -0.154],
        ],
        0.027,
        sand,
      );
      part(joint, "peb", [s * 0.32, -0.28, -0.18], [0.148, 0.147, 0.177], dark);
    }
    for (const { joint } of limbs) {
      const s = Math.sign(joint.position.x);
      part(
        joint,
        "egg",
        [s * 0.305, -0.42, -0.113],
        [0.112, 0.224, 0.113],
        teal,
        [-0.48, 0, s * 0.1],
      );
      part(
        joint,
        "egg",
        [s * 0.27, -0.645, 0.044],
        [0.102, 0.115, 0.116],
        slate,
      );
      for (let j = -1; j <= 1; j++) {
        part(
          joint,
          "egg",
          [s * 0.27 + j * 0.085, -0.708, 0.248],
          [0.064, 0.07, 0.123],
          slate,
          [0.18, j * 0.19, 0],
        );
      }
    }
    let last = body;
    for (let i = 0; i < 5; i++) {
      const g = group(last, 0, i === 0 ? 0.89 : 0, i === 0 ? -0.73 : -0.37);
      tails.push(g);
      link(
        g,
        [0, 0, 0],
        [0, 0, -0.39],
        0.21 - i * 0.04,
        0.17 - i * 0.04,
        i === 4 ? brass : teal,
      );
      part(
        g,
        "egg",
        [0, 0.14 - i * 0.028, -0.16],
        [0.115 - i * 0.018, 0.1 - i * 0.015, 0.228],
        i === 4 ? ember : brass,
        [-0.13, 0, 0],
      );
      last = g;
    }
  } else if (kind === "nix") {
    const corners: Point[] = [
      [0, 0.24, 0],
      [-0.2, -0.13, 0],
      [0.22, -0.13, 0],
    ];
    for (let i = 0; i < 3; i++) {
      link(body, corners[i], corners[(i + 1) % 3], 0.036, 0.044, brass, metal);
      link(body, corners[i], [0, 0, -0.12], 0.027, 0.034, teal, metal);
      const g = group(body, ...corners[i]);
      optics.push(g);
      const r = [0.075, 0.096, 0.064][i];
      part(g, "bolt", [0, 0, 0], [r, 0.105, r], dark, [pi / 2, 0, 0], metal);
      part(
        g,
        "bolt",
        [0, 0, 0.053],
        [r * 0.9, 0.024, r * 0.9],
        brass,
        [pi / 2, 0, 0],
        metal,
      );
      part(
        g,
        "egg",
        [0, 0, 0.072],
        [r * 0.73, r * 0.73, 0.035],
        [mint, ember, ivory][i],
        [0, 0, 0],
        light,
      );
      trim(g, [0, 0, 0.079], r * 0.83, 0.007, ivory);
      trim(g, [0, 0, -0.051], r, 0.006, brass);
      part(
        g,
        "bolt",
        [0, 0, 0.108],
        [r * 0.37, 0.012, r * 0.37],
        dark,
        [pi / 2, 0, 0],
        metal,
      );
      part(
        g,
        "egg",
        [r * 0.12, r * 0.1, 0.115],
        [r * 0.11, r * 0.11, 0.003],
        ivory,
        [0, 0, 0],
        light,
      );
      for (let j = 0; j < 10; j++) {
        const a = (j * pi) / 5;
        part(
          g,
          "box",
          [r * Math.sin(a), r * Math.cos(a), -0.008],
          [0.018, 0.013, 0.074],
          j % 2 ? slate : brass,
          [0, 0, -a],
          metal,
        );
      }
      part(g, "box", [0, r * 0.22, 0.099], [r * 0.83, 0.013, 0.008], dark);
    }
    for (const side of [-1, 1]) {
      tendon(
        body,
        [
          [0, 0.157, -0.035],
          [side * 0.157, 0.051, -0.017],
          [side * 0.21, -0.086, 0],
        ],
        0.009,
        ivory,
        metal,
      );
      for (let j = 0; j < 3; j++)
        part(
          body,
          "box",
          [side * (0.192 + j * 0.032), 0.032 - j * 0.045, -0.029],
          [0.18, 0.04, 0.09],
          j === 0 ? ivory : rust,
          [0.2, side * 0.18, side * 0.47],
          metal,
        );
    }
    trim(body, [0, 0, 0.03], 0.075, 0.014, brass);
    trim(body, [0, 0, 0.041], 0.054, 0.006, mint, [0, 0, 0], light);
    part(body, "peb", [0, -0.005, -0.038], [0.082, 0.1, 0.087], rust);
    link(
      body,
      [0, -0.13, 0],
      [0.035, -0.26, -0.018],
      0.019,
      0.014,
      brass,
      metal,
    );
    part(
      body,
      "peb",
      [0.035, -0.27, -0.018],
      [0.034, 0.039, 0.029],
      mint,
      [0, 0, 0],
      light,
    );
  } else {
    part(body, "box", [0, 2.95, 0], [1.85, 1.02, 1.72], dark, [0, 0, 0], metal);
    part(
      body,
      "peb",
      [0, 3.5, -0.1],
      [1.21, 0.69, 1.13],
      teal,
      [0, 0, 0],
      metal,
    );
    for (const side of [-1, 1]) {
      part(
        body,
        "box",
        [side * 0.98, 3.24, 0],
        [0.22, 0.72, 1.75],
        rust,
        [0.08, 0, -side * 0.15],
        metal,
      );
      for (let i = 0; i < 5; i++)
        part(
          body,
          "box",
          [side * 1.11, 3.32, 0.65 - i * 0.31],
          [0.05, 0.26, 0.12],
          brass,
          [0.3, 0, 0],
          metal,
        );
      for (let i = 0; i < 2; i++) {
        const g = group(body, side * 0.78, 2.63, 0.6 - i * 1.34);
        limbs.push({ joint: g, phase: (side * pi) / 2 + i * pi });
        const knee: Point = [side * 0.75, -0.64, -0.24],
          ankle: Point = [side * 0.59, -2.32, 0.23];
        link(g, [0, 0, 0], knee, 0.34, 0.31, teal, metal);
        part(g, "bolt", knee, [0.36, 0.41, 0.36], brass, [0, 0, pi / 2], metal);
        link(g, knee, ankle, 0.245, 0.15, slate, metal);
        link(
          g,
          [side * 0.48, -0.78, -0.21],
          [side * 0.37, -2.16, 0.18],
          0.083,
          0.065,
          brass,
          metal,
        );
        part(
          g,
          "peb",
          [side * 0.6, -2.39, 0.33],
          [0.37, 0.26, 0.59],
          dark,
          [0, 0, 0],
          metal,
        );
        for (const dx of [-0.17, 0.17])
          part(
            g,
            "box",
            [side * 0.6 + dx, -2.51, 0.57],
            [0.2, 0.22, 0.53],
            rust,
            [0.045, 0, 0],
            metal,
          );
      }
    }
    for (const { joint } of limbs) {
      const s = Math.sign(joint.position.x);
      trim(joint, [s * 0.961, -0.64, -0.24], 0.255, 0.045, dark, [
        0,
        pi / 2,
        0,
      ]);
      part(
        joint,
        "bolt",
        [s * 0.983, -0.64, -0.24],
        [0.144, 0.07, 0.144],
        ivory,
        [0, 0, pi / 2],
        metal,
      );
      for (let i = 0; i < 6; i++)
        part(
          joint,
          "box",
          [s * (0.74 - 0.013 * i), -0.99 - 0.147 * i, 0.014 + i * 0.043],
          [0.52, 0.129, 0.14],
          i === 0 ? ivory : rust,
          [0.18, 0, 0],
          metal,
        );
      tendon(
        joint,
        [
          [s * 0.47, -0.245, -0.027],
          [s * 0.9, -0.46, -0.5],
          [s * 0.91, -1.15, -0.41],
          [s * 0.65, -1.9, 0.066],
        ],
        0.043,
        dark,
        metal,
      );
    }
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        part(
          body,
          "box",
          [s * (0.67 + i * 0.122), 3.73 - i * 0.063, -0.134],
          [0.158, 0.16, 1.95 - i * 0.08],
          i === 0 ? ivory : slate,
          [0.13, 0, -s * 0.34],
          metal,
        );
        part(
          body,
          "bolt",
          [s * 0.889, 2.62 + i * 0.218, 0.945],
          [0.062, 0.09, 0.062],
          brass,
          [pi / 2, 0, 0],
          metal,
        );
      }
      tendon(
        body,
        [
          [s * 0.858, 2.79, 0.89],
          [s * 1.184, 3.21, 0.98],
          [s * 1.29, 3.52, 0.54],
          [s * 1.02, 3.68, -0.58],
        ],
        0.052,
        brass,
        metal,
      );
    }
    trim(body, [0, 3.716, 0.87], 0.44, 0.072, dark);
    trim(body, [0, 3.716, 0.899], 0.354, 0.022, ember, [0, 0, 0], light);
    part(
      body,
      "bolt",
      [0, 3.716, 0.896],
      [0.3, 0.109, 0.3],
      brass,
      [pi / 2, 0, 0],
      metal,
    );
    part(
      body,
      "egg",
      [0, 3.716, 0.98],
      [0.23, 0.23, 0.11],
      ember,
      [0, 0, 0],
      light,
    );
    drum = group(body, 0, 3.09, 1.01);
    for (let i = -4; i <= 4; i++)
      part(
        drum,
        "bolt",
        [i * 0.135, 0, 0],
        [i % 4 === 0 ? 0.48 : 0.38, 0.13, i % 4 === 0 ? 0.48 : 0.38],
        i % 4 === 0 ? brass : rust,
        [0, 0, pi / 2],
        metal,
      );
    link(
      drum,
      [-0.55, 0.34, 0.12],
      [0.55, 0.34, 0.12],
      0.04,
      0.04,
      ember,
      light,
    );
    head = group(body, -0.4, 3.84, 0.03);
    link(head, [0, 0, 0], [0, 0.72, 0.05], 0.16, 0.12, brass, metal);
    part(
      head,
      "box",
      [0, 0.78, 0.19],
      [0.73, 0.46, 0.62],
      teal,
      [0.08, 0, 0],
      metal,
    );
    part(
      head,
      "box",
      [0, 0.79, 0.516],
      [0.54, 0.17, 0.045],
      brass,
      [0, 0, 0],
      metal,
    );
    part(
      head,
      "box",
      [0, 0.79, 0.543],
      [0.41, 0.096, 0.023],
      0xffad52,
      [0, 0, 0],
      light,
    );
    link(
      head,
      [-0.23, 0.86, 0.03],
      [-0.3, 1.17, 0.01],
      0.036,
      0.015,
      brass,
      metal,
    );
    jaw = group(body, 0.78, 3.56, 0.52);
    link(jaw, [0, 0, 0], [0.36, 0.38, 0.63], 0.3, 0.24, rust, metal);
    link(jaw, [0.36, 0.38, 0.63], [0.33, 0.04, 1.41], 0.23, 0.18, teal, metal);
    for (const side of [-1, 1]) {
      const g = group(jaw, 0.33 + side * 0.12, 0.04, 1.4);
      fingers.push(g);
      link(
        g,
        [0, 0, 0],
        [side * 0.27, -0.06, 0.41],
        0.145,
        0.108,
        brass,
        metal,
      );
      link(
        g,
        [side * 0.27, -0.06, 0.41],
        [side * 0.12, -0.1, 0.65],
        0.11,
        0.036,
        sand,
        metal,
      );
    }
  }
  for (const [g, mats] of batch)
    for (const [mat, parts] of mats) {
      const mesh = new THREE.Mesh(mergeGeometries(parts)!, mat);
      mesh.castShadow = mat !== light;
      mesh.receiveShadow = mat !== light;
      g.add(mesh);
      for (const geo of parts) geo.dispose();
    }
  let lastTime = 0,
    charge = 0,
    strike = 0,
    armed = false,
    spin = 0;
  return {
    root,
    animate(t, moving, warning) {
      const dt = THREE.MathUtils.clamp(t - lastTime, 0, 0.1);
      lastTime = t;
      if (armed && !warning) strike = 1;
      else strike *= Math.exp(-dt * 8);
      armed = warning;
      charge = THREE.MathUtils.damp(
        charge,
        warning ? 1 : 0,
        warning ? 5 : 21,
        dt,
      );
      const wave = Math.sin(t * (kind === "boss" ? 3.4 : 7));
      if (kind === "nix") {
        body.position.y = 0.027 * Math.sin(t * 3.2);
        body.rotation.set(
          0.07 * Math.sin(t * 2) + (moving ? 0.14 : 0),
          0.16 * Math.sin(t * 1.7),
          warning ? 0.14 * Math.sin(t * 12) : 0.075 * Math.sin(t * 2.6),
        );
        optics.forEach((g, i) =>
          g.rotation.set(
            0.13 * Math.cos(t * 2 + i),
            0.23 * Math.sin(t * 2.3 + i),
            0.28 * Math.sin(t * (warning ? 11 : 2) + i),
          ),
        );
        return;
      }
      for (const { joint, phase } of limbs) {
        const lift = Math.max(
          0,
          Math.cos(t * (kind === "boss" ? 3.4 : 7) + phase),
        );
        joint.position.y =
          (kind === "boss" ? 2.63 : kind === "hook" ? 0.8 : 0.28) +
          (moving ? lift * lift * 0.102 : 0) +
          (kind === "hook" ? 0.116 * charge : 0);
        joint.rotation.x = moving
          ? (kind === "boss" ? 0.19 : 0.33) *
            Math.sin(t * (kind === "boss" ? 3.4 : 7) + phase)
          : 0;
      }
      body.rotation.z = moving ? 0.025 * wave : 0.008 * Math.sin(t * 2.8);
      body.position.y =
        (moving ? 0.026 * Math.abs(wave) : 0.01 * Math.sin(t * 2)) -
        (kind === "hook" ? 0.14 * charge : 0.05 * charge) +
        0.052 * strike;
      if (kind === "pebble") {
        head.position.z = warning ? 0.42 : 0.58 + 0.034 * Math.sin(t * 2.4);
        head.position.y = 0.343 + 0.027 * Math.cos(t * 2.4);
        head.rotation.z = 0.092 * Math.sin(t * 2.7);
        body.scale.y = 1 + 0.023 * Math.sin(t * 3.4);
        head.rotation.y = (warning ? 0.05 : 0.2) * Math.sin(t * 1.8);
        head.rotation.x = warning ? 0.38 : -0.1 * Math.cos(t * 2.4);
      } else if (kind === "hook") {
        head.rotation.x =
          -0.18 * charge + 0.24 * strike + 0.05 * Math.sin(t * 2.3);
        head.position.z = 0.65 - 0.146 * charge + 0.255 * strike;
        jaw.rotation.x =
          0.09 + 0.53 * charge - 0.082 * strike + 0.026 * Math.sin(t * 2.4);
        tails.forEach((g, i) => {
          g.rotation.y = warning
            ? 0
            : 0.21 * Math.sin(t * (moving ? 5 : 2.5) - i * 0.7);
          g.rotation.x = warning ? -0.045 : 0.055 * Math.cos(t * 2 - i * 0.45);
        });
      } else {
        head.rotation.y =
          (warning ? 0.75 : 0.35) * Math.sin(t * (warning ? 4 : 1.3));
        spin += dt * (0.45 + charge * 7 + strike * 4);
        drum.rotation.x = spin;
        jaw.rotation.x =
          -0.59 * charge + 0.6 * strike + 0.06 * Math.sin(t * 1.9);
        fingers.forEach(
          (g, i) =>
            (g.rotation.y =
              (i ? 1 : -1) * (warning ? 0.45 : 0.09 * Math.sin(t * 2))),
        );
      }
    },
  };
}
