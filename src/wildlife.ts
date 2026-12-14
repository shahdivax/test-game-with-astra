import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

type Point = [number, number, number];
type Species = "hind" | "rake" | "wick";
const V = T.Vector3,
  tau = 2 * Math.PI;
const auburn = 0xa55e32,
  pearl = 0xf5dfac,
  moss = 0x678a45,
  jade = 0x277167,
  deep = 0x132d35,
  amber = 0xffc854,
  spark = 0x8affde;

function hide() {
  const pixels = new Uint8Array(128 * 128 * 4);
  for (let i = 0; i < 128 * 128; i++) {
    const x = i % 128,
      y = i >> 7,
      u = (x * tau) / 128,
      v = (y * tau) / 128;
    const h = Math.sin(6 * u + 3 * Math.sin(4 * v) + Math.sin(13 * v));
    const cell = Math.cos(14 * u + Math.sin(18 * v)) + Math.cos(16 * v);
    const c =
      200 +
      29 * h +
      16 * Math.cos(5 * u + 4 * v) +
      9 * Math.sin(i * 313.217) +
      (cell < -1.25 ? -57 : 0);
    pixels.set([c, c, c, 255], i * 4);
  }
  const map = new T.DataTexture(pixels, 128, 128);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.82,
    map,
    bumpMap: map,
    bumpScale: 0.002,
  });
}

