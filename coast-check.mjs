import { chromium } from "playwright";
const b = await chromium.launch({
  args: ["--enable-unsafe-swiftshader", "--no-sandbox"],
});
try {
  const p = await b.newPage({ viewport: { width: 1050, height: 640 } });
  p.on("pageerror", console.error);
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text());
  });
  await p.goto("http://localhost:5180/");
  await p.evaluate(async () => {
    const source = await (await fetch("/src/main.ts")).text();
    const T = await import(source.match(/"([^"]*deps\/three.js[^"]*)"/)[1]);
    const R = (
      await import(source.match(/"([^"]*rapier3d-compat.js[^"]*)"/)[1])
    ).default;
    await R.init();
    const { center, valley } = await import("/src/valley.ts"),
      { rescue } = await import("/src/rescue.ts"),
      { rig } = await import("/src/rig.ts"),
      { Motion } = await import("/src/motion.ts");
    const world = new R.World({ x: 0, y: -24, z: 0 }),
      scene = new T.Scene(),
      cam = new T.PerspectiveCamera(58, 1050 / 640, 0.04, 1100),
      land = valley(scene, world),
      team = rescue(scene),
      hero = rig();
    scene.add(hero.root);
    const render = new T.WebGLRenderer({
      preserveDrawingBuffer: true,
      antialias: true,
    });
    render.setSize(1050, 640);
    render.shadowMap.enabled = true;
    document.body.replaceChildren(render.domElement);
    const V = T.Vector3,
      at = (x, z) => new V(center(z) + x, 0.04, z);
    const save = { stage: 4, found: [] };
    window.snap = (i) => {
      const pos = at(-10, -40);
      hero.root.visible = i === 0;
      hero.root.position.copy(pos);
      hero.root.rotation.y = 1.57;
      hero.animate(2, 0, false, 0);
      if (i === 0) {
        cam.position.copy(pos).add(new V(2.4, 1.54, -1.1));
        cam.lookAt(pos.clone().add(new V(-1.2, 1.23, 0)));
      } else if (i === 1) {
        cam.position.copy(at(16, -100));
        cam.position.y = 1.8;
        cam.lookAt(at(32, -110));
      } else if (i === 3) {
        cam.position.copy(at(-13, -40)).add(new V(0, 2.6, 2));
        cam.lookAt(at(-38, -40).add(new V(0, 5, 0)));
      } else if (i === 4) {
        cam.position.copy(at(-47, -45)).add(new V(0, 9.4, 0));
        cam.lookAt(at(-62, -40).add(new V(0, 14, 0)));
      } else if (i === 5) {
        cam.position.copy(at(67, -80)).add(new V(0, 18, 0));
        cam.lookAt(at(12, -128));
      } else {
        cam.position.set(1, 28, -211);
        cam.lookAt(3.5, 19, -237);
      }
      team.update(save, pos, 1, 0.016, cam);
      land.update(1, cam);
      render.render(scene, cam);
    };
    window.test = async () => {
      const { checkpoint } = await import("/src/save.ts");
      for (const [i, x, z] of [
        [0, -12, -40],
        [0, 14, -40],
        [0, -12, -40],
        [1, 12, -100],
        [1, -14, -155],
        [1, 12, -100],
      ]) {
        const a = team.update(save, at(x, z), 2, 0.016, cam);
        if (a.near !== i) throw Error("objective inaccessible " + a.near);
        team.talk(save, i).accept();
      }
      await checkpoint(save);
      const load = await checkpoint();
      if (load.jobs.join() !== "3,3") throw Error("rescue persistence");
      const m = new Motion(world, at(0, -36)),
        dir = new V(1, 0, 0);
      for (let i = 0; i < 300; i++) m.step(dir, false, false, i === 4, 1 / 60);
      if (m.feet.y > -0.3 || m.feet.x - center(-36) < 20)
        throw Error("shore " + m.feet.toArray());
      const results = [];
      for (const side of [-1, 1])
        for (const z of [-40, -100, -155]) {
          m.reset(at(side * 14, z));
          dir.set(side, 0, 0);
          for (let frame = 0; frame < 650; frame++) {
            const x = side * (m.feet.x - center(z));
            if (x >= 54) break;
            const jump =
              z !== -100 &&
              m.grounded &&
              x >= 16.9 &&
              x < 43 &&
              (x - 16.9) % 4 < 1.35;
            m.step(dir, true, jump, false, 1 / 60);
          }
          if (side * (m.feet.x - center(z)) < 53 || m.feet.y < 6)
            throw Error(
              "ridge crossing " + side + " " + z + " " + m.feet.toArray(),
            );
          results.push([side, z, ...m.feet.toArray()]);
        }
      const {default:sites}=await import('/src/echoes.json')
      for(const [i,site] of sites.entries()){
        const foot=at(site.d*site.side,site.z)
        const ray=new R.Ray({x:foot.x,y:32,z:foot.z},{x:0,y:-1,z:0})
        const hit=world.castRay(ray,40,true,R.QueryFilterFlags.ONLY_FIXED)
        foot.y=32-hit.timeOfImpact
        if(land.heights.update(foot,1,[]).near!==i)throw Error('missing memory '+i)
      }
      return results;
    };
  });
  await p.waitForTimeout(1100);
  for (const [i, f] of [
    "Ona",
    "Coast",
    "Tower",
    "Crossing",
    "Orchard",
    "Ridge",
  ].entries()) {
    await p.evaluate((i) => window.snap(i), i);
    await p.screenshot({ path: f + ".jpg", quality: 94 });
  }
  console.log(await p.evaluate(() => window.test()));
} finally {
  await b.close();
}
