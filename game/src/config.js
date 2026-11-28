// Shared constants for Last Gobble: a turkey's great escape.
// One screen is 1280x720; the ground line sits at y=620 and the world scrolls
// left while the turkey runs in place. Distances are metres, speeds px/s.
export const FIELD = { width: 1280, height: 720, groundY: 620 };
export const STEP = 1 / 60;
export const PX_PER_METER = 12;
export const TOTAL_DISTANCE = 900;
export const GRAVITY = 2600;
export const JUMP_VELOCITY = -1020;
export const BASE_RUN_SPEED = 300;
export const DASH_SPEED = 720;
export const DASH_TIME = 0.35;
export const MAX_LIVES = 3;
export const MAX_DASH = 3;
export const CORN_PER_DASH = 5;

// Deterministic random: mulberry32, so a seed always gives the same run.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}
