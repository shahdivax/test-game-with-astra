import { chromium } from "playwright";
const b = await chromium.launch({
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({ viewport: { width: 1440, height: 510 } });
  p.on("pageerror", console.error);
  await p.goto("http://localhost:5180/");
  await p.evaluate(async () => {
    const source = await (await fetch("/src/main.ts")).text();
    const T = await import(source.match(/"([^"]*deps\/three.js[^"]*)"/)[1]);
    const { beast } = await import("/src/beasts.ts");
    const renderer = new T.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true,
    });
    renderer.setSize(1440, 510);
    document.body.replaceChildren(renderer.domElement);
    const scene = new T.Scene(),
      cam = new T.OrthographicCamera(-5.65, 5.65, 2, -2, 0.01, 80);
    cam.position.set(0, 3, 14);
    cam.lookAt(0, 0, 0);
    scene.background = new T.Color(0x10242b);
    scene.add(new T.HemisphereLight(0xfffaff, 0x969dad, 1.6));
    for (const [x, y, z, c] of [
      [4, 7, 4, 0xffdcac],
      [-3, 4, -4, 0x73ffff],
    ]) {
      const l = new T.DirectionalLight(c, 3.2);
      l.position.set(x, y, z);
      scene.add(l);
    }
    for (const [i, kind] of ["nix", "pebble", "hook", "boss"].entries()) {
      const m = beast(kind);
      m.animate(1, true, false);
      m.root.rotation.y = -0.71;
      const box = new T.Box3().setFromObject(m.root),
        size = box.getSize(new T.Vector3());
      const k = Math.min(2.54 / size.x, 3.1 / size.y);
      m.root.scale.setScalar(k);
      m.root.position.copy(box.getCenter(new T.Vector3())).multiplyScalar(-k);
      m.root.position.x += -4.18 + 2.78 * i;
      scene.add(m.root);
    }
    renderer.render(scene, cam);
  });
  await p.screenshot({ path: "Fauna.jpg", quality: 96 });
} finally {
  await b.close();
}
