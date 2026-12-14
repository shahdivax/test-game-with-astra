import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import { surface } from "./latchkey";
import trees from "./grove.png?inline";
import flowers from "./bloom.png?inline";
import echoes from "./echoes.json";

const smooth = T.MathUtils.smoothstep;
export function ridges(
  scene: T.Scene,
  world: R.World,
  center: (z: number) => number,
  soil: T.Texture,
  stone: T.Texture,
  obstacles: T.Mesh[],
) {
  const V = T.Vector3;
  let seed = 108;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  const rock = new T.MeshStandardMaterial({
    map: stone,
    bumpMap: stone,
    bumpScale: 0.09,
    roughness: 0.96,
    color: 0xaebda9,
  });
  const gold = new T.MeshBasicMaterial({ color: 0xffda84 });
  const mint = new T.MeshBasicMaterial({ color: 0x73ffe3 });
  const bark = new T.MeshStandardMaterial({
    color: 0x645637,
    map: stone,
    roughness: 1,
  });
  const moss = new T.MeshStandardMaterial({
    color: 0x87a858,
    map: soil,
    roughness: 0.96,
  });
  const grove = new T.MeshBasicMaterial({
    map: surface(trees),
    side: T.DoubleSide,
    alphaTest: 0.53,
  });
  const bloom = new T.MeshBasicMaterial({
    map: surface(flowers),
    side: T.DoubleSide,
    alphaTest: 0.46,
  });
  const plane = new T.PlaneGeometry(1, 1).translate(0, 0.5, 0);
  function height(d: number, z: number, side: number) {
    const saddle = 1 - smooth(Math.abs(z + 100), 6, 19);
    const hills =
      3.7 * Math.sin(d * 0.145 + side) * Math.sin(z * 0.083) +
      2.1 * Math.cos(z * 0.16 + d * 0.063);
    const inlet = 1 - smooth(Math.abs(z + 40), 3, 12);
    const bank =
      (0.94 * Math.sin(z * 0.34) +
        0.47 * Math.cos(z * 0.65) +
        Math.sin(z * 0.12)) *
      smooth(d, 25, 36) *
      (1 - smooth(d, 38, 51));
    return (
      -0.972 +
      7.65 * smooth(d, 25 + saddle * 1, 46) +
      bank * (1 - inlet) * (1 - saddle) * smooth(Math.abs(z + 155), 4, 10) +
      smooth(d, 46, 63) * (3 + hills) +
      smooth(d, 82, 96) * 7
    );
  }
  function wall(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    world.createCollider(
      R.ColliderDesc.cuboid(w / 2, h / 2, d / 2).setTranslation(x, y, z),
    );
  }
  for (const side of [-1, 1]) {
    const g = new T.Group();
    scene.add(g);
    const path = new T.PlaneGeometry(71, 202, 71, 202)
      .rotateX(-Math.PI / 2)
      .translate(60.5, 0, -109);
    const p = path.attributes.position,
      uv = path.attributes.uv,
      colors = [];
    for (let i = 0; i < p.count; i++) {
      const d = p.getX(i),
        z = p.getZ(i),
        y = height(d, z, side);
      p.setXYZ(i, center(z) + side * d, y, z);
      uv.setXY(i, d / 6, z / 6);
      const trail = 1 - smooth(Math.abs(d - 62 - 6 * Math.sin(z * 0.09)), 1, 5);
      const tint = new T.Color(side === 1 ? 0x95b675 : 0x95a883).lerp(
        new T.Color(0xffdcad),
        trail,
      );
      tint.multiplyScalar(
        0.75 + rand() * 0.38 + 0.16 * Math.cos(z * 0.47 + d * 0.52),
      );
      colors.push(tint.r, tint.g, tint.b);
    }
    if (side < 0) {
      const a = path.index!.array;
      for (let i = 0; i < a.length; i += 3) {
        const n = a[i];
        a[i] = a[i + 1];
        a[i + 1] = n;
      }
    }
    path.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    path.computeVertexNormals();
    path.computeBoundingBox();
    const ground = soil.clone();
    ground.repeat.set(1, 1);
    ground.needsUpdate = true;
    const bankMat = new T.MeshStandardMaterial({
      map: ground,
      bumpMap: ground,
      bumpScale: 0.063,
      vertexColors: true,
      roughness: 1,
    });
    bankMat.onBeforeCompile = (s) => {
      s.uniforms.stone = { value: stone };
      s.vertexShader =
        "varying vec3 bankPoint;\n" +
        s.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nbankPoint=position;",
        );
      s.fragmentShader =
        "varying vec3 bankPoint;uniform sampler2D stone;\n" +
        s.fragmentShader.replace(
          "#include <color_fragment>",
          `#include <color_fragment>
       vec2 q=bankPoint.xz;
       float cover=texture2D(map,q*.047).g;
       vec3 rockTone=texture2D(stone,q*.13+bankPoint.y*.038).rgb;
       float mixRock=smoothstep(.02,.23,cover+rockTone.g*.42+sin(q.y*1.3)*.03);
       vec3 green=vec3(.095,.145,.042)*(.46+rockTone.g*2.+cover*4.);
       diffuseColor.rgb=mix(diffuseColor.rgb*1.5,mix(green,rockTone*.91,mixRock),.72);
       diffuseColor.rgb=mix(vec3(.38,.28,.15)*(.5+rockTone.g*2.),diffuseColor.rgb,smoothstep(-.27,.58,bankPoint.y+cover*1.4));
     `,
        );
    };
    const hill = new T.Mesh(path, bankMat);
    hill.receiveShadow = true;
    g.add(hill);
    obstacles.push(hill);
    world.createCollider(
      R.ColliderDesc.trimesh(
        new Float32Array(p.array),
        new Uint32Array(path.index!.array),
        R.TriMeshFlags.FIX_INTERNAL_EDGES,
      ),
    );
    for (let z = -210; z < -8; z += 2) {
      wall(center(z) + 95 * side, 9, z + 1, 1, 32, 2.6);
      if (Math.min(...[-40, -100, -155].map((k) => Math.abs(k - z - 1))) > 7)
        wall(center(z) + 24 * side, 2, z + 1, 1, 12, 2.55);
    }
    for (const z of [-210, -8]) wall(center(z) + side * 60, 8, z, 73, 33, 1);
    for (const z of [-40, -100, -155]) {
      for (const dz of [-6.7, 6.7])
        wall(center(z + dz) + side * 23, 2, z + dz, 4, 12, 0.7);
    }
    for (const z of [-40, -155]) {
      for (let j = 0; j < 7; j++) {
        const x = center(z) + side * (20 + j * 4),
          top = 0.8 + j * 0.94,
          stepZ = z + 0.42 * Math.sin(j * 1.8);
        const depth = top + 2.1;
        const column = new T.Mesh(
          new T.CylinderGeometry(1.63, 2.05, depth, 8, 1, false, Math.PI / 8),
          rock,
        );
        column.position.set(x, top - depth / 2, stepZ);
        g.add(column);
        obstacles.push(column);
        world.createCollider(
          R.ColliderDesc.cylinder(depth / 2, 1.54).setTranslation(
            x,
            top - depth / 2,
            stepZ,
          ),
        );
        const carpet = new T.Mesh(
          new T.CylinderGeometry(1.59, 1.63, 0.09, 8, 1, false, Math.PI / 8),
          moss,
        );
        carpet.position.set(x, top, stepZ);
        g.add(carpet);
        const band = new T.Mesh(new T.TorusGeometry(1.635, 0.024, 5, 24), mint);
        band.position.set(x, top - 0.12, stepZ);
        band.rotation.x = Math.PI / 2;
        g.add(band);
      }
    }
    const crag = new T.IcosahedronGeometry(1, 3),
      v = crag.attributes.position;
    for (let i = 0; i < v.count; i++) {
      const x = v.getX(i),
        y = v.getY(i),
        z = v.getZ(i);
      const r =
        1 +
        0.082 * Math.sin(x * 11 + y * 7) +
        0.12 * Math.cos(z * 10 - x * 5) +
        0.07 * Math.sin(y * 21 + z * 7);
      v.setXYZ(i, x * r + y * 0.18, y + 0.035 * Math.sin(x * 7 + z * 8), z * r);
    }
    crag.computeVertexNormals();
    const clumps = new T.InstancedMesh(crag, rock, 170),
      fronds = new T.InstancedMesh(plane, grove, 340);
    const obj = new T.Object3D();
    for (let i = 0; i < 170; i++) {
      let z = -12 - rand() * 192;
      const inner = i < 122;
      let d = inner ? 27 + rand() * 15 : 82 + rand() * 10;
      const gap = Math.min(...[-40, -100, -155].map((k) => Math.abs(z - k)));
      if (gap < 6) d = 85 + rand() * 7;
      const w = 1 + rand() ** 2 * 3.3,
        h = w * (0.48 + rand() ** 2 * 2.8);
      const x = center(z) + side * d,
        y = height(d, z, side) - 0.25;
      obj.position.set(x, y, z);
      obj.scale.set(w, h, w * 0.77);
      obj.rotation.set(0.07, rand() * 6, 0.12);
      obj.updateMatrix();
      clumps.setMatrixAt(i, obj.matrix);
      clumps.setColorAt(i, new T.Color(i % 2 ? 0x9eae88 : 0xb9b59f));
      if (h > 1)
        world.createCollider(
          R.ColliderDesc.cylinder(h * 0.74, w * 0.71).setTranslation(x, y, z),
        );
      const size = w * (1.4 + rand() * 1.6);
      obj.position.set(x, y + h * 0.78, z);
      obj.scale.set(size, size * 0.83, size);
      for (let j = 0; j < 2; j++) {
        obj.rotation.set(0, j * 1.57 + z, 0);
        obj.updateMatrix();
        fronds.setMatrixAt(i * 2 + j, obj.matrix);
      }
    }
    g.add(clumps, fronds);
    // Dense low tufts line the old ferry steps and eroded banks.
    const blades = new T.InstancedMesh(
      new T.ConeGeometry(0.034, 1, 3).translate(0, 0.5, 0),
      new T.MeshStandardMaterial({ roughness: 1 }),
      5400,
    );
    for (let i = 0; i < 600; i++) {
      const z = -9 - rand() * 200,
        d = 26 + rand() * 58;
      for (let k = 0; k < 9; k++) {
        const a = rand() * 6,
          r = rand() * 0.58,
          dx = d + r * Math.cos(a),
          zz = z + r * Math.sin(a);
        obj.position.set(
          center(zz) + side * dx,
          height(dx, zz, side) - 0.048,
          zz,
        );
        obj.rotation.set(Math.sin(a) * 0.49, a, Math.cos(a) * 0.41);
        obj.scale.set(1, 0.22 + rand() * 0.57, 1);
        obj.updateMatrix();
        blades.setMatrixAt(i * 9 + k, obj.matrix);
        blades.setColorAt(i * 9 + k, new T.Color(k % 3 ? 0x657a33 : 0xc0a451));
      }
    }
    g.add(blades);
    for (const tree of [true, false]) {
      const count = tree ? 86 : 340,
        stand = new T.InstancedMesh(plane, tree ? grove : bloom, count * 2);
      const o = new T.Object3D();
      for (let i = 0; i < count; i++) {
        const z = -10 - rand() * 198;
        let d = 39 + rand() * 54;
        if (
          Math.abs(d - 62 - 6 * Math.sin(z * 0.09)) < 4 ||
          Math.min(...[-40, -100, -155].map((k) => Math.abs(k - z))) < 5
        )
          d = 84 + rand() * 9;
        const size = tree ? 7 + rand() * 17 : 0.55 + rand() * 1.32;
        o.position.set(
          center(z) + side * d,
          height(d, z, side) - size * 0.04,
          z,
        );
        o.scale.set(size * 0.88, size, size);
        o.rotation.y = rand() * 3;
        for (let k = 0; k < 2; k++) {
          o.rotation.y += Math.PI / 2;
          o.updateMatrix();
          stand.setMatrixAt(i * 2 + k, o.matrix);
        }
      }
      g.add(stand);
    }
  }
  const shrines = echoes.map(({ side, z, d }, i) => {
    const group = new T.Group();
    group.position.set(center(z) + side * d, height(d, z, side), z);
    group.rotation.y = -side * 1.3;
    scene.add(group);
    const h = [15, 21, 13, 18][i];
    for (let k = 0; k < 5; k++) {
      const a = k * 1.256;
      const points = Array.from({ length: 17 }, (_, j) => {
        const t = j / 16,
          rad =
            2.2 + Math.sin(t * Math.PI) * 1.6 + 1.8 * Math.cos(t * Math.PI * 2);
        return new V(
          rad * Math.cos(a + t * 3),
          h * t - 1,
          rad * Math.sin(a + t * 3),
        );
      });
      const curve = new T.CatmullRomCurve3(points);
      group.add(
        new T.Mesh(new T.TubeGeometry(curve, 40, 0.38, 8, false), bark),
      );
      const tip = new T.Mesh(
        new T.OctahedronGeometry(0.74),
        i % 2 ? gold : mint,
      );
      tip.position.copy(points[16]);
      tip.scale.y = 2.7;
      group.add(tip);
    }
    for (let j = 0; j < 21; j++) {
      const a = j * 2.4,
        y = 2 + (j % 7) * h * 0.115;
      if (i === 0) {
        const chime = new T.Mesh(
          new T.CylinderGeometry(0.065, 0.16, 0.62 + rand(), 10),
          j % 4 ? bark : gold,
        );
        chime.position.set(Math.cos(a) * 3, y, Math.sin(a) * 3);
        group.add(chime);
        const cord = new T.Mesh(
          new T.CylinderGeometry(0.014, 0.014, h - y, 4),
          bark,
        );
        cord.position.set(chime.position.x, (h + y) / 2, chime.position.z);
        group.add(cord);
      } else if (i === 1) {
        const glass = new T.Mesh(
          new T.OctahedronGeometry(0.65),
          j % 5 ? rock : mint,
        );
        glass.scale.y = 3 + rand() * 4;
        glass.rotation.z = 0.31;
        glass.position.set(5 * Math.sin(a), 1, 5 * Math.cos(a));
        group.add(glass);
      } else if (j < 5) {
        const loop = new T.Mesh(
          new T.TorusGeometry(
            i === 2 ? 4.6 - j * 0.52 : 4 + j * 0.39,
            0.079,
            7,
            48,
          ),
          j === 2 ? gold : bark,
        );
        loop.rotation.x = i === 2 ? 1.57 : 0.35;
        loop.position.y = i === 2 ? 0.45 + j * 0.23 : 7 + j * 1.8;
        group.add(loop);
      }
    }
    const core = new T.Mesh(new T.IcosahedronGeometry(0.43, 1), gold);
    group.add(core);
    for (let j = 0; j < 3; j++) {
      const orbit = new T.Mesh(
        new T.TorusGeometry(0.94 + j * 0.22, 0.025, 6, 48),
        mint,
      );
      orbit.rotation.y = j * 1.05;
      core.add(orbit);
    }
    return { group, core };
  });
  return {
    update(pos: T.Vector3, t: number, found: number[]) {
      let near = -1,
        closest = Infinity,
        index = 0;
      shrines.forEach(({ group, core }, i) => {
        core.position.y = 1.6 + 0.17 * Math.sin(t * 2);
        core.rotation.y = t * 0.53;
        core.material = found.includes(i) ? mint : gold;
        const distance = group.position.distanceTo(pos);
        if (distance < 4) near = i;
        if (!found.includes(i) && distance < closest) {
          closest = distance;
          index = i;
        }
      });
      const d = Math.abs(pos.x - center(pos.z));
      const hint =
        d > 18 && closest < Infinity
          ? echoes[index].name + "  ·  " + Math.round(closest) + " m"
          : "";
      return { near, hint };
    },
  };
}
