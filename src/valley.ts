import { ridges } from "./ridges";
import { trailMaterial } from "./terrain";
import { grove, bay, bayDistance } from "./grove";
import { understory } from "./fern";
import { surface } from "./latchkey";
import earth from "./soil.png?inline";
import canopy from "./grove.png?inline";
import basalt from "./cliff.png?inline";
import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import { biome } from "./biome";
import { structures } from "./cast";
import skyURL from "./sky.png?inline";
const V = T.Vector3;
export const center = (z: number) => 8 * Math.sin(z / 24);
export function valley(scene: T.Scene, world: R.World) {
  let seed = 71;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  scene.fog = new T.FogExp2(0xcdcfb7, 0.0105);
  scene.add(new T.HemisphereLight(0xf1f6ff, 0xc49871, 1.9));
  const sun = new T.DirectionalLight(0xffdb9e, 3.1);
  sun.position.set(-24, 32, -18);
  scene.add(sun, sun.target);
  const sky = new T.Mesh(
    new T.SphereGeometry(780, 64, 32),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { sky: { value: new T.TextureLoader().load(skyURL) } },
      vertexShader:
        "varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec3 ray;uniform sampler2D sky;void main(){vec3 r=normalize(ray);float a=atan(r.x,-r.z);gl_FragColor=texture2D(sky,vec2(.485+a/6.283185+.087*sin(a),.545+asin(r.y)/1.82));}`,
    }),
  );
  sky.renderOrder = -10;
  scene.add(sky);
  const obstacles: T.Mesh[] = [];
  function solid(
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

  solid(0, 4, 10, 60, 12, 1);
  solid(0, 4, -244, 60, 12, 1);
  const path = new T.PlaneGeometry(50, 258, 100, 516)
    .rotateX(-Math.PI / 2)
    .translate(0, 0, -117);
  const pos = path.attributes.position,
    colors = [];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i),
      u = x + center(z);
    const d = Math.abs(x),
      openness = bay(z),
      edge = Math.max(0, d - 6),
      surf = T.MathUtils.smoothstep(d + 0.27 * Math.sin(z * 0.8), 17, 23),
      beach = T.MathUtils.smoothstep(d, 7, 17) * openness;
    const patch =
      Math.sin(z * 0.41 + x * 1.21) +
      Math.sin(z * 1.42 + x * 0.94) +
      Math.sin(z * 0.22);
    const c = new T.Color(0xfff1c6).lerp(
      new T.Color(0xaac591),
      T.MathUtils.smoothstep(d + patch * 0.35, 0.2, 3.5),
    );
    c.multiplyScalar(
      (1.17 + 0.08 * patch + rand() * 0.34) *
        (1 - 0.36 * T.MathUtils.smoothstep(d, 2, 7)),
    );
    c.lerp(new T.Color(0xffedbd).multiplyScalar(1.8), beach);
    colors.push(c.r, c.g, c.b);
    pos.setXYZ(
      i,
      u,
      -0.015 +
        0.007 * Math.sin(x * 2 + z) * Math.sin(1.3 * z) +
        Math.min(edge, 6) *
          0.17 *
          (1 + Math.sin(z * 0.35) * 0.4) *
          (1 - openness) -
        surf * (0.96 * openness + 2.2 * (1 - openness)),
      z,
    );
  }
  path.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  path.computeVertexNormals();
  world.createCollider(
    R.ColliderDesc.trimesh(
      new Float32Array(pos.array),
      new Uint32Array(path.index!.array),
      R.TriMeshFlags.FIX_INTERNAL_EDGES,
    ),
  );
  const soil = surface(earth),
    rocky = surface(basalt);
  soil.repeat.set(10, 51.6);
  const texture = new T.DataTexture(
    Uint8Array.from({ length: 65536 }, () => rand() * 255),
    256,
    256,
    T.RedFormat,
  );
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.magFilter = T.LinearFilter;
  texture.generateMipmaps = true;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.needsUpdate = true;
  const { material: groundMat, shade } = trailMaterial(
    soil,
    rocky,
    texture,
    center,
  );
  const floor = new T.Mesh(path, groundMat);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, {
    left: -16,
    right: 16,
    top: 16,
    bottom: -16,
    near: 1,
    far: 88,
  });
  sun.shadow.normalBias = 0.045;
  sun.shadow.bias = -0.0004;
  floor.receiveShadow = true;
  scene.add(floor);
  obstacles.push(floor);
  // Follow each inlet with joined walls so the capsule cannot slip between steps.
  for (const side of [-1, 1]) {
    const bound = (z: number) => center(z) + side * (10 + 13 * bay(z));
    for (let z = -245; z < 11; z += 2) {
      if (bayDistance(z + 1) < 7) continue;
      const a = bound(z),
        b = bound(z + 2);
      world.createCollider(
        R.ColliderDesc.cuboid(0.38, 6, Math.hypot(b - a, 2) / 2 + 0.15)
          .setTranslation((a + b) / 2, 2, z + 1)
          .setRotation(
            new T.Quaternion().setFromAxisAngle(
              new V(0, 1, 0),
              Math.atan2(b - a, 2),
            ),
          ),
      );
    }
  }
  const obj = new T.Object3D();
  const geo = new T.IcosahedronGeometry(1, 4),
    vertex = geo.attributes.position;
  for (let i = 0; i < vertex.count; i++) {
    const p = new V().fromBufferAttribute(vertex, i);
    const f =
      0.93 +
      0.11 * Math.sin(p.x * 17 + p.y * 3) +
      0.08 * Math.sin(p.z * 12 + p.y * 4) +
      0.07 * Math.cos(p.y * 29 + p.x * 6);
    vertex.setXYZ(
      i,
      p.x * f,
      p.y + 0.045 * Math.cos(p.x * 12 + p.z * 15),
      p.z * f,
    );
  }
  geo.computeVertexNormals();
  const cliffs = new T.MeshStandardMaterial({
    roughness: 1,
    map: rocky,
    bumpMap: rocky,
    bumpScale: 0.12,
  });
  cliffs.onBeforeCompile = (s) => {
    s.uniforms.grit = { value: texture };
    s.vertexShader =
      "varying vec3 rock;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nrock=(instanceMatrix*vec4(position,1.)).xyz;",
      );
    s.fragmentShader =
      "uniform sampler2D grit;varying vec3 rock;\n" +
      s.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
 vec2 q=vec2(rock.x+rock.z*.81,rock.y*.37+rock.x*.07);
 float n=texture2D(grit,q*.004).r;
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.068,.165,.036),smoothstep(.47,.83,n)*.28);
 diffuseColor.rgb*=.3+texture2D(grit,q*.033).r*.64+texture2D(grit,q*.012).r*.85;`,
      );
  };
  const stone = new T.InstancedMesh(geo, cliffs, 290);
  const crowns = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1).translate(0, 0.28, 0),
    new T.MeshBasicMaterial({
      map: surface(canopy),
      side: T.DoubleSide,
      alphaTest: 0.5,
    }),
    290 * 12,
  );
  for (let i = 0; i < 290; i++) {
    const z = rand() * 415 - 350,
      side = rand() < 0.5 ? -1 : 1;
    let x =
      center(z) +
      side *
        (i < 120
          ? 16 +
            rand() * 7 +
            23 * (1 - T.MathUtils.smoothstep(bayDistance(z), 15, 30))
          : 38 + rand() * 120);
    if (
      z > -226 &&
      z < 7 &&
      (Math.abs(x - center(z)) > 22 || bayDistance(z) < 23)
    )
      x = center(z) + side * (107 + rand() * 74);
    const h = i < 120 ? rand() * 8 + 3 : rand() ** 2 * 43 + 8;
    const r = h * 0.14 + rand() * 3 + 2;
    obj.position.set(x, -3 + h * 0.19, z);
    obj.scale.set(r, h, r);
    obj.rotation.set(rand() * 0.07, rand() * 6, rand() * 0.11);
    obj.updateMatrix();
    stone.setMatrixAt(i, obj.matrix);
    stone.setColorAt(
      i,
      new T.Color(i % 3 ? 0xacc2cf : 0xc8d2b3).multiplyScalar(
        0.68 + rand() * 0.61,
      ),
    );
    for (let j = 0; j < 12; j++) {
      const k = 0.8 + rand() * r * 0.4,
        a = rand() * 6.28,
        d = rand() * 0.68;
      obj.position.set(
        x + Math.sin(a) * r * d,
        h * (0.99 + 0.1 * (1 - d) - 0.63 * d * d) - 3,
        z + Math.cos(a) * r * d,
      );
      obj.rotation.set(0, a, 0);
      obj.scale.set(k * 2.2, k * (1.7 + rand() * 1.4), k);
      obj.updateMatrix();
      crowns.setMatrixAt(i * 12 + j, obj.matrix);
      crowns.setColorAt(
        i * 12 + j,
        new T.Color(j % 4 ? 0x91b895 : 0xcfdb89).multiplyScalar(
          rand() * 0.73 + 0.61,
        ),
      );
    }
  }
  scene.add(stone, crowns);
  // Broken slate gathered in small fans along the eroding trail margins.
  const shale = new T.SphereGeometry(1, 7, 4);
  const grains = shale.attributes.position;
  for (let i = 0; i < grains.count; i++) {
    const x = grains.getX(i),
      y = grains.getY(i),
      z = grains.getZ(i);
    grains.setXYZ(
      i,
      x + 0.18 * z * y,
      0.85 * y + 0.14 * Math.sin(x * 7 + z * 3),
      z * (1 - 0.22 * x),
    );
  }
  shale.computeVertexNormals();
  const gravel = new T.MeshStandardMaterial({ map: rocky, roughness: 0.78 });
  const deposits: T.InstancedMesh[] = [];
  // Keep the pre-existing plant and obstacle layout independent of gravel density.
  const layoutSeed = seed;
  for (let j = 0; j < 13; j++) {
    const chips = new T.InstancedMesh(shale, gravel, 280);
    chips.receiveShadow = true;
    for (let i = 0; i < chips.count;) {
      const z = 8 - j * 20 - rand() * 20;
      const d = (rand() < 0.5 ? -1 : 1) * (0.35 + rand() * 5.4);
      const size = 0.036 + rand() ** 2 * (Math.abs(d) < 1.6 ? 0.07 : 0.23);
      for (let k = 0; k < 7; k++, i++) {
        const r = size * (k === 0 ? 1 : 0.13 + 0.5 * rand());
        const x = center(z) + d + (rand() - 0.5) * size * 5;
        const depth = z + (rand() - 0.5) * size * 7;
        obj.position.set(x, -0.017, depth);
        obj.rotation.set(rand() * 0.24, rand() * 6, 0.12);
        obj.scale.set(r, r * (0.23 + rand() * 0.25), r * 0.62);
        obj.updateMatrix();
        chips.setMatrixAt(i, obj.matrix);
        chips.setColorAt(
          i,
          new T.Color(k % 3 ? 0xdabba1 : 0xcccebf).multiplyScalar(
            0.58 + rand() * 0.69,
          ),
        );
        if (r > 0.045) shade(x, depth, r * 1.65, 0.75);
      }
    }
    deposits.push(chips);
    scene.add(chips);
  }
  seed = layoutSeed;
  for (let i = 0; i < 6400 * 6; i++) rand();
  const time = { value: 0 };
  const wakes = Array.from({ length: 4 }, () => new T.Vector3(0, 0, 10));
  let wakeIndex = 0,
    wakeDelay = 0;
  const water = new T.Mesh(
    new T.PlaneGeometry(760, 760),
    new T.ShaderMaterial({
      uniforms: {
        time,
        grit: { value: texture },
        dome: sky.material.uniforms.sky,
        wakes: { value: wakes },
      },
      transparent: true,
      depthWrite: false,
      vertexShader:
        "varying vec3 wp;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}",
      fragmentShader: `varying vec3 wp;
      uniform sampler2D grit,dome;uniform vec3 wakes[4];
      uniform float time;
      void main(){
        vec2 p=wp.xz;
        vec2 flow=vec2(.0022,.0012)*time;
        float ripple=texture2D(grit,p*vec2(.007,.022)+flow).r-.5;
        float swell=texture2D(grit,p.yx*vec2(.003,.012)-flow).r-.5;
        vec3 N=normalize(vec3(.13*swell+.04*sin(3.*p.y+time),1.,.13*ripple));
        float crest=0.;
        for(int i=0;i<4;i++){
          vec2 offset=p-wakes[i].xy;
          float age=wakes[i].z;
          float wave=length(offset)-age*1.58;
          float strength=max(0.,1.-age*.84)*exp(-abs(wave)*6.);
          N.xz+=offset/max(.01,length(offset))*sin(wave*31.)*strength*.38;
          crest+=strength*smoothstep(.62,1.,cos(wave*31.));
        }
        N=normalize(N);
        vec3 eye=normalize(cameraPosition-wp);
        vec3 r=reflect(-eye,N);
        vec2 uv=vec2(.485+atan(r.x,-r.z)/6.283185+.087*sin(atan(r.x,-r.z)),.545+asin(abs(r.y))/1.82);
        vec3 sky=texture2D(dome,uv).rgb;
        float fresnel=.12+.83*pow(1.-max(0.,dot(eye,N)),4.);
        float shore=abs(p.x-8.*sin(p.y/24.))+.27*sin(p.y*.8)-19.1;
        float deep=smoothstep(0.,10.,shore+swell);
        vec3 sea=mix(vec3(.045,.54,.48),vec3(.008,.09,.15),deep);
        vec3 col=mix(sea*(1.+.35*swell+.22*ripple),sky,fresnel);
        float foam=1.-smoothstep(0.,.68,abs(shore+.21*sin(p.y*2.+time*1.8)+ripple*.75));
        float lace=texture2D(grit,p*.049+flow).r;
        foam*=smoothstep(.14,.65,lace);
        foam+=.28*smoothstep(.64,.84,lace)*(1.-smoothstep(0.,2.,abs(shore-1.3-.45*sin(time+2.*p.y))));
        col+=vec3(.66,.82,.74)*(foam+crest*.52);
        col+=vec3(1.,.86,.54)*pow(max(dot(r,normalize(vec3(-24.,32.,-20.))),0.),310.)*3.;
        gl_FragColor=vec4(mix(col,vec3(.62,.65,.48),smoothstep(30.,160.,distance(wp,cameraPosition))),clamp(.56+.5*deep+.4*foam+.18*fresnel,0.,1.));
        #include <colorspace_fragment>
      }`,
    }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, -0.27, -110);
  scene.add(water);
  for (let i = 0; i < 17; i++) {
    const z = -17 - i * 12.4,
      x = center(z) + (i % 2 ? -1 : 1) * (3.6 + rand() * 1.5),
      r = 0.8 + rand() * 0.8;
    if (bayDistance(z) < 8) continue;
    const rock = new T.Mesh(
      new T.DodecahedronGeometry(1, 1),
      new T.MeshStandardMaterial({
        color: 0xadc99c,
        map: rocky,
        bumpMap: rocky,
        bumpScale: 0.06,
      }),
    );
    rock.position.set(x, 0.18, z);
    shade(x, z, r * 1.85, 0.93);
    rock.scale.set(r, 1.35, r);
    scene.add(rock);
    obstacles.push(rock);
    solid(x, 0.18, z, r * 1.5, 2.25, r * 1.5);
  }
  solid(-7, 1, -4, 5, 4, 6);
  const plants = biome(scene),
    props = structures(scene);
  const leaves = understory(scene, center, rand),
    brush = grove(scene, center, rand);
  const m = new T.Matrix4();
  scene.traverse((mesh) => {
    if (
      mesh instanceof T.InstancedMesh &&
      mesh.geometry.type === "PlaneGeometry" &&
      mesh.material.alphaTest > 0
    ) {
      const seen = new Set<string>();
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, m);
        const [x, y, z] = m.elements.slice(12);
        const key = x + "," + z;
        if (Math.abs(y) < 0.11 && !seen.has(key)) {
          shade(x, z, 0.98, 0.8);
          seen.add(key);
        }
      }
    }
  });
  const heights = ridges(scene, world, center, soil, rocky, obstacles);
  return {
    heights,
    obstacles,
    wake(pos: T.Vector3, speed: number, dt: number) {
      wakeDelay -= dt;
      for (const w of wakes) w.z += dt;
      if (pos.y < -0.24 && speed > 0.3 && wakeDelay <= 0) {
        wakes[wakeIndex].set(pos.x, pos.z, 0);
        wakeIndex = (wakeIndex + 1) % wakes.length;
        wakeDelay = 0.28;
      }
    },
    update: (t: number, cam: T.Camera) => {
      sky.position.copy(cam.position);
      sun.position.set(cam.position.x - 24, 32, cam.position.z - 20);
      sun.target.position.set(cam.position.x, 0, cam.position.z - 4);
      leaves(t, cam.position.z);
      brush(cam.position.z);
      deposits.forEach(
        (g, j) => (g.visible = Math.abs(j * 20 + cam.position.z) < 38),
      );
      time.value = t;
      plants(t);
      props(t);
    },
  };
}
