import * as T from "three";
import sites from "./choir.json";
const V = T.Vector3;
export const points = sites.map((p) => new V(p.x, p.y, p.z));
export const bed = (x: number, z: number) =>
  -74 +
  5 * Math.sin(x * 0.048 + Math.cos(z * 0.04)) +
  4 * Math.cos(z * 0.071) +
  2 * Math.sin((x + z) * 0.12);
export function reef(scene: T.Scene) {
  const { sin, cos, PI } = Math;
  let seed = 566;
  const rnd = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296;
  scene.background = new T.Color(0x086375);
  scene.fog = new T.FogExp2(0x086375, 0.008);
  scene.add(new T.HemisphereLight(0xb5fffe, 0x626394, 2));
  const sun = new T.DirectionalLight(0xfff3ca, 2.3);
  sun.position.set(-70, 100, 20);
  scene.add(sun);
  const floor = new T.PlaneGeometry(920, 920, 200, 200).rotateX(-PI / 2),
    pos = floor.attributes.position;
  const colors: number[] = [];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i),
      y = bed(x, z);
    pos.setY(i, y);
    colors.push(
      ...new T.Color(0x18445c)
        .lerp(new T.Color(0x81c8ad), (y + 85) / 22)
        .toArray(),
    );
  }
  floor.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  floor.computeVertexNormals();
  const rock = new T.MeshStandardMaterial({ vertexColors: true });
  const time = { value: 0 };
  rock.onBeforeCompile = (s) => {
    s.uniforms.tide = time;
    s.vertexShader =
      "varying vec3 reefP;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nreefP=position;",
      );
    s.fragmentShader =
      "uniform float tide; varying vec3 reefP;\n" +
      s.fragmentShader.replace(
        "#include <color_fragment>",
        "#include <color_fragment>\nvec2 q=reefP.xz; float a=sin(q.x*1.2+sin(q.y+tide))+cos(q.y*.9+cos(q.x+tide*.6));diffuseColor.rgb+=vec3(.25,.55,.43)*exp(-abs(a)*10.);",
      );
  };
  scene.add(new T.Mesh(floor, rock));
  const surface = new T.Mesh(
    new T.PlaneGeometry(2000, 2000).rotateX(-PI / 2),
    new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms: { tide: time },
      vertexShader:
        "varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:
        "varying vec2 p;uniform float tide;void main(){float v=sin(p.x*.3+sin(p.y*.7+tide))+cos(p.y*.42+sin(p.x*.31+tide));vec3 col=mix(vec3(.018,.32,.42),vec3(.78,1.,.92),.25+.18*v+.3*exp(-abs(v)*6.));gl_FragColor=vec4(mix(col,vec3(.031,.388,.459),smoothstep(16.,145.,distance(p,cameraPosition.xz))),1.);}",
    }),
  );
  scene.add(surface);
  const sphere = new T.SphereGeometry(1, 14, 9);
  function bulb(
    parent: T.Object3D,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    glow = false,
  ) {
    const m = new T.Mesh(
      sphere,
      glow
        ? new T.MeshBasicMaterial({ color: c })
        : new T.MeshStandardMaterial({ color: c }),
    );
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    parent.add(m);
    return m;
  }
  const dummy = new T.Object3D();
  function scatter(
    geo: T.BufferGeometry,
    n: number,
    place: (i: number) => number,
  ) {
    const mesh = new T.InstancedMesh(
      geo,
      new T.MeshStandardMaterial({ side: T.DoubleSide }),
      n,
    );
    for (let i = 0; i < n; i++) {
      dummy.rotation.set(0, 0, 0);
      const color = place(i);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, new T.Color(color));
    }
    scene.add(mesh);
  }
  const beds = Array.from({ length: 350 }, (_, i) => {
    const a = rnd() * 6.28,
      r = 12 + rnd() * 30,
      p = points[i % points.length];
    const x = i < 100 ? p.x + cos(a) * r : rnd() * 820 - 410,
      z = i < 100 ? p.z + sin(a) * r : rnd() * 820 - 410;
    return new V(x, bed(x, z), z);
  });
  scatter(new T.DodecahedronGeometry(1, 0), beds.length, (i) => {
    const h = 4 + rnd() * 23;
    dummy.position.copy(beds[i]);
    dummy.scale.set(6 + rnd() * 10, h, 7 + rnd() * 10);
    dummy.rotation.y = i;
    return [0x284855, 0x246670, 0x42446a][i % 3];
  });
  scatter(new T.ConeGeometry(1, 1, 6), 5600, (i) => {
    const p = beds[i % 350],
      a = i * 2.4,
      h = 3 + rnd() * 12;
    dummy.position.copy(p).add(new V(cos(a) * 7, 5 + h * 0.5, sin(a) * 7));
    dummy.scale.set(0.45 + rnd(), h, 1);
    dummy.rotation.z = sin(a) * 0.6;
    return [0xf47570, 0xe7a54c, 0x26cdb7, 0x956ad4][i % 4];
  });
  scatter(new T.SphereGeometry(1, 7, 4), 3500, (i) => {
    const p = beds[i % 350],
      a = i * 2.4,
      w = 1 + rnd() * 4;
    dummy.position.copy(p).add(new V(cos(a) * 9, 6 + rnd() * 10, sin(a) * 9));
    dummy.scale.set(w, 0.35, w);
    dummy.rotation.z = sin(a) * 0.35;
    return [0xe16574, 0x17b59c, 0xdfb975][i % 3];
  });
  const shaftMat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { tide: time },
    vertexShader:
      "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:
      "varying vec2 v;uniform float tide;void main(){float a=sin(v.x*3.14159);gl_FragColor=vec4(.42,.96,.92,.115*a*a*v.y*(.8+.2*sin(30.*v.x+tide)));}",
  });
  const shafts = new T.InstancedMesh(new T.PlaneGeometry(1, 1), shaftMat, 144);
  for (let i = 0; i < 144; i++) {
    const p = points[i % 12];
    dummy.position.set(p.x + rnd() * 96 - 48, -37, p.z - 5 - rnd() * 58);
    dummy.rotation.set(0, 0, -0.32);
    dummy.scale.set(4 + rnd() * 13, 88, 1);
    dummy.updateMatrix();
    shafts.setMatrixAt(i, dummy.matrix);
  }
  scene.add(shafts);
  const archMat = new T.MeshStandardMaterial({ color: 0x88b6ab });
  for (const id of [0, 2, 3, 4, 5, 6, 7, 9, 11]) {
    const p = points[id],
      n = id === 7 ? 11 : 3;
    for (let j = 0; j < n; j++) {
      const w = id === 7 ? 25 : 12,
        h = id === 7 ? 34 : 15;
      const path = new T.CatmullRomCurve3([
        new V(-w, -65, 0),
        new V(-w, -3, 0),
        new V(-w * 0.65, h * 0.7, 0),
        new V(0, h, 0),
        new V(w * 0.65, h * 0.7, 0),
        new V(w, -3, 0),
        new V(w, -65, 0),
      ]);
      const rib = new T.Mesh(
        new T.TubeGeometry(path, 28, id === 7 ? 2 : 1, 7),
        archMat,
      );
      rib.position.copy(p);
      rib.position.z += (j - (n - 1) / 2) * 7;
      scene.add(rib);
      bulb(rib, 0xffcd77, 0, h - 2, 0, 0.8, 2, 0.8, true);
    }
  }
  const rings = points.map((p, i) => {
    const g = new T.Group();
    scene.add(g);
    g.position.copy(p);
    const ring = new T.Mesh(
      new T.TorusGeometry(2, 0.12, 8, 44),
      new T.MeshBasicMaterial({ color: i < 8 ? 0xffc65c : 0x61ffeb }),
    );
    g.add(ring);
    for (let j = 0; j < 7; j++) {
      const a = j * 2.4;
      bulb(
        g,
        0x44dcd7,
        cos(a) * 1.25,
        -2.7,
        sin(a) * 1.25,
        0.36,
        1 + rnd() * 1.6,
        0.36,
      ).rotation.z = cos(a) * 0.45;
    }
    bulb(g, 0xffe2a0, 0, 0, 0, 0.42, 0.75, 0.42, true);
    return g;
  });
  const net = new T.Group();
  scene.add(net);
  net.position.copy(points[10]);
  const cords = new T.LineBasicMaterial({ color: 0xff974e });
  for (let j = -4; j <= 4; j++)
    for (const d of [-1, 1]) {
      const a = new V(j - 2 * d, -3, 2),
        b = new V(j + 2 * d, 3, 2);
      net.add(new T.Line(new T.BufferGeometry().setFromPoints([a, b]), cords));
    }
  const eda = new T.Group();
  scene.add(eda);
  eda.position.copy(points[5]);
  for (let i = 0; i < 20; i++) {
    const a = i * 0.72;
    bulb(
      eda,
      0x88ffef,
      Math.cos(a) * 2,
      i * 0.24 - 2,
      Math.sin(a) * 2,
      0.12,
      0.12,
      0.12,
      true,
    );
  }
  const pump = new T.Group();
  scene.add(pump);
  pump.position.copy(points[7]);
  bulb(pump, 0x152833, 0, 0, 0, 5, 7, 5);
  for (let i = -2; i <= 2; i++) {
    const band = new T.Mesh(
      new T.TorusGeometry(5.2, 0.44, 8, 36),
      new T.MeshStandardMaterial({ color: 0xbb7941 }),
    );
    band.rotation.x = PI / 2;
    band.position.y = i * 2.2;
    pump.add(band);
  }
  const vane = bulb(pump, 0xffb431, 0, 0, 5, 1, 3, 0.65, true),
    valve = bulb(pump, 0x64ffff, 0, 0, -5, 2, 2, 1, true);
  const warning = new T.Mesh(
    new T.TorusGeometry(10, 0.24, 6, 40),
    new T.MeshBasicMaterial({ color: 0xff6335 }),
  );
  pump.add(warning);
  const fauna = Array.from({ length: 28 }, (_, i) => {
    const g = new T.Group(),
      manta = i % 3 === 0,
      drake = i === 1;
    const size = drake ? 2 : manta ? 1.6 : 0.55;
    g.scale.setScalar(size);
    scene.add(g);
    bulb(
      g,
      drake ? 0xec803b : manta ? 0x224673 : 0x4acbbc,
      0,
      0,
      0,
      1,
      0.6,
      drake ? 3 : 1.6,
    );
    const fins = [-1, 1].map((s) => {
      const f = new T.Group();
      g.add(f);
      const w = manta ? 2.5 : 1;
      bulb(f, drake ? 0xffb954 : 0x52b5bd, s * w, 0, 0, w, 0.13, 1.15);
      bulb(f, 0x80fff4, s * w, 0.1, -0.5, w, 0.06, 0.1, true);
      bulb(g, 0xffdf91, s * 0.48, 0.2, -1.24, 0.13, 0.13, 0.13, true);
      return f;
    });
    bulb(g, 0x86fafa, 0, 0, 2, 0.08, 0.09, 2, true);
    return { g, fins };
  });
  const stream = new T.Group();
  pump.add(stream);
  for (let i = 0; i < 24; i++)
    bulb(stream, 0xbffaff, 0, 0, 0, 0.13, 0.13, 0.13, true);
  const dust = new T.BufferGeometry(),
    xyz = new Float32Array(2800 * 3);
  for (let i = 0; i < xyz.length; i++) xyz[i] = (rnd() - 0.5) * 150;
  dust.setAttribute("position", new T.BufferAttribute(xyz.slice(), 3));
  const bubbles = new T.Points(
    dust,
    new T.PointsMaterial({
      color: 0xbfffff,
      size: 0.11,
      transparent: true,
      opacity: 0.65,
    }),
  );
  scene.add(bubbles);
  function update(t: number, eye: T.Vector3, freed: boolean, pull: boolean) {
    net.visible = !freed;
    eda.rotation.y = t;
    time.value = t;
    rings.forEach((g, i) => {
      g.rotation.y = t * 0.5 + i;
      g.rotation.x = 0.14 * sin(t + i);
    });
    fauna.forEach(({ g, fins }, i) => {
      const p = points[i % points.length],
        a = t * 0.16 + i * 2;
      g.position
        .copy(p)
        .add(new V(cos(a) * 17, 5 + sin(a * 2) * 3, sin(a) * 17));
      g.rotation.y = PI - a;
      if (i === 1) {
        g.position.copy(points[10]);
        if (freed)
          g.position.lerpVectors(points[6], points[7], 0.5 - 0.46 * cos(a));
      }
      fins.forEach(
        (f, k) => (f.rotation.z = (k ? 1 : -1) * sin(t * 2 + i) * 0.45),
      );
    });
    bubbles.position.copy(eye);
    const b = dust.attributes.position;
    for (let i = 0; i < b.count; i++) {
      const y = xyz[i * 3 + 1] + t * 1.5 - (pull ? Math.sin(t * 3) * 2 : 0);
      b.setY(i, ((y + 150) % 150) - 75);
    }
    stream.children.forEach((bubble, i) => {
      const a = i * 2.4,
        r = 6 + ((t * 0.9 + i * 0.17) % 1) * 10,
        dist = pull ? 22 - r : r;
      bubble.position.set(cos(a) * dist, sin(i) * 3, sin(a) * dist);
    });
    b.needsUpdate = true;
    warning.rotation.x = PI / 2;
    warning.scale.setScalar(pull ? 1.4 + 0.4 * sin(t * 6) : 0.8);
    vane.rotation.z = t;
  }
  return { rings, pump, warning, vane, valve, update };
}
