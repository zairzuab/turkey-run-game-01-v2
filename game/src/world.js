// The world: everything the run owns — the turkey, the farmer, obstacles,
// pickups, particles, distance, score and lives. It steps the whole scene
// forward one fixed tick at a time and reports what happened as events.
import { FIELD, STEP, PX_PER_METER, TOTAL_DISTANCE, BASE_RUN_SPEED, MAX_LIVES, MAX_DASH, CORN_PER_DASH, mulberry32, clamp, rectsOverlap } from './config.js';
import { STAGES, stageAt, stageIndexAt } from './levels.js';
import { createTurkey, updateTurkey, turkeySpeedMultiplier } from './turkey.js';
import { createFarmer, updateFarmer, FARMER_CHASE } from './farmer.js';

export const EVENT_OVER = 1;
export const EVENT_WIN = 2;
export const EVENT_STAGE = 4;

export function createWorld(seed = 20261129) {
  const world = {
    seed,
    random: mulberry32(seed),
    turkey: createTurkey(),
    farmer: createFarmer(),
    obstacles: [],
    pickups: [],
    particles: [],
    knives: [],
    distance: 0,
    score: 0,
    lives: MAX_LIVES,
    corn: 0,
    cornSinceDash: 0,
    stage: STAGES[0],
    stageIndex: 0,
    spawnIn: 420,
    knifeIn: 3.5,
    time: 0,
    shake: 0,
    banner: null,
    bannerTimer: 0,
    over: false,
    won: false,
    stageBonusPaid: [false, false, false],
    best: 0,
  };
  try {
    world.best = Number(window.localStorage.getItem('lastgobble.best') || 0) || 0;
  } catch (err) {
    world.best = 0;
  }
  return world;
}

export function resetWorld(world, seed = 20261129) {
  const fresh = createWorld(seed);
  for (const key of Object.keys(fresh)) world[key] = fresh[key];
}

function spawnObstacle(world) {
  const stage = world.stage;
  const roll = world.random();
  const x = FIELD.width + 60 + world.random() * 120;
  if (stage.haystacks && roll < 0.22) {
    world.obstacles.push({ kind: 'haystack', x, y: FIELD.groundY - 96, w: 104, h: 96, passed: false });
  } else if (roll < 0.5) {
    world.obstacles.push({ kind: 'fence', x, y: FIELD.groundY - 44, w: 74, h: 44, passed: false });
  } else if (roll < 0.72) {
    world.obstacles.push({ kind: 'haybale', x, y: FIELD.groundY - 58, w: 84, h: 58, passed: false });
  } else if (stage.ovens) {
    world.obstacles.push({ kind: 'oven', x, y: FIELD.groundY - 78, w: 96, h: 78, phase: world.random() * 2, timer: 0, jet: false, passed: false });
  } else {
    world.obstacles.push({ kind: 'haybale', x, y: FIELD.groundY - 58, w: 84, h: 58, passed: false });
  }
  // Corn arcs ride over some obstacles and along the ground between them.
  const cornRoll = world.random();
  if (cornRoll < 0.55) {
    const baseY = FIELD.groundY - 120 - world.random() * 90;
    const n = 3 + Math.floor(world.random() * 3);
    for (let i = 0; i < n; i += 1) {
      world.pickups.push({ kind: 'corn', x: x + 30 + i * 44, y: baseY - Math.abs(i - (n - 1) / 2) * -22 - 40, w: 30, h: 30, taken: false });
    }
  }
  if (world.random() < 0.05) {
    world.pickups.push({ kind: 'feather', x: x + 140, y: FIELD.groundY - 190, w: 34, h: 34, taken: false });
  }
}

function spawnKnife(world) {
  const turkey = world.turkey;
  const x = clamp(turkey.x - 60 + world.random() * 420, 80, FIELD.width - 60);
  world.knives.push({ x, y: -90, vy: 0, w: 22, h: 74, stuck: 0, warn: 0.55 });
}

function burst(world, x, y, color, n, speed) {
  for (let i = 0; i < n; i += 1) {
    const angle = world.random() * Math.PI * 2;
    const v = speed * (0.4 + world.random() * 0.8);
    world.particles.push({
      x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v - 60,
      life: 0.5 + world.random() * 0.4, max: 0.9, color, size: 3 + world.random() * 5,
    });
  }
}

