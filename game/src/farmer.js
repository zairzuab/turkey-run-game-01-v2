// The farmer: a three-state hunter. PATROL walks behind the turkey and looks
// for it with a vision cone; CHASE runs it down once spotted; SEARCH checks
// the nearest haystacks when the trail goes cold. He never teleports: every
// state moves him at a real speed, so a narrow escape is always fair.
import { FIELD, clamp } from './config.js';

export const FARMER_PATROL = 'patrol';
export const FARMER_CHASE = 'chase';
export const FARMER_SEARCH = 'search';

export function createFarmer() {
  return {
    x: 20,
    y: FIELD.groundY - 92,
    w: 56,
    h: 92,
    state: FARMER_PATROL,
    stateTimer: 0,
    suspicion: 0,
    searchTarget: null,
    searchPause: 0,
    runCycle: 0,
    spottedFlash: 0,
  };
}

// The farmer moves in world speed, the turkey's scroll speed is the
// turkey's speed: the gap between them changes by the difference. Patrol
// hovers about 320px behind (he hurries when he falls further back); a
// chase closes only ~120px/s, so a feather-dash (720px/s) pulls away.
export function updateFarmer(farmer, dt, world, turkey) {
  const events = { spotted: false, grabbed: false, lost: false };
  const stage = world.stage;
  const turkeySpeed = world.speed ?? 300;
  if (farmer.spottedFlash > 0) farmer.spottedFlash -= dt;

  if (farmer.state === FARMER_PATROL) {
    const gap = turkey.x - (farmer.x + farmer.w);
    const patrolSpeed = gap > 320 ? stage.farmerPatrol + 90 : stage.farmerPatrol;
    farmer.x += (patrolSpeed - turkeySpeed) * dt;
    farmer.runCycle += dt * 6;
    // If the turkey is hiding right beside him, he stops to search the stack.
    if (turkey.hidden && farmer.x >= turkey.x - 100) {
      farmer.state = FARMER_SEARCH;
      farmer.searchTarget = turkey.hideTarget;
      farmer.searchPause = 0;
    } else if (canSee(farmer, turkey, world)) {
      // He must watch the turkey for a beat before he is sure enough to
      // chase, so a quick flash past a fence is safe.
      farmer.suspicion += dt;
      if (farmer.suspicion > 0.7) {
        farmer.state = FARMER_CHASE;
        farmer.stateTimer = stage.chaseTime;
        farmer.spottedFlash = 0.9;
        farmer.suspicion = 0;
        events.spotted = true;
      }
    } else {
      farmer.suspicion = Math.max(0, farmer.suspicion - dt * 2);
    }
  } else if (farmer.state === FARMER_CHASE) {
    farmer.stateTimer -= dt;
    farmer.x += (stage.farmerSpeed - turkeySpeed) * dt;
    farmer.runCycle += dt * 16;
    if (!turkey.hidden && farmer.x + farmer.w >= turkey.x + 6 && Math.abs(turkey.y + turkey.h - (FIELD.groundY)) < 90) {
      events.grabbed = true;
      farmer.state = FARMER_PATROL;
      farmer.x = Math.max(20, turkey.x - 320);
      farmer.stateTimer = 0;
    } else if (farmer.stateTimer <= 0) {
      // Lost the trail: go check the haystacks.
      farmer.state = FARMER_SEARCH;
      farmer.searchTarget = nearestHaystackAhead(world, farmer);
      farmer.searchPause = 0;
      events.lost = true;
    }
  } else {
    // SEARCH: walk to the nearest haystack ahead, poke it, give up.
    const target = farmer.searchTarget;
    if (target && Math.abs(farmer.x + farmer.w / 2 - (target.x + target.w / 2)) > 24) {
      const dir = target.x > farmer.x ? 1 : -1;
      farmer.x += dir * stage.farmerPatrol * dt;
      farmer.runCycle += dt * 8;
    } else if (target) {
      farmer.searchPause += dt;
      if (farmer.searchPause > 1.1) {
        farmer.state = FARMER_PATROL;
        farmer.searchTarget = null;
      }
    } else {
      farmer.state = FARMER_PATROL;
    }
  }

  // The farmer never runs off the left edge or past the turkey's screen band.
  farmer.x = clamp(farmer.x, 10, 900);
  return events;
}

// The farmer sees the turkey when it is ahead of him, within his cone, on
// the ground or in the air — but never while it is hidden in a haystack.
export function canSee(farmer, turkey, world) {
  if (turkey.hidden || turkey.invincibleTimer > 0.25) return false;
  const gap = turkey.x - (farmer.x + farmer.w);
  if (gap < 0 || gap > world.stage.vision) return false;
  return true;
}

export function visionCone(farmer, world) {
  const range = world.stage.vision;
  return { x: farmer.x + farmer.w - 6, y: farmer.y + 18, range };
}

function nearestHaystackAhead(world, farmer) {
  let best = null;
  for (const ob of world.obstacles) {
    if (ob.kind !== 'haystack') continue;
    if (ob.x < farmer.x - 40) continue;
    if (best === null || ob.x < best.x) best = ob;
  }
  return best;
}
