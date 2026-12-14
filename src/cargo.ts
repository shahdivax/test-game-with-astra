import * as THREE from "three";
import RAPIER from "@dimforge/rapier3d-compat";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

function cargoModel(wheel: boolean, paint: number) {
  const parts: THREE.BufferGeometry[] = [];
  const graphite = 0x26393c, alloy = 0x9da9a1, marking = 0xffcf75;
  function part(shape: THREE.BufferGeometry, color: number, x = 0, y = 0, z = 0, angle = 0) {
    const geometry = shape.index ? shape.toNonIndexed() : shape;
    geometry.rotateZ(angle).translate(x, y, z);
    const tint = new THREE.Color(color);
    const colors = new Float32Array(geometry.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) tint.toArray(colors, i);
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    parts.push(geometry);
  }
  if (wheel) {
    part(new THREE.TorusGeometry(.405, .103, 8, 32), graphite);
    for (const z of [-.079, .079]) {
      part(new THREE.TorusGeometry(.402, .025, 6, 32), alloy, 0, 0, z);
    }
    for (let i = 0; i < 9; i++) {
      const a = i * Math.PI * 2 / 9;
      part(new THREE.BoxGeometry(.26, .073, .093), i === 0 ? marking : alloy,
        .255 * Math.cos(a), .255 * Math.sin(a), 0, a + .28);
    }
    part(new THREE.CylinderGeometry(.15, .15, .24, 12).rotateX(Math.PI / 2), paint);
  } else {
    part(new RoundedBoxGeometry(1.06, .58, .68, 2, .078), paint);
    part(new RoundedBoxGeometry(1.064, .038, .684, 1, .016), graphite, 0, .092);
    for (const x of [-.35, .35]) {
      part(new RoundedBoxGeometry(.08, .598, .694, 1, .026), graphite, x);
      part(new THREE.BoxGeometry(.11, .112, .036), alloy, x, .09, .35);
    }
    for (const x of [-.12, .12]) part(new THREE.BoxGeometry(.035,.078,.058), graphite, x,.31);
    part(new THREE.BoxGeometry(.275,.039,.058), alloy, 0,.348);
    for (let i = 0; i < 4; i++) part(new THREE.BoxGeometry(.02 + i * .006,.074,.009), marking, -.12 + i * .05,-.052,.339);
  }
  const merged = mergeGeometries(parts)!;
  return new THREE.Mesh(merged, new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: .59, metalness: .35,
  }));
}

