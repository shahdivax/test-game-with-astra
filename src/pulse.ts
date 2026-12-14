import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import plate from "./plate.png?inline";

export function pulseTool() {
  const root = new T.Group(),
    map = new T.TextureLoader().load(plate);
  map.colorSpace = T.SRGBColorSpace;
  const shell = new T.MeshStandardMaterial({
    map,
    vertexColors: true,
    roughness: 0.47,
    metalness: 0.35,
    bumpMap: map,
    bumpScale: 0.004,
  });
  const glow = new T.MeshBasicMaterial({ vertexColors: true });
  const groups: T.BufferGeometry[][] = [[], []];
  const dark = 0x283740,
    bone = 0xffe7bb,
    orange = 0xff5a17,
    cyan = 0x62fff8;
  function add(
    shape: T.BufferGeometry,
    x: number,
    y: number,
    z: number,
    c: number,
  ) {
    const geo = shape.index ? shape.toNonIndexed() : shape;
    geo.translate(x, y, z);
    const n = geo.attributes.position.count,
      colors = new Float32Array(3 * n),
      tint = new T.Color(c);
    for (let i = 0; i < n; i++) tint.toArray(colors, i * 3);
    geo.setAttribute("color", new T.BufferAttribute(colors, 3));
    groups[+(c === cyan)].push(geo);
  }
  function panel(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
  ) {
    add(new RoundedBoxGeometry(w, h, d, 2, 0.006), x, y, z, c);
  }
  panel(0, 0, 0, 0.077, 0.103, 0.39, dark);
  panel(0, 0.015, 0.046, 0.089, 0.079, 0.21, bone);
  panel(0, 0.065, 0.045, 0.052, 0.023, 0.18, dark);
  panel(0, 0.079, 0.09, 0.035, 0.005, 0.039, cyan);
  panel(0, -0.073, 0.045, 0.05, 0.11, 0.071, dark);
  for (const s of [-1, 1]) {
    panel(s * 0.046, 0.012, -0.107, 0.017, 0.086, 0.147, orange);
    panel(s * 0.056, 0.02, -0.112, 0.004, 0.016, 0.102, cyan);
    panel(s * 0.041, 0.019, 0.06, 0.013, 0.04, 0.095, dark);
    for (let i = 0; i < 5; i++)
      panel(s * 0.049, 0.021, 0.088 - i * 0.015, 0.005, 0.019, 0.007, cyan);
    panel(s * 0.039, -0.014, -0.255, 0.02, 0.053, 0.154, bone);
  }
  for (let i = 0; i < 11; i++) {
    const r = i % 3 === 0 ? 0.045 : 0.036;
    add(
      new T.CylinderGeometry(r, r, 0.015, 24).rotateX(Math.PI / 2),
      0,
      0,
      -0.19 - i * 0.015,
      i % 3 === 0 ? dark : cyan,
    );
  }
  for (let i = 0; i < 4; i++)
    panel(0, 0.059, -0.062 - i * 0.026, 0.074, 0.014, 0.014, bone);
  groups.forEach((parts, i) =>
    root.add(new T.Mesh(mergeGeometries(parts), i ? glow : shell)),
  );
  const muzzle = new T.Object3D();
  muzzle.position.z = -0.36;
  root.add(muzzle);
  return { root, muzzle };
}
