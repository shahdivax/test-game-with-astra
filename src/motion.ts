import * as THREE from "three";
import RAPIER from "@dimforge/rapier3d-compat";

const FIXED_DT = 1 / 60;
const CAPSULE_HALF_HEIGHT = 0.55;
const CAPSULE_RADIUS = 0.35;
const WALK_SPEED = 5;
const SPRINT_SPEED = 8;
const GROUND_ACCELERATION = 42;
const AIR_ACCELERATION = 12;
const GRAVITY = 24;
const JUMP_SPEED = 8.5;
const COYOTE_TIME = 0.12;
const DODGE_SPEED = 13;
const DODGE_DURATION = 0.28;
const MAX_FRAME_DT = 0.25;

/** Kinematic third-person motion with Rapier collision and fixed-rate simulation. */
export class Motion {
  readonly feet = new THREE.Vector3();
  grounded = false;

  private readonly body: RAPIER.RigidBody;
  private readonly collider: RAPIER.Collider;
  private readonly controller: RAPIER.KinematicCharacterController;
  private readonly horizontalVelocity = new THREE.Vector3();
  private verticalVelocity = 0;
  private accumulator = 0;
  private coyoteTimer = 0;
  private dodgeTimer = 0;
  private dodgeDirection = new THREE.Vector3();
  private jumpQueued = false;
  private dodgeQueued = false;

  constructor(
    private readonly world: RAPIER.World,
    spawn: THREE.Vector3,
  ) {
    const bodyDesc =
      RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(
        spawn.x,
        spawn.y + CAPSULE_HALF_HEIGHT + CAPSULE_RADIUS,
        spawn.z,
      );
    this.body = world.createRigidBody(bodyDesc);
    this.collider = world.createCollider(
      RAPIER.ColliderDesc.capsule(CAPSULE_HALF_HEIGHT, CAPSULE_RADIUS),
      this.body,
    );
    this.controller = world.createCharacterController(0.03);
    this.controller.setUp({ x: 0, y: 1, z: 0 });
    this.controller.setMaxSlopeClimbAngle(Math.PI / 4);
    this.controller.setMinSlopeSlideAngle(Math.PI / 3);
    this.controller.enableAutostep(0.48, 0.2, true);
    this.controller.enableSnapToGround(0.2);
    this.feet.copy(spawn);
  }

  reset(spawn: THREE.Vector3): void {
    this.feet.copy(spawn);
    this.body.setTranslation(
      {
        x: spawn.x,
        y: spawn.y + CAPSULE_HALF_HEIGHT + CAPSULE_RADIUS,
        z: spawn.z,
      },
      true,
    );
    this.body.setNextKinematicTranslation({
      x: spawn.x,
      y: spawn.y + CAPSULE_HALF_HEIGHT + CAPSULE_RADIUS,
      z: spawn.z,
    });
    this.horizontalVelocity.set(0, 0, 0);
    this.verticalVelocity = 0;
    this.accumulator = 0;
    this.coyoteTimer = 0;
    this.dodgeTimer = 0;
    this.dodgeDirection.set(0, 0, 0);
    this.jumpQueued = false;
    this.dodgeQueued = false;
    this.grounded = false;
  }

  step(
    dir: THREE.Vector3,
    sprint: boolean,
    jump: boolean,
    dodge: boolean,
    dt: number,
  ): void {
    const frameDt = Math.min(Math.max(dt, 0), MAX_FRAME_DT);
    this.accumulator += frameDt;
    this.jumpQueued ||= jump;
    this.dodgeQueued ||= dodge;

    const input = dir.clone();
    input.y = 0;
    if (input.lengthSq() > 1) input.normalize();
    const targetSpeed = sprint ? SPRINT_SPEED : WALK_SPEED;

    while (this.accumulator >= FIXED_DT) {
      this.simulateStep(input, targetSpeed, this.dodgeQueued);
      this.dodgeQueued = false;
      this.accumulator -= FIXED_DT;
    }
  }

  traverse(target: THREE.Vector3) {
    this.move(target.clone().sub(this.feet));
    this.verticalVelocity = 0;
    this.horizontalVelocity.set(0, 0, 0);
  }

  private simulateStep(
    input: THREE.Vector3,
    targetSpeed: number,
    dodge: boolean,
  ): void {
    const wasGrounded = this.grounded;
    this.coyoteTimer = wasGrounded
      ? COYOTE_TIME
      : Math.max(0, this.coyoteTimer - FIXED_DT);

    if (dodge && this.dodgeTimer <= 0) {
      this.dodgeDirection.copy(input);
      if (this.dodgeDirection.lengthSq() === 0) {
        this.dodgeDirection.copy(this.horizontalVelocity);
        this.dodgeDirection.y = 0;
      }
      if (this.dodgeDirection.lengthSq() === 0)
        this.dodgeDirection.set(0, 0, -1);
      this.dodgeDirection.normalize();
      this.dodgeTimer = DODGE_DURATION;
    }

    if (this.jumpQueued && this.coyoteTimer > 0) {
      this.verticalVelocity = JUMP_SPEED;
      this.coyoteTimer = 0;
      this.grounded = false;
    }
    this.jumpQueued = false;

    if (this.dodgeTimer > 0) {
      this.horizontalVelocity
        .copy(this.dodgeDirection)
        .multiplyScalar(DODGE_SPEED);
      this.dodgeTimer = Math.max(0, this.dodgeTimer - FIXED_DT);
    } else {
      const acceleration = this.grounded
        ? GROUND_ACCELERATION
        : AIR_ACCELERATION;
      const desired = input.clone().multiplyScalar(targetSpeed);
      this.horizontalVelocity.x = approach(
        this.horizontalVelocity.x,
        desired.x,
        acceleration * FIXED_DT,
      );
      this.horizontalVelocity.z = approach(
        this.horizontalVelocity.z,
        desired.z,
        acceleration * FIXED_DT,
      );
    }

    if (!this.grounded || this.verticalVelocity > 0) {
      this.verticalVelocity -= GRAVITY * FIXED_DT;
    } else {
      this.verticalVelocity = -1.5;
    }

    const desiredDelta = {
      x: this.horizontalVelocity.x * FIXED_DT,
      y: this.verticalVelocity * FIXED_DT,
      z: this.horizontalVelocity.z * FIXED_DT,
    };
    this.move(desiredDelta);
  }

  private move(desiredDelta: { x: number; y: number; z: number }) {
    this.controller.computeColliderMovement(this.collider, desiredDelta);
    const movement = this.controller.computedMovement();
    const current = this.body.translation();
    const next = {
      x: current.x + movement.x,
      y: current.y + movement.y,
      z: current.z + movement.z,
    };
    this.body.setNextKinematicTranslation(next);
    this.world.step();

    this.grounded = this.controller.computedGrounded();
    if (this.grounded && this.verticalVelocity < 0) this.verticalVelocity = 0;
    const translated = this.body.translation();
    this.feet.set(
      translated.x,
      translated.y - CAPSULE_HALF_HEIGHT - CAPSULE_RADIUS,
      translated.z,
    );
  }
}

function approach(current: number, target: number, maxDelta: number): number {
  if (current < target) return Math.min(current + maxDelta, target);
  return Math.max(current - maxDelta, target);
}
