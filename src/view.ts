import * as THREE from "three";

/** Owns the player camera pose for Driftfall's greybox. */
export class View {
  first = false;
  shoulder = 1;
  yaw = 0;
  pitch = 0;

  private readonly direction = new THREE.Vector3();
  private readonly right = new THREE.Vector3();
  private readonly desired = new THREE.Vector3();
  private readonly origin = new THREE.Vector3();
  private readonly offset = new THREE.Vector3();
  private readonly raycaster = new THREE.Raycaster();
  private readonly euler = new THREE.Euler(0, 0, 0, "YXZ");
  private readonly lookTarget = new THREE.Vector3();
  private readonly aimDirection = new THREE.Vector3();
  private readonly standingOffset = new THREE.Vector3(0, 1.65, 0);
  private readonly shoulderOffset = new THREE.Vector3(0.55, 0.35, 3.2);
  private readonly aimShoulderOffset = new THREE.Vector3(0.3, 0.15, 1.5);
  private readonly firstOffset = new THREE.Vector3(0, 1.62, 0);
  private readonly aimFirstOffset = new THREE.Vector3(0, 1.62, 0);
  private readonly worldUp = new THREE.Vector3(0, 1, 0);
  private readonly rayDelta = new THREE.Vector3();
  private readonly cameraLocalForward = new THREE.Vector3(0, 0, -1);

  private readonly baseFov: number;
  private readonly aimFov = 48;
  private readonly cameraDistance = 3.2;
  private readonly aimDistance = 1.5;
  private readonly minDistance = 0.18;
  private readonly fovRate = 12;
  private readonly poseRate = 16;

  constructor(private readonly camera: THREE.PerspectiveCamera) {
    this.baseFov = camera.fov;
  }

  /** Apply raw mouse pixel deltas. */
  look(dx: number, dy: number): void {
    this.yaw -= dx * 0.0025;
    this.pitch -= dy * 0.0025;
    const limit = Math.PI * 0.495;
    this.pitch = THREE.MathUtils.clamp(this.pitch, -limit, limit);
  }

  /**
   * Position the camera from the player's feet. Obstacles are raycast as opaque
   * camera blockers. `aim` changes FOV and camera distance identically in both
   * view modes, so switching V mode while aiming retains the same aim state.
   */
  update(
    feet: THREE.Vector3,
    obstacles: THREE.Object3D[],
    aim: boolean,
    dt: number,
  ): void {
    const safeDt = Math.max(0, Number.isFinite(dt) ? dt : 0);
    const poseAlpha = 1 - Math.exp(-this.poseRate * safeDt);
    const fovAlpha = 1 - Math.exp(-this.fovRate * safeDt);

    this.euler.set(this.pitch, this.yaw, 0, "YXZ");
    this.direction
      .copy(this.cameraLocalForward)
      .applyEuler(this.euler)
      .normalize();
    this.right.crossVectors(this.direction, this.worldUp).normalize();

    this.origin.copy(feet).add(this.standingOffset);
    if (this.first) {
      this.offset.copy(aim ? this.aimFirstOffset : this.firstOffset);
      this.desired.copy(feet).add(this.offset);
      this.lookTarget.copy(this.desired).addScaledVector(this.direction, 10);
    } else {
      // Shoulder is a signed horizontal side selector; keep the supplied value
      // continuous so callers can tune shoulder placement if desired.
      const side = Number.isFinite(this.shoulder) ? this.shoulder : 1;
      const distance = aim ? this.aimDistance : this.cameraDistance;
      this.offset
        .copy(this.worldUp)
        .multiplyScalar(aim ? this.aimShoulderOffset.y : this.shoulderOffset.y)
        .addScaledVector(
          this.right,
          side * (aim ? this.aimShoulderOffset.x : this.shoulderOffset.x),
        )
        .addScaledVector(this.direction, -distance);
      this.desired.copy(this.origin).add(this.offset);
      this.lookTarget.copy(this.origin).addScaledVector(this.direction, 10);

      this.rayDelta.subVectors(this.desired, this.origin);
      const rayLength = this.rayDelta.length();
      if (rayLength > 0) {
        this.raycaster.set(
          this.origin,
          this.rayDelta.multiplyScalar(1 / rayLength),
        );
        this.raycaster.near = 0;
        this.raycaster.far = rayLength;
        const hits = this.raycaster.intersectObjects(obstacles, true);
        if (hits.length > 0) {
          const safeDistance = Math.max(
            this.minDistance,
            hits[0].distance - 0.12,
          );
          this.desired
            .copy(this.origin)
            .addScaledVector(this.raycaster.ray.direction, safeDistance);
        }
      }
    }

    this.camera.position.lerp(this.desired, poseAlpha);
    this.aimDirection
      .subVectors(this.lookTarget, this.camera.position)
      .normalize();
    if (this.aimDirection.lengthSq() > 0) {
      this.camera.lookAt(this.lookTarget);
    }

    const targetFov = aim ? this.aimFov : this.baseFov;
    this.camera.fov = THREE.MathUtils.lerp(
      this.camera.fov,
      targetFov,
      fovAlpha,
    );
    this.camera.updateProjectionMatrix();
  }
}
