import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/** A stationary sentry that tracks, locks, then fires a dodgeable pulse. */
export class Scout {
  readonly root: THREE.Group;
  hp = 100;
  warning = false;

  private readonly bodyMaterial: THREE.MeshStandardMaterial;
  private readonly eyeMaterial: THREE.MeshStandardMaterial;
  private readonly beam: THREE.Line<
    THREE.BufferGeometry,
    THREE.LineBasicMaterial
  >;
  private readonly raycaster = new THREE.Raycaster();
  private readonly origin = new THREE.Vector3();
  private readonly aim = new THREE.Vector3();
  private readonly lockedAim = new THREE.Vector3();
  private readonly delta = new THREE.Vector3();
  private readonly head: THREE.Mesh[] = [];
  private readonly socket = new THREE.Vector3();
  private clock = 0;
  private charge = 0;
  private cooldown = 0;
  private locked = false;
  private readonly chargeSeconds = 1.25;
  private readonly lockSeconds = 0.28;
  private readonly pulseDamage = 20;
  private readonly maxAggro = 26;

  constructor(scene: THREE.Scene, spawn: THREE.Vector3) {
    this.root = new THREE.Group();
    this.root.position.copy(spawn);

    this.bodyMaterial = new THREE.MeshStandardMaterial({
      color: 0x53616b,
      roughness: 0.58,
      metalness: 0.48,
    });
    this.eyeMaterial = new THREE.MeshStandardMaterial({
      color: 0xffc247,
      emissive: 0xff8a18,
      emissiveIntensity: 1.8,
      roughness: 0.28,
      metalness: 0.15,
    });
    const enamel = new THREE.MeshStandardMaterial({
      color: 0xded5bb,
      roughness: 0.52,
      metalness: 0.3,
    });
    const carbon = new THREE.MeshStandardMaterial({
      color: 0x192533,
      roughness: 0.47,
      metalness: 0.45,
    });
    const copper = new THREE.MeshStandardMaterial({
      color: 0xcc6636,
      roughness: 0.39,
      metalness: 0.38,
    });
    const hull = this.bodyMaterial,
      lamp = this.eyeMaterial;
    const byMaterial = new Map<THREE.Material, THREE.BufferGeometry[]>();
    function detail(
      m: THREE.Material,
      g: THREE.BufferGeometry,
      x: number,
      y: number,
      z: number,
      rx = 0,
      rz = 0,
    ) {
      const part = g.index ? g.toNonIndexed() : g;
      part.rotateX(rx).rotateZ(rz).translate(x, y, z);
      if (!byMaterial.has(m)) byMaterial.set(m, []);
      byMaterial.get(m)!.push(part);
    }
    function panel(
      m: THREE.Material,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      rz = 0,
    ) {
      detail(m, new RoundedBoxGeometry(w, h, d, 1, 0.048), x, y, z, 0, rz);
    }
    const finish = (tracks: boolean) => {
      for (const [m, parts] of byMaterial) {
        const mesh = new THREE.Mesh(mergeGeometries(parts), m);
        // The range raycasts direct children of the scout.
        if (tracks) {
          mesh.position.y = 1.45;
          this.head.push(mesh);
        }
        mesh.castShadow = mesh.receiveShadow = m !== lamp;
        this.root.add(mesh);
        parts.forEach((p) => p.dispose());
      }
      byMaterial.clear();
    };
    for (const s of [-1, 1]) {
      for (const f of [-1, 1]) {
        panel(carbon, s * 0.47, 0.085, f * 0.315, 0.26, 0.16, 0.36);
        panel(hull, s * 0.385, 0.39, f * 0.304, 0.153, 0.69, 0.157, s * 0.34);
        panel(enamel, s * 0.471, 0.32, f * 0.307, 0.105, 0.39, 0.18, s * 0.34);
        detail(
          copper,
          new THREE.CylinderGeometry(0.118, 0.118, 0.17, 12),
          s * 0.278,
          0.686,
          f * 0.31,
          Math.PI / 2,
        );
      }
    }
    panel(hull, 0, 0.71, 0, 0.65, 0.24, 0.55);
    for (let j = 0; j < 5; j++)
      detail(
        j === 3 ? copper : carbon,
        new THREE.CylinderGeometry(0.245, 0.263, 0.088, 16),
        0,
        0.848 + j * 0.081,
        0,
      );
    finish(false);
    panel(hull, 0, 0, 0, 0.85, 0.697, 0.71);
    panel(carbon, 0, 0.058, 0.245, 0.86, 0.405, 0.35);
    panel(enamel, 0, 0.327, -0.02, 0.735, 0.155, 0.825);
    for (const s of [-1, 1]) {
      panel(copper, s * 0.43, 0.04, -0.04, 0.17, 0.54, 0.49, s * 0.14);
      panel(enamel, s * 0.552, 0.124, -0.077, 0.18, 0.57, 0.65, s * 0.24);
      panel(carbon, s * 0.489, -0.203, -0.02, 0.116, 0.245, 0.46, s * 0.24);
      for (let i = 0; i < 3; i++)
        panel(
          lamp,
          s * 0.534,
          0.17 - i * 0.08,
          0.254,
          0.085,
          0.024,
          0.023,
          s * 0.24,
        );
      detail(
        carbon,
        new THREE.CylinderGeometry(0.012, 0.027, 0.46, 8),
        s * 0.357,
        0.474,
        -0.28,
        0,
        -s * 0.34,
      );
      detail(
        copper,
        new THREE.SphereGeometry(0.03, 8, 6),
        s * 0.435,
        0.688,
        -0.28,
      );
    }
    for (let j = 0; j < 4; j++)
      detail(
        [hull, copper, carbon, lamp][j],
        new THREE.CylinderGeometry(
          0.263 - 0.042 * j,
          0.283 - 0.042 * j,
          0.079,
          24,
        ),
        0,
        0,
        0.426 + 0.046 * j,
        Math.PI / 2,
      );
    detail(carbon, new THREE.SphereGeometry(0.088, 16, 8), 0, 0, 0.586);
    detail(lamp, new THREE.SphereGeometry(0.044, 12, 8), 0, 0, 0.647);
    finish(true);
    const points = [new THREE.Vector3(), new THREE.Vector3()];
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    this.beam = new THREE.Line(
      geometry,
      new THREE.LineBasicMaterial({
        color: 0xffc247,
        transparent: true,
        opacity: 0.8,
      }),
    );
    this.beam.visible = false;
    this.root.add(this.beam);
    scene.add(this.root);
  }

