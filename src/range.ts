import * as THREE from "three";
import * as RAPIER from "@dimforge/rapier3d-compat";

/** Build the static greybox range. The returned meshes are the visible objects
 * with matching Rapier colliders, suitable for camera raycasts. */
export function range(
  scene: THREE.Scene,
  world: RAPIER.World,
): THREE.Object3D[] {
  const colliders: THREE.Object3D[] = [];
  const palette = {
    floor: new THREE.MeshStandardMaterial({ color: 0xd6d3cb, roughness: 0.94 }),
    wall: new THREE.MeshStandardMaterial({ color: 0xb9b8b2, roughness: 0.9 }),
    trim: new THREE.MeshStandardMaterial({ color: 0x969995, roughness: 0.86 }),
    orange: new THREE.MeshStandardMaterial({
      color: 0xe18148,
      roughness: 0.72,
    }),
    teal: new THREE.MeshStandardMaterial({ color: 0x4c9290, roughness: 0.76 }),
    grid: new THREE.MeshBasicMaterial({
      color: 0xaaa9a1,
      transparent: true,
      opacity: 0.48,
    }),
  };

  const addBox = (
    name: string,
    position: THREE.Vector3,
    size: THREE.Vector3,
    material: THREE.Material,
    rotation = new THREE.Euler(),
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(size.x, size.y, size.z),
      material,
    );
    mesh.name = name;
    mesh.position.copy(position);
    mesh.rotation.copy(rotation);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);

    const body = world.createRigidBody(
      RAPIER.RigidBodyDesc.fixed()
        .setTranslation(position.x, position.y, position.z)
        .setRotation(new THREE.Quaternion().setFromEuler(rotation)),
    );
    world.createCollider(
      RAPIER.ColliderDesc.cuboid(size.x / 2, size.y / 2, size.z / 2),
      body,
    );
    colliders.push(mesh);
    return mesh;
  };

  // A single walkable slab establishes the requested y=0 ground plane.
  addBox(
    "courtyard-floor",
    new THREE.Vector3(0, -0.15, 0),
    new THREE.Vector3(36, 0.3, 44),
    palette.floor,
  );

  // Fine, unobtrusive paving grid; deliberately visual-only so raycasts hit the slab.
  const grid = new THREE.Group();
  grid.name = "courtyard-grid";
  for (let x = -17; x <= 17; x += 2) {
    const line = new THREE.Mesh(
      new THREE.BoxGeometry(0.018, 0.006, 44),
      palette.grid,
    );
    line.position.set(x, 0.004, 0);
    grid.add(line);
  }
  for (let z = -21; z <= 21; z += 2) {
    const line = new THREE.Mesh(
      new THREE.BoxGeometry(36, 0.006, 0.018),
      palette.grid,
    );
    line.position.set(0, 0.004, z);
    grid.add(line);
  }
  scene.add(grid);

  // Low perimeter curbs keep the space legible without closing its sightlines.
  addBox(
    "north-curb",
    new THREE.Vector3(0, 0.45, -21.6),
    new THREE.Vector3(36, 0.9, 0.8),
    palette.trim,
  );
  addBox(
    "south-curb",
    new THREE.Vector3(0, 0.45, 21.6),
    new THREE.Vector3(36, 0.9, 0.8),
    palette.trim,
  );
  addBox(
    "west-curb",
    new THREE.Vector3(-17.6, 0.45, 0),
    new THREE.Vector3(0.8, 0.9, 42.4),
    palette.trim,
  );
  addBox(
    "east-curb",
    new THREE.Vector3(17.6, 0.45, 0),
    new THREE.Vector3(0.8, 0.9, 42.4),
    palette.trim,
  );

  // Stepped low platform on the west side, outside the player-to-scout center lane.
  addBox(
    "west-step-1",
    new THREE.Vector3(-11.5, 0.22, 0),
    new THREE.Vector3(5, 0.44, 8),
    palette.wall,
  );
  addBox(
    "west-step-2",
    new THREE.Vector3(-11.5, 0.66, -1.2),
    new THREE.Vector3(4, 0.44, 4.8),
    palette.trim,
  );
  addBox(
    "west-step-3",
    new THREE.Vector3(-11.5, 1.1, -2.4),
    new THREE.Vector3(3, 0.44, 2.4),
    palette.wall,
  );

  // A modest ramp rises toward a side landing; its collider uses the same tilt as its mesh.
  const rampAngle = Math.atan2(1.4, 6.2);
  addBox(
    "east-ramp",
    new THREE.Vector3(11.3, 0.68, 1.4),
    new THREE.Vector3(4, 0.32, 6.4),
    palette.wall,
    new THREE.Euler(-rampAngle, 0, 0),
  );
  addBox(
    "east-ramp-landing",
    new THREE.Vector3(11.3, 1.54, 5.5),
    new THREE.Vector3(4, 0.36, 2.2),
    palette.trim,
  );

  // Tight doorway in a short side partition: 1.05 m clear width, centered at x=-10.
  // The central approach from (0,10) to the scout at (0,-8) remains unobstructed.
  addBox(
    "doorway-left-jamb",
    new THREE.Vector3(-11.225, 1.5, -8),
    new THREE.Vector3(1.4, 3, 0.8),
    palette.wall,
  );
  addBox(
    "doorway-right-jamb",
    new THREE.Vector3(-8.775, 1.5, -8),
    new THREE.Vector3(1.4, 3, 0.8),
    palette.wall,
  );
  addBox(
    "doorway-lintel",
    new THREE.Vector3(-10, 2.7, -8),
    new THREE.Vector3(3.85, 0.6, 0.8),
    palette.trim,
  );
  addBox(
    "doorway-back-wall",
    new THREE.Vector3(-10, 1.5, -11.6),
    new THREE.Vector3(9, 3, 0.8),
    palette.wall,
  );

  // Waist-high cover and a matching orange marker, set to the east of the sightline.
  addBox(
    "east-cover",
    new THREE.Vector3(6.4, 0.82, -5.1),
    new THREE.Vector3(3.2, 1.64, 1.1),
    palette.trim,
  );
  addBox(
    "cover-orange-band",
    new THREE.Vector3(6.4, 1.39, -4.53),
    new THREE.Vector3(3.2, 0.18, 0.06),
    palette.orange,
  );
  addBox(
    "west-teal-marker",
    new THREE.Vector3(-14.8, 0.85, 7.5),
    new THREE.Vector3(1.1, 1.7, 0.35),
    palette.teal,
  );

  // Two low, offset blocks add a simple traversal test while leaving the center corridor open.
  addBox(
    "north-offset-block",
    new THREE.Vector3(-5.7, 0.6, -15.1),
    new THREE.Vector3(3, 1.2, 2),
    palette.wall,
  );
  addBox(
    "south-offset-block",
    new THREE.Vector3(7.2, 0.5, 14),
    new THREE.Vector3(3.4, 1, 2.2),
    palette.trim,
  );

  return colliders;
}