export function cargo(scene: THREE.Scene, world: RAPIER.World) {
  const models = [cargoModel(false, 0xde7843), cargoModel(false, 0x5f9894), cargoModel(true, 0xdf8950)];
  const shadowGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const items = [
    [0, 1, .32, -4.9, .1], [1, 1.33, 1.22, -4.84, -.18],
    [0, 1.65, 2.33, -4.78, .22], [2, .72, 1.75, -3.53, 1.34],
    ...[-21,-37,-58,-79,-103,-135,-167,-199,-222].map((z,i) =>
      [i % 3, 8*Math.sin(z/24) + (i%2 ? -2.1 : 2.3), .65, z, i*.8]),
  ].map(([kind,x,y,z,yaw], i) => {
    const wheel = kind === 2;
    const mesh = models[kind].clone();
    const scale = kind === 1 ? .79 : 1;
    mesh.scale.setScalar(scale);
    const spawn = new THREE.Vector3(x,y,z);
    const rotation = new THREE.Quaternion().setFromEuler(new THREE.Euler(0,yaw,i === 2 ? -.31 : 0,"YXZ"));
    const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
      .setLinearDamping(.19).setAngularDamping(.16).setCcdEnabled(true));
    const shape = wheel
      ? RAPIER.ColliderDesc.cylinder(.106,.507).setRotation(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),Math.PI/2))
      : RAPIER.ColliderDesc.roundCuboid(.48*scale,.24*scale,.29*scale,.05*scale);
    const collider = world.createCollider(shape.setFriction(.64).setRestitution(.16).setMass(wheel ? 2 : 3*scale),body);
    const shadow = new THREE.Mesh(shadowGeo, new THREE.ShaderMaterial({
      transparent:true,depthWrite:false,uniforms:{strength:{value:.35}},
      vertexShader:"varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:"varying vec2 p;uniform float strength;void main(){gl_FragColor=vec4(.018,.032,.029,strength*(1.-smoothstep(.0,1.,length(p))));}",
    }));
    scene.add(mesh,shadow);
    return {body, collider, mesh, shadow, spawn, rotation, wheel, scale};
  });
  const previous = new THREE.Vector3(), movement = new THREE.Vector3(), delta = new THREE.Vector3();
  let tracking = false;
  function sync() {
    for (const {body,mesh,shadow,wheel,scale} of items) {
      mesh.position.copy(body.translation());
      mesh.quaternion.copy(body.rotation());
      const lift = Math.max(0,mesh.position.y - (wheel ? .5 : .29*scale));
      shadow.position.set(mesh.position.x,.026,mesh.position.z);
      shadow.scale.set((1.5+lift*.2)*scale,1,(1.13+lift*.2)*scale);
      shadow.material.uniforms.strength.value = .58/(1+lift*2);
    }
  }
  function reset() {
    tracking = false;
    items.forEach(({body, spawn, rotation}, i) => {
      body.setTranslation(spawn,true);
      body.setRotation(rotation,true);
      body.setLinvel({x:i === 2 ? .62 : 0,y:0,z:i === 3 ? -1.85 : 0},true);
      body.setAngvel({x:i === 3 ? -3.6 : 0,y:0,z:i === 2 ? -.95 : 0},true);
    });
    sync();
  }
  reset();
  return {
    reset,
    update(feet: THREE.Vector3,dt: number) {
      movement.subVectors(feet,previous).y = 0;
      const travel = movement.length();
      if (tracking && dt > 0 && travel > .0001 && travel < 1.8) {
        movement.divideScalar(travel);
        for (const {body,collider} of items) {
          const p = body.translation();
          delta.set(feet.x,THREE.MathUtils.clamp(p.y,feet.y+.35,feet.y+1.45),feet.z);
          if (delta.distanceToSquared(p) > 1.7) continue;
          const near = collider.projectPoint(delta,true)?.point;
          if (!near || delta.distanceToSquared(near) > .48**2) continue;
          delta.set(p.x-feet.x,0,p.z-feet.z).normalize();
          const approach = movement.dot(delta);
          if (approach > 0) {
            delta.multiplyScalar(body.mass()*Math.min(travel,dt*10)*22*approach);
            body.applyImpulseAtPoint(delta,near,true);
          }
        }
      }
      previous.copy(feet);
      tracking = true;
      sync();
    },
    shock(origin:THREE.Vector3){
      for(const {body} of items){
        delta.copy(body.translation()).sub(origin)
        const d=delta.length()
        if(d>=10)continue
        delta.y=Math.abs(delta.y)+2
        delta.normalize().multiplyScalar((10-d)*body.mass()*1.3)
        body.applyImpulse(delta,true)
        body.applyTorqueImpulse({x:.62,y:.3,z:1.1},true)
      }
    },
    pulse(origin: THREE.Vector3,direction: THREE.Vector3) {
      if (!direction.lengthSq()) return;
      const axis = direction.clone().normalize();
      for (const {body} of items) {
        delta.copy(body.translation()).sub(origin);
        const along = delta.dot(axis);
        if (along < 0 || along > 26) continue;
        if (delta.addScaledVector(axis,-along).length() > .96+along*.035) continue;
        const power = (1-along/38)*body.mass();
        body.applyImpulse({x:axis.x*7*power,y:(3+axis.y*3)*power,z:axis.z*7*power},true);
        body.applyTorqueImpulse({x:(axis.z*.8+.14)*power,y:.37*power,z:-axis.x*.77*power},true);
      }
    },
  };
}