  reset(spawn: THREE.Vector3): void {
    this.root.position.copy(spawn);
    this.hp = 100;
    this.warning = false;
    this.charge = 0;
    this.cooldown = 0;
    this.locked = false;
    this.beam.visible = false;
    this.bodyMaterial.color.setHex(0x53616b);
  }

  hit(damage: number): void {
    if (!Number.isFinite(damage) || damage <= 0 || this.hp <= 0) return;
    this.hp = Math.max(0, this.hp - damage);
    this.bodyMaterial.color.setHex(this.hp === 0 ? 0x292d30 : 0x8a4540);
    if (this.hp === 0) {
      this.warning = false;
      this.beam.visible = false;
    }
  }

  /** Updates the sentry and returns pulse damage dealt to the player this frame. */
  update(
    playerFeet: THREE.Vector3,
    obstacles: THREE.Object3D[],
    dt: number,
  ): number {
    if (this.hp <= 0) return 0;
    const step = Number.isFinite(dt) ? Math.max(0, Math.min(dt, 0.1)) : 0;
    this.cooldown = Math.max(0, this.cooldown - step);
    this.root.updateWorldMatrix(true, false);
    this.origin
      .setFromMatrixPosition(this.root.matrixWorld)
      .add(new THREE.Vector3(0, 1.45, 0));
    this.aim.copy(playerFeet).add(new THREE.Vector3(0, 1.0, 0));
    this.delta.subVectors(this.aim, this.origin);
    const distance = this.delta.length();
    const inRange = distance <= this.maxAggro && distance > 0.001;
    let covered = false;
    if (inRange) {
      this.raycaster.set(this.origin, this.delta.clone().normalize());
      this.raycaster.far = Math.max(0, distance - 0.12);
      covered = this.raycaster.intersectObjects(obstacles, true).length > 0;
    }

    this.clock += step;
    const tracking = inRange && !covered;
    const facing = this.locked ? this.lockedAim : this.aim;
    const yaw = tracking
      ? Math.atan2(facing.x - this.origin.x, facing.z - this.origin.z)
      : Math.sin(this.clock * 1.7) * 0.76;
    const pitch = tracking
      ? Math.atan2(
          this.origin.y - facing.y,
          Math.hypot(facing.x - this.origin.x, facing.z - this.origin.z),
        )
      : 0.08 * Math.cos(this.clock * 2);
    const recoil = Math.max(0, this.cooldown - 0.76) * 0.48;
    for (const head of this.head) {
      head.rotation.set(pitch - recoil, yaw, 0, "YXZ");
      head.position.y = 1.45 + 0.016 * Math.sin(this.clock * 3) - recoil;
    }
    this.eyeMaterial.emissive.setHex(
      tracking && this.locked ? 0xff1709 : 0xff8a18,
    );
    if (!tracking || this.cooldown > 0)
      this.eyeMaterial.emissiveIntensity =
        0.66 + 0.26 * Math.cos(this.clock * 4);

    // Losing line of sight or range cancels the charge, so cover is dependable.
    if (!inRange || covered) {
      this.charge = 0;
      this.locked = false;
      this.warning = false;
      this.beam.visible = false;
      return 0;
    }

    if (this.cooldown > 0) {
      this.warning = false;
      this.beam.visible = false;
      return 0;
    }

    this.charge += step;
    this.warning = true;
    if (this.charge >= this.chargeSeconds - this.lockSeconds && !this.locked) {
      this.locked = true;
      this.lockedAim.copy(this.aim);
    }
    const target = this.locked ? this.lockedAim : this.aim;
    const localAim = this.root.worldToLocal(target.clone());
    const positions = this.beam.geometry.attributes
      .position as THREE.BufferAttribute;
    this.socket
      .set(0, 0, 0.68)
      .applyQuaternion(this.head[0].quaternion)
      .add(this.head[0].position);
    positions.setXYZ(0, this.socket.x, this.socket.y, this.socket.z);
    positions.setXYZ(1, localAim.x, localAim.y, localAim.z);
    positions.needsUpdate = true;
    this.beam.geometry.computeBoundingSphere();
    this.beam.material.color.setHex(this.locked ? 0xff3e32 : 0xffc247);
    this.beam.material.opacity = this.locked
      ? 1
      : 0.62 + 0.28 * Math.sin(this.charge * 12);
    this.eyeMaterial.emissiveIntensity = this.locked
      ? 3.2
      : 1.5 + 0.8 * Math.sin(this.charge * 10);
    this.beam.visible = true;

    if (this.charge < this.chargeSeconds) return 0;

    // Fire at the locked point; lateral movement during the final tell dodges it.
    const playerAtFire = playerFeet.clone().add(new THREE.Vector3(0, 1.0, 0));
    const hit = playerAtFire.distanceTo(this.lockedAim) <= 0.9;
    this.cooldown = 1.0;
    this.charge = 0;
    this.locked = false;
    this.warning = false;
    this.beam.visible = false;
    return hit ? this.pulseDamage : 0;
  }
}
