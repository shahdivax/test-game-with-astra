import * as T from "three";
import R from "@dimforge/rapier3d-compat";
const V = T.Vector3;
// The shock lights the scene before fragments separate. Fire follows the
// venting fuel, then cools from the outside towards the centre.
export function eruption(parent: T.Object3D, zeroG: boolean) {
  const group = new T.Group();
  parent.add(group);
  group.visible = false;
  const world = new R.World({ x: 0, y: zeroG ? 0 : -13, z: 0 });
  if (!zeroG)
    world.createCollider(
      R.ColliderDesc.cuboid(25, 0.25, 25).setTranslation(0, -0.32, 0),
    );
  else
    world.createCollider(
      R.ColliderDesc.cuboid(1.3, 1.1, 6).setTranslation(-3, 0, 0),
    );
  let seed = 1047;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const noise = new T.DataTexture(
    Uint8Array.from({ length: 256 * 256 }, () => random() * 255),
    256,
    256,
    T.RedFormat,
  );
  noise.magFilter = noise.minFilter = T.LinearFilter;
  noise.wrapS = noise.wrapT = T.RepeatWrapping;
  noise.needsUpdate = true;
  const sparks = new T.InstancedMesh(
    new T.CylinderGeometry(0.006, 0.024, 1, 4),
    new T.MeshBasicMaterial({
      color: 0xffce67,
      blending: T.AdditiveBlending,
      transparent: true,
    }),
    360,
  );
  const shrapnel = new T.InstancedMesh(
    new T.DodecahedronGeometry(1),
    new T.MeshStandardMaterial({ roughness: 0.47, metalness: 0.49 }),
    72,
  );
  const bodies = Array.from({ length: shrapnel.count }, (_, i) => {
    const p = new V(random() - 0.3, random() - 0.35, random() - 0.42)
      .normalize()
      .multiplyScalar(0.6 + random() * 0.9);
    if (!zeroG) p.y = Math.abs(p.y);
    const s = 0.04 + 0.24 * random() ** 3;
    const body = world.createRigidBody(
      R.RigidBodyDesc.dynamic().setLinearDamping(0.18).setAngularDamping(0.05),
    );
    world.createCollider(
      R.ColliderDesc.cuboid(s, 0.36 * s, 0.64 * s).setRestitution(0.45),
      body,
    );
    shrapnel.setColorAt(i, new T.Color(i % 3 === 0 ? 0xff7533 : 0x41404a));
    return {
      body,
      p,
      s,
      velocity: p
        .clone()
        .normalize()
        .multiplyScalar(3 + random() * 11),
      spin: new V(random() * 12, random() * 17, random() * 9),
    };
  });
  const hot = new T.PointLight(0xff8238, 0, 26);
  hot.position.set(0, 1, 1);
  group.add(sparks, shrapnel, hot);
  sparks.frustumCulled = shrapnel.frustumCulled = false;
  const ash = new T.PlaneGeometry(1, 1);
  const plumes = Array.from({ length: 16 }, (_, i) => {
    const mat = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        age: { value: 0 },
        grain: { value: noise },
        seed: { value: random() * 17 },
      },
      vertexShader: `varying vec2 q;void main(){q=uv*2.-1.;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy*length(modelViewMatrix[0].xyz);gl_Position=projectionMatrix*p;}`,
      fragmentShader: `varying vec2 q;uniform float age,seed;uniform sampler2D grain;
 float n(vec2 a){return texture2D(grain,a/256.).r;}
 void main(){
 vec2 p=q*3.7+vec2(seed*5.,seed-age*2.8);
 float a=n(p)*.48+n(2.13*p+age)*.25+n(5.25*p)*.155+n(10.31*p)*.075+n(p*29.)*.04;
 float core=1.-length(q)+.83*(a-.53);
 float heat=core*.93+(.92-age*1.06)*.7+.34*(a-.5);
 vec3 c=mix(vec3(.065,.048,.049),vec3(.37,.28,.23),a);
 c=mix(c,vec3(.94,.19,.018),smoothstep(.4,.74,heat));
 c=mix(c,vec3(1.,.72,.12),smoothstep(.69,.98,heat));
 c=mix(c,vec3(1.,.985,.87),smoothstep(.92,1.25,heat));
 gl_FragColor=vec4(c,smoothstep(.12,.36,core)*(1.-smoothstep(.7,2.4,age))*.93);
 }`,
    });
    const cloud = new T.Mesh(ash, mat);
    group.add(cloud);
    const v = new V(
      random() - 0.4,
      random() - (zeroG ? 0.45 : 0.12),
      random() - 0.39,
    ).multiplyScalar(5);
    return {
      cloud,
      v,
      delay: i ? random() * 0.38 : 0,
      size: 3 + random() * 3.4,
    };
  });
  const lines = Array.from({ length: sparks.count }, () => ({
    dir: new V(
      random() - 0.42,
      random() - (zeroG ? 0.5 : 0.18),
      random() - 0.5,
    ).normalize(),
    life: 0.27 + random() * 1.5,
    speed: 4 + random() * 24,
  }));
  let last = -1,
    steps = 0;
  const obj = new T.Object3D(),
    up = new V(0, 1, 0);
  function show(age: number) {
    group.visible = age >= 0 && age < 2.7;
    if (!group.visible) {
      last = -1;
      return;
    }
    if (last < 0 || age < last) {
      steps = 0;
      for (const { body, p, velocity, spin } of bodies) {
        body.setTranslation(p, true);
        body.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
        body.setLinvel(velocity, true);
        body.setAngvel(spin, true);
      }
    }
    last = age;
    while (steps < Math.floor(age * 60)) {
      world.step();
      steps++;
    }
    hot.intensity =
      1200 * Math.exp(-age * 4) +
      180 * Math.exp(-age * 1.7) * (1 + 0.45 * Math.sin(age * 24));
    for (const { cloud, v, delay, size } of plumes) {
      const a = age - delay;
      cloud.visible = a > 0;
      if (!cloud.visible) continue;
      cloud.material.uniforms.age.value = a;
      cloud.position.copy(v).multiplyScalar(a ** 0.68);
      cloud.position.y += zeroG ? 0 : a * 1.32;
      cloud.scale.setScalar(size * (0.14 + 1 - Math.exp(-a * 5)));
    }
    bodies.forEach(({ body, s }, i) => {
      obj.position.copy(body.translation());
      obj.quaternion.copy(body.rotation());
      obj.scale.set(s * 1.7, s * 0.47, s);
      shrapnel.setMatrixAt(i, (obj.updateMatrix(), obj.matrix));
    });
    lines.forEach(({ dir, life, speed }, i) => {
      const a = Math.max(0, 1 - age / life);
      obj.position.copy(dir).multiplyScalar(speed * (1 - Math.exp(-age * 1.3)));
      obj.position.y -= zeroG ? 0 : age * age * 4;
      obj.quaternion.setFromUnitVectors(up, dir);
      obj.scale.set(a, speed * 0.058 * a, a);
      obj.updateMatrix();
      sparks.setMatrixAt(i, obj.matrix);
    });
    sparks.instanceMatrix.needsUpdate =
      shrapnel.instanceMatrix.needsUpdate = true;
  }
  return { group, show, dispose: () => world.free() };
}
