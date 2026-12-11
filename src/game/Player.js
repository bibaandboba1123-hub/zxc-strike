// Состояние и движение игрока от первого лица.
const WALK_SPEED = 3.4;
const RUN_SPEED = 6.4;
const ACCEL_GROUND = 60;
const ACCEL_AIR = 12;
const JUMP_SPEED = 7.6;
const MAX_PITCH = Math.PI / 2 - 0.02;

export class Player {
  constructor() {
    this.pos = { x: 0, y: 0, z: 0 };
    this.vel = { x: 0, y: 0, z: 0 };
    this.radius = 0.4;
    this.height = 1.8;
    this.eye = 1.62;
    this.onGround = true;
    this.yaw = 0;
    this.pitch = 0;
    this.health = 100;
    this.armor = 0;
  }

  spawn(s) {
    this.pos.x = s.x; this.pos.y = s.y || 0; this.pos.z = s.z;
    this.vel.x = this.vel.y = this.vel.z = 0;
    this.yaw = s.yaw || 0;
    this.pitch = 0;
    this.health = 100;
  }

  update(dt, input, physics, look) {
    this.yaw -= look.x;
    this.pitch -= look.y;
    this.pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, this.pitch));

    const speed = input.walk ? WALK_SPEED : RUN_SPEED;
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
    // forward = (-sin, -cos), right = (cos, -sin)
    let wx = -sin * input.moveY + cos * input.moveX;
    let wz = -cos * input.moveY - sin * input.moveX;
    const len = Math.hypot(wx, wz);
    if (len > 1) { wx /= len; wz /= len; }
    const tx = wx * speed, tz = wz * speed;

    const a = (this.onGround ? ACCEL_GROUND : ACCEL_AIR) * dt;
    this.vel.x = approach(this.vel.x, tx, a);
    this.vel.z = approach(this.vel.z, tz, a);

    if (input.jump && this.onGround) {
      this.vel.y = JUMP_SPEED;
      this.onGround = false;
    }
    this.vel.y -= physics.gravity * dt;

    physics.step(this, dt);
  }
}

function approach(cur, target, delta) {
  if (cur < target) return Math.min(cur + delta, target);
  if (cur > target) return Math.max(cur - delta, target);
  return cur;
}
