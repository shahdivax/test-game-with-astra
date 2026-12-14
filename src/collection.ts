import { frameDue } from "./budget";
import * as T from "three";
import { beast } from "./beasts";
import { rig } from "./rig";
import { pulseTool } from "./pulse";

const names = [
  "Divax",
  "Nix",
  "Pebbleback",
  "Hookjaw",
  "The Bailiff",
  "Salvaged pulse rifle",
  "Weave bow",
  "Resonance blade",
  "Choir harpoon",
  "Seed pod",
];
const V = T.Vector3;
export function artifact(index: number) {
  const root = new T.Group();
  const gold = new T.MeshStandardMaterial({
    color: 0xe7a455,
    metalness: 0.46,
    roughness: 0.34,
  });
  const hide = new T.MeshStandardMaterial({ color: 0x224950, roughness: 0.55 });
  const shell = new T.MeshStandardMaterial({
    color: 0xcce6d9,
    metalness: 0.28,
    roughness: 0.3,
  });
  const vein = new T.MeshBasicMaterial({
    color: index === 9 ? 0xffbb44 : 0x54ffe4,
  });
  function add(geo: T.BufferGeometry, m: T.Material) {
    const mesh = new T.Mesh(geo, m);
    root.add(mesh);
    return mesh;
  }
  function rail(points: number[][], r: number, m: T.Material) {
    const path = new T.CatmullRomCurve3(
      points.map(([x, y, z]) => new V(x, y, z)),
    );
    add(new T.TubeGeometry(path, 32, r, 8, false), m);
  }
  function band(y: number, r: number, h: number, m: T.Material) {
    add(new T.CylinderGeometry(r, r * 0.97, h, 12), m).position.y = y;
  }
  if (index === 9) {
    add(new T.IcosahedronGeometry(0.33, 3), vein);
    for (let i = 0; i < 11; i++) {
      const a = (i * Math.PI * 2) / 11;
      const petal = new T.SphereGeometry(1, 16, 20)
        .scale(0.095, 0.41, 0.112)
        .rotateZ(-0.28)
        .translate(0, 0, 0.27)
        .rotateY(a);
      add(petal, i % 3 ? hide : gold);
      const pts = Array.from({ length: 11 }, (_, k) => {
        const t = k / 10,
          r = 0.28 + 0.11 * Math.sin(t * Math.PI);
        return [
          Math.sin(a + t * 0.62 - 0.31) * r,
          0.78 * (t - 0.5),
          Math.cos(a + t * 0.62 - 0.31) * r,
        ];
      });
      rail(pts, 0.009, gold);
    }
    band(0.388, 0.11, 0.07, gold);
    band(0.448, 0.075, 0.08, hide);
    add(new T.TorusGeometry(0.095, 0.019, 8, 24), gold).position.y = 0.562;
    return root;
  }
  band(0, 0.039, 0.4, hide);
  for (let i = 0; i < 14; i++)
    band(-0.18 + 0.028 * i, 0.043, 0.012, i % 4 ? gold : shell);
  if (index === 6) {
    for (const s of [-1, 1]) {
      const arc = [
        [0, 0, 0],
        [-0.13, 0.3 * s, 0],
        [0.02, 0.54 * s, 0],
        [0.25, 0.84 * s, 0],
        [0.21, 1.04 * s, 0],
      ];
      rail(arc, 0.045, hide);
      for (const z of [-0.037, 0.037])
        rail(
          arc.map(([x, y]) => [x, y, z]),
          0.014,
          gold,
        );
      rail(
        arc.map(([x, y]) => [x + 0.043, y, 0]),
        0.008,
        vein,
      );
      rail(
        [
          [0, s * 0.19, 0],
          [-0.19, s * 0.42, 0],
          [0.02, s * 0.54, 0],
        ],
        0.023,
        shell,
      );
      rail(
        [
          [0.21, s * 1.04, 0],
          [0.37, 0, 0],
        ],
        0.004,
        vein,
      );
      for (let j = 0; j < 5; j++)
        add(new T.OctahedronGeometry(0.04), gold).position.set(
          -0.16 + 0.027 * j,
          s * (0.438 + 0.024 * j),
          0,
        );
    }
  } else if (index === 7) {
    for (const s of [-1, 1]) {
      rail(
        [
          [0, 0.19, 0],
          [s * 0.128, 0.207, 0],
          [s * 0.213, 0.3, 0],
        ],
        0.027,
        gold,
      );
      const edge = [
        [0, 0.22, 0],
        [s * 0.073, 0.31, 0],
        [s * 0.071, 0.82, 0],
        [s * 0.044, 1.11, 0],
        [0, 1.34, 0],
      ];
      rail(edge, 0.014, vein);
      rail(
        edge.map(([x, y]) => [x * 0.72, y, 0]),
        0.022,
        shell,
      );
    }
    add(
      new T.OctahedronGeometry(1).scale(0.075, 0.57, 0.046),
      hide,
    ).position.y = 0.765;
    rail(
      [
        [0, 0.22, 0.047],
        [0, 0.84, 0.047],
        [0, 1.28, 0.014],
      ],
      0.007,
      gold,
    );
    band(-0.21, 0.064, 0.056, gold);
  } else {
    band(0, 0.027, 1.65, hide);
    for (const y of [-0.8, -0.76, -0.53, 0.53, 0.72, 0.78])
      band(y, 0.044, 0.038, gold);
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3;
      rail(
        [
          [0, 0.73, 0],
          [0.115 * Math.sin(a), 0.9, 0.115 * Math.cos(a)],
          [0, 1.16, 0],
        ],
        0.019,
        shell,
      );
    }
    add(new T.OctahedronGeometry(0.065).scale(1, 4, 1), vein).position.y =
      0.965;
    for (let i = 0; i < 6; i++) band(0.34 + 0.028 * i, 0.032, 0.012, vein);
  }
  return root;
}
export function collection(menu: HTMLElement, back: () => void) {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  const canvas = renderer.domElement;
  canvas.id = "model";
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(34, 1, 0.01, 40);
  cam.position.set(0, 0.46, 4.6);
  cam.lookAt(0, 0, 0);
  const rim = new T.DirectionalLight(0x67ddff, 4),
    key = new T.DirectionalLight(0xffe0bc, 3);
  rim.position.set(-4, 3, -3);
  key.position.set(3, 4, 4);
  const pivot = new T.Group();
  scene.add(pivot, key, rim, new T.HemisphereLight(0xf6ffff, 0x797a83, 1.7));
  menu.classList.add("collection");
  const title = menu.querySelector("h1")!,
    status = menu.querySelector("#status")!;
  status.before(canvas);
  let i = 0,
    orientation = 0,
    spin = true,
    animate = (t: number) => {};
  function dispose() {
    pivot.traverse((m) => {
      if (m instanceof T.Mesh) {
        m.geometry.dispose();
        for (const mat of [m.material].flat()) {
          mat.map?.dispose();
          mat.dispose();
        }
      }
    });
    pivot.clear();
  }
  function show(n: number) {
    dispose();
    i = (n + names.length) % names.length;
    title.textContent = names[i];
    status.textContent =
      (i > 5 ? "Concept model" : i === 5 ? "Act I weapon" : "Act I") +
      "   •   Drag to rotate";
    let model: T.Group;
    animate = () => {};
    if (i === 0) {
      const hero = rig();
      model = hero.root;
      animate = (t) => {
        hero.animate(t, 3.2, false, 0);
      };
    } else if (i < 5) {
      const animal = beast((["nix", "pebble", "hook", "boss"] as const)[i - 1]);
      model = animal.root;
      animate = (t) => animal.animate(t, true, Math.sin(t * 1.4) > 0.75);
    } else model = i === 5 ? pulseTool().root : artifact(i);
    const box = new T.Box3().setFromObject(model);
    const size = box.getSize(new V());
    model.position.sub(box.getCenter(new V()));
    pivot.add(model);
    pivot.scale.setScalar(2.08 / Math.max(size.x, size.y, size.z));
    orientation = i === 5 ? -1.18 : i === 0 ? -0.6 : i < 5 ? -0.8 : 0.25;
    spin = true;
  }
  const buttons = menu.querySelectorAll("button");
  buttons[0].onclick = () => show(i - 1);
  buttons[1].onclick = () => show(i + 1);
  function close() {
    renderer.setAnimationLoop(null);
    dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
    window.removeEventListener("keydown", keys);
    menu.classList.remove("collection");
    back();
  }
  buttons[2].onclick = close;
  function keys(e: KeyboardEvent) {
    if (e.code === "Escape") close();
    if (e.code === "ArrowRight") show(i + 1);
    if (e.code === "ArrowLeft") show(i - 1);
  }
  window.addEventListener("keydown", keys);
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    spin = false;
  };
  canvas.onpointermove = (e) => {
    if (canvas.hasPointerCapture(e.pointerId))
      orientation += e.movementX * 0.012;
  };
  show(0);
  let last = 0;
  renderer.setAnimationLoop((ms) => {
    if (!frameDue(ms, last)) return;
    if (
      canvas.width !== canvas.clientWidth ||
      canvas.height !== canvas.clientHeight
    ) {
      renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
      cam.aspect = canvas.width / canvas.height;
      cam.updateProjectionMatrix();
    }
    if (spin) orientation += Math.min(60, ms - last) * 0.00034;
    last = ms;
    pivot.rotation.y = orientation;
    animate(ms * 0.001);
    renderer.render(scene, cam);
  });
}