function hurtTurkey(world, cause) {
  const turkey = world.turkey;
  if (turkey.invincibleTimer > 0 || turkey.hidden || world.over) return false;
  world.lives -= 1;
  turkey.invincibleTimer = 2.0;
  turkey.stumbleTimer = 0.9;
  world.shake = 0.45;
  world.farmer.x = Math.max(20, turkey.x - 320);
  burst(world, turkey.x + 30, turkey.y + 30, '#ffffff', 14, 260);
  burst(world, turkey.x + 30, turkey.y + 30, '#c96f2e', 10, 180);
  if (world.lives <= 0) {
    world.over = true;
    try {
      if (world.score > world.best) window.localStorage.setItem('lastgobble.best', String(world.score));
    } catch (err) { /* best score is a nice-to-have */ }
  }
  return true;
}

// Step the world one tick. `input` is the Input instance (only used while
// playing). Returns a bitmask of EVENT_* plus a list of sound events.
export function stepWorld(world, dt, input) {
  const events = [];
  if (world.over || world.won) return { mask: world.won ? EVENT_WIN : EVENT_OVER, events };
  world.time += dt;
  const turkey = world.turkey;
  const stage = world.stage;

  // Speed: base run speed grows with the stage, times the turkey's state.
  // Hiding stops the run dead: no progress, no scroll, while the farmer
  // keeps coming — the price of cover.
  const stageSpeed = BASE_RUN_SPEED + world.stageIndex * 22;
  const speed = turkey.hidden ? 0 : stageSpeed * turkeySpeedMultiplier(turkey);
  world.speed = speed;
  const scroll = speed * dt;
  world.distance += (scroll / PX_PER_METER);
  world.score += Math.round(scroll / PX_PER_METER) * 10;

  // Stage changes: crossing into a new stage pays a bonus and a banner.
  const nextIndex = stageIndexAt(world.distance);
  if (nextIndex !== world.stageIndex) {
    world.stageIndex = nextIndex;
    world.stage = STAGES[nextIndex];
    if (!world.stageBonusPaid[nextIndex]) {
      world.stageBonusPaid[nextIndex] = true;
      world.score += 1000;
    }
    world.banner = world.stage.name;
    world.bannerTimer = 2.2;
    events.push({ type: 'stage' });
  }

  // The turkey, then the farmer.
  const tEvents = updateTurkey(turkey, dt, input, world);
  if (tEvents.jumped) events.push({ type: 'jump' });
  if (tEvents.dashed) {
    burst(world, turkey.x, turkey.y + 40, '#ffffff', 12, 220);
    events.push({ type: 'dash' });
  }
  if (tEvents.hid) events.push({ type: 'hide' });
  const fEvents = updateFarmer(world.farmer, dt, world, turkey);
  if (fEvents.spotted) {
    world.banner = 'SPOTTED!';
    world.bannerTimer = 1.1;
    events.push({ type: 'spotted' });
  }
  if (fEvents.grabbed) {
    if (hurtTurkey(world, 'farmer')) events.push({ type: 'hurt', cause: 'farmer' });
  }

  // Spawn ahead, scroll everything left, drop what left the screen.
  world.spawnIn -= scroll;
  if (world.spawnIn <= 0) {
    spawnObstacle(world);
    const gap = stage.spawnGap;
    world.spawnIn = gap[0] + world.random() * (gap[1] - gap[0]);
  }
  if (stage.knivesPerMinute > 0) {
    world.knifeIn -= dt;
    if (world.knifeIn <= 0) {
      spawnKnife(world);
      world.knifeIn = 60 / stage.knivesPerMinute * (0.8 + world.random() * 0.5);
    }
  }
  const move = (list, dx) => {
    for (const item of list) item.x -= dx;
    return list.filter((item) => item.x + item.w > -80);
  };
  world.obstacles = move(world.obstacles, scroll);
  world.pickups = move(world.pickups, scroll);

  // Ovens cycle: idle -> warning glow -> fire jet -> idle.
  for (const ob of world.obstacles) {
    if (ob.kind !== 'oven') continue;
    ob.timer += dt;
    const cycle = ob.timer % 2.8;
    ob.jet = cycle > 1.9 && cycle < 2.7;
    ob.warn = cycle > 1.5 && cycle <= 1.9;
  }

  // Knives fall, stick, then fade.
  for (const knife of world.knives) {
    if (knife.warn > 0) {
      knife.warn -= dt;
      continue;
    }
    knife.vy += 2400 * dt;
    knife.y += knife.vy * dt;
    if (knife.y + knife.h >= FIELD.groundY) {
      knife.y = FIELD.groundY - knife.h;
      if (knife.stuck === 0) knife.stuck = 0.7;
    }
    if (knife.stuck > 0) knife.stuck -= dt;
  }
  world.knives = world.knives.filter((k) => k.stuck > -0.4 && k.x > -80);
  for (const knife of world.knives) knife.x -= scroll * 0.9;

  // Pickups.
  for (const p of world.pickups) {
    if (p.taken) continue;
    if (rectsOverlap(turkey, p)) {
      p.taken = true;
      if (p.kind === 'corn') {
        world.corn += 1;
        world.score += 50;
        world.cornSinceDash += 1;
        if (world.cornSinceDash >= CORN_PER_DASH && turkey.dashCharges < MAX_DASH) {
          turkey.dashCharges += 1;
          world.cornSinceDash = 0;
          events.push({ type: 'dashrefill' });
        }
        events.push({ type: 'corn' });
      } else {
        world.lives = Math.min(MAX_LIVES, world.lives + 1);
        world.score += 500;
        events.push({ type: 'feather' });
      }
      burst(world, p.x + 15, p.y + 15, p.kind === 'corn' ? '#ffd94d' : '#fff3b0', 8, 140);
    }
  }
  world.pickups = world.pickups.filter((p) => !p.taken);

  // Obstacle collisions: jumping clears them; running into one stumbles the
  // turkey and lets the farmer close in.
  const feet = turkey.y + turkey.h;
  for (const ob of world.obstacles) {
    if (ob.kind === 'haystack' && turkey.hidden) continue;
    const overlap = rectsOverlap(
      { x: turkey.x + 8, y: turkey.y + 6, w: turkey.w - 16, h: turkey.h - 6 },
      ob,
    );
    if (!overlap) continue;
    if (ob.kind === 'oven') {
      const inFlame = ob.jet && turkey.x + turkey.w > ob.x + 10 && turkey.x < ob.x + ob.w - 10;
      if (inFlame || feet > ob.y + 12) {
        if (hurtTurkey(world, 'oven')) events.push({ type: 'hurt', cause: 'oven' });
      }
      continue;
    }
    const cleared = turkey.y + turkey.h <= ob.y + 26 || turkey.vy < -80;
    if (cleared) {
      if (!ob.passed) {
        ob.passed = true;
        world.score += 25;
      }
      continue;
    }
    if (turkey.invincibleTimer <= 0) {
      turkey.stumbleTimer = 0.9;
      world.shake = Math.max(world.shake, 0.25);
      turkey.x = Math.max(90, turkey.x - 26);
      if (world.farmer.x > turkey.x - 150 && hurtTurkey(world, 'trip')) {
        events.push({ type: 'hurt', cause: 'trip' });
      }
    }
  }

  // Knife hits (a hidden turkey is covered by its haystack).
  for (const knife of world.knives) {
    if (knife.warn > 0 || knife.stuck < 0 || turkey.hidden) continue;
    if (rectsOverlap(
      { x: turkey.x + 10, y: turkey.y + 8, w: turkey.w - 20, h: turkey.h - 8 },
      { x: knife.x, y: knife.y, w: knife.w, h: knife.h },
    )) {
      if (hurtTurkey(world, 'knife')) events.push({ type: 'hurt', cause: 'knife' });
      knife.stuck = -1;
    }
  }

  // Particles and banners.
  for (const p of world.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 500 * dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  if (turkey.onGround && !turkey.hidden && world.random() < 0.25) {
    world.particles.push({
      x: turkey.x + 8, y: FIELD.groundY - 4, vx: -60 - world.random() * 60, vy: -30 - world.random() * 40,
      life: 0.4, max: 0.4, color: '#d9c49a', size: 3 + world.random() * 3,
    });
  }
  if (world.bannerTimer > 0) world.bannerTimer -= dt;
  if (world.shake > 0) world.shake -= dt;

  // Win: 900 metres, out of the kitchen and into the forest.
  if (world.distance >= TOTAL_DISTANCE) {
    world.won = true;
    world.score += 2000;
    try {
      if (world.score > world.best) window.localStorage.setItem('lastgobble.best', String(world.score));
    } catch (err) { /* best score is a nice-to-have */ }
    events.push({ type: 'win' });
    return { mask: EVENT_WIN, events };
  }
  if (world.over) return { mask: EVENT_OVER, events };
  return { mask: 0, events };
}

export { STEP };
