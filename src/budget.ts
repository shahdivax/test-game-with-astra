import * as T from "three";
export function resolution(width: number, height: number, detail = false) {
  const cap = detail ? 1600 * 900 : 960 * 540;
  return Math.min(
    detail ? 1 : 0.8,
    Math.sqrt(cap / (Math.max(1, width) * Math.max(1, height))),
  );
}
export function frameDue(now: number, last: number) {
  return !document.hidden && now - last >= 1000 / 30 - 0.5;
}
export function releaseScene(scene: T.Scene) {
  const textures = new Set<T.Texture>();
  scene.traverse((o) => {
    if (o instanceof T.DirectionalLight || o instanceof T.PointLight)
      o.shadow.dispose();
    if (!("geometry" in o) || !("material" in o)) return;
    if (o instanceof T.InstancedMesh) o.dispose();
    if (o.geometry instanceof T.BufferGeometry) o.geometry.dispose();
    for (const m of [o.material].flat()) {
      if (!(m instanceof T.Material)) continue;
      for (const value of Object.values(m))
        if (value instanceof T.Texture) textures.add(value);
      if (m instanceof T.ShaderMaterial)
        for (const uniform of Object.values(m.uniforms))
          if (uniform.value instanceof T.Texture) textures.add(uniform.value);
      m.dispose();
    }
  });
  textures.forEach((t) => t.dispose());
  scene.clear();
}
