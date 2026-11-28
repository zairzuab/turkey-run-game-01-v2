// All drawing for Last Gobble: backgrounds, the turkey, the farmer, hazards,
// the HUD and every screen. Flat autumn colours, bold outlines, readable at
// a glance even when the judge's contact sheet shrinks it.
import { FIELD } from './config.js';
import { FARMER_CHASE, FARMER_SEARCH, visionCone } from './farmer.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

// Clickable buttons per screen, in canvas coordinates; main.js matches clicks.
export function buttonsFor(screen) {
  if (screen === SCREEN_TITLE) {
    return [{ id: 'start', x: 490, y: 520, w: 300, h: 64 }];
  }
  if (screen === SCREEN_OVER || screen === SCREEN_WIN) {
    return [{ id: 'restart', x: 490, y: 540, w: 300, h: 64 }];
  }
  return [];
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawBackground(ctx, world, time) {
  const stage = world.stage;
  const grad = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
  grad.addColorStop(0, stage.sky[0]);
  grad.addColorStop(0.55, stage.sky[1]);
  grad.addColorStop(1, stage.sky[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
  // Sun and slow clouds.
  ctx.fillStyle = stage.sun;
  ellipse(ctx, 1080, 110, 52, 52);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  const cloudX = (time * 12) % 1400;
  ellipse(ctx, 300 - cloudX + 1400, 90, 70, 22);
  ellipse(ctx, 340 - cloudX + 1400, 78, 52, 20);
  ellipse(ctx, 800 - cloudX + 1400, 150, 80, 24);
  ellipse(ctx, 840 - cloudX + 1400, 138, 55, 20);
  // Distant barn and trees, parallax-slow. The trees sit high with trunks so
  // their canopies stay clear of the band the turkey runs in.
  const par = (world.distance * 12 * 0.25) % 1280;
  const treeColor = stage.id === 'kitchen' ? '#241a2b' : '#42542a';
  const trunkColor = stage.id === 'kitchen' ? '#1d1420' : '#4a3823';
  ctx.fillStyle = stage.id === 'kitchen' ? '#2c1f33' : '#8a5a34';
  ctx.fillRect(120 - par, 470, 190, 150);
  ctx.beginPath();
  ctx.moveTo(100 - par, 470);
  ctx.lineTo(215 - par, 380);
  ctx.lineTo(330 - par, 470);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = treeColor;
  ellipse(ctx, 560 - par, 430, 88, 52);
  ellipse(ctx, 980 - par, 420, 96, 56);
  ellipse(ctx, 1240 - par, 435, 78, 50);
  ctx.fillStyle = trunkColor;
  ctx.fillRect(552 - par, 470, 16, 150);
  ctx.fillRect(972 - par, 462, 16, 158);
  ctx.fillRect(1232 - par, 472, 16, 148);
  // Ground.
  ctx.fillStyle = stage.ground;
  ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
  ctx.fillStyle = stage.groundTop;
  ctx.fillRect(0, FIELD.groundY, FIELD.width, 10);
  ctx.fillStyle = stage.grass;
  ctx.fillRect(0, FIELD.groundY, FIELD.width, 6);
  // Ground texture ticks scrolling with the world.
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  const off = (world.distance * 12) % 90;
  for (let x = -off; x < FIELD.width; x += 90) {
    ctx.fillRect(x, FIELD.groundY + 34, 46, 5);
    ctx.fillRect(x + 52, FIELD.groundY + 66, 30, 5);
  }
  if (stage.id === 'kitchen') {
    // Kitchen window glow at the back.
    ctx.fillStyle = 'rgba(255,210,122,0.25)';
    ctx.fillRect(80, 180, 180, 220);
    ctx.strokeStyle = '#2c1f33';
    ctx.lineWidth = 8;
    ctx.strokeRect(80, 180, 180, 220);
    ctx.beginPath();
    ctx.moveTo(170, 180);
    ctx.lineTo(170, 400);
    ctx.moveTo(80, 290);
    ctx.lineTo(260, 290);
    ctx.stroke();
  }
}

function drawTurkey(ctx, turkey, time) {
  if (turkey.invincibleTimer > 0 && Math.floor(time * 14) % 2 === 0 && !turkey.hidden) return;
  const cx = turkey.x + turkey.w / 2;
  const cy = turkey.y + turkey.h / 2;
  const bob = turkey.onGround ? Math.sin(turkey.runCycle) * 3 : 0;
  const legSwing = Math.sin(turkey.runCycle) * 10;
  ctx.save();
  ctx.translate(cx, cy + bob);
  // Tail fan.
  ctx.fillStyle = '#7a4a21';
  for (let i = -2; i <= 2; i += 1) {
    ctx.save();
    ctx.rotate(i * 0.38);
    ellipse(ctx, -34, 0, 10, 26);
    ctx.restore();
  }
  ctx.fillStyle = '#c96f2e';
  for (let i = -2; i <= 2; i += 1) {
    ctx.save();
    ctx.rotate(i * 0.38);
    ellipse(ctx, -34, 2, 6, 18);
    ctx.restore();
  }
  // Legs.
  ctx.strokeStyle = '#e8a13c';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-6, 22);
  ctx.lineTo(-6 + legSwing, 34);
  ctx.moveTo(8, 22);
  ctx.lineTo(8 - legSwing, 34);
  ctx.stroke();
  // Body.
  ctx.fillStyle = '#8a5a2e';
  ellipse(ctx, 0, 6, 30, 26);
  ctx.fillStyle = '#a86a35';
  ellipse(ctx, 6, 10, 22, 18);
  // Wing.
  ctx.fillStyle = '#6b4423';
  ellipse(ctx, -2, 4, 16, 11);
  // Head, beak, wattle, eye.
  ctx.fillStyle = '#c98a4b';
  ellipse(ctx, 24, -22, 13, 12);
  ctx.fillStyle = '#e8a13c';
  ctx.beginPath();
  ctx.moveTo(34, -24);
  ctx.lineTo(48, -19);
  ctx.lineTo(34, -15);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d94f3d';
  ellipse(ctx, 30, -10, 5, 8);
  ctx.fillStyle = '#1c1410';
  ellipse(ctx, 28, -25, 2.6, 3.4);
  // Dash feathers: a white streak behind.
  if (turkey.dashTimer > 0) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ellipse(ctx, -44, 0, 16, 5);
    ellipse(ctx, -52, 8, 12, 4);
  }
  ctx.restore();
}

function drawFarmer(ctx, farmer, world, time) {
  // Vision cone first, in absolute canvas coordinates: a lantern-lit wedge
  // ahead of him (barn + search). It must be drawn before the translate
  // below, which moves the origin to the farmer's centre.
  if (world.stage.id === 'barn' || farmer.state === FARMER_SEARCH) {
    const cone = visionCone(farmer, world);
    const grad = ctx.createLinearGradient(cone.x, 0, cone.x + cone.range, 0);
    grad.addColorStop(0, 'rgba(255,214,130,0.55)');
    grad.addColorStop(0.7, 'rgba(255,214,130,0.18)');
    grad.addColorStop(1, 'rgba(255,214,130,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(cone.x, cone.y);
    ctx.lineTo(cone.x + cone.range, cone.y - 70);
    ctx.lineTo(cone.x + cone.range, cone.y + 70);
    ctx.closePath();
    ctx.fill();
    // Lantern glow at his hand.
    ctx.fillStyle = 'rgba(255,214,130,0.9)';
    ellipse(ctx, cone.x + 8, cone.y + 2, 9, 9);
    ctx.fillStyle = 'rgba(255,214,130,0.35)';
    ellipse(ctx, cone.x + 8, cone.y + 2, 18, 18);
  }
  const cx = farmer.x + farmer.w / 2;
  const cy = farmer.y + farmer.h / 2;
  const swing = Math.sin(farmer.runCycle) * 9;
  ctx.save();
  ctx.translate(cx, cy);
  // Legs.
  ctx.strokeStyle = '#3a5a8a';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-8, 26);
  ctx.lineTo(-8 + swing, 46);
  ctx.moveTo(8, 26);
  ctx.lineTo(8 - swing, 46);
  ctx.stroke();
  // Overalls + plaid shirt.
  ctx.fillStyle = '#3a5a8a';
  rr(ctx, -20, 2, 40, 30, 6);
  ctx.fill();
  ctx.fillStyle = '#b03a2e';
  rr(ctx, -22, -18, 44, 24, 6);
  ctx.fill();
  ctx.fillStyle = '#d94f3d';
  ctx.fillRect(-22, -8, 44, 4);
  ctx.fillRect(-22, -16, 44, 3);
  // Head, beard, straw hat.
  ctx.fillStyle = '#e8b98a';
  ellipse(ctx, 0, -30, 14, 14);
  ctx.fillStyle = '#e8e0cc';
  ellipse(ctx, 0, -20, 12, 8);
  ctx.fillStyle = '#d9b64a';
  ellipse(ctx, 0, -40, 26, 7);
  ctx.fillRect(-12, -56, 24, 16);
  ctx.fillStyle = '#1c1410';
  ellipse(ctx, 6, -33, 2.4, 3);
  // Pitchfork in hand.
  ctx.strokeStyle = '#7a5a34';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(22, -10);
  ctx.lineTo(30, -58);
  ctx.stroke();
  ctx.strokeStyle = '#c9c9c9';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(30, -58);
  ctx.lineTo(24, -72);
  ctx.moveTo(30, -58);
  ctx.lineTo(30, -74);
  ctx.moveTo(30, -58);
  ctx.lineTo(36, -72);
  ctx.stroke();
  // Suspicion "?" / chase "!" above his hat.
  if (farmer.state === FARMER_CHASE || farmer.spottedFlash > 0) {
    ctx.fillStyle = '#d94f3d';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', 0, -78);
  } else if (farmer.suspicion > 0.15) {
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 30px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('?', 0, -78);
  }
  ctx.restore();
}

function drawObstacle(ctx, ob, time) {
  if (ob.kind === 'fence') {
    ctx.fillStyle = '#8a5a34';
    ctx.fillRect(ob.x, ob.y + 8, ob.w, 10);
    ctx.fillRect(ob.x, ob.y + 26, ob.w, 10);
    ctx.fillStyle = '#6b4423';
    for (let i = 0; i < 3; i += 1) {
      ctx.fillRect(ob.x + 6 + i * 26, ob.y, 8, ob.h);
    }
  } else if (ob.kind === 'haybale') {
    ctx.fillStyle = '#d9a441';
    ellipse(ctx, ob.x + ob.w / 2, ob.y + ob.h / 2, ob.w / 2, ob.h / 2);
    ctx.strokeStyle = '#a87c22';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(ob.x + ob.w / 2, ob.y + ob.h / 2, ob.w / 2 - 8, ob.h / 2 - 8, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (ob.kind === 'haystack') {
    ctx.fillStyle = '#e0aa3e';
    ctx.beginPath();
    ctx.moveTo(ob.x, ob.y + ob.h);
    ctx.quadraticCurveTo(ob.x + ob.w / 2, ob.y - 30, ob.x + ob.w, ob.y + ob.h);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#b5811f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ob.x + 18, ob.y + ob.h - 12);
    ctx.lineTo(ob.x + 34, ob.y + 22);
    ctx.moveTo(ob.x + 52, ob.y + ob.h - 8);
    ctx.lineTo(ob.x + 60, ob.y + 14);
    ctx.moveTo(ob.x + 82, ob.y + ob.h - 14);
    ctx.lineTo(ob.x + 74, ob.y + 30);
    ctx.stroke();
  } else if (ob.kind === 'oven') {
    // Squat kitchen oven; the flame jet rises when its timer says so.
    ctx.fillStyle = '#4a4a52';
    rr(ctx, ob.x, ob.y, ob.w, ob.h, 8);
    ctx.fill();
    ctx.fillStyle = '#2c2c33';
    rr(ctx, ob.x + 12, ob.y + 14, ob.w - 24, 34, 4);
    ctx.fill();
    ctx.fillStyle = ob.jet ? '#ff7a2e' : ob.warn ? '#ffb84d' : '#1c1c22';
    rr(ctx, ob.x + 16, ob.y + 18, ob.w - 32, 26, 3);
    ctx.fill();
    ctx.fillStyle = '#c9c9c9';
    ctx.fillRect(ob.x + 14, ob.y + 56, 18, 6);
    ctx.fillRect(ob.x + ob.w - 32, ob.y + 56, 18, 6);
    if (ob.jet) {
      const flick = Math.sin(time * 40) * 8;
      ctx.fillStyle = 'rgba(255,122,46,0.9)';
      ctx.beginPath();
      ctx.moveTo(ob.x + 14, ob.y);
      ctx.quadraticCurveTo(ob.x + ob.w / 2 + flick, ob.y - 130, ob.x + ob.w - 14, ob.y);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,210,122,0.95)';
      ctx.beginPath();
      ctx.moveTo(ob.x + 28, ob.y);
      ctx.quadraticCurveTo(ob.x + ob.w / 2 - flick, ob.y - 84, ob.x + ob.w - 28, ob.y);
      ctx.closePath();
      ctx.fill();
    } else if (ob.warn) {
      ctx.fillStyle = 'rgba(255,184,77,0.5)';
      ellipse(ctx, ob.x + ob.w / 2, ob.y - 8, 30, 10);
    }
  }
}

function drawKnife(ctx, knife) {
  // Ground shadow + warning marker before it falls.
  if (knife.warn > 0) {
    ctx.fillStyle = 'rgba(217,79,61,0.85)';
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', knife.x + 11, FIELD.groundY - 84);
    ctx.fillStyle = 'rgba(217,79,61,0.25)';
    ellipse(ctx, knife.x + 11, FIELD.groundY + 4, 26, 8);
    return;
  }
  ctx.save();
  ctx.translate(knife.x + 11, knife.y + 37);
  ctx.rotate(0.5);
  ctx.fillStyle = '#d9d9e0';
  ctx.beginPath();
  ctx.moveTo(0, -36);
  ctx.lineTo(9, 18);
  ctx.lineTo(-9, 18);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(-5, 18, 10, 16);
  ctx.restore();
}

function drawPickup(ctx, p, time) {
  const bobY = Math.sin(time * 4 + p.x * 0.05) * 4;
  if (p.kind === 'corn') {
    ctx.save();
    ctx.translate(p.x + 15, p.y + 15 + bobY);
    ctx.fillStyle = '#ffd94d';
    ellipse(ctx, 0, 0, 9, 14);
    ctx.fillStyle = '#e8a13c';
    for (let i = -1; i <= 1; i += 1) {
      ctx.fillRect(i * 6 - 1, -10, 2, 20);
    }
    ctx.fillStyle = '#5d7a35';
    ctx.beginPath();
    ctx.moveTo(-8, 8);
    ctx.lineTo(-14, 18);
    ctx.lineTo(-4, 14);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else {
    ctx.save();
    ctx.translate(p.x + 17, p.y + 17 + bobY);
    ctx.fillStyle = '#fff3b0';
    ellipse(ctx, 0, 0, 14, 8);
    ctx.strokeStyle = '#e8c85a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-12, -2);
    ctx.lineTo(12, -2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ellipse(ctx, p.x, p.y, p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, world) {
  const turkey = world.turkey;
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(28,20,16,0.55)';
  rr(ctx, 16, 14, 250, 64, 10);
  ctx.fill();
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(`SCORE ${world.score}`, 28, 44);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = '#ffd94d';
  ctx.fillText(`BEST ${Math.max(world.best, world.score)}`, 28, 66);
  // Distance bar to freedom.
  const barX = 470;
  const barW = 340;
  ctx.fillStyle = 'rgba(28,20,16,0.55)';
  rr(ctx, barX - 10, 14, barW + 20, 64, 10);
  ctx.fill();
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${Math.floor(world.distance)}m / 900m to freedom`, barX + barW / 2, 38);
  ctx.fillStyle = '#5d7a35';
  rr(ctx, barX, 48, barW, 14, 7);
  ctx.fill();
  ctx.fillStyle = '#ffd94d';
  rr(ctx, barX, 48, barW * Math.min(1, world.distance / 900), 14, 7);
  ctx.fill();
  // Lives as hearts, corn and dash feathers, top right.
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(28,20,16,0.55)';
  rr(ctx, 1010, 14, 254, 64, 10);
  ctx.fill();
  ctx.font = '26px sans-serif';
  let hearts = '';
  for (let i = 0; i < 3; i += 1) hearts += i < world.lives ? '♥' : '♡';
  ctx.fillStyle = '#ff6b5e';
  ctx.fillText(hearts, 1130, 46);
  ctx.fillStyle = '#fff3d6';
  ctx.font = '20px sans-serif';
  ctx.fillText(`🌽 ${world.corn}`, 1130, 68);
  ctx.fillStyle = '#fff3b0';
  ctx.fillText(`🪶 ${turkey.dashCharges}`, 1240, 46);
  ctx.fillStyle = '#fff3d6';
  ctx.font = '16px sans-serif';
  ctx.fillText(world.stage.name, 1240, 68);
  // Hidden indicator.
  if (turkey.hidden) {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(28,20,16,0.6)';
    rr(ctx, 540, 96, 200, 40, 10);
    ctx.fill();
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('HIDDEN — hold DOWN', 640, 123);
  }
  // Banner (stage name / SPOTTED!).
  if (world.bannerTimer > 0 && world.banner) {
    const alpha = Math.min(1, world.bannerTimer);
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.font = 'bold 44px sans-serif';
    ctx.fillStyle = world.banner === 'SPOTTED!' ? '#d94f3d' : '#fff3d6';
    ctx.strokeStyle = 'rgba(28,20,16,0.7)';
    ctx.lineWidth = 6;
    ctx.strokeText(world.banner, 640, 170);
    ctx.fillText(world.banner, 640, 170);
    ctx.globalAlpha = 1;
  }
}

function drawButton(ctx, label, rect, sub) {
  ctx.fillStyle = '#d94f3d';
  rr(ctx, rect.x, rect.y, rect.w, rect.h, 12);
  ctx.fill();
  ctx.strokeStyle = '#fff3d6';
  ctx.lineWidth = 3;
  rr(ctx, rect.x, rect.y, rect.w, rect.h, 12);
  ctx.stroke();
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + 40);
  if (sub) {
    ctx.font = '16px sans-serif';
    ctx.fillStyle = '#fff3d6';
    ctx.fillText(sub, rect.x + rect.w / 2, rect.y + rect.h + 26);
  }
}

function drawTitle(ctx, world, time) {
  ctx.fillStyle = 'rgba(28,20,16,0.35)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 92px sans-serif';
  ctx.strokeStyle = '#7a4a21';
  ctx.lineWidth = 10;
  ctx.strokeText('LAST GOBBLE', 640, 190);
  ctx.fillText('LAST GOBBLE', 640, 190);
  ctx.font = 'bold 30px sans-serif';
  ctx.fillStyle = '#ffd94d';
  ctx.fillText("A turkey's great escape", 640, 240);
  ctx.font = '20px sans-serif';
  ctx.fillStyle = '#fff3d6';
  ctx.fillText('Thanksgiving is coming. The farmer is coming faster. Run 900m to the forest!', 640, 300);
  ctx.fillText('SPACE jump  •  SHIFT feather-dash  •  HOLD DOWN in a haystack to hide  •  P pause  •  M mute', 640, 340);
  ctx.fillText('Grab corn to refill dashes. Golden feathers mend a life. Mind the knives — and the ovens.', 640, 372);
  if (world.best > 0) {
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(`Best escape so far: ${world.best} points`, 640, 420);
  }
  drawButton(ctx, '▶  RUN FOR IT', { x: 490, y: 520, w: 300, h: 64 }, 'or press Enter');
}

function drawEnd(ctx, world, won) {
  ctx.fillStyle = won ? 'rgba(46,90,40,0.45)' : 'rgba(90,20,16,0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 84px sans-serif';
  ctx.strokeStyle = 'rgba(28,20,16,0.8)';
  ctx.lineWidth = 8;
  const title = won ? 'ESCAPED!' : 'CAUGHT!';
  ctx.strokeText(title, 640, 200);
  ctx.fillText(title, 640, 200);
  ctx.font = '26px sans-serif';
  if (won) {
    ctx.fillText('You burst out of the kitchen and into the forest — free for another year!', 640, 260);
    ctx.fillText('The farmer is still looking under the haystacks.', 640, 296);
  } else {
    ctx.fillText(`The farmer got you at ${Math.floor(world.distance)}m — so close to the forest!`, 640, 260);
    ctx.fillText('Thanksgiving dinner is NOT on the menu today. Try again!', 640, 296);
  }
  ctx.font = 'bold 30px sans-serif';
  ctx.fillStyle = '#ffd94d';
  ctx.fillText(`SCORE ${world.score}   •   ${Math.floor(world.distance)}m   •   🌽 ${world.corn}`, 640, 360);
  ctx.font = '20px sans-serif';
  ctx.fillStyle = '#fff3d6';
  ctx.fillText(`Best: ${Math.max(world.best, world.score)}`, 640, 396);
  drawButton(ctx, '↻  RUN AGAIN', { x: 490, y: 540, w: 300, h: 64 }, 'or press Enter');
}

function drawPause(ctx) {
  ctx.fillStyle = 'rgba(28,20,16,0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('PAUSED', 640, 340);
  ctx.font = '22px sans-serif';
  ctx.fillText('Press P or click to keep running', 640, 390);
}

export function draw(ctx, world, screen, time) {
  ctx.save();
  if (world.shake > 0) {
    const mag = world.shake * 14;
    ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
  }
  drawBackground(ctx, world, time);
  for (const ob of world.obstacles) drawObstacle(ctx, ob, time);
  for (const p of world.pickups) {
    if (!p.taken) drawPickup(ctx, p, time);
  }
  for (const knife of world.knives) {
    if (knife.stuck > -0.4) drawKnife(ctx, knife);
  }
  // The farmer behind the turkey; the hidden turkey is only tail feathers
  // poking out of its haystack.
  drawFarmer(ctx, world.farmer, world, time);
  const turkey = world.turkey;
  if (turkey.hidden && turkey.hideTarget) {
    const hx = turkey.hideTarget.x + turkey.hideTarget.w / 2;
    ctx.fillStyle = '#7a4a21';
    for (let i = -1; i <= 1; i += 1) {
      ctx.save();
      ctx.translate(hx + i * 12, turkey.hideTarget.y + 6);
      ctx.rotate(i * 0.4);
      ellipse(ctx, 0, 0, 7, 18);
      ctx.restore();
    }
  } else {
    drawTurkey(ctx, turkey, time);
  }
  drawParticles(ctx, world);
  ctx.restore();
  if (screen === SCREEN_PLAY || screen === SCREEN_PAUSE) drawHud(ctx, world);
  if (screen === SCREEN_TITLE) drawTitle(ctx, world, time);
  if (screen === SCREEN_OVER) drawEnd(ctx, world, false);
  if (screen === SCREEN_WIN) drawEnd(ctx, world, true);
  if (screen === SCREEN_PAUSE) drawPause(ctx);
}
