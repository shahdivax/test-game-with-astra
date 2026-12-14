import * as THREE from "three";

/** Scarfall's understory. Coordinates in metres, with north along negative Z. */
export function biome(scene: THREE.Scene): (t: number) => void {
  let seed = 0x71d0aa;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const range = (a: number, b: number) => a + (b - a) * rand();
  const tau = Math.PI * 2;
  const time = { value: 0 };
  const root = new THREE.Group();
  root.name = "Scarfall understory";
  scene.add(root);

  // A folded lance shares its painted midrib with the finer pinnae.
  const pigment = new Uint8Array(64 * 64 * 4);
  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < 64; x++) {
      const d = Math.abs((x + 0.5) / 32 - 1);
      const rib = Math.exp(-d * 32);
      const vein = Math.pow(
        Math.max(0, Math.cos((y / 64 - d * 0.21) * tau * 8)),
        9,
      );
      const v = 178 + 47 * rib + 18 * vein + 12 * rand();
      pigment.set([v + 4 * rib, v + 5, v - 8 * rib, 255], 4 * (64 * y + x));
    }
  }
  const texture = new THREE.DataTexture(pigment, 64, 64);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;

  function foliage(glow = false) {
    const material = new THREE.MeshStandardMaterial({
      map: texture,
      vertexColors: true,
      side: THREE.DoubleSide,
      roughness: 0.65,
      emissive: glow ? 0xe23a0b : 0x031510,
      emissiveIntensity: glow ? 0.49 : 0.33,
    });
    material.onBeforeCompile = (s) => {
      s.uniforms.uBiomeTime = time;
      s.vertexShader =
        "uniform float uBiomeTime;\n" +
        s.vertexShader.replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
        vec3 anchor = instanceMatrix[3].xyz;
        float gust = sin(anchor.x*.57+anchor.z*.24+uBiomeTime*1.4)
                   + .35*sin(anchor.z*.83+position.x*3.+uBiomeTime*2.3);
        transformed.y += gust*.035*length(position.xz);
        transformed.z += gust*.026*position.y;`,
        );
    };
    return material;
  }
  type Point = [number, number, number];
  function painter() {
    const pos: number[] = [],
      uv: number[] = [],
      rgb: number[] = [],
      idx: number[] = [];
    function vert(p: Point, u: number, v: number, tint: THREE.Color) {
      pos.push(...p);
      uv.push(u, v);
      rgb.push(tint.r, tint.g, tint.b);
      return pos.length / 3 - 1;
    }
    // Each cross-section has a raised keel and swept, darker edges.
    function ribbon(
      profile: (s: number) => Point,
      width: (s: number) => number,
      dx: number,
      dz: number,
      color: string,
      steps: number,
      fold = 0.25,
    ) {
      const base = pos.length / 3;
      const tint = new THREE.Color(color);
      for (let j = 0; j <= steps; j++) {
        const s = j / steps,
          p = profile(s),
          w = width(s);
        for (const side of [-1, 0, 1]) {
          const k = (0.7 + s * 0.3) * (side === 0 ? 1.18 : side < 0 ? 0.88 : 1);
          vert(
            [
              p[0] + dx * w * side,
              p[1] + (side === 0 ? w * fold : 0),
              p[2] + dz * w * side,
            ],
            side * 0.5 + 0.5,
            s,
            tint.clone().multiplyScalar(k),
          );
        }
        if (j) {
          const a = base + (j - 1) * 3;
          idx.push(
            a,
            a + 1,
            a + 3,
            a + 1,
            a + 4,
            a + 3,
            a + 1,
            a + 2,
            a + 4,
            a + 2,
            a + 5,
            a + 4,
          );
        }
      }
    }
    function finish() {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.setAttribute("color", new THREE.Float32BufferAttribute(rgb, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      return g;
    }
    return { ribbon, finish };
  }

  function frond(palm: boolean) {
    const g = painter();
    const arc = (s: number) => 1.48 * Math.sin(s * Math.PI * 0.83) + 0.14 * s;
    g.ribbon(
      (s) => [1.85 * s, arc(s), 0],
      (s) => 0.026 * (1 - 0.9 * s),
      0,
      1,
      "#a7aa5f",
      8,
    );
    for (let i = 0; i < 8; i++)
      for (const side of [-1, 1]) {
        const s = 0.14 + i * 0.106 + (side === 1 ? 0.025 : 0);
        const len = (0.2 + Math.sin(Math.PI * s) * 0.47) * (palm ? 1.2 : 0.84);
        g.ribbon(
          (v) => [
            1.85 * s + (0.14 + s * 0.1) * v,
            arc(s) +
              0.17 * Math.sin(v * Math.PI) -
              v * v * (palm ? 0.47 : 0.17),
            side * len * v,
          ],
          (v) =>
            (0.002 + Math.sin(Math.PI * v) * (1 - s * 0.6)) *
            (palm ? 0.18 : 0.12),
          1,
          0,
          palm ? "#407d60" : i % 3 === 0 ? "#69a35e" : "#498d6b",
          2,
          0.65,
        );
      }
    return g.finish();
  }

  const flower = painter();
  flower.ribbon(
    (s) => [0.07 * s, 0.9 * s, 0],
    () => 0.018,
    0,
    1,
    "#766b35",
    2,
  );
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4,
      l = i < 4 ? 0.39 : 0.23;
    flower.ribbon(
      (s) => [
        (0.05 + l * s) * Math.cos(a) + 0.07,
        0.85 + s * (i < 4 ? 0.2 : 0.38) + 0.13 * Math.sin(Math.PI * s),
        (0.05 + l * s) * Math.sin(a),
      ],
      (s) => 0.008 + 0.12 * Math.sin(Math.PI * s),
      -Math.sin(a),
      Math.cos(a),
      i < 4 ? "#ff5429" : "#ffb64b",
      3,
      0.6,
    );
  }
  const grass = painter();
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4,
      l = range(0.27, 0.64),
      h = range(0.22, 0.69);
    grass.ribbon(
      (s) => [
        (0.06 + l * s * s) * Math.cos(a),
        h * (s - 0.27 * s * s),
        (0.06 + l * s * s) * Math.sin(a),
      ],
      (s) => 0.004 + 0.047 * (1 - s),
      -Math.sin(a),
      Math.cos(a),
      i % 3 ? "#4f8963" : "#84a054",
      2,
    );
  }
  const geometry = [
    frond(false),
    frond(true),
    flower.finish(),
    grass.finish(),
    new THREE.IcosahedronGeometry(1, 0),
    new THREE.CylinderGeometry(0.12, 0.24, 1, 7),
  ];
  const leaf = foliage();
  const materials = [
    leaf,
    leaf,
    foliage(true),
    leaf,
    new THREE.MeshStandardMaterial({
      color: 0x657358,
      flatShading: true,
      roughness: 1,
    }),
    new THREE.MeshStandardMaterial({ color: 0x596647, roughness: 0.94 }),
  ];
  const dummy = new THREE.Object3D();
  const pollen: number[] = [];
  const path = (z: number) => 8 * Math.sin(z / 24);
  for (let band = 0; band < 13; band++) {
    const matrices: THREE.Matrix4[][] = geometry.map(() => []);
    const shades: THREE.Color[][] = geometry.map(() => []);
    function plant(
      id: number,
      x: number,
      y: number,
      z: number,
      a: number,
      sx: number,
      sy = sx,
      sz = sx,
    ) {
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, a, 0);
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      matrices[id].push(dummy.matrix.clone());
      shades[id].push(
        new THREE.Color().setRGB(
          range(0.78, 1.12),
          range(0.88, 1.04),
          range(0.78, 1.03),
        ),
      );
    }
    for (const side of [-1, 1])
      for (let c = 0; c < 4; c++) {
        const z = band === 0 && c === 0 ? -1.7 : 8 - band * 20 - range(0, 19);
        if (z < -240 || (z < -114 && z > -128)) continue;
        const distance = band === 0 && c === 0 ? 3.5 : range(3.6, 10.9);
        const x = path(z) + side * distance;
        const size = Math.min(range(0.72, 1.62), (distance - 1.9) / 2);
        for (let i = 0; i < 6; i++)
          plant(
            0,
            x,
            0,
            z,
            ((i + rand() * 0.5) * tau) / 6,
            size * range(0.84, 1.12),
            size * range(0.76, 1.19),
          );
        if (c % 2 === 0) {
          const px = path(z) + side * range(9, 12.2),
            h = range(4.3, 7.5);
          plant(5, px, h / 2, z, 0, 1.3, h, 1.3);
          for (let i = 0; i < 6; i++)
            plant(
              1,
              px,
              h - 0.25,
              z,
              ((i + rand() * 0.45) * tau) / 6,
              range(1.6, 2.65),
              range(0.65, 1.17),
              range(1.25, 1.9),
            );
        }
        for (let i = 0; i < 12; i++) {
          const gz = z + range(-2.4, 2.4);
          const gx =
            path(gz) +
            side *
              THREE.MathUtils.clamp(distance + range(-2.2, 2.2), 2.6, 12.7);
          plant(3, gx, 0, gz, rand() * tau, range(0.8, 1.9));
          if (i < 4)
            plant(
              4,
              gx,
              0.04,
              gz,
              rand() * tau,
              range(0.21, 0.78),
              range(0.11, 0.36),
              range(0.31, 0.66),
            );
          if (i < 4 && c % 2 === 0) {
            plant(2, gx, 0, gz, rand() * tau, range(0.68, 1.11));
            pollen.push(gx, range(0.65, 2.2), gz);
          }
        }
      }
    matrices.forEach((list, id) => {
      if (!list.length || id !== 3) return;
      const mesh = new THREE.InstancedMesh(
        geometry[id],
        materials[id],
        list.length,
      );
      list.forEach((m, i) => {
        mesh.setMatrixAt(i, m);
        mesh.setColorAt(i, shades[id][i]);
      });
      mesh.computeBoundingSphere();
      if (mesh.boundingSphere) mesh.boundingSphere.radius += 0.6;
      root.add(mesh);
    });
  }
  const motes = new THREE.BufferGeometry();
  motes.setAttribute("position", new THREE.Float32BufferAttribute(pollen, 3));
  const light = new THREE.PointsMaterial({
    color: 0xffca74,
    size: 0.052,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  light.onBeforeCompile = (s) => {
    s.uniforms.uBiomeTime = time;
    s.vertexShader =
      "uniform float uBiomeTime;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\ntransformed += vec3(.17*sin(position.z+uBiomeTime*.6),.24*sin(position.x+uBiomeTime*.8),.12*cos(position.y+uBiomeTime*.7));",
      );
    s.fragmentShader = s.fragmentShader.replace(
      "#include <color_fragment>",
      "#include <color_fragment>\ndiffuseColor.a *= 1.-smoothstep(.08,.5,length(gl_PointCoord-.5));",
    );
  };
  root.add(new THREE.Points(motes, light));
  return (t) => {
    time.value = t;
  };
}
