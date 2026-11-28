// Screenshot scenes behind ?shot=title|play|hide|escaped. Each one builds a
// fresh world and places its actors directly, so the frame is what a real
// game looks like at that moment and the same scene always gives the same
// frame. Nothing here plays the game: it stages it.
import { FIELD } from './config.js';
import { createWorld } from './world.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER, SCREEN_WIN } from './render.js';
import { FARMER_CHASE, FARMER_SEARCH } from './farmer.js';

function baseWorld(seed, distance) {
  const world = createWorld(seed);
  world.distance = distance;
  world.score = 1240 + Math.floor(distance * 3);
  world.corn = 9;
  return world;
}

function stageTitle() {
  const world = baseWorld(11, 0);
  world.turkey.x = 980;
  world.turkey.runCycle = 0.4;
  world.farmer.x = 180;
  world.obstacles = [
    { kind: 'haystack', x: 1120, y: FIELD.groundY - 96, w: 104, h: 96, passed: false },
    { kind: 'fence', x: 340, y: FIELD.groundY - 44, w: 74, h: 44, passed: false },
  ];
  world.pickups = [
    { kind: 'corn', x: 880, y: FIELD.groundY - 130, w: 30, h: 30, taken: false },
    { kind: 'corn', x: 924, y: FIELD.groundY - 150, w: 30, h: 30, taken: false },
  ];
  return { world, screen: SCREEN_TITLE };
}

function stagePlay() {
  // Barn stage, mid-run: the turkey dashes over a hay bale while the farmer
  // chases behind, a knife falls ahead and corn arcs overhead.
  const world = baseWorld(29, 470);
  world.stageIndex = 1;
  world.stage = { ...world.stage };
  const barn = { id: 'barn', name: 'Barn — dusk', from: 300, to: 650,
    sky: ['#e8935a', '#c96f4a', '#8a4a3a'], sun: '#ff9a4d', ground: '#6b4a2f',
    groundTop: '#8a613c', grass: '#5d7a35', farmerSpeed: 450, farmerPatrol: 300, vision: 360,
    chaseTime: 3.6, spawnGap: [460, 820], knivesPerMinute: 7, ovens: false,
    haystacks: true, hint: '' };
  world.stage = barn;
  world.turkey.x = 420;
  world.turkey.y = FIELD.groundY - 64 - 96;
  world.turkey.vy = -320;
  world.turkey.onGround = false;
  world.turkey.dashTimer = 0.2;
  world.turkey.dashCharges = 2;
  world.farmer.x = 130;
  world.farmer.state = FARMER_CHASE;
  world.farmer.spottedFlash = 0.7;
  world.banner = 'SPOTTED!';
  world.bannerTimer = 0.8;
  world.obstacles = [
    { kind: 'haybale', x: 380, y: FIELD.groundY - 58, w: 84, h: 58, passed: false },
    { kind: 'haystack', x: 760, y: FIELD.groundY - 96, w: 104, h: 96, passed: false },
    { kind: 'fence', x: 1020, y: FIELD.groundY - 44, w: 74, h: 44, passed: false },
  ];
  world.knives = [{ x: 950, y: 260, vy: 500, w: 22, h: 74, stuck: 0, warn: 0 }];
  world.pickups = [
    { kind: 'corn', x: 520, y: FIELD.groundY - 190, w: 30, h: 30, taken: false },
    { kind: 'corn', x: 564, y: FIELD.groundY - 210, w: 30, h: 30, taken: false },
    { kind: 'corn', x: 608, y: FIELD.groundY - 190, w: 30, h: 30, taken: false },
    { kind: 'feather', x: 1120, y: FIELD.groundY - 200, w: 34, h: 34, taken: false },
  ];
  return { world, screen: SCREEN_PLAY };
}

function stageHide() {
  // Barn stage: the turkey is tucked in a haystack, only tail feathers out,
  // while the farmer searches the stack with his lantern.
  const world = baseWorld(47, 520);
  world.stageIndex = 1;
  world.stage = { id: 'barn', name: 'Barn — dusk', from: 300, to: 650,
    sky: ['#e8935a', '#c96f4a', '#8a4a3a'], sun: '#ff9a4d', ground: '#6b4a2f',
    groundTop: '#8a613c', grass: '#5d7a35', farmerSpeed: 450, farmerPatrol: 300, vision: 360,
    chaseTime: 3.6, spawnGap: [460, 820], knivesPerMinute: 7, ovens: false,
    haystacks: true, hint: '' };
  const stack = { kind: 'haystack', x: 560, y: FIELD.groundY - 96, w: 104, h: 96, passed: false };
  world.obstacles = [
    stack,
    { kind: 'haybale', x: 900, y: FIELD.groundY - 58, w: 84, h: 58, passed: false },
  ];
  world.turkey.hidden = true;
  world.turkey.hideTarget = stack;
  world.turkey.x = stack.x + stack.w / 2 - world.turkey.w / 2;
  world.turkey.dashCharges = 1;
  world.farmer.x = 430;
  world.farmer.state = FARMER_SEARCH;
  world.farmer.searchTarget = stack;
  world.farmer.searchPause = 0.5;
  world.pickups = [
    { kind: 'corn', x: 980, y: FIELD.groundY - 130, w: 30, h: 30, taken: false },
  ];
  return { world, screen: SCREEN_PLAY };
}

function stageEscaped() {
  // The win screen: 900m done, forest freedom, the score tallied.
  const world = baseWorld(73, 900);
  world.stageIndex = 2;
  world.stage = { id: 'kitchen', name: 'Kitchen — night', from: 650, to: 900,
    sky: ['#3a2b4a', '#54344a', '#6e3f45'], sun: '#ffd27a', ground: '#4a3230',
    groundTop: '#6b4a3c', grass: '#4a5a2c', farmerSpeed: 480, farmerPatrol: 315, vision: 330,
    chaseTime: 4.2, spawnGap: [420, 760], knivesPerMinute: 12, ovens: true,
    haystacks: false, hint: '' };
  world.won = true;
  world.score = 14820;
  world.corn = 31;
  world.lives = 2;
  world.turkey.x = 1000;
  world.farmer.x = 120;
  return { world, screen: SCREEN_WIN };
}

export function stageShot(name) {
  if (name === 'play') return stagePlay();
  if (name === 'hide') return stageHide();
  if (name === 'escaped') return stageEscaped();
  if (name === 'caught') {
    const staged = stagePlay();
    staged.world.over = true;
    staged.world.lives = 0;
    staged.screen = SCREEN_OVER;
    return staged;
  }
  return stageTitle();
}
