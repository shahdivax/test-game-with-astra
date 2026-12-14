import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import rockURL from "./cliff.png?inline";

type Stamp = {
  x: number;
  y: number;
  z: number;
  size: number;
  angle: number;
  color: number;
};
export function lagoons(
  scene: T.Scene,
  height: (x: number, z: number) => number,
) {
  let seed = 1897;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const tau = Math.PI * 2;
  const pads: Stamp[] = [],
    blooms: Stamp[] = [],
    reeds: Stamp[] = [],
    stones: Stamp[] = [],
    pools: Stamp[] = [];
  const add = (
    list: Stamp[],
    x: number,
    y: number,
    z: number,
    size: number,
    color: number,
  ) => list.push({ x, y, z, size, color, angle: rand() * tau });
  // Scatter the pond margin by elevation. No assumptions about the shapes of its coves.
  for (let i = 0; i < 13500; i++) {
    const x = rand() * 564 - 282,
      z = rand() * 564 - 282,
      h = height(x, z);
    if (
      h < -0.61 &&
      pools.length < 14 &&
      pools.every((p) => (p.x - x) ** 2 + (p.z - z) ** 2 > 1700)
    ) {
      add(pools, x, 0, z, 0.6 + rand() * 0.45, 0xffab69);
    }
    if (h < -0.47 || h > 0.39 || rand() > 0.48) continue;
    const wet = h < -0.08,
      rock = rand() < 0.32;
    for (let j = 0; j < 9; j++) {
      const a = rand() * tau,
        r = Math.sqrt(rand()) * (wet ? 3.6 : 2.4);
      const u = x + r * Math.cos(a),
        v = z + r * Math.sin(a),
        y = height(u, v);
      if (rock) {
        if (y > -0.1)
          add(
            stones,
            u,
            y - 0.026,
            v,
            0.084 + rand() ** 3 * 0.59,
            j % 3 ? 0x96a499 : 0xcab997,
          );
      } else if (wet) {
        if (y > -0.03) continue;
        const size = 0.48 + rand() * 0.86;
        add(
          pads,
          u,
          0.025 + rand() * 0.017,
          v,
          size,
          j % 2 ? 0x317f68 : 0x618548,
        );
        if (rand() < 0.29)
          add(blooms, u, 0.037, v, size, rand() < 0.24 ? 0xffb575 : 0x69ffea);
      } else if (y < 0.28)
        add(
          reeds,
          u,
          y - 0.044,
          v,
          0.46 + rand() * 0.76,
          j % 2 ? 0x8aa349 : 0x3d7753,
        );
    }
  }
  const transform = new T.Object3D();
  function batch(stamps: Stamp[], geo: T.BufferGeometry, mat: T.Material) {
    const mesh = new T.InstancedMesh(geo, mat, stamps.length);
    stamps.forEach(({ x, y, z, size, angle, color }, i) => {
      transform.position.set(x, y, z);
      transform.rotation.set(0, angle, 0);
      transform.scale.setScalar(size);
      transform.updateMatrix();
      mesh.setMatrixAt(i, transform.matrix);
      mesh.setColorAt(i, new T.Color(color));
    });
    scene.add(mesh);
    return mesh;
  }
  const rock = new T.TextureLoader().load(rockURL);
  rock.colorSpace = T.SRGBColorSpace;
  batch(
    stones,
    new T.IcosahedronGeometry(1, 1).scale(1, 0.49, 0.72),
    new T.MeshStandardMaterial({ map: rock, roughness: 0.49 }),
  );
  const pad = new T.CircleGeometry(0.53, 15, 0.17, tau - 0.34).rotateX(
    -Math.PI / 2,
  );
  const pv = pad.attributes.position;
  for (let i = 1; i < pv.count; i++)
    pv.setY(i, 0.016 + 0.023 * Math.sin(i * 1.55));
  pad.computeVertexNormals();
  batch(
    pads,
    pad,
    new T.MeshStandardMaterial({ roughness: 0.48, side: T.DoubleSide }),
  );
  const time = { value: 0 };
  const blades: T.BufferGeometry[] = [];
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4,
      h = 0.48 + rand() * 0.79;
    const blade = new T.PlaneGeometry(1, 1, 1, 3);
    const p = blade.attributes.position;
    for (let j = 0; j < p.count; j++) {
      const t = p.getY(j) + 0.5;
      p.setXYZ(
        j,
        p.getX(j) * (0.107 - 0.104 * t),
        t * h,
        0.09 + t * t * (0.16 + i * 0.035),
      );
    }
    blade.rotateY(a);
    blade.computeVertexNormals();
    blades.push(blade);
  }
  const grass = new T.MeshStandardMaterial({
    side: T.DoubleSide,
    roughness: 0.9,
  });
  grass.onBeforeCompile = (s) => {
    s.uniforms.wind = time;
    s.vertexShader =
      "uniform float wind;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
   transformed.x+=.095*position.y*position.y*sin(wind*1.8+.76*instanceMatrix[3].x+.37*instanceMatrix[3].z);`,
      );
  };
  batch(reeds, mergeGeometries(blades), grass);
  const petals: T.BufferGeometry[] = [];
  for (let i = 0; i < 12; i++) {
    const petal = new T.PlaneGeometry(1, 1, 2, 4);
    const p = petal.attributes.position,
      colors = [];
    for (let j = 0; j < p.count; j++) {
      const t = p.getY(j) + 0.5,
        f = p.getX(j);
      p.setXYZ(
        j,
        0.18 * f * (0.08 + Math.sin(Math.PI * t) ** 0.7),
        t * t * (i < 7 ? 0.24 : 0.4) + 0.1 * t + 0.078 * Math.abs(f),
        t * (i < 7 ? 0.34 : 0.15),
      );
      colors.push(0.95 - t * 0.88, 0.88 - t * 0.45, 0.64 + t * 0.27);
    }
    petal.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    petals.push(
      petal.rotateY(i < 7 ? (tau * i) / 7 : (tau * (i - 7)) / 5 + 0.38),
    );
  }
  const glow = new T.MeshBasicMaterial({
    side: T.DoubleSide,
    vertexColors: true,
  });
  batch(blooms, mergeGeometries(petals), glow);
  const pollen = new T.IcosahedronGeometry(0.089, 1)
    .scale(1, 1.6, 1)
    .translate(0, 0.22, 0);
  batch(blooms, pollen, new T.MeshBasicMaterial({ color: 0xffedbb }));
  const halo = new T.PlaneGeometry(1.42, 1.42);
  const radiance = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { time },
    vertexShader: `varying vec2 q; varying vec3 tint;uniform float time;
    void main(){q=uv-.5;tint=instanceColor*(.7+.3*sin(time*2.+instanceMatrix[3].x));
    vec4 ctr=modelViewMatrix*instanceMatrix*vec4(0.,.24,0.,1.);ctr.xy+=position.xy*length(instanceMatrix[0].xyz);gl_Position=projectionMatrix*ctr;}`,
    fragmentShader: `varying vec2 q; varying vec3 tint;void main(){float a=max(0.,1.-length(q)*2.);gl_FragColor=vec4(tint,a*a*.39);}`,
  });
  const halos = batch(blooms, halo, radiance);
  halos.renderOrder = 2;
  const body = new T.SphereGeometry(1, 10, 6)
    .scale(0.31, 0.082, 0.076)
    .toNonIndexed();
  const tail = new T.ConeGeometry(0.152, 0.24, 5)
    .rotateZ(-Math.PI / 2)
    .scale(1, 1, 0.23)
    .translate(-0.33, 0, 0)
    .toNonIndexed();
  const fish = batch(
    pools,
    mergeGeometries([body, tail]),
    new T.MeshStandardMaterial({ emissive: 0x792c07, roughness: 0.27 }),
  );
  fish.frustumCulled = false;
  return (t: number, cam: T.Camera) => {
    time.value = t;
    let count = 0;
    pools.forEach(({ x, z, size, angle }, i) => {
      const u = (t * 0.86 + i * 2.87) % 10;
      if (
        u > 1 ||
        (cam.position.x - x) ** 2 + (cam.position.z - z) ** 2 > 115 ** 2
      )
        return;
      const d = (u - 0.5) * 4.4;
      transform.position.set(
        x + Math.cos(angle) * d,
        5.5 * u * (1 - u) - 0.14,
        z - Math.sin(angle) * d,
      );
      transform.rotation.set(
        0,
        angle,
        Math.atan2(5.5 * (1 - 2 * u), 4.4),
        "YXZ",
      );
      transform.scale.setScalar(size);
      transform.updateMatrix();
      fish.setMatrixAt(count++, transform.matrix);
    });
    fish.count = count;
    if (count) fish.instanceMatrix.needsUpdate = true;
  };
}
