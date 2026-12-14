import * as T from "three";
import flower from "./bloom.png?inline";
import trees from "./grove.png?inline";
import { surface } from "./latchkey";
export const bayDistance = (z: number) =>
  Math.min(Math.abs(z + 40), Math.abs(z + 100), Math.abs(z + 155));
export const bay = (z: number) =>
  1 - T.MathUtils.smoothstep(bayDistance(z), 8, 23);
export function grove(
  scene: T.Scene,
  center: (z: number) => number,
  rand: () => number,
) {
  const layers: T.InstancedMesh[] = [];
  const obj = new T.Object3D();
  const plane = new T.PlaneGeometry(1, 1, 6, 6).translate(0, 0.5, 0);
  const p = plane.attributes.position;
  for (let i = 0; i < p.count; i++)
    p.setZ(i, Math.sin(p.getX(i) * 6) * p.getY(i) * 0.062);
  plane.computeVertexNormals();
  for (const tree of [true, false]) {
    const map = surface(tree ? trees : flower);
    const mat = new T.MeshBasicMaterial({
      map,
      side: T.DoubleSide,
      alphaTest: 0.43,
    });
    for (let i = 0; i < 13; i++) {
      const count = tree ? 6 : 14,
        mesh = new T.InstancedMesh(plane, mat, count * 2);
      let next = 0;
      for (let j = 0; j < count; j++) {
        const z = 6 - i * 20 - rand() * 20;
        const x =
          center(z) +
          (j % 2 ? 1 : -1) *
            (tree ? 10.4 + rand() * 3 + bay(z) * 14 : 2.7 + rand() * 5.2);
        const h = tree
          ? (7 + rand() * 10) * (z > -36 ? 0.67 : 1)
          : 0.55 + rand() * 0.91;
        const a = rand() * 2;
        if (tree && bayDistance(z) < 13) {
          mesh.count -= 2;
          continue;
        }
        for (let side = 0; side < 2; side++) {
          obj.position.set(x, tree ? -0.7 : 0, z);
          obj.scale.set(h * (0.8 + rand() * 0.4), h, h);
          obj.rotation.set(0, a + side * 1.57, 0);
          obj.updateMatrix();
          mesh.setMatrixAt(next, obj.matrix);
          mesh.setColorAt(
            next++,
            new T.Color(tree ? 0x99b9a7 : 0xffdbbd).multiplyScalar(
              0.65 + rand() * 0.6,
            ),
          );
        }
      }
      mesh.castShadow = true;
      scene.add(mesh);
      layers.push(mesh);
    }
  }
  return (z: number) =>
    layers.forEach(
      (m, i) => (m.visible = Math.abs((i % 13) * 20 + z) < (i < 13 ? 95 : 48)),
    );
}