const prototypes = new Map<Species, T.Group>();
function sculpt(kind: Species) {
  const root = new T.Group();
  const bins = new Map<T.Group, T.BufferGeometry[][]>();
  const skin = hide(),
    glow = new T.MeshBasicMaterial({ vertexColors: true });
  function joint(parent: T.Group, name: string, x = 0, y = 0, z = 0) {
    const g = new T.Group();
    g.name = name;
    g.position.set(x, y, z);
    parent.add(g);
    bins.set(g, [[], []]);
    return g;
  }
  function add(g: T.Group, a: T.BufferGeometry, c: number, luminous = false) {
    const p = a.attributes.position,
      color = new T.Color(c);
    const colors = new Float32Array(p.count * 3),
      uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) {
      color.toArray(colors, i * 3);
      uv[i * 2] = p.getZ(i) * 1.8 + p.getX(i) * 1.55;
      uv[i * 2 + 1] = p.getY(i) * 1.5 - p.getX(i) * 0.39;
    }
    a.setAttribute("color", new T.BufferAttribute(colors, 3));
    a.setAttribute("uv", new T.BufferAttribute(uv, 2));
    bins.get(g)![+luminous].push(a);
  }
  function oval(
    g: T.Group,
    p: Point,
    s: Point,
    c: number,
    rx = 0,
    rz = 0,
    light = false,
  ) {
    const n = Math.max(...s) > 0.15 ? 12 : 7;
    add(
      g,
      new T.SphereGeometry(1, n, n - 2)
        .scale(...s)
        .rotateX(rx)
        .rotateZ(rz)
        .translate(...p),
      c,
      light,
    );
  }
  function stem(g: T.Group, p: Point[], r: number, c: number, light = false) {
    const curve = new T.CatmullRomCurve3(p.map((v) => new V(...v)));
    add(g, new T.TubeGeometry(curve, p.length * 2, r, 5, false), c, light);
  }
  const body = joint(root, "body");
  if (kind === "hind") {
    oval(body, [0, 0.94, 0], [0.304, 0.33, 0.68], auburn);
    oval(body, [0, 0.87, 0.08], [0.266, 0.267, 0.54], pearl);
    oval(body, [0, 1.05, 0.375], [0.25, 0.386, 0.285], jade, -0.35);
    oval(body, [0, 1.29, 0.49], [0.157, 0.33, 0.16], jade, 0.35);
    oval(body, [0, 1.22, -0.07], [0.255, 0.096, 0.5], moss);
    for (let j = 0; j < 22; j++) {
      const a = j * 2.4;
      oval(
        body,
        [
          0.17 * Math.sin(a),
          1.298 + 0.028 * Math.cos(a),
          0.36 * Math.cos(a) - 0.07,
        ],
        [0.022, 0.068, 0.028],
        j % 3 ? 0x99ae40 : 0xff8345,
        0.44,
        Math.sin(a),
      );
    }
    for (const s of [-1, 1]) {
      for (let j = 0; j < 7; j++) {
        const z = -0.47 + j * 0.13;
        oval(
          body,
          [s * (0.294 - 0.31 * z * z), 1.025 + 0.057 * Math.sin(j * 0.74), z],
          [0.023, 0.106 - j * 0.005, 0.039],
          j % 2 ? 0x512e2a : pearl,
          0.49,
        );
        oval(
          body,
          [s * (0.299 - 0.31 * z * z), 0.937, z + 0.045],
          [0.014, 0.015, 0.018],
          amber,
          0,
          0,
          true,
        );
      }
      stem(
        body,
        [
          [s * 0.117, 1.45, 0.505],
          [s * 0.191, 1.24, 0.446],
          [s * 0.244, 1.054, 0.36],
        ],
        0.018,
        pearl,
      );
      oval(
        body,
        [s * 0.043, 1.04, -0.693],
        [0.061, 0.062, 0.222],
        jade,
        -0.63,
        s * 0.22,
      );
    }
    const head = joint(body, "head", 0, 1.49, 0.545);
    oval(head, [0, 0, 0.047], [0.161, 0.164, 0.195], auburn);
    oval(head, [0, -0.058, 0.228], [0.105, 0.092, 0.163], pearl, 0.14);
    oval(head, [0, -0.054, 0.352], [0.077, 0.048, 0.049], deep);
    for (const s of [-1, 1]) {
      oval(head, [s * 0.14, 0.02, 0.143], [0.038, 0.052, 0.056], deep);
      oval(
        head,
        [s * 0.164, 0.027, 0.159],
        [0.022, 0.032, 0.033],
        amber,
        0,
        0,
        true,
      );
      oval(head, [s * 0.181, 0.029, 0.166], [0.009, 0.022, 0.009], deep);
      oval(
        head,
        [s * 0.212, 0.046, -0.028],
        [0.059, 0.167, 0.059],
        jade,
        -0.35,
        -s * 1.28,
      );
      oval(
        head,
        [s * 0.208, 0.063, 0.011],
        [0.034, 0.139, 0.025],
        0xd4925d,
        -0.24,
        -s * 1.28,
      );
      // Antlers braid into the bowl that holds the lantern.
      stem(
        head,
        [
          [s * 0.08, 0.084, 0],
          [s * 0.19, 0.225, -0.05],
          [s * 0.49, 0.295, -0.066],
          [s * 0.68, 0.525, -0.145],
        ],
        0.036,
        0xcd975d,
      );
      for (let j = 0; j < 4; j++) {
        const a = j * 0.86;
        const x = s * (0.32 + j * 0.107),
          y = 0.44 + 0.083 * Math.cos(a),
          z = 0.235 * Math.sin(a) - 0.14;
        stem(
          head,
          [
            [s * 0.24, 0.229, -0.053],
            [x * 0.9, 0.315, z],
            [x, y, z],
          ],
          0.016,
          pearl,
        );
        oval(
          head,
          [x, y, z],
          [0.028, 0.064, 0.026],
          amber,
          0.3,
          -s * 0.45,
          true,
        );
      }
    }
    for (let k = 0; k < 2; k++) {
      const rim: Point[] = [];
      for (let j = 0; j <= 22; j++) {
        const a = (j * tau) / 22;
        rim.push([
          Math.sin(a) * (0.47 + k * 0.104),
          0.34 + k * 0.055 + 0.049 * Math.cos(4 * a),
          Math.cos(a) * (0.325 + k * 0.052) - 0.078,
        ]);
      }
      stem(head, rim, k ? 0.009 : 0.02, k ? amber : jade, !!k);
    }
    oval(head, [0, 0.348, -0.055], [0.11, 0.138, 0.11], amber, 0, 0, true);
    oval(head, [0, 0.437, -0.055], [0.064, 0.078, 0.064], 0xfff4a6, 0, 0, true);
    for (const s of [-1, 0, 1]) {
      const leg = joint(root, "leg", s * 0.193, 0.95, s ? 0.31 : -0.412);
      const sign = s ? 1 : -1;
      oval(
        leg,
        [0, -0.17, 0.035 * sign],
        [0.089, 0.25, 0.119],
        s ? jade : auburn,
        -sign * 0.15,
      );
      stem(
        leg,
        [
          [0, -0.28, 0.049 * sign],
          [0, -0.47, -0.077 * sign],
          [0, -0.77, -0.05 * sign],
          [0, -0.88, 0.012],
        ],
        0.044,
        deep,
      );
      oval(leg, [0, -0.454, -0.076 * sign], [0.058, 0.057, 0.063], pearl);
      oval(leg, [0, -0.822, 0], [0.056, 0.025, 0.054], amber, 0, 0, true);
      oval(leg, [0, -0.897, 0.043], [0.071, 0.053, 0.113], deep, -0.1);
    }
  } else if (kind === "rake") {
    oval(body, [0, 0.48, 0], [0.43, 0.182, 0.89], 0x411e49);
    oval(body, [0, 0.47, 0.68], [0.31, 0.155, 0.39], deep);
    for (const s of [-1, 1]) {
      for (let j = 0; j < 10; j++) {
        const z = -0.76 + 0.151 * j;
        oval(
          body,
          [s * (0.34 - 0.2 * z * z), 0.472, z],
          [0.044, 0.285 - 0.16 * z * z, 0.074],
          j % 2 ? 0x893961 : 0xb45249,
          -0.72,
          -s * 1.28,
        );
        oval(
          body,
          [s * 0.165, 0.63 - 0.14 * z * z, z],
          [0.067, 0.023, 0.026],
          0xff924d,
          0,
          0,
          true,
        );
      }
      for (let j = 0; j < 3; j++)
        oval(
          body,
          [s * (0.09 + j * 0.074), 0.524, 0.985 - 0.05 * j],
          [0.03, 0.025, 0.045],
          0xff713d,
          0,
          0,
          true,
        );
      for (const z of [-0.46, 0.49]) {
        const leg = joint(root, "leg", s * 0.25, 0.45, z);
        const reach = z > 0 ? 0.72 : -0.13;
        stem(
          leg,
          [
            [0, 0, 0],
            [s * 0.413, 0.12, 0.107],
            [s * 0.465, -0.26, reach],
            [s * 0.35, -0.415, reach + 0.11],
          ],
          0.054,
          0x563251,
        );
        for (let i = 0; i < 5; i++)
          oval(
            leg,
            [s * (0.35 + 0.02 * i), -0.35, reach + 0.11 - 0.065 * i],
            [0.021, 0.102, 0.024],
            pearl,
            -0.36,
            s * 0.25,
          );
      }
    }
    stem(
      body,
      [
        [0, 0.485, -0.62],
        [0.217, 0.38, -1.084],
        [0.38, 0.67, -1.46],
        [0.305, 0.81, -1.73],
      ],
      0.048,
      0x893961,
    );
  } else {
    oval(body, [0, 0, 0.118], [0.088, 0.087, 0.137], jade);
    for (const s of [-1, 1]) {
      oval(
        body,
        [s * 0.058, 0.018, 0.194],
        [0.02, 0.021, 0.022],
        amber,
        0,
        0,
        true,
      );
      oval(
        body,
        [s * 0.151, 0.061, 0.051],
        [0.024, 0.154, 0.064],
        spark,
        0.44,
        -s * 0.92,
        true,
      );
    }
    const tail = joint(body, "tail");
    stem(
      tail,
      [
        [0, 0, 0.07],
        [0.08, -0.022, -0.16],
        [-0.107, 0.071, -0.31],
        [-0.056, 0.119, -0.53],
        [0.092, 0.099, -0.61],
      ],
      0.021,
      jade,
    );
    oval(
      tail,
      [0.091, 0.122, -0.676],
      [0.072, 0.028, 0.134],
      spark,
      0.46,
      0,
      true,
    );
  }
  for (const [g, batches] of bins)
    batches.forEach((geos, i) => {
      if (!geos.length) return;
      const mesh = new T.Mesh(mergeGeometries(geos), i ? glow : skin);
      g.add(mesh);
      geos.forEach((a) => a.dispose());
    });
  return root;
}
function model(kind: Species) {
  if (!prototypes.has(kind)) prototypes.set(kind, sculpt(kind));
  return prototypes.get(kind)!.clone();
}
export function hind(): T.Group {
  return model("hind");
}

