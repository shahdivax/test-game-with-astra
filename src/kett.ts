import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

type P = [number, number, number];
export function kett(): { root: T.Group; animate: (t: number) => void } {
  const root = new T.Group(),
    body = new T.Group(),
    head = new T.Group(),
    tail = new T.Group();
  root.add(body);
  body.add(head, tail);
  head.position.set(0, 0.043, 0.149);
  tail.position.set(0, -0.01, -0.129);
  const bins = new Map<T.Group, T.BufferGeometry[][]>();
  const jade = 0x237f7b,
    light = 0x74ffe3,
    cream = 0xffdea0,
    coral = 0xd66134,
    midnight = 0x11273e;
  const plush = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.83,
    side: T.DoubleSide,
  });
  const glow = new T.MeshBasicMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  function add(g: T.Group, geo: T.BufferGeometry, col: number, lit = false) {
    if (!bins.has(g)) bins.set(g, [[], []]);
    const p = geo.attributes.position,
      tint = new T.Color(col);
    const colors = new Float32Array(p.count * 3);
    for (let j = 0; j < p.count; j++) {
      const k = lit
        ? 1
        : 0.83 + 0.17 * Math.sin(57 * p.getZ(j) + 22 * p.getY(j)) ** 2;
      colors.set([tint.r * k, tint.g * k, tint.b * k], j * 3);
    }
    geo.setAttribute("color", new T.BufferAttribute(colors, 3));
    geo.deleteAttribute("uv");
    bins.get(g)![+lit].push(geo);
  }
  function egg(
    g: T.Group,
    p: P,
    s: P,
    col: number,
    rx = 0,
    rz = 0,
    lit = false,
  ) {
    add(
      g,
      new T.SphereGeometry(1, 12, 9)
        .scale(...s)
        .rotateX(rx)
        .rotateZ(rz)
        .translate(...p),
      col,
      lit,
    );
  }
  function cord(
    g: T.Group,
    points: P[],
    radius: number,
    col: number,
    lit = false,
  ) {
    const curve = new T.CatmullRomCurve3(
      points.map((p) => new T.Vector3(...p)),
    );
    add(g, new T.TubeGeometry(curve, 14, radius, 5, false), col, lit);
  }
  egg(body, [0, 0, 0], [0.113, 0.104, 0.216], jade);
  egg(body, [0, -0.047, 0.019], [0.093, 0.07, 0.175], cream);
  egg(head, [0, 0, 0.015], [0.144, 0.123, 0.134], jade);
  egg(head, [0, -0.047, 0.112], [0.095, 0.052, 0.086], cream);
  egg(head, [0, -0.018, 0.149], [0.07, 0.033, 0.048], 0x5bafa0);
  cord(
    head,
    [
      [-0.066, -0.058, 0.161],
      [0, -0.063, 0.196],
      [0.066, -0.058, 0.161],
    ],
    0.0024,
    midnight,
  );
  for (let k = 0; k < 6; k++)
    egg(
      body,
      [0, 0.103 - k * 0.006, 0.068 - k * 0.043],
      [0.016, 0.044 - 0.004 * k, 0.024],
      coral,
      -0.61,
    );
  cord(
    tail,
    [
      [0, 0, 0],
      [0, -0.043, -0.107],
      [0.046, -0.06, -0.26],
      [0, 0.01, -0.405],
    ],
    0.023,
    jade,
  );
  const wings: T.Group[] = [],
    eyes: T.Group[] = [];
  for (const s of [-1, 1]) {
    const eye = new T.Group();
    eye.position.set(s * 0.093, 0.023, 0.103);
    head.add(eye);
    eyes.push(eye);
    egg(eye, [0, 0, 0], [0.052, 0.059, 0.043], midnight);
    egg(
      eye,
      [s * 0.012, 0, 0.026],
      [0.034, 0.042, 0.021],
      0xffaf38,
      0,
      0,
      true,
    );
    egg(eye, [s * 0.012, 0, 0.038], [0.021, 0.034, 0.015], 0x071623);
    egg(
      eye,
      [s * 0.004, 0.017, 0.052],
      [0.008, 0.009, 0.005],
      0xffffff,
      0,
      0,
      true,
    );
    egg(head, [s * 0.033, -0.009, 0.189], [0.007, 0.005, 0.006], midnight);
    for (let j = 0; j < 3; j++) {
      egg(
        head,
        [s * (0.106 + j * 0.022), 0.092 - j * 0.036, -0.048],
        [0.035, 0.077, 0.043],
        j === 0 ? coral : cream,
        -0.74,
        -s * 0.63,
      );
      egg(
        head,
        [s * (0.09 + j * 0.016), -0.043, 0.121 - j * 0.024],
        [0.008, 0.007, 0.008],
        light,
        0,
        0,
        true,
      );
      egg(
        body,
        [s * 0.092, -0.082, -0.048 + j * 0.044],
        [0.023, 0.027, 0.042],
        jade,
      );
    }
    cord(
      head,
      [
        [s * 0.057, 0.096, -0.032],
        [s * 0.102, 0.166, -0.092],
        [s * 0.161, 0.142, -0.207],
      ],
      0.007,
      cream,
    );
    egg(
      head,
      [s * 0.161, 0.142, -0.207],
      [0.011, 0.012, 0.023],
      light,
      0,
      0,
      true,
    );
    egg(
      tail,
      [s * 0.031, 0.014, -0.405],
      [0.042, 0.012, 0.083],
      coral,
      0.46,
      -s * 0.22,
    );
    egg(
      tail,
      [s * 0.03, 0.048, -0.462],
      [0.017, 0.009, 0.034],
      light,
      0.45,
      0,
      true,
    );
    const wing = new T.Group();
    body.add(wing);
    wings.push(wing);
    wing.position.set(0.064 * s, 0.041, 0.033);
    // Scalloped rays fan out from each shoulder. The outer membrane folds at the wrist.
    const points: P[] = [
      [0, 0, 0.066],
      [s * 0.179, 0.068, 0.123],
      [s * 0.321, 0.099, 0.081],
      [s * 0.477, 0.052, 0.018],
      [s * 0.344, 0.047, -0.049],
      [s * 0.348, 0.021, -0.122],
      [s * 0.23, 0.016, -0.108],
      [s * 0.202, -0.018, -0.186],
      [s * 0.103, -0.016, -0.112],
      [s * 0.04, -0.02, -0.134],
      [0, 0, -0.075],
    ];
    const center: P = [s * 0.119, 0.03, -0.003];
    for (let j = 0; j < points.length - 1; j++) {
      const geo = new T.BufferGeometry();
      geo.setAttribute(
        "position",
        new T.Float32BufferAttribute(
          [...center, ...points[j], ...points[j + 1]],
          3,
        ),
      );
      geo.setIndex([0, 1, 2]);
      geo.computeVertexNormals();
      add(
        wing,
        geo,
        [
          jade,
          0x50b79b,
          0x80cab2,
          0xf89b52,
          0xde693e,
          0xe68242,
          0xe65c37,
          0xc35242,
          0xe17947,
          jade,
        ][j],
      );
      if (j % 2 === 1) cord(wing, [[0, 0, 0], center, points[j]], 0.005, jade);
    }
    cord(wing, points.slice(0, 4), 0.012, jade);
    cord(wing, points.slice(3), 0.0035, light, true);
    for (let j = 0; j < 5; j++)
      egg(
        wing,
        [
          s * (0.18 + j * 0.041),
          0.074 + 0.021 * Math.sin(j * 0.75),
          0.126 - j * 0.013,
        ],
        [0.009, 0.008, 0.009],
        cream,
        0,
        0,
        true,
      );
  }
  for (const [group, parts] of bins)
    parts.forEach((pieces, i) => {
      if (!pieces.length) return;
      const mesh = new T.Mesh(mergeGeometries(pieces), i ? glow : plush);
      mesh.castShadow = !i;
      group.add(mesh);
      pieces.forEach((g) => g.dispose());
    });
  return {
    root,
    animate(t) {
      const flap = t * 12 + 0.4 * Math.sin(t * 4);
      body.position.y = 0.064 * Math.sin(t * 2.8) - 0.018 * Math.sin(flap);
      body.rotation.set(
        0.08 * Math.cos(t * 2.8),
        0.15 * Math.sin(t * 1.25),
        0.067 * Math.sin(t * 2.3),
      );
      tail.rotation.set(0.22 * Math.sin(t * 3.3), 0.39 * Math.sin(t * 2.5), 0);
      head.rotation.set(
        0.12 * Math.sin(t * 1.74),
        0.29 * Math.sin(t * 1.6),
        0.16 * Math.cos(t * 1.8),
      );
      for (let i = 0; i < 2; i++) {
        wings[i].rotation.set(
          0.19 * Math.cos(flap),
          0,
          (i * 2 - 1) * (0.18 + 0.67 * Math.sin(flap)),
        );
        eyes[i].scale.y =
          1 - 0.96 * Math.pow(Math.max(0, Math.cos(t * 1.63 + 0.43)), 160);
      }
    },
  };
}
