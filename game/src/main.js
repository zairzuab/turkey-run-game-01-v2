// Last Gobble: boot, the main loop and the screen state machine.
// Title -> Play <-> Pause -> Caught / Escaped -> Play. With ?shot= in the
// URL the game stages one screenshot scene and reports window.__shotReady.
import { FIELD, STEP } from './config.js';
import { createWorld, resetWorld, stepWorld, EVENT_OVER, EVENT_WIN } from './world.js';
import { draw, buttonsFor, SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSE, SCREEN_OVER, SCREEN_WIN } from './render.js';
import { Input } from './input.js';
import { Sfx } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = new Input(canvas);
const sfx = new Sfx();
input.onFirstGesture = () => sfx.unlock();

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');

let world = createWorld();
let screen = SCREEN_TITLE;
let accumulator = 0;
let lastTime = performance.now();
let time = 0;
let shotStaged = false;

function playSoundFor(events) {
  for (const event of events) {
    if (event.type === 'jump') sfx.jump();
    else if (event.type === 'dash') sfx.dash();
    else if (event.type === 'corn') sfx.chirp();
    else if (event.type === 'feather') sfx.feather();
    else if (event.type === 'spotted') sfx.alarm();
    else if (event.type === 'hurt') sfx.thud();
    else if (event.type === 'win') sfx.win();
    else if (event.type === 'hide') sfx.gobble();
  }
}

function startRun() {
  resetWorld(world, (Math.random() * 1e9) | 0);
  screen = SCREEN_PLAY;
  sfx.gobble();
}

function handleClicks() {
  for (const click of input.takeClicks()) {
    let hitButton = false;
    for (const button of buttonsFor(screen)) {
      if (click.x >= button.x && click.x <= button.x + button.w && click.y >= button.y && click.y <= button.y + button.h) {
        hitButton = true;
        sfx.click();
        if (button.id === 'start' || button.id === 'restart') startRun();
      }
    }
    if (!hitButton) {
      if (screen === SCREEN_TITLE) startRun();
      else if (screen === SCREEN_OVER || screen === SCREEN_WIN) startRun();
      else if (screen === SCREEN_PAUSE) screen = SCREEN_PLAY;
    }
  }
  if (input.wasPressed('Enter')) {
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER || screen === SCREEN_WIN) startRun();
  }
  if (input.wasPressed('KeyP', 'Escape')) {
    if (screen === SCREEN_PLAY) screen = SCREEN_PAUSE;
    else if (screen === SCREEN_PAUSE) screen = SCREEN_PLAY;
  }
  if (input.wasPressed('KeyM')) sfx.toggleMute();
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  time += dt;

  if (shotName) {
    // Screenshot mode: stage the scene once and hold it frozen — the world
    // never steps, so the frame is exactly the staged scene.
    if (!shotStaged) {
      const staged = stageShot(shotName);
      world = staged.world;
      screen = staged.screen;
      shotStaged = true;
      window.__shotReady = true;
    }
    draw(ctx, world, screen, time);
    return;
  }

  handleClicks();
  if (screen === SCREEN_PLAY) {
    accumulator += dt;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      const { mask, events } = stepWorld(world, STEP, input);
      playSoundFor(events);
      if (mask & EVENT_WIN) {
        screen = SCREEN_WIN;
        sfx.win();
      } else if (mask & EVENT_OVER) {
        screen = SCREEN_OVER;
        sfx.caught();
      }
      if (screen !== SCREEN_PLAY) break;
    }
  }
  draw(ctx, world, screen, time);
  input.endFrame();
}

draw(ctx, world, screen, 0);
requestAnimationFrame(frame);
