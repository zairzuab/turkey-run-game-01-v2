// The turkey: run, jump, feather-dash and hide. Physics live here; the world
// owns the turkey and asks it to step each frame.
import { FIELD, GRAVITY, JUMP_VELOCITY, DASH_SPEED, DASH_TIME, MAX_DASH, clamp } from './config.js';

export function createTurkey() {
  return {
    x: 280,
    y: FIELD.groundY - 64,
    w: 58,
    h: 64,
    vy: 0,
    onGround: true,
    dashTimer: 0,
    dashCharges: MAX_DASH,
    dashCooldown: 0,
    hidden: false,
    hideTarget: null,
    invincibleTimer: 0,
    stumbleTimer: 0,
    runCycle: 0,
    facing: 1,
  };
}

// Returns events the world should react to: { jumped, dashed, hid, unhid }.
export function updateTurkey(turkey, dt, input, world) {
  const events = { jumped: false, dashed: false, hid: false, unhid: false };
  if (turkey.invincibleTimer > 0) turkey.invincibleTimer -= dt;
  if (turkey.stumbleTimer > 0) turkey.stumbleTimer -= dt;
  if (turkey.dashCooldown > 0) turkey.dashCooldown -= dt;

  // Hiding: hold DOWN beside a haystack to duck inside it.
  const stack = nearestHaystack(world, turkey);
  const wantHide = input.down('ArrowDown', 'KeyS') && stack !== null;
  if (wantHide && !turkey.hidden && turkey.onGround) {
    turkey.hidden = true;
    turkey.hideTarget = stack;
    events.hid = true;
  } else if (!wantHide && turkey.hidden) {
    turkey.hidden = false;
    turkey.hideTarget = null;
    events.unhid = true;
  }
  if (turkey.hidden) {
    // Tucked in the hay: the turkey stays put while the world scrolls past.
    // If the haystack itself has scrolled away, the cover is gone.
    if (!world.obstacles.includes(turkey.hideTarget)) {
      turkey.hidden = false;
      turkey.hideTarget = null;
      events.unhid = true;
      return events;
    }
    turkey.x = turkey.hideTarget.x + turkey.hideTarget.w / 2 - turkey.w / 2;
    turkey.y = FIELD.groundY - turkey.h;
    turkey.vy = 0;
    return events;
  }

  // Jump: Space / Up / W, only from the ground.
  if (input.wasPressed('Space', 'ArrowUp', 'KeyW') && turkey.onGround) {
    turkey.vy = JUMP_VELOCITY;
    turkey.onGround = false;
    events.jumped = true;
  }

  // Feather-dash: Shift / X spends a charge for a burst of speed and a
  // moment of invincibility; corn refills charges (see world.js).
  if (input.wasPressed('ShiftLeft', 'ShiftRight', 'KeyX') && turkey.dashCharges > 0 && turkey.dashCooldown <= 0) {
    turkey.dashCharges -= 1;
    turkey.dashTimer = DASH_TIME;
    turkey.dashCooldown = 0.45;
    turkey.invincibleTimer = Math.max(turkey.invincibleTimer, DASH_TIME + 0.05);
    events.dashed = true;
  }
  if (turkey.dashTimer > 0) turkey.dashTimer -= dt;

  // Nudge: Left/Right trims the turkey's screen position so the player can
  // line up jumps and corn.
  if (input.down('ArrowLeft', 'KeyA')) turkey.x -= 260 * dt;
  if (input.down('ArrowRight', 'KeyD')) turkey.x += 260 * dt;
  turkey.x = clamp(turkey.x, 90, 760);

  // Gravity.
  turkey.vy += GRAVITY * dt;
  turkey.y += turkey.vy * dt;
  if (turkey.y >= FIELD.groundY - turkey.h) {
    turkey.y = FIELD.groundY - turkey.h;
    turkey.vy = 0;
    turkey.onGround = true;
  } else {
    turkey.onGround = false;
  }
  turkey.runCycle += dt * (turkey.dashTimer > 0 ? 26 : 14);
  return events;
}

function nearestHaystack(world, turkey) {
  for (const ob of world.obstacles) {
    if (ob.kind !== 'haystack') continue;
    if (Math.abs(ob.x + ob.w / 2 - (turkey.x + turkey.w / 2)) < 70) return ob;
  }
  return null;
}

export function turkeySpeedMultiplier(turkey) {
  if (turkey.dashTimer > 0) return DASH_SPEED / 300;
  if (turkey.stumbleTimer > 0) return 0.45;
  return 1;
}
