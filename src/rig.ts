import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

type Point = [number, number, number];
type Section = [number, number, number, number?, number?]; // height, half-width, half-depth, center Z and X
const tau = Math.PI * 2;

// Local coordinates keep the weave and the wear fixed to each moving limb.
function textileAndEnamel() {
  let seed = 45721;
  const noise = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  // Periodic layered pigment fields give the canvas faded patches at silhouette scale.
  const salt = Array.from({ length: 4096 }, () => noise() - 0.5);
  function patina(x: number, y: number, n: number) {
    const u = (x * n) / 256,
      v = (y * n) / 256;
    const a = Math.floor(u),
      b = Math.floor(v);
    const f = (i: number, j: number) => salt[(j % n) * 64 + (i % n)];
    const lerp = THREE.MathUtils.lerp;
    return lerp(
      lerp(f(a, b), f(a + 1, b), u - a),
      lerp(f(a, b + 1), f(a + 1, b + 1), u - a),
      v - b,
    );
  }
  const textile = new Uint8Array(256 * 256 * 4);
  const enamel = new Uint8Array(textile.length);
  for (let y = 0; y < 256; y++)
    for (let x = 0; x < 256; x++) {
      const i = (y * 256 + x) * 4;
      const u = x % 64,
        v = y % 64;
      const warp = (x + Math.floor(y / 4) * 2) % 4;
      const thread = warp === 0 ? 0.49 : warp === 1 ? 0.98 : 0.72;
      const seam = v < 3 || u < 2;
      const diamond = Math.abs(u - 32) + Math.abs(v - 32);
      const stitch = (seam && (u + v) % 14 < 10) || Math.abs(diamond - 24) < 2;
      const fading =
        patina(x, y, 4) * 129 +
        patina(x, y, 8) * 82 +
        patina(x, y, 32) * 68 +
        patina(x, y, 64) * 42;
      const c = Math.min(
        255,
        Math.max(
          24,
          (stitch ? 225 : seam ? 103 : thread * (212 + noise() * 42)) + fading,
        ),
      );
      textile.set(
        [c, c * (stitch ? 0.87 : 1), c * (stitch ? 0.69 : 1), 255],
        i,
      );
      const brushed =
        16 * Math.sin(y * 4.9) + 8 * Math.sin((y + x * 0.09) * 1.24);
      const grain =
        20 * noise() + brushed + 11 * Math.sin(x * 0.1 + Math.sin(y * 0.08));
      const val = Math.min(255, 185 + grain + fading * 0.94);
      enamel.set([val, val * 0.987, val * 0.957, 255], i);
    }
  for (let i = 0; i < 154; i++) {
    const x = noise() * 256,
      y = noise() * 256,
      dx = noise() * 2 - 1,
      dy = noise() * 2 - 1;
    const n = 3 + noise() ** 3 * 47;
    for (let j = 0; j < n; j++) {
      const k =
        ((Math.floor(y + j * dy) & 255) * 256 +
          (Math.floor(x + j * dx) & 255)) *
        4;
      enamel.set(i % 4 ? [255, 246, 225, 255] : [78, 69, 59, 255], k);
    }
  }
  return [textile, enamel].map((bytes) => {
    const tex = new THREE.DataTexture(bytes, 256, 256);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.needsUpdate = true;
    return tex;
  });
}
const [fabric, ceramic] = textileAndEnamel();
export function rig(style: "hero" | "medic" | "tracker" = "hero") {
  const explorer = style === "hero";
  const medic = style === "medic",
    tracker = style === "tracker";
  const root = new THREE.Group();
  root.name = style === "hero" ? "Divax" : style;
  root.scale.y = 1.82 / 1.725;
  function joint(
    parent: THREE.Group,
    name: string,
    x: number,
    y: number,
    z: number,
  ) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.name = name;
    parent.add(g);
    return g;
  }
  const mat = (roughness: number, metalness: number) =>
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness,
      metalness,
    });
  const weave = mat(0.93, 0.02),
    skin = mat(0.77, 0),
    metal = mat(0.41, 0.68),
    glaze = mat(0.48, 0.24);
  weave.map = weave.bumpMap = fabric;
  weave.bumpScale = 0.0013;
  metal.metalness = 0.48;
  glaze.roughness = explorer ? 0.89 : 0.38;
  if (explorer) {
    metal.roughness = 0.76;
    metal.metalness = 0.28;
    glaze.metalness = 0.05;
  }
  for (const material of [metal, glaze]) {
    material.map = material.bumpMap = material.roughnessMap = ceramic;
    material.bumpScale = explorer ? 0.003 : 0.0018;
  }
  const light = mat(0.37, 0.4);
  light.emissive.setHex(tracker ? 0x74f4c4 : medic ? 0x59caff : 0xff682d);
  const [ink, teal, jade, bone, brass, scarlet, lip, flesh] = tracker
    ? [
        0x211832, 0x305446, 0x71bca1, 0xb9b897, 0xd68d3c, 0x13595c, 0xa1efbe,
        0x885342,
      ]
    : medic
      ? [
          0x1b303e, 0x668398, 0xa3c0c6, 0xfff2d9, 0xca4721, 0xe8daba, 0xff7233,
          0x945d3a,
        ]
      : [
          0x293439, 0x52605a, 0x998e72, 0xc1b294, 0xcb9658, 0xae3522, 0xeb935b,
          0x714438,
        ];
  const batches = new Map<
    THREE.Group,
    Map<THREE.Material, THREE.BufferGeometry[]>
  >();
  function add(
    g: THREE.Group,
    geom: THREE.BufferGeometry,
    color: number,
    m: THREE.Material,
  ) {
    const c = new THREE.Color(color),
      n = geom.getAttribute("position").count;
    const colors = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(colors, i * 3);
    geom.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    if (!geom.index) geom.setIndex(Array.from({ length: n }, (_, i) => i));
    const verts = geom.attributes.position,
      uv = [];
    for (let i = 0; i < verts.count; i++)
      uv.push(
        verts.getX(i) * 2.8 + verts.getZ(i) * 1.9,
        verts.getY(i) * 2.9 + verts.getZ(i) * 0.64,
      );
    geom.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    if (!batches.has(g)) batches.set(g, new Map());
    const parts = batches.get(g)!;
    if (!parts.has(m)) parts.set(m, []);
    parts.get(m)!.push(geom);
  }
  function oval(
    g: THREE.Group,
    p: Point,
    size: Point,
    color: number,
    m = weave,
    tilt = 0,
  ) {
    const geo = new THREE.SphereGeometry(1, 14, 10);
    geo
      .scale(...size)
      .rotateZ(tilt)
      .translate(...p);
    add(g, geo, color, m);
  }
  // Contoured elliptical cross sections follow the cut of a garment or plate.
  function shell(g: THREE.Group, sections: Section[], col: number, m = weave) {
    const pos: number[] = [],
      ix: number[] = [],
      sides = 24;
    for (const [y, w, d, z = 0, x = 0] of sections) {
      for (let j = 0; j < sides; j++) {
        const a = (tau * j) / sides;
        pos.push(x + w * Math.cos(a), y, z + d * Math.sin(a));
      }
    }
    for (let k = 1; k < sections.length; k++)
      for (let j = 0; j < sides; j++) {
        const a = (k - 1) * sides + j,
          b = (k - 1) * sides + ((j + 1) % sides);
        ix.push(a, a + sides, b, b, a + sides, b + sides);
      }
    const end = (sections.length - 1) * sides;
    for (let j = 1; j < sides - 1; j++)
      ix.push(0, j, j + 1, end, end + j + 1, end + j);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(ix);
    geo.computeVertexNormals();
    add(g, geo, col, m);
  }
  function cord(
    g: THREE.Group,
    points: Point[],
    r: number,
    color: number,
    m = weave,
  ) {
    const curve = new THREE.CatmullRomCurve3(
      points.map((p) => new THREE.Vector3(...p)),
    );
    add(
      g,
      new THREE.TubeGeometry(curve, points.length * 3, r, 7, false),
      color,
      m,
    );
  }
  const hips = joint(root, "Pelvis", 0, 0.905, 0),
    chest = joint(hips, "Chest", 0, 0.076, 0);
  shell(
    hips,
    [
      [-0.092, 0.125, 0.085],
      [-0.046, 0.167, 0.107],
      [0.036, 0.157, 0.104],
      [0.09, 0.138, 0.092],
    ],
    teal,
  );
  shell(
    chest,
    [
      [-0.018, 0.145, 0.096],
      [0.09, 0.137, 0.099],
      [0.23, 0.182, 0.125, -0.012],
      [0.36, 0.212, 0.12, -0.016],
      [0.405, 0.174, 0.088],
      [0.45, 0.073, 0.062],
    ],
    teal,
  );
  shell(
    hips,
    [
      [0.004, 0.163, 0.11],
      [0.013, 0.17, 0.115],
      [0.067, 0.157, 0.107],
    ],
    ink,
  );
  for (const s of [-1, 1]) {
    oval(
      hips,
      [s * 0.133, 0.028, 0.065],
      [0.055, 0.053, 0.044],
      0x75513b,
      weave,
      s * 0.12,
    );
    oval(hips, [s * 0.136, 0.041, 0.101], [0.038, 0.022, 0.01], brass, metal);
    cord(
      chest,
      [
        [s * 0.115, 0.41, -0.069],
        [s * 0.145, 0.4, 0.045],
        [s * 0.143, 0.34, 0.096],
        [s * 0.112, 0.2, 0.116],
        [s * 0.064, 0.065, 0.103],
      ],
      0.019,
      0x684735,
    );
    cord(
      chest,
      [
        [s * 0.144, 0.33, 0.104],
        [s * 0.113, 0.2, 0.129],
        [s * 0.065, 0.067, 0.117],
      ],
      0.0028,
      brass,
      metal,
    );
  }
  // Overlapping enamel lamellae and the engraved vertebral rail.
  for (let j = 0; j < 3; j++) {
    const y = 0.144 + j * 0.061;
    shell(
      chest,
      [
        [y, 0.033, 0.027, 0.105],
        [y + 0.028, 0.105 + j * 0.01, 0.033, 0.101],
        [y + 0.071, 0.116 + j * 0.013, 0.038, 0.098],
        [y + 0.076, 0.086, 0.031, 0.098],
      ],
      j % 2 ? jade : teal,
      glaze,
    );
    cord(
      chest,
      [
        [-0.085, y + 0.061, 0.128],
        [0, y + 0.024, 0.14],
        [0.085, y + 0.061, 0.128],
      ],
      0.0048,
      brass,
      metal,
    );
  }
  oval(chest, [0, 0.325, 0.126], [0.036, 0.048, 0.016], brass, metal);
  oval(chest, [0, 0.325, 0.142], [0.016, 0.023, 0.005], 0xffbb64, light);
  const head = joint(chest, "Head", 0, 0.433, -0.01);
  shell(
    head,
    [
      [-0.033, 0.061, 0.059],
      [0.07, 0.066, 0.061],
    ],
    flesh,
    skin,
  );
  if (tracker) {
    shell(
      head,
      [
        [0.056, 0.04, 0.055, -0.031],
        [0.081, 0.068, 0.078, -0.023],
        [0.127, 0.083, 0.088, -0.014],
        [0.187, 0.093, 0.089, -0.005],
        [0.234, 0.09, 0.083],
        [0.269, 0.066, 0.059],
        [0.283, 0.02, 0.03],
      ],
      flesh,
      skin,
    );
    oval(head, [0, 0.14, -0.099], [0.024, 0.028, 0.02], 0x805043, skin);
    cord(
      head,
      [
        [-0.029, 0.102, -0.094],
        [0, 0.099, -0.105],
        [0.03, 0.103, -0.094],
      ],
      0.004,
      0x492a29,
      skin,
    );
    for (const s of [-1, 1]) {
      oval(
        head,
        [s * 0.041, 0.168, -0.088],
        [0.022, 0.007, 0.006],
        0xb49b7f,
        skin,
        s * 0.09,
      );
      oval(
        head,
        [s * 0.039, 0.169, -0.094],
        [0.008, 0.006, 0.004],
        0x241d1d,
        skin,
      );
      cord(
        head,
        [
          [s * 0.017, 0.18, -0.095],
          [s * 0.039, 0.187, -0.092],
          [s * 0.064, 0.181, -0.076],
        ],
        0.006,
        0x302723,
      );
      oval(head, [s * 0.09, 0.151, 0.001], [0.018, 0.031, 0.016], flesh, skin);
    }
    oval(head, [0, 0.228, 0.008], [0.099, 0.083, 0.095], 0x281f22);
    for (let i = 0; i < 19; i++) {
      const a = i * 2.4,
        r = 0.077 * Math.sqrt((i + 0.5) / 19),
        x = Math.cos(a) * r,
        z = Math.sin(a) * r;
      const y = 0.273 + 0.018 * (1 - r / 0.08);
      cord(
        head,
        [
          [x * 0.89, y, z - 0.022],
          [x, y + 0.011, z],
          [x * 1.06, y - 0.007, z + 0.035],
          [x * 1.05, y - 0.041, z + 0.058],
        ],
        0.012 + (i % 3) * 0.0018,
        i % 3 === 0 ? 0x49332a : 0x302628,
      );
    }
    shell(
      head,
      [
        [0.19, 0.098, 0.096, 0.008],
        [0.202, 0.101, 0.098, 0.008],
        [0.212, 0.098, 0.096, 0.008],
      ],
      ink,
    );
    oval(head, [-0.098, 0.173, 0.004], [0.021, 0.035, 0.031], brass, metal);
    oval(head, [-0.113, 0.173, 0.004], [0.012, 0.022, 0.021], ink, glaze);
  }
  // Collapsed pressure hood gathers into a crescent across the shoulder blades.
  shell(
    chest,
    [
      [0.334, 0.095, 0.085, 0.043, -0.039],
      [0.365, 0.173, 0.116, 0.024, -0.031],
      [0.404, 0.184, 0.121, 0.012, -0.021],
      [0.44, 0.117, 0.086],
      [0.455, 0.091, 0.077],
    ],
    scarlet,
  );
  cord(
    chest,
    [
      [-0.172, 0.397, 0.044],
      [-0.135, 0.37, 0.113],
      [-0.065, 0.355, 0.147],
      [0.027, 0.369, 0.14],
      [0.112, 0.402, 0.092],
    ],
    0.009,
    lip,
  );
  const tails = [-1, 1].map((s, i) => {
    const pivot = joint(
      chest,
      "Split hood " + i,
      (explorer ? -0.171 : -0.123) + s * 0.026,
      0.375,
      explorer ? 0.177 : 0.11,
    );
    const len = (i ? 0.46 : 0.78) * (medic ? 0.32 : tracker ? 1.14 : 1);
    const shape: Section[] = [];
    for (let j = 10; j >= 0; j--) {
      const u = j / 10;
      shape.push([
        -len * u,
        0.008 + (explorer ? 0.091 : 0.066) * (1 - u * u),
        0.004 + 0.013 * (1 - u),
        0.079 * u +
          0.02 * Math.sin(u * 5) +
          (explorer ? 0.059 * Math.sin(u * 3) : 0),
        s * 0.081 * u - 0.103 * Math.sin(u * 6),
      ]);
    }
    shell(
      pivot,
      shape,
      i ? new THREE.Color(scarlet).multiplyScalar(0.65).getHex() : scarlet,
    );
    cord(
      pivot,
      shape.map(
        ([y, w, d, z = 0, x = 0]) => [x + w * 0.69, y, z + d * 0.78] as Point,
      ),
      0.0035,
      i ? brass : lip,
    );
    return pivot;
  });
  const limbs = [-1, 1].map((s) => {
    const thigh = joint(hips, "Hip " + s, s * 0.088, -0.042, 0);
    shell(
      thigh,
      [
        [-0.362, 0.063, 0.071, -0.008],
        [-0.285, 0.072, 0.073],
        [-0.154, 0.088, 0.092, 0.009],
        [-0.054, 0.094, 0.098],
        [0.018, 0.071, 0.078],
      ],
      ink,
    );
    oval(
      thigh,
      [s * 0.039, -0.162, -0.046],
      [0.062, 0.135, 0.048],
      teal,
      glaze,
      s * 0.09,
    );
    shell(
      thigh,
      [
        [-0.271, 0.075, 0.077],
        [-0.25, 0.079, 0.08],
      ],
      0x795843,
    );
    const shin = joint(thigh, "Knee " + s, 0, -0.367, -0.01);
    shell(
      shin,
      [
        [-0.35, 0.053, 0.061],
        [-0.23, 0.059, 0.061],
        [-0.124, 0.071, 0.081, 0.012],
        [-0.025, 0.063, 0.066],
        [0.017, 0.051, 0.052],
      ],
      teal,
    );
    oval(shin, [0, -0.014, -0.048], [0.066, 0.077, 0.037], jade, glaze);
    shell(
      shin,
      [
        [-0.344, 0.059, 0.064],
        [-0.258, 0.061, 0.069],
        [-0.164, 0.072, 0.081, 0.009],
        [-0.144, 0.071, 0.076, 0.008],
      ],
      0x4d4038,
    );
    for (let j = 0; j < 2; j++)
      shell(
        shin,
        [
          [-0.232 + j * 0.048, 0.066, 0.078, 0.007],
          [-0.217 + j * 0.048, 0.068, 0.079, 0.007],
        ],
        ink,
      );
    const foot = joint(shin, "Boot " + s, 0, -0.361, 0);
    shell(
      foot,
      [
        [-0.135, 0.065, 0.128, -0.042],
        [-0.119, 0.071, 0.137, -0.042],
        [-0.084, 0.073, 0.129, -0.041],
        [-0.057, 0.066, 0.104, -0.026],
        [-0.024, 0.056, 0.065],
        [0.03, 0.054, 0.059],
      ],
      0x483b33,
    );
    shell(
      foot,
      [
        [-0.135, 0.066, 0.13, -0.042],
        [-0.12, 0.072, 0.138, -0.042],
      ],
      ink,
    );
    const arm = joint(chest, "Shoulder " + s, s * 0.203, 0.35, -0.008);
    shell(
      arm,
      [
        [-0.255, 0.044, 0.047],
        [-0.173, 0.053, 0.056],
        [-0.075, 0.064, 0.067],
        [0.027, 0.061, 0.062],
      ],
      s < 0 ? (medic ? bone : tracker ? jade : 0x947551) : ink,
    );
    if (s > 0) {
      shell(
        arm,
        [
          [-0.094, 0.065, 0.078, 0, 0.012],
          [-0.064, 0.087, 0.106, 0, 0.014],
          [0.012, 0.097, 0.102, 0, 0.016],
          [0.056, 0.081, 0.088],
          [0.076, 0.04, 0.053],
        ],
        bone,
        glaze,
      );
      shell(
        arm,
        [
          [-0.094, 0.067, 0.08, 0, 0.012],
          [-0.085, 0.075, 0.09, 0, 0.013],
        ],
        brass,
        metal,
      );
    } else {
      for (let j = 0; j < 3; j++)
        shell(
          arm,
          [
            [-0.176 + j * 0.039, 0.055 + j * 0.002, 0.058 + j * 0.003],
            [-0.161 + j * 0.039, 0.056 + j * 0.002, 0.059 + j * 0.003],
          ],
          j === 2 ? brass : ink,
        );
    }
    const elbow = joint(arm, "Elbow " + s, 0, -0.25, 0);
    shell(
      elbow,
      [
        [-0.225, 0.033, 0.036],
        [-0.147, 0.043, 0.045],
        [-0.069, 0.054, 0.053],
        [0.019, 0.042, 0.042],
      ],
      teal,
    );
    shell(
      elbow,
      [
        [-0.21, 0.04, 0.042],
        [-0.18, 0.045, 0.046],
        [-0.097, 0.052, 0.056],
        [-0.084, 0.05, 0.053],
      ],
      s < 0 ? brass : ink,
      s < 0 ? metal : weave,
    );
    if (s < 0)
      for (let j = 0; j < 3; j++)
        cord(
          elbow,
          [
            [0.011, -0.193 + j * 0.027, 0.041],
            [-0.016, -0.181 + j * 0.027, 0.044],
            [-0.037, -0.169 + j * 0.027, 0.032],
            [-0.046, -0.163 + j * 0.027, 0.011],
          ],
          0.0037,
          0xffcda0,
          light,
        );
    oval(elbow, [0, -0.245, -0.006], [0.035, 0.055, 0.031], ink);
    for (let j = 0; j < 4; j++)
      oval(
        elbow,
        [(j - 1.5) * 0.014, -0.281, -0.014],
        [0.009, 0.028 - j * 0.002, 0.013],
        j === 0 ? flesh : ink,
        j === 0 ? skin : weave,
      );
    oval(elbow, [-s * 0.029, -0.25, -0.025], [0.013, 0.029, 0.015], ink);
    return { thigh, shin, foot, arm, elbow, s };
  });
  for (const side of [-1, 1]) {
    for (let k = 0; k < 4; k++) {
      const h = 0.14 + k * 0.047;
      cord(
        chest,
        [
          [side * 0.02, h, 0.135],
          [side * 0.096, h + 0.034, 0.127],
          [side * 0.151, h + 0.06, 0.086],
        ],
        0.004,
        brass,
        metal,
      );
      oval(
        chest,
        [side * 0.105, h + 0.036, 0.127],
        [0.009, 0.009, 0.007],
        k === 3 ? 0xffa238 : brass,
        k === 3 ? light : metal,
      );
    }
    for (let k = 0; k < 4; k++)
      oval(
        hips,
        [side * (0.032 + k * 0.024), 0.056, 0.128],
        [0.009, 0.031, 0.011],
        brass,
        metal,
      );
  }
  const cyan = mat(0.25, 0.12);
  cyan.emissive.setHex(tracker ? 0xe7a331 : medic ? 0x5fd6ff : 0x46fff1);
  const panel = (
    g: THREE.Group,
    p: Point,
    size: Point,
    color: number,
    m = metal,
    tilt = 0,
  ) => {
    add(
      g,
      (Math.min(...size) < 0.012
        ? new THREE.BoxGeometry(...size)
        : new RoundedBoxGeometry(...size, 1, 0.009)
      )
        .rotateZ(tilt)
        .translate(...p),
      color,
      m,
    );
  };
  // The tracker wears a woven cowl, side plumes and a braided topknot.
  if (tracker) {
    for (let j = -3; j <= 3; j++) {
      const a = j * 0.24;
      cord(
        head,
        [
          [0.04 * Math.sin(a), 0.255, 0.02],
          [0.065 * Math.sin(a), 0.345 + 0.013 * Math.cos(j), 0.071],
          [0.1 * Math.sin(a), 0.315, 0.128],
          [0.12 * Math.sin(a), 0.171, 0.16],
          [0.13 * Math.sin(a), 0.045, 0.16],
          [0.12 * Math.sin(a), -0.078 + 0.016 * j, 0.215],
        ],
        0.014,
        j % 2 ? 0x30222c : 0x4a3432,
      );
      oval(
        head,
        [0.12 * Math.sin(a), -0.07 + 0.016 * j, 0.213],
        [0.016, 0.021, 0.016],
        j % 2 ? brass : jade,
        metal,
      );
    }
    for (const s of [-1, 1]) {
      for (let k = 0; k < 3; k++)
        cord(
          head,
          [
            [s * 0.022, 0.15 - k * 0.011, -0.102],
            [s * 0.048, 0.139 - k * 0.01, -0.092],
            [s * 0.072, 0.148 - k * 0.01, -0.071],
          ],
          0.0036,
          k === 1 ? lip : teal,
        );
      for (let j = 0; j < 4; j++)
        oval(
          head,
          [s * (0.104 + j * 0.011), 0.216 - j * 0.013, 0.061],
          [0.019, 0.082, 0.014],
          j % 2 ? jade : teal,
          weave,
          -s * (0.44 + j * 0.19),
        );
      oval(head, [s * 0.105, 0.143, 0.014], [0.014, 0.046, 0.018], bone, metal);
    }
    oval(head, [0, 0.206, -0.09], [0.014, 0.024, 0.008], lip, cyan);
  } else if (explorer) {
    // Broken facets follow the brow, jaw and ear cups instead of a spherical dome.
    function bucket(rows: Section[], color: number, material: THREE.Material) {
      const shape = [
        [1, 0.51],
        [0.68, 0.95],
        [0.29, 1],
        [-0.29, 1],
        [-0.68, 0.95],
        [-1, 0.51],
        [-1, -0.45],
        [-0.72, -0.84],
        [-0.32, -1],
        [0.32, -1],
        [0.72, -0.84],
        [1, -0.45],
      ];
      const data: number[] = [],
        idx: number[] = [];
      for (const [y, w, d, z = 0] of rows) {
        for (const [u, v] of shape)
          data.push(u * w, y + 0.012 * (v + 0.15) * Math.abs(u), z + v * d);
      }
      for (let j = 1; j < rows.length; j++)
        for (let k = 0; k < 12; k++) {
          const a = (j - 1) * 12 + k,
            b = (j - 1) * 12 + ((k + 1) % 12);
          idx.push(a, a + 12, b, b, a + 12, b + 12);
        }
      const end = (rows.length - 1) * 12;
      for (let k = 1; k < 11; k++)
        idx.push(0, k, k + 1, end, end + k + 1, end + k);
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(data, 3));
      g.setIndex(idx);
      const hard = g.toNonIndexed();
      hard.computeVertexNormals();
      add(head, hard, color, material);
      g.dispose();
    }
    bucket(
      [
        [0.023, 0.07, 0.086],
        [0.074, 0.096, 0.125, -0.015],
        [0.153, 0.111, 0.122],
        [0.24, 0.115, 0.122],
        [0.284, 0.094, 0.097],
      ],
      ink,
      weave,
    );
    bucket(
      [
        [0.11, 0.105, 0.135, -0.014],
        [0.158, 0.116, 0.145, -0.014],
        [0.207, 0.118, 0.14, -0.014],
      ],
      0x14232a,
      metal,
    );
    bucket(
      [
        [0.197, 0.129, 0.157, -0.015],
        [0.212, 0.13, 0.153, -0.016],
        [0.261, 0.114, 0.119],
        [0.304, 0.079, 0.086],
        [0.309, 0.062, 0.062],
      ],
      0x88775a,
      glaze,
    );
    bucket(
      [
        [0.192, 0.131, 0.156, -0.017],
        [0.204, 0.131, 0.156, -0.017],
      ],
      ink,
      metal,
    );
    bucket(
      [
        [0.06, 0.103, 0.137, -0.015],
        [0.085, 0.105, 0.139, -0.012],
        [0.114, 0.091, 0.125, -0.016],
      ],
      teal,
      glaze,
    );
    panel(head, [0, 0.148, 0.13], [0.161, 0.061, 0.031], ink, metal);
    panel(head, [0, 0.148, 0.151], [0.119, 0.025, 0.014], 0x665942, glaze);
    panel(head, [0.033, 0.149, 0.161], [0.03, 0.007, 0.007], lip, light);
    panel(head, [0, 0.153, -0.162], [0.071, 0.009, 0.005], 0xb7e3df, glaze);
    for (const s of [-1, 1]) {
      panel(
        head,
        [s * 0.116, 0.142, 0.003],
        [0.041, 0.109, 0.095],
        0x584b3d,
        glaze,
        s * 0.14,
      );
      panel(head, [s * 0.136, 0.146, 0.006], [0.016, 0.059, 0.066], ink, metal);
      panel(
        head,
        [s * 0.061, 0.093, -0.132],
        [0.03, 0.059, 0.037],
        jade,
        glaze,
        -s * 0.48,
      );
      cord(
        head,
        [
          [s * 0.095, 0.156, 0.096],
          [s * 0.074, 0.082, 0.114],
          [s * 0.089, 0.039, 0.08],
        ],
        0.008,
        0x614430,
        weave,
      );
      cord(
        head,
        [
          [s * 0.044, 0.226, 0.127],
          [s * 0.039, 0.27, 0.112],
          [s * 0.032, 0.313, 0.073],
          [s * 0.032, 0.314, -0.078],
          [s * 0.053, 0.224, -0.161],
        ],
        0.007,
        ink,
        weave,
      );
      for (let j = 0; j < 3; j++)
        panel(
          head,
          [s * (0.018 + j * 0.011), 0.089, -0.154],
          [0.006, 0.025, 0.008],
          ink,
          metal,
          -s * 0.25,
        );
    }
    for (let i = 0; i < 4; i++) {
      const y = 0.375 + i * 0.03;
      shell(
        chest,
        [
          [y, 0.196 - i * 0.023, 0.137, -0.007, -0.027 + i * 0.008],
          [y + 0.024, 0.208 - i * 0.02, 0.147, -0.007, -0.027 + i * 0.008],
          [y + 0.04, 0.167 - i * 0.015, 0.115, -0.009, -0.02],
        ],
        i % 2 ? 0x872e21 : scarlet,
        weave,
      );
      cord(
        chest,
        [
          [-0.19 + i * 0.015, y + 0.019, 0.055],
          [-0.124, y - 0.012, 0.135],
          [0.01, y + 0.017, 0.146],
          [0.114, y + 0.041, 0.082],
        ],
        0.009,
        i % 2 ? 0x702b20 : 0xc95a34,
        weave,
      );
    }
  } else {
    // Salvage helmet, split ceramic crown and pressure seal.
    shell(
      head,
      [
        [0.028, 0.08, 0.085],
        [0.068, 0.119, 0.123],
        [0.18, 0.13, 0.139],
        [0.238, 0.128, 0.133],
        [0.29, 0.105, 0.112],
        [0.32, 0.064, 0.076],
        [0.33, 0.024, 0.03],
      ],
      ink,
      glaze,
    );
    shell(
      head,
      [
        [0.092, 0.119, 0.134, -0.014],
        [0.145, 0.133, 0.151, -0.012],
        [0.218, 0.133, 0.14, -0.009],
      ],
      0x123741,
      metal,
    );
    shell(
      head,
      [
        [0.21, 0.139, 0.153, -0.009],
        [0.233, 0.135, 0.142],
        [0.292, 0.109, 0.12],
        [0.328, 0.06, 0.07],
        [0.334, 0.015, 0.024],
      ],
      bone,
      glaze,
    );
    shell(
      head,
      [
        [0.202, 0.139, 0.154, -0.01],
        [0.215, 0.14, 0.154, -0.01],
      ],
      brass,
      metal,
    );
    shell(
      head,
      [
        [0.013, 0.089, 0.087],
        [0.032, 0.103, 0.105],
        [0.068, 0.121, 0.132],
      ],
      teal,
      metal,
    );
    for (let k = -2; k <= 2; k++)
      panel(
        head,
        [k * 0.031, 0.146, 0.14 - Math.abs(k) * 0.005],
        [0.025, 0.012, 0.009],
        k === 0 ? lip : 0x65fff1,
        k === 0 ? light : cyan,
      );
    // A curved glass highlight and the lower breathing grille catch the front light.
    for (const s of [-1, 1]) {
      cord(
        head,
        [
          [0, 0.174, -0.163],
          [s * 0.058, 0.176, -0.148],
          [s * 0.099, 0.184, -0.11],
          [s * 0.126, 0.193, -0.065],
        ],
        0.0048,
        medic ? 0x9fe7ff : 0xffc384,
        medic ? cyan : light,
      );
      cord(
        head,
        [
          [s * 0.024, 0.088, -0.151],
          [s * 0.074, 0.099, -0.13],
          [s * 0.116, 0.138, -0.082],
        ],
        0.008,
        brass,
        glaze,
      );
      panel(
        head,
        [s * 0.074, 0.081, -0.111],
        [0.044, 0.051, 0.039],
        bone,
        glaze,
        s * 0.45,
      );
    }
    panel(head, [0, 0.067, -0.131], [0.095, 0.055, 0.033], ink, glaze);
    for (let i = -2; i <= 2; i++)
      panel(
        head,
        [i * 0.016, 0.067, -0.149],
        [0.007, 0.033, 0.008],
        brass,
        metal,
      );
  }
  for (const s of [-1, 1]) {
    if (medic) {
      oval(head, [s * 0.124, 0.15, 0.016], [0.025, 0.074, 0.071], brass, metal);
      oval(head, [s * 0.142, 0.15, 0.016], [0.014, 0.055, 0.051], ink, glaze);
      oval(head, [s * 0.155, 0.15, 0.016], [0.005, 0.02, 0.02], bone, cyan);
      cord(
        head,
        [
          [s * 0.04, 0.223, 0.14],
          [s * 0.044, 0.291, 0.103],
          [s * 0.04, 0.33, 0.01],
          [s * 0.038, 0.31, -0.087],
          [s * 0.04, 0.227, -0.155],
        ],
        0.011,
        scarlet,
        glaze,
      );
      cord(
        head,
        [
          [s * 0.116, 0.136, 0.062],
          [s * 0.101, 0.068, 0.115],
          [s * 0.064, 0.024, 0.112],
          [s * 0.08, -0.041, 0.117],
        ],
        0.012,
        ink,
        metal,
      );
    }
    // Cut the front breastplate into overlapping sections with a raised edge.
    for (let i = 0; i < 4; i++) {
      const y = 0.104 + i * 0.067,
        w = 0.105 + i * 0.017,
        h = 0.077,
        x = s * (w * 0.5 + 0.008),
        z = -0.109 - i * 0.011;
      panel(
        chest,
        [x, y, z],
        [w, h, 0.041],
        i === 3 ? bone : i % 2 ? teal : jade,
        glaze,
        s * 0.15,
      );
      panel(
        chest,
        [x, y - 0.031, z - 0.023],
        [w * 0.94, 0.009, 0.007],
        i === 3 ? brass : ink,
        metal,
        s * 0.15,
      );
      oval(
        chest,
        [s * (w - 0.01), y + 0.016, z - 0.023],
        [0.007, 0.007, 0.004],
        brass,
        metal,
      );
    }
    cord(
      chest,
      [
        [s * 0.155, 0.385, -0.063],
        [s * 0.147, 0.352, -0.139],
        [s * 0.118, 0.261, -0.155],
        [s * 0.098, 0.191, -0.143],
        [s * 0.111, 0.075, -0.101],
      ],
      0.015,
      0x855037,
      weave,
    );
    panel(
      chest,
      [s * 0.126, 0.289, -0.166],
      [0.047, 0.044, 0.022],
      brass,
      metal,
      -s * 0.32,
    );
    panel(
      chest,
      [s * 0.126, 0.289, -0.179],
      [0.028, 0.021, 0.007],
      ink,
      glaze,
      -s * 0.32,
    );
    panel(
      hips,
      [s * 0.109, 0.024, -0.105],
      [0.078, 0.097, 0.063],
      0x654233,
      weave,
      s * 0.085,
    );
    panel(
      hips,
      [s * 0.109, 0.048, -0.141],
      [0.079, 0.035, 0.015],
      0xaa754a,
      weave,
      s * 0.085,
    );
    panel(hips, [s * 0.109, 0.031, -0.151], [0.018, 0.024, 0.009], brass);
    panel(
      chest,
      [s * 0.103, 0.225, 0.153],
      [0.048, 0.238, 0.083],
      0x925332,
      glaze,
      s * -0.12,
    );
    for (let k = 0; k < 5; k++)
      panel(
        chest,
        [s * (0.095 + k * 0.005), 0.144 + k * 0.041, 0.196],
        [0.054, 0.013, 0.012],
        k === 4 ? brass : ink,
      );
    panel(
      hips,
      [s * 0.148, 0.012, 0.108],
      [0.091, 0.122, 0.069],
      0x694333,
      weave,
      s * 0.12,
    );
    panel(
      hips,
      [s * 0.148, 0.041, 0.146],
      [0.093, 0.046, 0.014],
      0xb18157,
      weave,
      s * 0.12,
    );
    panel(hips, [s * 0.148, 0.02, 0.155], [0.021, 0.032, 0.009], brass);
  }
  if (explorer) {
    // Packed canvas bulges behind the tension straps. The side pouch and flask differ in mass.
    const hide = 0x68432c,
      edge = 0x392b23,
      flax = 0xc6ac79;
    function pack(p: Point, size: Point, color: number, tilt = 0) {
      const geo = new RoundedBoxGeometry(...size, 4, Math.min(...size) * 0.29);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i),
          y = pos.getY(i),
          z = pos.getZ(i);
        const fold =
          Math.sin(y * 91 + x * 18) * 0.003 + Math.sin(x * 48 + y * 35) * 0.003;
        const strap = Math.exp(-((Math.abs(x) - 0.09) ** 2) / 0.00018);
        pos.setXYZ(
          i,
          x * (1 + fold * 0.43),
          y + fold * 0.38,
          z * (1 + 0.1 * Math.cos(x * 19) + fold * 8 - 0.12 * strap),
        );
      }
      geo.computeVertexNormals();
      add(chest, geo.rotateZ(tilt).translate(...p), color, weave);
    }
    pack([0, 0.219, 0.205], [0.326, 0.374, 0.191], 0x827048, -0.024);
    pack([0, 0.331, 0.245], [0.325, 0.142, 0.163], 0xad9360, -0.032);
    pack([0.017, 0.157, 0.31], [0.235, 0.163, 0.081], 0x967245, 0.032);
    pack([0.015, 0.217, 0.346], [0.249, 0.071, 0.036], 0x795338, 0.032);
    cord(
      chest,
      [
        [-0.14, 0.313, 0.305],
        [-0.103, 0.291, 0.32],
        [0.01, 0.282, 0.34],
        [0.116, 0.29, 0.321],
        [0.146, 0.309, 0.304],
      ],
      0.006,
      hide,
    );
    for (const s of [-1, 1]) {
      const x = s * 0.092;
      cord(
        chest,
        [
          [x, 0.054, 0.154],
          [x, 0.048, 0.286],
          [x, 0.089, 0.348],
          [x, 0.208, 0.365],
          [x, 0.291, 0.33],
          [x, 0.367, 0.324],
          [x, 0.397, 0.217],
          [x, 0.381, 0.149],
        ],
        0.014,
        edge,
      );
      panel(chest, [x, 0.177, 0.364], [0.029, 0.166, 0.017], hide, weave);
      panel(chest, [x, 0.216, 0.379], [0.043, 0.045, 0.013], brass, metal);
      panel(chest, [x, 0.216, 0.387], [0.026, 0.024, 0.006], edge, weave);
      panel(chest, [x, 0.217, 0.392], [0.029, 0.008, 0.008], bone, metal);
      for (let i = 0; i < 4; i++)
        panel(
          chest,
          [x, 0.099 + i * 0.018, 0.374],
          [0.005, 0.007, 0.003],
          edge,
          weave,
        );
      for (let i = 0; i < 6; i++)
        panel(
          chest,
          [s * (0.008 + 0.011 * i), 0.206, 0.369],
          [0.007, 0.003, 0.004],
          flax,
          weave,
        );
    }
    pack([-0.165, 0.16, 0.233], [0.104, 0.19, 0.129], 0x59462f, 0.095);
    panel(chest, [-0.167, 0.19, 0.303], [0.088, 0.04, 0.02], hide, weave);
    panel(chest, [-0.167, 0.172, 0.315], [0.024, 0.029, 0.009], brass, metal);
    shell(
      chest,
      [
        [0.066, 0.034, 0.034, 0.223, 0.175],
        [0.089, 0.048, 0.049, 0.223, 0.175],
        [0.232, 0.049, 0.05, 0.223, 0.175],
        [0.262, 0.025, 0.024, 0.223, 0.175],
        [0.289, 0.025, 0.024, 0.223, 0.175],
      ],
      0x59817a,
      glaze,
    );
    for (const y of [0.11, 0.21, 0.28])
      shell(
        chest,
        [
          [y, 0.052, 0.052, 0.223, 0.175],
          [y + 0.023, 0.052, 0.052, 0.223, 0.175],
        ],
        y > 0.25 ? brass : hide,
        y > 0.25 ? metal : weave,
      );
    const roll = new THREE.CylinderGeometry(0.059, 0.063, 0.369, 18, 1)
      .rotateZ(Math.PI / 2)
      .rotateY(0.06)
      .translate(0, 0.058, 0.249);
    add(chest, roll, 0x666c56, weave);
    for (const x of [-0.13, 0.129])
      add(
        chest,
        new THREE.CylinderGeometry(0.064, 0.064, 0.032, 16)
          .rotateZ(Math.PI / 2)
          .translate(x, 0.058, 0.249 - x * 0.06),
        edge,
        weave,
      );
    panel(
      chest,
      [0.115, 0.356, 0.273],
      [0.071, 0.158, 0.083],
      ink,
      metal,
      -0.11,
    );
    panel(chest, [0.121, 0.387, 0.321], [0.05, 0.035, 0.012], teal, glaze);
    panel(chest, [0.121, 0.39, 0.328], [0.035, 0.009, 0.005], 0x80e2d7, cyan);
    cord(
      chest,
      [
        [0.132, 0.405, 0.267],
        [0.144, 0.5, 0.264],
        [0.163, 0.615, 0.27],
      ],
      0.005,
      ink,
      metal,
    );
    panel(chest, [0.16, 0.61, 0.27], [0.013, 0.037, 0.013], hide, glaze);
    panel(
      chest,
      [0, 0.334, 0.336],
      [0.101, 0.05, 0.007],
      0xd1ad76,
      weave,
      -0.03,
    );
    for (let i = 0; i < 3; i++)
      panel(
        chest,
        [-0.028 + i * 0.027, 0.335, 0.342],
        [0.012, 0.031, 0.005],
        scarlet,
        weave,
        -0.41,
      );
    for (const { thigh, arm, s } of limbs) {
      for (let j = 0; j < 3; j++) {
        const y = -0.299 - j * 0.028;
        shell(
          thigh,
          [
            [y, 0.071, 0.073],
            [y + 0.012, 0.079, 0.079],
            [y + 0.029, 0.072, 0.076],
          ],
          j === 1 ? 0x41463d : 0x353b35,
          weave,
        );
      }
      cord(
        arm,
        [
          [s * 0.045, 0.018, 0.07],
          [s * 0.066, -0.059, 0.056],
          [s * 0.06, -0.122, 0.021],
          [s * 0.048, -0.212, 0.008],
        ],
        0.006,
        hide,
      );
    }
  } else {
    panel(chest, [0, 0.232, 0.161], [0.19, 0.297, 0.097], ink);
    panel(chest, [0, 0.245, 0.21], [0.16, 0.237, 0.037], bone, glaze);
    panel(chest, [0, 0.243, 0.23], [0.127, 0.204, 0.021], teal);
    for (let i = 0; i < 5; i++)
      panel(chest, [0, 0.163 + i * 0.017, 0.244], [0.095, 0.009, 0.009], ink);
    for (const [r, z, c, m] of [
      [0.072, 0.245, brass, metal],
      [0.06, 0.258, ink, glaze],
      [0.044, 0.265, 0x66ffff, cyan],
      [0.033, 0.268, ink, metal],
      [0.015, 0.273, bone, cyan],
    ] as const)
      add(
        chest,
        new THREE.CylinderGeometry(r, r, 0.012, 32)
          .rotateX(Math.PI / 2)
          .translate(0, 0.298, z),
        c,
        m,
      );
  }
  for (const { thigh, shin, arm, s } of limbs) {
    for (let i = 0; i < 3; i++) {
      panel(
        arm,
        [s * 0.029, -0.012 - i * 0.036, 0.093 - i * 0.009],
        [0.11, 0.039, 0.025],
        i === 1 ? brass : teal,
        metal,
        s * 0.18,
      );
      panel(
        shin,
        [0, -0.1 - i * 0.045, 0.075],
        [0.092, 0.028, 0.016],
        i === 0 ? brass : jade,
        metal,
        s * 0.09,
      );
    }
    panel(
      thigh,
      [s * 0.063, -0.162, 0.066],
      [0.087, 0.154, 0.051],
      0x574339,
      weave,
      s * 0.1,
    );
    panel(
      thigh,
      [s * 0.065, -0.13, 0.095],
      [0.091, 0.043, 0.015],
      0xb4895e,
      glaze,
    );
  }
  panel(hips, [0, 0.038, -0.119], [0.091, 0.061, 0.021], brass);
  panel(hips, [0, 0.038, -0.132], [0.054, 0.034, 0.009], ink);
  panel(chest, [0, 0.28, -0.165], [0.068, 0.133, 0.044], ink);
  if (medic) {
    // Split rescue mark and shoulder-mounted triage pack.
    panel(chest, [0, 0.286, -0.19], [0.057, 0.089, 0.018], bone, glaze);
    for (const s of [-1, 1]) {
      panel(
        chest,
        [s * 0.015, 0.286, -0.201],
        [0.01, 0.058, 0.008],
        brass,
        glaze,
      );
      panel(
        chest,
        [s * 0.143, 0.305, 0.176],
        [0.094, 0.305, 0.107],
        bone,
        glaze,
      );
      for (let j = 0; j < 3; j++)
        panel(
          chest,
          [s * 0.143, 0.238 + j * 0.053, 0.234],
          [0.09, 0.017, 0.011],
          brass,
          glaze,
        );
      panel(head, [s * 0.019, 0.27, -0.13], [0.02, 0.076, 0.009], brass, glaze);
    }
    panel(chest, [0.145, 0.489, 0.173], [0.022, 0.154, 0.022], ink);
    oval(chest, [0.145, 0.563, 0.173], [0.013, 0.022, 0.013], lip, cyan);
  } else if (tracker) {
    for (const s of [-1, 1])
      for (let i = 0; i < 6; i++) {
        oval(
          chest,
          [s * (0.095 + i * 0.031), 0.388 - i * 0.017, -0.117 + i * 0.012],
          [0.028, 0.094 - i * 0.004, 0.022],
          i % 2 ? jade : teal,
          weave,
          s * (0.41 + i * 0.097),
        );
        oval(
          chest,
          [s * (0.095 + i * 0.031), 0.384 - i * 0.017, -0.14 + i * 0.012],
          [0.007, 0.051, 0.005],
          brass,
          glaze,
          s * (0.41 + i * 0.097),
        );
      }
    oval(chest, [0, 0.291, -0.185], [0.043, 0.066, 0.028], brass, metal);
    oval(chest, [0, 0.291, -0.208], [0.027, 0.045, 0.011], lip, cyan);
  } else {
    for (let i = 0; i < 5; i++)
      panel(
        chest,
        [0, 0.243 + i * 0.02, -0.191],
        [0.043, 0.01, 0.012],
        i < 2 ? brass : lip,
        i < 2 ? metal : cyan,
      );
  }
  for (const { thigh, shin, arm, foot, s } of limbs) {
    panel(
      arm,
      [s * 0.018, -0.011, -0.077],
      [0.097, 0.107, 0.044],
      s > 0 ? bone : teal,
      glaze,
      s * 0.16,
    );
    for (let j = 0; j < 3; j++) {
      panel(
        arm,
        [s * 0.018, -0.038 + j * 0.02, -0.101],
        [0.058, 0.009, 0.01],
        j === 2 ? brass : ink,
        metal,
        s * 0.16,
      );
      panel(
        shin,
        [0, -0.099 - j * 0.047, -0.066],
        [0.11 - j * 0.01, 0.043, 0.023],
        j === 0 ? bone : jade,
        glaze,
        s * 0.07,
      );
      panel(
        foot,
        [0, -0.04 - j * 0.017, -0.069 - j * 0.021],
        [0.085, 0.008, 0.016],
        0xb89165,
        weave,
        s * 0.14,
      );
    }
    panel(
      thigh,
      [s * 0.015, -0.251, -0.073],
      [0.104, 0.029, 0.022],
      brass,
      glaze,
      s * 0.13,
    );
    panel(shin, [0, -0.014, -0.081], [0.097, 0.077, 0.033], ink, glaze);
    panel(shin, [0, -0.01, -0.099], [0.07, 0.039, 0.009], brass);
  }
  for (const [g, materials] of batches)
    for (const [material, parts] of materials) {
      const mesh = new THREE.Mesh(mergeGeometries(parts), material);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      g.add(mesh);
      for (const geo of parts) geo.dispose();
    }
  let phase = 0,
    last = NaN,
    weight = 0,
    landing = 0,
    air = false,
    ready = 0;
  const hand = limbs[1].elbow;
  return {
    root,
    hand,
    animate(
      t: number,
      speed: number,
      airborne: boolean,
      pulse: number,
      aim = false,
      dash = 0,
      pitch = 0,
      rollPhase = 0,
      swimming = false,
    ) {
      const dt = Number.isFinite(last)
        ? THREE.MathUtils.clamp(t - last, 0, 0.1)
        : 0;
      if (t < last) {
        phase = weight = landing = ready = 0;
        air = false;
      }
      last = t;
      const run = THREE.MathUtils.smoothstep(speed, 3, 8);
      weight = THREE.MathUtils.damp(weight, Math.min(speed / 2, 1), 16, dt);
      if (air && !airborne) landing = 1;
      air = airborne;
      landing *= Math.exp(-dt * 10);
      ready =
        pulse > 0
          ? 1
          : THREE.MathUtils.damp(ready, aim ? 1 : 0, aim ? 20 : 6, dt);
      const old = Math.floor(phase * 2);
      if (!airborne) phase += (speed * dt) / (1.56 + run * 1.14);
      const step = old !== Math.floor(phase * 2);
      const swing = Math.sin(phase * tau) * weight,
        breath = Math.sin(t * 2.3);
      hips.position.set(
        0.029 * swing,
        0.886 -
          0.043 * weight +
          0.037 * weight * Math.sin(phase * tau * 2) -
          0.086 * landing -
          0.17 * dash,
        0,
      );
      hips.rotation.set(
        -tau * THREE.MathUtils.smoothstep(rollPhase, 0, 1),
        0.115 * weight * Math.cos(phase * tau),
        -0.042 * swing,
      );
      chest.rotation.set(
        -0.21 * run -
          0.36 * dash -
          0.16 * landing +
          0.012 * breath +
          0.09 * pulse,
        -hips.rotation.y * 1.65 + 0.28 * ready,
        0.069 * swing + 0.14 * dash,
      );
      head.rotation.set(
        0.14 * run + 0.16 * dash + pitch * 0.42,
        -chest.rotation.y * 0.8,
        -0.035 * swing,
      );
      chest.position.y = 0.076 + 0.004 * breath;
      for (const { thigh, shin, foot, arm, elbow, s } of limbs) {
        const u = (phase + (s < 0 ? 0.5 : 0)) % 1,
          contact = 0.48 - 0.17 * run;
        const lift = Math.max(
          0,
          Math.sin((Math.PI * (u - contact)) / (1 - contact)),
        );
        const sweep =
          u < contact
            ? 1 - (2 * u) / contact
            : -Math.cos((Math.PI * (u - contact)) / (1 - contact));
        const reach = (0.32 + 0.07 * run) * weight * sweep;
        const drop =
          hips.position.y - 0.177 - lift * (0.135 + 0.15 * run) * weight;
        const bend = Math.acos(Math.min(1, Math.hypot(drop, reach) / 0.728));
        thigh.rotation.x = airborne
          ? s < 0
            ? 1.03
            : -0.28
          : Math.atan2(reach, drop) + bend;
        shin.rotation.x = airborne ? -1.15 : -2 * bend;
        thigh.rotation.x = THREE.MathUtils.lerp(thigh.rotation.x, 1.83, dash);
        shin.rotation.x = THREE.MathUtils.lerp(shin.rotation.x, -2.2, dash);
        foot.rotation.x =
          -(thigh.rotation.x + shin.rotation.x) + lift * 0.34 * weight;
        const pump = -sweep * weight * (0.52 + 0.39 * run);
        arm.rotation.set(
          THREE.MathUtils.lerp(
            airborne ? 0.19 : pump,
            s > 0 ? 0.87 + pitch + 0.19 * pulse : 0.98 + pitch,
            ready,
          ),
          -0.15 * ready,
          s * (0.13 + (airborne ? 0.39 : 0) + 0.16 * dash) - 0.14 * ready,
        );
        arm.rotation.x = THREE.MathUtils.lerp(arm.rotation.x, 1.12, dash);
        elbow.rotation.x = THREE.MathUtils.lerp(
          0.23 + run * 0.8,
          0.84 - 0.27 * pulse,
          ready,
        );
      }
      if (swimming) {
        const stroke = t * (speed > 1 ? 5 : 2);
        head.rotation.x = 0.72;
        chest.rotation.z = 0.12 * Math.sin(stroke);
        for (const { thigh, shin, foot, arm, elbow, s } of limbs) {
          thigh.rotation.x = 0.12 + s * 0.35 * Math.sin(stroke);
          shin.rotation.x = -0.31 + s * 0.24 * Math.cos(stroke);
          foot.rotation.x = -0.61;
          if (!aim || s < 0) {
            arm.rotation.x = 1.3 + s * 0.63 * Math.sin(stroke * 0.5);
            arm.rotation.z = s * (0.68 + 0.34 * Math.cos(stroke * 0.5));
            elbow.rotation.x = 0.53 + 0.26 * Math.sin(stroke * 0.5);
          }
        }
      }
      tails.forEach((tail, i) => {
        tail.rotation.x =
          -0.22 - 0.82 * run - 0.41 * dash - 0.13 * Math.sin(t * 5 + i);
        tail.rotation.z = -0.31 + 0.1 * Math.sin(t * 3 + i) + 0.1 * swing;
      });
      cyan.emissiveIntensity = 0.68 + 0.13 * breath + pulse * 1.8;
      light.emissiveIntensity = 0.52 + pulse * 3.6;
      return step;
    },
  };
}
