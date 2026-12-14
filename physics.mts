import R from "@dimforge/rapier3d-compat";
import * as T from "three";
import { Motion } from "./src/motion.ts";
import { range } from "./src/range.ts";
import assert from "node:assert/strict";
await R.init();
const w = new R.World({ x: 0, y: -24, z: 0 });
range(new T.Scene(), w);
const v = (x: number, z: number, y = 0.06) => new T.Vector3(x, y, z);
const m = new Motion(w, v(0, 10));
function go(x: number, z: number, frames: number, jump = false) {
  let high = 0;
  for (let i = 0; i < frames; i++) {
    m.step(v(x, z, 0), false, i === 0 && jump, false, 1 / 60);
    high = Math.max(high, m.feet.y);
  }
  console.log(m.feet.toArray(), high, m.grounded);
  return high;
}
go(0, 0, 30);
assert(m.grounded);
assert(go(0, -1, 80, true) > 1);
m.reset(v(-10, -6));
go(0, -1, 88);
assert(m.feet.z < -9 && m.feet.z > -11);
m.reset(v(-11.5, 6));
assert(go(0, -1, 115) > 1.2);
m.reset(v(11.3, -4));
assert(go(0, 1, 120) > 1.6);
console.log("PASS");

import { cargo } from "./src/cargo.ts";
const bay = new R.World({x:0,y:-24,z:0});
bay.createCollider(R.ColliderDesc.cuboid(30,.1,260).setTranslation(0,-.1,0));
const props = cargo(new T.Scene(),bay);
const cases:R.RigidBody[] = [];
bay.forEachRigidBody(b=>{if(b.isDynamic()) cases.push(b)});
assert.equal(cases.length,13);
const upper = cases.find(b=>b.translation().y>2)!;
for(let i=0;i<180;i++) bay.step();
assert(upper.translation().y<1.9);
const target = cases.find(b=>b.translation().z<-18)!;
const center = new T.Vector3().copy(target.translation());
props.update(center.clone().add(v(0,1,0)),1/60);
props.update(center.clone().add(v(0,.55,0)),1/60);
assert(target.linvel().z<-.1);
props.pulse(center.clone().add(v(0,3,0)),v(0,-1,0));
assert(target.linvel().z < -5);
for(let i=0;i<18;i++) bay.step();
assert(target.translation().z < center.z - 1);
props.shock(new T.Vector3().copy(target.translation()));
assert(target.linvel().y>5);
console.log("PASS cargo fall, contact, pulse displacement and shock");
