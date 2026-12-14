import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import crownURL from "./grove.png?inline";
import leafURL from "./leaf.png?inline";
import flowerURL from "./bloom.png?inline";
import barkURL from "./cliff.png?inline";

const V = T.Vector3,
  circle = 2 * Math.PI;
const radial = (a: number, r: number, y: number) =>
  new V(Math.cos(a) * r, y, Math.sin(a) * r);
function branch(
  points: T.Vector3[],
  r: number,
  end: number,
  n = 12,
  sides = 7,
) {
  const path = new T.CatmullRomCurve3(points);
  const tube = new T.TubeGeometry(path, n, 1, sides, false);
  const { position, normal, uv } = tube.attributes;
  for (let j = 0; j <= n; j++) {
    const at = path.getPointAt(j / n);
    for (let k = 0; k <= sides; k++) {
      const i = j * (sides + 1) + k;
      const rr =
        (end + (r - end) * (1 - j / n) ** 1.37) *
        (1 + 0.081 * Math.cos((k * circle * 3) / sides + j * 0.5));
      const v = new V()
        .fromBufferAttribute(normal, i)
        .multiplyScalar(rr)
        .add(at);
      position.setXYZ(i, v.x, v.y, v.z);
      uv.setXY(i, k / sides, (j / n) * Math.max(0.4, path.getLength() / 18));
    }
  }
  return tube;
}
function combine(geos: T.BufferGeometry[]) {
  const merged = mergeGeometries(geos);
  for (const g of geos) g.dispose();
  return merged;
}
export function lanternGrove(
  scene: T.Scene,
  height: (x: number, z: number) => number,
  world: R.World,
) {
  let seed = 76038;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const load = (src: string) => {
    const tx = new T.TextureLoader().load(src);
    tx.colorSpace = T.SRGBColorSpace;
    tx.anisotropy = 2;
    return tx;
  };
  const bark = load(barkURL);
  bark.wrapS = bark.wrapT = T.RepeatWrapping;
  const trunkMat = new T.MeshStandardMaterial({
    map: bark,
    bumpMap: bark,
    bumpScale: 0.1,
    roughness: 0.95,
    color: 0xbb917e,
  });
  const crownMat = new T.MeshBasicMaterial({
    map: load(crownURL),
    side: T.DoubleSide,
    alphaTest: 0.47,
  });
  const leaves = new T.MeshBasicMaterial({
    map: load(leafURL),
    side: T.DoubleSide,
    alphaTest: 0.46,
  });
  const flowers = new T.MeshBasicMaterial({
    map: load(flowerURL),
    side: T.DoubleSide,
    alphaTest: 0.38,
  });
  const glow = new T.MeshBasicMaterial({ color: 0xffffff });
  const sap = new T.MeshBasicMaterial({ color: 0x7effe0 });
  const pod = new T.SphereGeometry(1, 6, 4);
  const billboard = new T.PlaneGeometry(1, 1, 4, 4).translate(0, 0.5, 0);
  const bp = billboard.attributes.position;
  for (let i = 0; i < bp.count; i++)
    bp.setZ(i, 0.27 * Math.pow(2 * bp.getX(i), 2) * bp.getY(i));
  const fern = new T.PlaneGeometry(1, 1, 2, 5),
    p = fern.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) + 0.5;
    p.setXYZ(
      i,
      p.getX(i) * 0.74,
      0.5 * y + 0.51 * Math.sin(y * 2.77),
      y * 0.87,
    );
  }
  const obj = new T.Object3D();
  type Plant = [T.Vector3, number, number, number, number, number, number];
  function scatter(g: T.BufferGeometry, mat: T.Material, plants: Plant[]) {
    const batch = new T.InstancedMesh(g, mat, plants.length);
    plants.forEach(([v, w, h, d, yaw, pitch, col], i) => {
      obj.position.copy(v);
      obj.scale.set(w, h, d);
      obj.rotation.set(pitch, yaw, 0, "YXZ");
      obj.updateMatrix();
      batch.setMatrixAt(i, obj.matrix);
      batch.setColorAt(i, new T.Color(col));
    });
    scene.add(batch);
    return batch;
  }
  function trunk(x: number, z: number, y: number, r: number, h: number) {
    world.createCollider(
      R.ColliderDesc.cylinder(h / 2, r).setTranslation(x, y + h / 2, z),
    );
  }
  // A single living archipelago of branches. The open space between the
  // trunks frames the amber seed high above the nursery.
  const origin = new V(12, height(12, -105), -105);
  const wood: T.BufferGeometry[] = [],
    veins: T.BufferGeometry[] = [];
  const treetops: Plant[] = [],
    lanterns: Plant[] = [];
  for (let j = 0; j < 10; j++) {
    const a = (j * circle) / 10;
    const h = 49 + 16 * Math.sin(a * 3) + rand() * 8;
    const radius = 34 + 12 * rand();
    const arc = [
      radial(a, 5, -5),
      radial(a + 0.2, 4.3, 8),
      radial(a + 0.61, 9, 23),
      radial(a + 1.2, 5, 37),
      radial(a + 1.5, 18, h - 4),
      radial(a + 1.97, radius, h),
    ];
    wood.push(branch(arc, 3.55, 0.52, 29, 12));
    const thread = arc.map((v, i) =>
      v.clone().add(radial(a + 0.71 + 0.29 * i, 4.22 - 0.7 * i, 0.3)),
    );
    veins.push(branch(thread, 0.15, 0.063, 32, 5));
    for (let k = 0; k < 3; k++) {
      const az = a + (k - 1) * 0.48,
        reach = 11 + rand() * 10;
      const foot = radial(az, reach, -1);
      foot.y = height(foot.x + origin.x, foot.z + origin.z) - origin.y - 1.8;
      wood.push(
        branch(
          [arc[1], radial(a, 6, 3), radial(az, reach * 0.7, 1), foot],
          2.22,
          0.18,
          14,
        ),
      );
    }
    for (let k = 0; k < 5; k++) {
      const angle = a + 1.85 + (rand() - 0.5) * 0.7;
      const tip = radial(
        angle,
        radius * (0.54 + rand() * 0.65),
        h + rand() * 10,
      );
      wood.push(branch([arc[3], arc[4], tip], 1.48, 0.17, 15));
      const base = tip.clone().add(origin);
      base.y -= 4;
      const scale = 14 + rand() * 14;
      const col = [0x89d3ca, 0xd6a1a0, 0xbdc677, 0x67dcaf][j % 4];
      for (let q = 0; q < 2; q++)
        treetops.push([
          base,
          scale * 1.42,
          scale * 0.76,
          scale,
          angle + q * 1.57,
          0.15,
          col,
        ]);
      for (let q = 0; q < 2; q++) {
        const low = tip
          .clone()
          .add(new V(rand() * 3 - 1, -4 - rand() * 21, rand() * 3 - 1));
        const via = tip
          .clone()
          .lerp(low, 0.6)
          .add(new V(1, 0, 1));
        wood.push(branch([tip, via, low], 0.098, 0.035, 8, 4));
        lanterns.push([
          low.clone().add(origin),
          0.26,
          0.83,
          0.26,
          0,
          0,
          k % 2 ? 0x5de8eb : 0xffcc61,
        ]);
      }
    }
  }
  const tree = new T.Mesh(combine(wood), trunkMat);
  const seams = new T.Mesh(combine(veins), sap);
  tree.position.copy(origin);
  seams.position.copy(origin);
  scene.add(tree, seams);
  trunk(origin.x, origin.z, origin.y, 6.4, 24);
  lanterns.push([
    origin.clone().add(new V(0, 24, 0)),
    3.3,
    7,
    3.3,
    0,
    0,
    0xffad59,
  ]);
  scatter(billboard, crownMat, treetops);
  const littleTree = combine([
    branch(
      [
        new V(0, -0.09, 0),
        new V(0.04, 0.17, 0),
        new V(0.02, 0.48, 0.02),
        new V(-0.16, 0.69, 0.07),
      ],
      0.089,
      0.012,
      9,
    ),
    branch(
      [new V(0.03, 0.24, 0), new V(-0.06, 0.4, 0), new V(-0.22, 0.51, -0.17)],
      0.046,
      0.014,
      5,
      5,
    ),
    branch(
      [new V(0.02, 0.31, 0), new V(0.12, 0.48, -0.07), new V(0.29, 0.65, 0.03)],
      0.048,
      0.013,
      5,
      5,
    ),
  ]);
  const paths = [
    [0, 220],
    [-100, 100],
    [100, 130],
    [-175, -45],
    [15, -80],
    [155, -150],
    [-120, -195],
    [210, 40],
    [60, 20],
  ];
  function clear(x: number, z: number) {
    if (Math.hypot(x - 12, z + 105) < 23) return true;
    if (Math.abs(x - 21 * Math.sin((220 - z) * 0.037)) < 4 && z > 65)
      return true;
    return paths.some(
      ([cx, cz]) => Math.hypot(x - cx, z - cz) < (cz === -80 ? 22 : 9),
    );
  }
  const lights: number[] = [];
  const cells: { x: number; z: number; near: T.Mesh[]; far: T.Mesh }[] = [];
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 8; j++) {
      const cx = -259 + i * 74,
        cz = -259 + j * 74;
      const crowns: Plant[] = [],
        trunks: Plant[] = [],
        tufts: Plant[] = [],
        blooms: Plant[] = [];
      for (let m = 0; m < 42; m++) {
        const x = cx + rand() * 74 - 37,
          z = cz + rand() * 74 - 37,
          y = height(x, z);
        const cover =
          0.52 +
          0.21 * Math.sin(x * 0.082 + z * 0.021) +
          0.18 * Math.cos(z * 0.116);
        if (y <= 0.02 || clear(x, z) || rand() > cover + 0.13) continue;
        const yaw = rand() * circle,
          size = 6 + cover * rand() ** 2 * 33,
          base = new V(x, y - 0.045 * size, z);
        const tint = [0x89b69f, 0x87c6ac, 0x639b85, 0xd5a06d, 0xbfc889][m % 5];
        for (let k = 0; k < 2; k++)
          crowns.push([base, size, size, size, yaw + 1.57 * k, 0.02, tint]);
        if (size > 14) {
          trunks.push([base, size, size, size, yaw, 0, 0xdbc4b4]);
          trunk(x, z, y, 0.044 * size, size * 0.45);
          for (let n = 0; n < 3; n++)
            lanterns.push([
              base
                .clone()
                .add(radial(yaw + n, 0.07 * size, 0.13 * size + 0.52 * n)),
              0.14,
              0.38,
              0.14,
              0,
              0,
              n === 0 ? 0xffa940 : 0x6df7df,
            ]);
        }
      }
      for (let m = 0; m < 114; m++) {
        const x = cx + rand() * 74 - 37,
          z = cz + rand() * 74 - 37,
          y = height(x, z);
        if (y < -0.05 || Math.hypot(x, z - 220) < 3) continue;
        const size = 0.76 + 1.66 * rand() ** 2,
          yaw = rand() * circle,
          base = new V(x, y - 0.07, z);
        for (let k = 0; k < 5; k++) {
          const f = size * (0.65 + rand() * 0.64);
          tufts.push([
            base,
            f,
            f,
            f,
            yaw + 1.257 * k,
            0.35 * rand(),
            k % 2 ? 0x62bcc2 : 0x8bb785,
          ]);
        }
        if (m % 3 === 0) {
          for (let k = 0; k < 2; k++)
            blooms.push([
              base,
              size,
              size * 1.32,
              size,
              yaw + 1.57 * k,
              0,
              0xffbb97,
            ]);
          for (let k = 0; k < 4; k++)
            lights.push(
              x + rand() * 5 - 2,
              y + 0.4 + rand() * 3,
              z + rand() * 5 - 2,
            );
        }
      }
      cells.push({
        x: cx,
        z: cz,
        far: scatter(billboard, crownMat, crowns),
        near: [
          scatter(littleTree, trunkMat, trunks),
          scatter(fern, leaves, tufts),
          scatter(billboard, flowers, blooms),
        ],
      });
    }
  // Low cups grow in winding colonies beside the nursery and the approach.
  const cups: Plant[] = [],
    stems: Plant[] = [],
    fringe: Plant[] = [];
  for (const [cx, cz, r] of [
    [0, 220, 5],
    [12, -105, 19],
    [-100, 100, 8],
    [100, 130, 9],
    [60, 20, 9],
    [-175, -45, 9],
    [155, -150, 9],
  ]) {
    for (let i = 0; i < 20; i++) {
      const a = (circle * i) / 20;
      const dx = cx + (r + rand() * 3) * Math.cos(a),
        dz = cz + (r + rand() * 3) * Math.sin(a);
      if (height(dx, dz) < 0 || Math.abs(dx - cx) < 2) continue;
      const color = i % 4 === 0 ? 0xffad54 : 0x61fff2;
      for (let j = 0; j < 6; j++) {
        const x = dx + rand() * 1.4,
          yz = dz + rand() * 1.5,
          y = height(x, yz),
          h = 0.12 + rand() ** 2 * 0.65;
        stems.push([
          new V(x, y + h * 0.41, yz),
          h * 0.065,
          h * 0.62,
          h * 0.065,
          0,
          0,
          0x9fad79,
        ]);
        cups.push([
          new V(x, y + h, yz),
          h * 0.37,
          h * 0.115,
          h * 0.37,
          rand(),
          0.25 * rand(),
          color,
        ]);
        lights.push(x, y + h + 0.1, yz);
        const size = 0.5 + 1.15 * rand();
        fringe.push([
          new V(x, y - 0.08, yz),
          size,
          size,
          size,
          rand() * circle,
          0.33,
          0x8fbedd,
        ]);
      }
    }
  }
  scatter(fern, leaves, fringe);
  scatter(pod, glow, cups);
  scatter(pod, trunkMat, stems);
  const bulbs = scatter(pod, glow, lanterns);
  const fireflies = new T.BufferGeometry();
  fireflies.setAttribute("position", new T.Float32BufferAttribute(lights, 3));
  const clock = { value: 0 },
    level = { value: 1 };
  const motes = new T.Points(
    fireflies,
    new T.ShaderMaterial({
      uniforms: { clock, level },
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      vertexShader: `uniform float clock,level;varying float shine;
  void main(){
    vec3 p=position;
    float seed=p.x*5.3+p.z;
    p+=vec3(cos(seed+clock*.6),sin(seed+clock*.9)*.54,sin(seed+clock*.6));
    vec4 mv=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*mv;
    gl_PointSize=clamp(82./max(1.,-mv.z),1.,22.);
    shine=level*(.55+.45*sin(seed+clock*2.))*(1.-smoothstep(16.,60.,-mv.z));
  }`,
      fragmentShader: `varying float shine;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(.67,1.,.62),shine*(1.-smoothstep(.05,.5,r)));}`,
    }),
  );
  scene.add(motes);
  return (t: number, cam: T.Camera, dim: boolean) => {
    clock.value = t;
    level.value = T.MathUtils.lerp(level.value, dim ? 0.15 : 1, 0.06);
    glow.color.setScalar(level.value * (1 + 0.18 * Math.sin(2 * t)));
    sap.color.setRGB(0.17, 1, 0.72).multiplyScalar(level.value);
    flowers.color.setScalar(0.42 + level.value * 0.66);
    const heroDistance = Math.hypot(
      cam.position.x - origin.x,
      cam.position.z - origin.z,
    );
    tree.visible = seams.visible = heroDistance < 340;
    bulbs.visible = level.value > 0.07;
    for (const cell of cells) {
      const d = Math.hypot(cam.position.x - cell.x, cam.position.z - cell.z);
      cell.far.visible = d < 204;
      for (const layer of cell.near) layer.visible = d < 106;
    }
  };
}
