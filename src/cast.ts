import { surface as loadMap } from "./latchkey";
import leafURL from "./leaf.png?inline";
import groveURL from "./grove.png?inline";
import mossURL from "./cliff.png?inline";
import plateURL from "./plate.png?inline";
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

type Point = [number, number, number];
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const tau = Math.PI * 2;

export function structures(scene: THREE.Scene): (t: number) => void {
  let seed = 27139;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const surface = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.81,
    side: THREE.DoubleSide,
  });
  const tiles = new THREE.TextureLoader().load(plateURL);
  tiles.wrapS = tiles.wrapT = THREE.RepeatWrapping;
  tiles.colorSpace = THREE.SRGBColorSpace;
  const alloy = surface.clone();
  alloy.map = tiles;
  alloy.bumpMap = tiles;
  alloy.bumpScale = 0.05;
  const moss = loadMap(mossURL);
  const garden = surface.clone();
  garden.map = garden.bumpMap = moss;
  garden.bumpScale = 0.18;
  const glow = new THREE.MeshBasicMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
  });
  const batches: THREE.BufferGeometry[][] = [[], []];
  let origin = v(-7, 0, -4);

  function add(shape: THREE.BufferGeometry, color: string, lit = false) {
    const geometry = shape.index ? shape.toNonIndexed() : shape;
    if (geometry !== shape) shape.dispose();
    geometry.deleteAttribute("uv");
    geometry.translate(origin.x, origin.y, origin.z);
    const points = geometry.getAttribute("position");
    const colors: number[] = [];
    const tint = new THREE.Color(color);
    for (let i = 0; i < points.count; i += 3) {
      const grain = 0.92 + 0.12 * rand();
      for (let j = i; j < i + 3; j++) {
        const shade =
          grain *
          (0.93 + 0.07 * Math.sin(points.getY(j) * 2 + points.getX(j) * 0.9));
        colors.push(tint.r * shade, tint.g * shade, tint.b * shade);
      }
    }
    geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    batches[Number(lit)].push(geometry);
  }
  function finish(name: string) {
    batches.forEach((batch, i) => {
      if (!batch.length) return;
      const geo = mergeGeometries(batch);
      const metal = name.startsWith("Latchkey");
      if (metal || name.startsWith("Crooked")) {
        const p = geo.attributes.position,
          uv = [];
        for (let j = 0; j < p.count; j++)
          uv.push(
            (p.getZ(j) + p.getX(j) * 0.65) * 0.28,
            (p.getY(j) + p.getX(j) * 0.5) * 0.28,
          );
        geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      }
      const mesh = new THREE.Mesh(
        geo,
        i
          ? glow
          : metal
            ? alloy
            : name.startsWith("Crooked")
              ? garden
              : surface,
      );
      mesh.castShadow = metal;
      mesh.name = name;
      mesh.receiveShadow = !i;
      scene.add(mesh);
      batch.forEach((g) => g.dispose());
      batch.length = 0;
    });
  }
  function beam(
    a: Point,
    b: Point,
    bottom: number,
    top: number,
    color: string,
    sides = 7,
    lit = false,
  ) {
    const start = v(...a),
      end = v(...b);
    const direction = end.clone().sub(start);
    const geo = new THREE.CylinderGeometry(
      top,
      bottom,
      direction.length(),
      sides,
    );
    geo.applyQuaternion(
      new THREE.Quaternion().setFromUnitVectors(
        v(0, 1, 0),
        direction.normalize(),
      ),
    );
    geo.translate(...start.lerp(end, 0.5).toArray());
    add(geo, color, lit);
  }
  function strand(points: Point[], radius: number, color: string, sides = 6) {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => v(...p)));
    add(
      new THREE.TubeGeometry(curve, points.length * 3, radius, sides, false),
      color,
    );
  }
  function plate(a: Point, b: Point, c: Point, d: Point, color: string) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute(
      "position",
      new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3),
    );
    geo.computeVertexNormals();
    add(geo, color);
  }
  // Open fuselage. Each bay stops at a different torn seam.
  const hull = (angle: number, z: number, r = 1): Point => [
    Math.cos(angle) * 3.7 * r - z * 0.13,
    1.5 + Math.sin(angle) * 3.15 * r - z * 0.09,
    z,
  ];
  const seams = ["#a7aba0", "#728382", "#436166", "#c0ac83", "#384c51"];
  for (let bay = 0; bay < 5; bay++) {
    const z = -7 + 2.15 * bay;
    const start = 0.61 + 0.25 * rand(),
      end = 4.96 - 0.42 * rand();
    const ring = Array.from({ length: 18 }, (_, j) =>
      hull(start + ((end - start) * j) / 17, z),
    );
    strand(ring, 0.15, "#263e43");
    strand(
      ring.map(([x, y, d]): Point => [x, y, d + 0.14]),
      0.054,
      "#bd936c",
    );
    for (let j = 0; j < 12; j++) {
      const a = start + j * 0.34;
      if (a + 0.34 > end || rand() < 0.13) continue;
      const cut = j === 0 ? 0.6 + rand() * 1.3 : 2.09;
      plate(
        hull(a, z + 0.2),
        hull(a + 0.328, z + 0.2),
        hull(a + 0.31, z + 2.08),
        hull(a + 0.07, z + cut),
        seams[(bay + j) % 5],
      );
      if (j % 4 === 1)
        plate(
          hull(a + 0.04, z + 0.22, 1.006),
          hull(a + 0.12, z + 0.22, 1.006),
          hull(a + 0.12, z + 1.97, 1.006),
          hull(a + 0.04, z + 1.97, 1.006),
          "#b7623d",
        );
    }
  }
  // Cantilevered hatch above the left shoulder, with exposed wire and split skin.
  const rib: Point[] = [
    [-1, 1, 1],
    [0.3, 3.6, 1],
    [2.4, 5, 1],
    [4.8, 4.8, 0.8],
    [5.7, 4.35, 0.55],
  ];
  strand(rib, 0.21, "#273b40");
  strand(
    rib.map(([x, y, z]): Point => [x, y + 0.19, z - 0.09]),
    0.08,
    "#caab7c",
  );
  for (let j = 1; j < rib.length; j++) {
    const a = rib[j - 1],
      b = rib[j];
    plate(
      a,
      b,
      [b[0] - 0.2, b[1] + 0.06, b[2] - 1.4 + rand()],
      [a[0], a[1] + 0.08, a[2] - 1.2],
      "#74827a",
    );
  }
  for (let j = 0; j < 6; j++) {
    const x = 2.2 + j * 0.46;
    strand(
      [
        [x, 4.76, 0.8],
        [x + 0.1, 4.1 - rand(), 0.7],
        [x + 0.3, 3.65 - rand(), 0.4],
      ],
      0.018 + j * 0.003,
      j % 2 ? "#ba784c" : "#293638",
      4,
    );
  }
  for (let j = 0; j < 11; j++) {
    const a = (j * tau) / 11;
    beam(
      [-1.9 + Math.cos(a), 1.25 + Math.sin(a), 3.25],
      [-1.9 + Math.cos(a) * 0.8, 1.25 + Math.sin(a) * 0.8, 1.75],
      0.16,
      0.22,
      "#637577",
    );
  }
  beam([-1.9, 1.25, 1.3], [-1.9, 1.25, 3.02], 1.15, 0.87, "#303b3b", 16);
  beam([-1.9, 1.25, 3.03], [-1.9, 1.25, 3.05], 0.36, 0.37, "#ee753b", 16, true);
  finish("Latchkey • broken pressure bays");

  origin = v(8 * Math.sin(-120 / 24), 0, -120);
  const spine: Point[] = [
    [-32, -4, -1],
    [-25, 4, 0],
    [-20, 18, -4],
    [-15, 25, -2],
    [-6, 27, 2],
    [3, 24, 1],
    [12, 21, -2],
    [19, 14, -4],
    [23, 4, -1],
    [30, -3, 3],
  ];
  const arch = new THREE.CatmullRomCurve3(spine.map((p) => v(...p)));
  const bark = ["#b2ba84", "#c6cb86", "#ffdd9a", "#e5c6a3", "#dec59a"];
  for (let j = 0; j < 12; j++) {
    const points: Point[] = [];
    for (let k = 0; k <= 32; k++) {
      const t = k / 32,
        p = arch.getPoint(t),
        n = arch.getTangent(t);
      const angle = (j * tau) / 12 + t * 7 + 0.3 * Math.sin(t * 12 + j);
      const depth = 1.7 + 0.9 * Math.cos(t * 11) + 2.4 * Math.pow(2 * t - 1, 4);
      points.push([
        p.x - n.y * Math.cos(angle) * depth,
        p.y + n.x * Math.cos(angle) * depth,
        p.z + depth * Math.sin(angle),
      ]);
    }
    strand(points, 0.54 + 0.39 * rand(), bark[j % 5], 7);
  }
  // Crown and pendant epiphytes share two draw calls across the span.
  const cards = (url: string, capacity: number) => {
    const map = loadMap(url);
    const blade = new THREE.PlaneGeometry(1, 1, 2, 4).translate(0, 0.5, 0);
    const p = blade.attributes.position;
    for (let i = 0; i < p.count; i++)
      p.setZ(i, 0.24 * p.getY(i) ** 2 - 0.17 * p.getX(i) ** 2);
    blade.computeVertexNormals();
    const mesh = new THREE.InstancedMesh(
      blade,
      new THREE.MeshBasicMaterial({
        map,
        alphaTest: 0.42,
        side: THREE.DoubleSide,
      }),
      capacity,
    );
    mesh.count = 0;
    scene.add(mesh);
    const pose = new THREE.Object3D();
    return (
      x: number,
      y: number,
      z: number,
      h: number,
      yaw: number,
      bend: number,
    ) => {
      pose.position.set(x, y, z).add(origin);
      pose.rotation.set(0.25 * rand(), yaw, bend, "YXZ");
      pose.scale.set(h * (0.75 + 0.4 * rand()), h, h);
      pose.updateMatrix();
      mesh.setMatrixAt(mesh.count, pose.matrix);
      mesh.setColorAt(
        mesh.count++,
        new THREE.Color(0xaedfb8).multiplyScalar(0.32 + rand() * 0.65),
      );
    };
  };
  const frond = cards(leafURL, 1600),
    crown = cards(groveURL, 128);
  const lights: number[] = [];
  for (let j = 0; j < 68; j++) {
    const t = 0.19 + rand() * 0.62,
      p = arch.getPoint(t);
    const depth = 1.7 + 0.9 * Math.cos(t * 11) + 2.4 * (2 * t - 1) ** 4;
    const side = j % 2 ? 1 : -1;
    const x = p.x,
      y = p.y - 0.45 * depth,
      z = p.z + side * depth * 0.82;
    const length = Math.min(y - 4, 2.4 + rand() ** 2 * 11);
    const path: Point[] = [];
    const lean = rand() * 2.5 - 1.25;
    for (let k = 0; k <= 8; k++) {
      const u = k / 8;
      const pt: Point = [
        x + lean * u + 0.32 * Math.sin(u * 7 + j) * u,
        y - u * length,
        z + side * (0.4 * Math.sin(u * 4) + u),
      ];
      path.push(pt);
      for (const sign of [-1, 1]) {
        frond(
          ...pt,
          (0.27 + rand() * 1.13) * (1.5 - u),
          rand() * 2 - 0.9,
          sign * (1.8 + rand() * 0.92),
        );
      }
    }
    strand(path, 0.023 + rand() * 0.047, "#d2d884", 4);
    if (j % 3 !== 0) {
      const [a, b, c] = path[8];
      add(
        new THREE.SphereGeometry(1, 8, 6)
          .scale(0.115, 0.31, 0.115)
          .translate(a, b - 0.22, c),
        j % 4 ? "#86ffdd" : "#ffc67a",
        true,
      );
      lights.push(a + origin.x, b - 0.22, c + origin.z);
    }
    if (j % 2 === 0) {
      const h = 2 + rand() * 4;
      for (const r of [0, 1.57])
        crown(x, p.y + depth - 0.7, p.z, h, r + rand() * 0.4, lean * 0.18);
    }
  }
  // Wind-cut, fluted stone growing around the northwest knot.
  for (let i = 0; i < 17; i++) {
    const x = -16 + rand() * 10,
      z = -2 + rand() * 5,
      h = 2 + rand() * 5;
    const rock = new THREE.IcosahedronGeometry(1, 3);
    const pos = rock.attributes.position;
    for (let j = 0; j < pos.count; j++) {
      const a = pos.getX(j),
        b = pos.getY(j),
        c = pos.getZ(j);
      const ridges =
        1 +
        0.13 * Math.sin(a * 8 + b * 5 + i) * Math.cos(7 * c) +
        0.09 * Math.sin(13 * b + c);
      pos.setXYZ(j, a * ridges * 2 + 0.46 * b, b * h, c * ridges * 1.85);
    }
    rock.computeVertexNormals();
    add(rock.rotateY(i).translate(x, 26, z), i % 2 ? "#cec6b1" : "#99aa97");
    const height = 3 + rand() * 6;
    for (const yaw of [0, 1.57])
      crown(x, 25 + h, z, height, yaw + rand() * 0.4, rand() * 0.4 - 0.2);
    for (let n = 0; n < 9; n++)
      frond(
        x,
        26 + h * 0.63,
        z + 1,
        1.5 + rand() * 2,
        n * 0.7,
        1.2 + rand() * 1.2,
      );
  }
  const halos = new THREE.BufferGeometry();
  halos.setAttribute("position", new THREE.Float32BufferAttribute(lights, 3));
  const halo = new THREE.PointsMaterial({
    color: 0x68ffd7,
    size: 3.6,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
  halo.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      "diffuseColor.a *= pow(max(0.,1.-2.*length(gl_PointCoord-.5)),3.);\n#include <opaque_fragment>",
    );
  };
  scene.add(new THREE.Points(halos, halo));
  finish("Crooked Arch • braided living wood");

  origin = v(3.5, 0, -237);
  const leg = (i: number, y: number, r: number): Point => [
    Math.cos((i * tau) / 3) * r,
    y,
    Math.sin((i * tau) / 3) * r,
  ];
  for (let i = 0; i < 3; i++) {
    for (let tier = 0; tier < 7; tier++) {
      const y = tier * 4,
        r = 2.45 - 0.27 * tier;
      beam(leg(i, y, r), leg(i, y + 4, r - 0.27), 0.25, 0.18, "#596868");
      beam(
        leg(i, y + 0.3, r),
        leg(i + 1, y + 3.65, r - 0.27),
        0.09,
        0.075,
        "#b29a6a",
      );
      beam(leg(i, y + 0.18, r), leg(i + 1, y + 0.18, r), 0.13, 0.13, "#82745c");
      if (tier % 2 === 0)
        plate(
          leg(i, y + 0.5, r),
          leg(i + 1, y + 0.5, r),
          leg(i + 1, y + 1.65, r - 0.12),
          leg(i, y + 2.5, r - 0.16),
          "#b8b2a0",
        );
    }
  }
  beam([0, 0, 0], [0, 31, 0], 0.55, 0.22, "#34494e", 10);
  for (let j = 0; j < 4; j++) {
    const ring = new THREE.TorusGeometry(
      1.5 + j * 0.34,
      0.084,
      6,
      44,
      Math.PI * 1.73,
    );
    ring
      .rotateZ(j * 1.17)
      .rotateX(0.16 + j * 0.32)
      .translate(0, 28 + j * 0.65, 0);
    add(ring, j % 2 ? "#cab17a" : "#869a91");
  }
  beam([0, 28, 0], [0, 36, 0], 0.29, 0.03, "#c5ae84");
  beam([0, 31, 0], [0, 32.4, 0], 0.49, 0.16, "#ff9252", 8, true);
  finish("Concord • signal mast");

  // Hand-shaped opacity field gives the plume frayed edges without external textures.
  const size = 64,
    data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const u = ((x + 0.5) / size) * 2 - 1,
        w = ((y + 0.5) / size) * 2 - 1;
      const radius = Math.hypot(u, w);
      const noise = 0.075 * Math.sin(u * 11 + w * 5) * Math.cos(w * 9 - u * 4);
      const a = Math.max(0, 1 - radius + noise * (1 - radius));
      const k = (y * size + x) * 4;
      data[k] = data[k + 1] = data[k + 2] = 255;
      data[k + 3] = Math.floor(255 * a * a);
    }
  const texture = new THREE.DataTexture(data, size, size);
  texture.magFilter = texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  const smoke = Array.from({ length: 16 }, (_, i) => {
    const material = new THREE.SpriteMaterial({
      map: texture,
      color: i % 4 ? "#586768" : "#a39c85",
      transparent: true,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(material);
    sprite.name = "Latchkey • drifting exhaust";
    scene.add(sprite);
    return sprite;
  });
  function update(t: number) {
    halo.opacity = 0.6 + 0.25 * Math.sin(t * 1.8);
    smoke.forEach((sprite, i) => {
      const phase = (i / 16 + t * 0.093) % 1;
      const drift = phase * phase;
      sprite.position.set(
        -8.8 - 4.4 * drift + Math.sin(i * 4 + t * 0.55) * phase * 0.65,
        1.6 + phase * 10,
        -1.6 - 2.3 * drift,
      );
      sprite.scale.setScalar(1.15 + 4.7 * phase);
      sprite.material.rotation = i * 0.7 + t * 0.08;
      sprite.material.opacity = 0.48 * Math.sin(Math.PI * phase) ** 0.7;
    });
  }
  update(0);
  return update;
}
