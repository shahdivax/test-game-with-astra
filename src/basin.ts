import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import soilURL from "./soil.png?inline";
import cliffURL from "./cliff.png?inline";
import skyURL from "./sky.png?inline";

const smooth = T.MathUtils.smoothstep;
const clearings = [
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
const lakes = [
  [10, 149, 74, 39],
  [-117, 10, 68, 92],
  [126, -41, 94, 47],
  [-35, -172, 45, 68],
  [230, 190, 76, 47],
  [-238, -160, 59, 76],
];
function relief(x: number, z: number) {
  const u = x + 8 * Math.sin(z * 0.038) + 5 * Math.cos(x * 0.055 + z * 0.07);
  const v = z + 10 * Math.sin(x * 0.053) + 3 * Math.sin(z * 0.105 + x * 0.084);
  let edge = 5;
  for (const [a, b, w, d] of lakes)
    edge = Math.min(edge, ((u - a) / w) ** 2 + ((v - b) / d) ** 2);
  const mass =
    7.6 +
    3.2 * Math.sin(u * 0.036 + v * 0.017) +
    3.5 * Math.cos(v * 0.042 - u * 0.016) +
    2.3 * Math.sin(z * 0.065 + x * 0.037);
  const hills =
    Math.max(2, mass) +
    11 * smooth(Math.max(Math.abs(x), Math.abs(z)), 216, 309);
  const ripples =
    0.17 * Math.sin(0.25 * x + 0.14 * z) + 0.23 * Math.cos(0.19 * z - 0.08 * x);
  let y =
    -0.68 +
    0.79 * smooth(edge, 0.34, 1.03) +
    hills * smooth(edge, 1, 2.96) +
    ripples * smooth(edge, 0.84, 1.9);
  for (const [a, b] of clearings) {
    const r = (x - a) ** 2 + (z - b) ** 2;
    if (r < 1600)
      y = Math.max(y, 2.5 * (1 - smooth(Math.sqrt(r), 12, 40)) - 0.25);
  }
  return y;
}
// Two-metre samples shared by the terrain, world map, waterline and physics.
const N = 301,
  field = new Float32Array(N * N);
for (let j = 0; j < N; j++)
  for (let i = 0; i < N; i++)
    field[j * N + i] = relief(i * 2 - 300, j * 2 - 300);
// Limit the two cardinal grades before triangulation so the capsule can
// cross both triangle orientations even on the steepest lake bank.
for (const stride of [1, N]) {
  for (let i = 0; i < N; i++) {
    const start = stride === 1 ? i * N : i;
    for (let j = 1; j < N; j++) {
      const k = start + j * stride;
      field[k] = Math.min(field[k], field[k - stride] + 1.03);
    }
    for (let j = N - 2; j >= 0; j--) {
      const k = start + j * stride;
      field[k] = Math.min(field[k], field[k + stride] + 1.03);
    }
  }
}
export function height(x: number, z: number) {
  const u = T.MathUtils.clamp((x + 300) * 0.5, 0, 300),
    v = T.MathUtils.clamp((z + 300) * 0.5, 0, 300);
  const i = Math.min(299, Math.floor(u)),
    j = Math.min(299, Math.floor(v));
  const k = i + j * N,
    fx = u - i,
    fz = v - j;
  return fx + fz <= 1
    ? field[k] * (1 - fx - fz) + field[k + 1] * fx + field[k + N] * fz
    : field[k + N + 1] * (fx + fz - 1) +
        field[k + N] * (1 - fx) +
        field[k + 1] * (1 - fz);
}

const skyCode = `
uniform sampler2D vault;
vec3 atmosphere(vec3 r){
 float angle=atan(r.x,-r.z);
 vec2 uv=vec2(.485+angle/6.283185+.087*sin(angle),clamp(.533+asin(clamp(r.y,-1.,1.))/2.36,.02,.99));
 vec3 sky=texture2D(vault,uv).rgb;
 sky*=mix(vec3(.88,.91,.97),vec3(.29,.53,.75),smoothstep(.03,.56,r.y));
 float sun=max(0.,dot(r,normalize(vec3(-.43,.24,-1.))));
 sky+=vec3(1.,.54,.19)*(.43*pow(sun,34.)+.67*pow(sun,340.)+2.*pow(sun,3500.));
 return mix(vec3(.15,.39,.39),sky,smoothstep(-.07,.17,r.y));
}`;
export function basin(scene: T.Scene, world: R.World) {
  const loader = new T.TextureLoader();
  const texture = (url: string) => {
    const map = loader.load(url);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    return map;
  };
  const soil = texture(soilURL),
    cliff = texture(cliffURL),
    vault = { value: texture(skyURL) };
  const sky = new T.Mesh(
    new T.SphereGeometry(740, 64, 36),
    new T.ShaderMaterial({
      uniforms: { vault },
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w;}`,
      fragmentShader: `varying vec3 ray;${skyCode}
      void main(){gl_FragColor=vec4(atmosphere(normalize(ray)),1.);
      #include <colorspace_fragment>
      }`,
    }),
  );
  sky.renderOrder = -20;
  scene.fog = new T.FogExp2(0x669c9e, 0.0053);
  const sun = new T.DirectionalLight(0xffc477, 3.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, {
    left: -30,
    right: 30,
    top: 30,
    bottom: -30,
    near: 1,
    far: 160,
  });
  sun.shadow.normalBias = 0.045;
  sun.shadow.bias = -0.0004;
  const rim = new T.DirectionalLight(0x6ffaff, 0.8);
  rim.position.set(1, 0.7, 1);
  scene.add(
    sky,
    sun,
    sun.target,
    rim,
    new T.HemisphereLight(0xb8e7ff, 0x737973, 1.55),
  );
  // A folded caldera rim encloses the playable shelf. The distant silhouette
  // uses a separate haze falloff to keep ridgelines legible across the basin.
  const rimGeo = new T.PlaneGeometry(1, 1, 896, 21);
  const verts = rimGeo.attributes.position;
  for (let i = 0; i < verts.count; i++) {
    const a = verts.getX(i) * 2 * Math.PI,
      k = verts.getY(i) + 0.5;
    const fold = a + 0.013 * Math.sin(k * 6 + a * 13);
    const crest =
      75 +
      29 * Math.sin(6 * fold) +
      32 * Math.sin(13 * fold) +
      20 * Math.sin(29 * fold) +
      11 * Math.sin(64 * fold) +
      6 * Math.cos(165 * fold) +
      3 * Math.sin(393 * fold);
    const radius =
      316 + 153 * k + 21 * Math.sin(11 * fold) + 8 * Math.cos(63 * fold);
    const x = Math.sin(a),
      z = Math.cos(a);
    const warp = 1 / Math.pow(x ** 10 + z ** 10, 0.1);
    verts.setXYZ(
      i,
      radius * x * warp,
      Math.max(29, crest) * k ** 1.75 - 19 * (1 - k),
      radius * z * warp,
    );
    rimGeo.attributes.uv.setXY(i, a * 16, k * 2.7);
  }
  rimGeo.computeVertexNormals();
  const rimMat = new T.MeshStandardMaterial({
    map: cliff,
    roughness: 1,
    side: T.DoubleSide,
    fog: false,
  });
  rimMat.onBeforeCompile = (s) => {
    s.vertexShader =
      "varying float ridgeHeight;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nridgeHeight=position.y;",
      );
    s.fragmentShader =
      "varying float ridgeHeight;\n" +
      s.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
      float altitude=smoothstep(25.,145.,ridgeHeight);
      float haze=.15+.7*smoothstep(50.,810.,length(vViewPosition))-.16*altitude;
      float catchLight=smoothstep(-.45,.8,normal.x*-.84+.35*normal.y);
      vec3 patina=vec3(.044,.096,.098)+vec3(.21,.163,.088)*catchLight*(.35+.65*altitude);
      vec3 mist=mix(vec3(.15,.39,.39),vec3(.17,.26,.33),altitude);
      outgoingLight=mix(outgoingLight*vec3(.59,.62,.66)+patina,mist,haze);
      #include <opaque_fragment>
    `,
      );
  };
  scene.add(new T.Mesh(rimGeo, rimMat));
  const soilMat = new T.MeshStandardMaterial({
    map: soil,
    bumpMap: soil,
    bumpScale: 0.04,
    roughness: 0.88,
  });
  soilMat.onBeforeCompile = (s) => {
    s.uniforms.stone = { value: cliff };
    s.vertexShader =
      "varying vec3 pointOnHill;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\npointOnHill=position;",
      );
    s.fragmentShader =
      "uniform sampler2D stone;varying vec3 pointOnHill;\n" +
      s.fragmentShader
        .replace(
          "#include <color_fragment>",
          `
      #include <color_fragment>
      vec2 ws=pointOnHill.xz;
      vec3 flakes=texture2D(stone,mat2(.66,.75,-.75,.66)*ws*.124).rgb;
      vec3 broad=texture2D(map,ws*.028).rgb;
      float grain=diffuseColor.g;
      float slope=length(vec2(dFdx(pointOnHill.y),dFdy(pointOnHill.y)))/max(.00001,length(vec2(length(dFdx(ws)),length(dFdy(ws)))));
      float strata=smoothstep(.19,.5,slope+flakes.r*.42+grain*.35);
      float cover=smoothstep(.012,.139,broad.g+.26*grain+.17*flakes.g+.023*sin(.53*ws.x+.64*ws.y));
      float beach=1.-smoothstep(.18,2.,pointOnHill.y+.58*flakes.g);
      float wet=1.-smoothstep(.0,.46,pointOnHill.y+grain*.32);
      vec3 earth=diffuseColor.rgb*vec3(1.05,1.19,1.16);
      vec3 moss=mix(vec3(.018,.088,.058),vec3(.124,.164,.029),smoothstep(.018,.149,broad.r))*(.37+grain*5.+flakes.g*2.4);
      vec3 bank=mix(mix(earth,moss,cover),flakes*vec3(.66,.82,.82),strata);
      vec3 sand=vec3(.37,.25,.14)*(.45+grain*2.+flakes.g*1.3);
      diffuseColor.rgb=mix(bank,sand,beach)*(1.-.63*wet);
      diffuseColor.rgb*=.74+.49*smoothstep(.012,.18,broad.r);
    `,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          "#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.26,wet);",
        );
  };
  const obstacles: T.Mesh[] = [];
  const depthData = new Uint8Array(N * N);
  for (let i = 0; i < field.length; i++)
    depthData[i] = Math.round(
      255 * T.MathUtils.clamp((1 - field[i]) * 0.5, 0, 1),
    );
  const depth = new T.DataTexture(depthData, N, N, T.RedFormat);
  depth.minFilter = depth.magFilter = T.LinearFilter;
  depth.needsUpdate = true;
  const clock = { value: 0 };
  const lakeMat = new T.ShaderMaterial({
    uniforms: { clock, vault, bed: { value: depth }, waves: { value: cliff } },
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec3 wp;void main(){wp=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 wp; uniform float clock; uniform sampler2D bed,waves;
      ${skyCode}
      void main(){
        vec2 q=wp.xz;
        float d=texture2D(bed,(q+301.)/602.).r*2.-1.;
        vec2 curl=texture2D(waves,q*.012+clock*.001).gr;
        vec2 flow=q+1.5*curl;
        vec2 a=texture2D(waves,flow*vec2(.05,.34)+clock*.047).gr;
        vec2 b=texture2D(waves,mat2(.8,.6,-.6,.8)*flow.yx*vec2(.032,.15)-clock*.031).rb;
        vec3 n=normalize(vec3((a.x-b.y)*.28+.022*sin(flow.y*2.3+flow.x*.31+clock),1.,(a.y-b.x)*.28+.016*cos(flow.x*1.4+flow.y*3.6-clock*.83)));
        vec3 eye=normalize(cameraPosition-wp);
        vec3 r=reflect(-eye,n);
        float fresnel=pow(1.-max(0.,dot(eye,n)),3.);
        vec3 tint=mix(vec3(.08,.62,.48),vec3(.006,.202,.204),smoothstep(.02,.68,d));
        vec3 col=mix(tint,atmosphere(r),.1+.67*fresnel);
        float lace=1.-smoothstep(.0,.045,abs(d-.06+.023*cos(q.y*2.+clock*2.)+a.x*.1));
        col+=vec3(.47,1.,.86)*lace*smoothstep(.025,.23,b.x);
        col+=vec3(1.,.72,.35)*pow(max(0.,dot(r,normalize(vec3(-.43,.24,-1.)))),480.)*2.;
        float dist=distance(cameraPosition,wp);
        gl_FragColor=vec4(mix(col,vec3(.13,.33,.34),1.-exp(-.000028*dist*dist)),clamp(.42+d+.3*fresnel+lace*.35,0.,1.));
        #include <colorspace_fragment>
      }`,
  });
  for (let z = -300; z < 300; z += 50)
    for (let x = -300; x < 300; x += 50) {
      const geo = new T.PlaneGeometry(50, 50, 25, 25)
        .rotateX(-Math.PI / 2)
        .translate(x + 25, 0, z + 25);
      const p = geo.attributes.position,
        n = geo.attributes.normal,
        uv = geo.attributes.uv;
      let lake = false;
      for (let i = 0; i < p.count; i++) {
        const a = p.getX(i),
          b = p.getZ(i),
          h = height(a, b);
        p.setY(i, h);
        uv.setXY(i, a * 0.2, b * 0.2);
        n.setXYZ(
          i,
          height(a - 2, b) - height(a + 2, b),
          4,
          height(a, b - 2) - height(a, b + 2),
        );
        if (h < 0) lake = true;
      }
      geo.normalizeNormals();
      geo.computeBoundingBox();
      const ground = new T.Mesh(geo, soilMat);
      ground.receiveShadow = true;
      scene.add(ground);
      obstacles.push(ground);
      world.createCollider(
        R.ColliderDesc.trimesh(
          new Float32Array(p.array),
          new Uint32Array(geo.index!.array),
          R.TriMeshFlags.FIX_INTERNAL_EDGES,
        ),
      );
      if (lake)
        scene.add(
          new T.Mesh(
            new T.PlaneGeometry(50, 50)
              .rotateX(-Math.PI / 2)
              .translate(x + 25, 0, z + 25),
            lakeMat,
          ),
        );
    }
  for (const side of [-295, 295]) {
    world.createCollider(
      R.ColliderDesc.cuboid(0.5, 50, 300).setTranslation(side, 20, 0),
    );
    world.createCollider(
      R.ColliderDesc.cuboid(300, 50, 0.5).setTranslation(0, 20, side),
    );
  }
  return {
    height,
    obstacles,
    update(t: number, camera: T.Camera) {
      sky.position.copy(camera.position);
      clock.value = t;
      const { x, y, z } = camera.position;
      sun.position.set(x - 32, y + 44, z - 58);
      sun.target.position.set(x, y, z - 6);
    },
  };
}