export function wildlife(
  scene: T.Scene,
  height: (x: number, z: number) => number,
) {
  const herd: T.Group[] = [];
  function spawn(
    kind: Species,
    x: number,
    z: number,
    n: number,
    scale: number,
  ) {
    const root = model(kind);
    root.position.set(x, height(x, z) + (kind === "wick" ? 1.64 : 0), z);
    root.scale.setScalar(scale);
    root.rotation.y = n * 2.4;
    scene.add(root);
    if (kind === "hind") herd.push(root);
    const body = root.children[0],
      legs = root.children.filter((l) => l.name === "leg");
    return {
      kind,
      root,
      body,
      legs,
      head: body.getObjectByName("head"),
      tail: body.getObjectByName("tail"),
      home: root.position.clone(),
      phase: n * 1.37,
      speed: 0,
      step: 0,
      panic: 0,
    };
  }
  const homes = [
    [-100, 100],
    [-7, 205],
    [110, 131],
    [184, -115],
    [-110, -175],
    [40, -15],
    [-177, -35],
    [195, 48],
  ];
  const grazers = homes.flatMap(([x, z], i) =>
    Array.from({ length: 4 }, (_, j) =>
      spawn(
        "hind",
        x + j * 2.75,
        z + Math.sin(j * 3.7) * 5,
        i * 4 + j,
        j === 3 ? 0.62 : 1 + j * 0.07,
      ),
    ),
  );
  const lights = homes.map(([x, z], i) => spawn("wick", x + 3, z + 5, i, 1.2));
  const hunters = homes
    .filter((_, i) => i % 2 === 0)
    .map(([x, z], i) => spawn("rake", x - 22, z + 12, i, 1));
  const animals = [...hunters, ...grazers, ...lights];
  const goal = new V(),
    delta = new V();
  function update(t: number, dt: number, pos: T.Vector3, disturbed: boolean) {
    const elapsed = Math.min(0.15, Math.max(0, dt));
    for (const a of animals) {
      const { kind, home, phase, root, body } = a,
        p = root.position;
      const d = p.distanceTo(pos);
      root.visible = d < (kind === "wick" ? 64 : 104);
      if (!root.visible) continue;
      const wick = kind === "wick",
        hunter = kind === "rake";
      const radius = wick ? 3 : hunter ? 13 : 6;
      const cycle = t * 0.112 + phase;
      goal.copy(home);
      goal.x += Math.cos(cycle) * radius;
      goal.z += Math.sin(cycle * 0.71) * radius;
      let speed = wick ? 2 : hunter ? 2.1 : 1.14;
      if (hunter) {
        let nearest = 36;
        for (const prey of grazers) {
          const range = p.distanceTo(prey.root.position);
          if (range < nearest && prey.root.position.distanceTo(home) < 45) {
            nearest = range;
            goal.copy(prey.root.position);
            speed = range < 12 ? 6.8 : 2.65;
          }
        }
      } else {
        let danger = pos,
          range = d;
        for (const predator of hunters) {
          const r = p.distanceTo(predator.root.position);
          if (r < range) {
            range = r;
            danger = predator.root.position;
          }
        }
        if (range < (danger !== pos ? 10 : disturbed ? 24 : wick ? 1.6 : 4))
          a.panic = t + 2.4;
        if (t < a.panic) {
          goal
            .subVectors(p, danger)
            .setY(0)
            .normalize()
            .multiplyScalar(11)
            .add(p);
          if (goal.distanceToSquared(p) < 0.001) goal.x += 6;
          speed = wick ? 5.4 : 7.1;
        } else if (!wick && d > 10 && Math.sin(t * 0.14 + phase) > 0.59)
          speed = 0;
      }
      delta.subVectors(goal, p).setY(0);
      const length = delta.length();
      a.speed = T.MathUtils.damp(
        a.speed,
        Math.min(speed, length * 1.5),
        5,
        elapsed,
      );
      const turn = Math.atan2(delta.x, delta.z) - root.rotation.y;
      root.rotation.y +=
        Math.atan2(Math.sin(turn), Math.cos(turn)) *
        (1 - Math.exp(-6 * elapsed));
      const travel = a.speed * elapsed;
      p.x = T.MathUtils.clamp(
        p.x + Math.sin(root.rotation.y) * travel,
        -284,
        284,
      );
      p.z = T.MathUtils.clamp(
        p.z + Math.cos(root.rotation.y) * travel,
        -284,
        284,
      );
      p.y =
        height(p.x, p.z) + (wick ? 1.57 + 0.3 * Math.sin(t * 3 + phase) : 0);
      a.step += travel * 3.7;
      const gait = Math.min(1, a.speed);
      body.position.y =
        0.014 * Math.sin(t * 3 + phase) +
        0.043 * gait * Math.abs(Math.sin(a.step));
      body.rotation.z = 0.032 * Math.sin(t * 2 + phase);
      if (a.tail) a.tail.rotation.y = 0.74 * Math.sin(t * 6 + phase);
      if (a.head) {
        a.head.rotation.y = 0.21 * Math.sin(phase + t * 1.42);
        a.head.rotation.x =
          a.speed < 0.15 ? 0.34 + 0.11 * Math.sin(t * 3) : -0.05;
      }
      a.legs.forEach((leg, i) => {
        const wave = a.step + i * (hunter ? Math.PI : tau / 3);
        leg.rotation.x = 0.52 * gait * Math.sin(wave);
        leg.position.y =
          (hunter ? 0.45 : 0.95) +
          gait *
            (0.068 * Math.max(0, Math.cos(wave)) - 0.091 * Math.sin(wave) ** 2);
      });
    }
  }
  return { update, herd, wick: lights[0].root };
}
