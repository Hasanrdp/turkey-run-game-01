// The renderer: every pixel is drawn on one canvas — the turkey, the farmer,
// the farmyard, the barnyard and the kitchen, the HUD and the menus. The
// canvas is a fixed 1280x720 logical area scaled to the window.

import { ESCAPE_METRES, FARMER, FIELD, LIVES, PALETTE, STAGES, TURKEY } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fit() {
    const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    canvas.width = Math.round(FIELD.width * scale);
    canvas.height = Math.round(FIELD.height * scale);
    canvas.style.width = `${canvas.width}px`;
    canvas.style.height = `${canvas.height}px`;
  }

  function heart(x, y, size, filled) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 16, size / 16);
    ctx.beginPath();
    ctx.moveTo(0, 5);
    ctx.bezierCurveTo(-8, -3, -4, -9, 0, -4);
    ctx.bezierCurveTo(4, -9, 8, -3, 0, 5);
    ctx.closePath();
    ctx.fillStyle = filled ? PALETTE.heart : 'rgba(255, 246, 232, 0.25)';
    ctx.fill();
    ctx.restore();
  }

  function drawTurkey(x, feetY, runPhase, ducking, invuln, time) {
    const blink = invuln > 0 && Math.floor(time * 14) % 2 === 0;
    ctx.save();
    ctx.translate(x, feetY);
    if (blink) ctx.globalAlpha = 0.35;
    const legSwing = Math.sin(runPhase * 9) * 10;
    const bodyH = ducking ? 34 : 46;
    const bodyY = ducking ? -22 : -44;

    // Legs, pumping with the run.
    ctx.strokeStyle = '#e8a33c';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-8, bodyY + bodyH - 6);
    ctx.lineTo(-8 + legSwing, 0);
    ctx.moveTo(8, bodyY + bodyH - 6);
    ctx.lineTo(8 - legSwing, 0);
    ctx.stroke();

    // Tail fan: five feathers fanned behind the body.
    for (let i = 0; i < 5; i += 1) {
      const angle = (-0.9 + i * 0.45) * (ducking ? 0.6 : 1);
      ctx.save();
      ctx.translate(-18, bodyY + 8);
      ctx.rotate(angle);
      ctx.fillStyle = PALETTE.tail[i];
      ctx.beginPath();
      ctx.ellipse(-26, 0, 26, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 246, 232, 0.85)';
      ctx.beginPath();
      ctx.ellipse(-44, 0, 6, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Body and wing.
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.beginPath();
    ctx.ellipse(0, bodyY, 30, bodyH, 0, 0, Math.PI * 2);
    ctx.fill();
    const flap = ducking ? 0 : Math.sin(runPhase * 9) * 0.25;
    ctx.save();
    ctx.translate(-4, bodyY + 2);
    ctx.rotate(flap);
    ctx.fillStyle = PALETTE.turkeyWing;
    ctx.beginPath();
    ctx.ellipse(0, 0, 18, 12, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Head, beak, wattle and eye — tucked low while ducking.
    const headX = ducking ? 22 : 26;
    const headY = ducking ? bodyY - 6 : bodyY - bodyH + 2;
    ctx.fillStyle = PALETTE.head;
    ctx.beginPath();
    ctx.arc(headX, headY, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.beak;
    ctx.beginPath();
    ctx.moveTo(headX + 10, headY - 2);
    ctx.lineTo(headX + 24, headY + 3);
    ctx.lineTo(headX + 10, headY + 7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.wattle;
    ctx.beginPath();
    ctx.ellipse(headX + 12, headY + 11, 4, 8, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1d1410';
    ctx.beginPath();
    ctx.arc(headX + 5, headY - 3, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawFarmer(x, feetY, runPhase, armUp, time) {
    const legSwing = Math.sin(runPhase * 9) * 12;
    const armSwing = Math.sin(runPhase * 9) * 10;
    ctx.save();
    ctx.translate(x, feetY);
    // Legs: blue overalls, pumping.
    ctx.strokeStyle = PALETTE.farmerOveralls;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -46);
    ctx.lineTo(-6 + legSwing, 0);
    ctx.moveTo(6, -46);
    ctx.lineTo(6 - legSwing, 0);
    ctx.stroke();
    // Body: red shirt and apron.
    ctx.fillStyle = PALETTE.farmerShirt;
    ctx.beginPath();
    ctx.ellipse(0, -62, 22, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2ead8';
    ctx.fillRect(-14, -58, 28, 26);
    // Arms: one pumps, the other holds the carving knife.
    ctx.strokeStyle = PALETTE.farmerShirt;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-14, -76);
    ctx.lineTo(-26, -58 + armSwing);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(14, -76);
    if (armUp) ctx.lineTo(30, -108);
    else ctx.lineTo(26, -58 - armSwing);
    ctx.stroke();
    // The carving knife in his hand, glinting.
    ctx.save();
    ctx.translate(armUp ? 30 : 26, armUp ? -108 : -58 - armSwing);
    ctx.rotate(armUp ? -0.7 : 0.5);
    ctx.fillStyle = PALETTE.knifeBlade;
    ctx.beginPath();
    ctx.moveTo(0, -3);
    ctx.lineTo(26, -6);
    ctx.lineTo(30, 0);
    ctx.lineTo(26, 6);
    ctx.lineTo(0, 3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.knifeHandle;
    ctx.fillRect(-10, -3, 10, 6);
    ctx.restore();
    // Head with straw hat, and a very cross expression.
    ctx.fillStyle = PALETTE.farmerSkin;
    ctx.beginPath();
    ctx.arc(4, -98, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerHat;
    ctx.beginPath();
    ctx.ellipse(4, -108, 24, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(4, -112, 13, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1d1410';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(8, -102);
    ctx.lineTo(15, -99);
    ctx.moveTo(15, -102);
    ctx.lineTo(8, -99);
    ctx.stroke();
    // Shout mark while he winds up a throw.
    if (armUp) {
      ctx.fillStyle = '#fff6e8';
      ctx.font = 'bold 30px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', 34, -128);
    }
    ctx.restore();
  }

  function drawBale(o) {
    ctx.fillStyle = '#e8c96a';
    ctx.beginPath();
    ctx.ellipse(o.x + o.width / 2, o.y + o.height / 2, o.width / 2, o.height / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c9a13c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(o.x + o.width / 2, o.y + o.height / 2, o.width / 2 - 10, o.height / 2 - 9, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(o.x + o.width / 2, o.y + o.height / 2, o.width / 2 - 20, o.height / 2 - 17, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  function drawFence(o) {
    ctx.fillStyle = '#7a5230';
    ctx.fillRect(o.x + 4, o.y, 10, o.height);
    ctx.fillRect(o.x + o.width - 14, o.y, 10, o.height);
    ctx.fillRect(o.x, o.y + 14, o.width, 9);
    ctx.fillRect(o.x, o.y + o.height - 26, o.width, 9);
    ctx.fillStyle = '#8a6238';
    ctx.beginPath();
    ctx.moveTo(o.x + 4, o.y);
    ctx.lineTo(o.x + 9, o.y - 8);
    ctx.lineTo(o.x + 14, o.y);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(o.x + o.width - 14, o.y);
    ctx.lineTo(o.x + o.width - 9, o.y - 8);
    ctx.lineTo(o.x + o.width - 4, o.y);
    ctx.closePath();
    ctx.fill();
  }

  function drawPumpkin(o) {
    ctx.fillStyle = '#e8762a';
    ctx.beginPath();
    ctx.ellipse(o.x + o.width / 2, o.y + o.height / 2, o.width / 2, o.height / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c95a16';
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.ellipse(o.x + o.width / 2 + i * 14, o.y + o.height / 2, 10, o.height / 2 - 4, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = '#4e7a3a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(o.x + o.width / 2, o.y + 4);
    ctx.quadraticCurveTo(o.x + o.width / 2 + 8, o.y - 8, o.x + o.width / 2 + 14, o.y - 10);
    ctx.stroke();
  }

  function drawOven(o, time) {
    const flicker = 0.75 + Math.sin(time * 9 + o.seed * 20) * 0.25;
    ctx.fillStyle = PALETTE.ovenBody;
    ctx.fillRect(o.x, o.y, o.width, o.height);
    ctx.fillStyle = '#33333a';
    ctx.fillRect(o.x + 8, o.y + 8, o.width - 16, 26);
    // Fire window: the oven is lit, and dinner is nearly ready.
    ctx.fillStyle = `rgba(255, 122, 42, ${flicker})`;
    ctx.fillRect(o.x + 18, o.y + 46, o.width - 36, 34);
    ctx.fillStyle = '#ffd23c';
    ctx.beginPath();
    ctx.moveTo(o.x + o.width / 2 - 12, o.y + 76);
    ctx.quadraticCurveTo(o.x + o.width / 2 - 16, o.y + 58, o.x + o.width / 2, o.y + 50);
    ctx.quadraticCurveTo(o.x + o.width / 2 + 16, o.y + 58, o.x + o.width / 2 + 12, o.y + 76);
    ctx.closePath();
    ctx.fill();
    // Chimney with drifting smoke.
    ctx.fillStyle = '#3a3a42';
    ctx.fillRect(o.x + o.width - 26, o.y - 26, 18, 26);
    ctx.fillStyle = 'rgba(240, 240, 240, 0.5)';
    for (let i = 0; i < 3; i += 1) {
      const sy = o.y - 34 - ((time * 22 + i * 16) % 48);
      ctx.beginPath();
      ctx.arc(o.x + o.width - 17 + Math.sin(time + i) * 4, sy, 6 + i * 2, 0, Math.PI * 2);
      ctx.fill();
    }
    // Danger stripe on the door.
    ctx.fillStyle = '#e8c96a';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HOT!', o.x + o.width / 2, o.y + o.height - 10);
  }

  function drawCorn(p) {
    const bobY = Math.sin(p.bob) * 3;
    ctx.save();
    ctx.translate(p.x + p.width / 2, p.y + p.height / 2 + bobY);
    if (p.kind === 'heart') {
      heart(0, 0, 30, true);
      ctx.strokeStyle = 'rgba(255, 246, 232, 0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 19, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      return;
    }
    ctx.fillStyle = PALETTE.cornHusk;
    ctx.beginPath();
    ctx.moveTo(-12, 12);
    ctx.quadraticCurveTo(-20, -6, -8, -14);
    ctx.lineTo(-2, 12);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(12, 12);
    ctx.quadraticCurveTo(20, -6, 8, -14);
    ctx.lineTo(2, 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = p.golden ? '#ffd23c' : PALETTE.corn;
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p.golden ? '#fff3c4' : '#d9a92e';
    for (let row = -1; row <= 1; row += 1) {
      for (let col = -1; col <= 1; col += 1) {
        ctx.beginPath();
        ctx.arc(col * 5, row * 8, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (p.golden) {
      ctx.strokeStyle = 'rgba(255, 242, 196, 0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 20, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawKnife(k) {
    ctx.save();
    ctx.translate(k.x + k.width / 2, k.y + k.height / 2);
    ctx.rotate(k.spin);
    ctx.fillStyle = PALETTE.knifeBlade;
    ctx.beginPath();
    ctx.moveTo(-6, -4);
    ctx.lineTo(20, -6);
    ctx.lineTo(26, 0);
    ctx.lineTo(20, 6);
    ctx.lineTo(-6, 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.knifeHandle;
    ctx.fillRect(-22, -4, 16, 8);
    ctx.restore();
  }

  function drawParticles(particles) {
    for (const p of particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      if (p.kind === 'feather') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.fillStyle = '#e8e2d2';
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size / 2, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'hay') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.fillStyle = '#e8c96a';
        ctx.fillRect(-p.size / 2, -2, p.size, 4);
      } else {
        ctx.fillStyle = 'rgba(214, 190, 150, 0.7)';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawBackground(stageIndex, distancePx, time) {
    const stage = stageIndex;
    if (stage === 2) {
      drawKitchen(distancePx, time);
      return;
    }
    const skyTop = PALETTE.skyTop[stage];
    const skyBottom = PALETTE.skyBottom[stage];
    const sky = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    sky.addColorStop(0, skyTop);
    sky.addColorStop(1, skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY + 2);

    // Low autumn sun and drifting clouds.
    ctx.fillStyle = PALETTE.sun;
    ctx.beginPath();
    ctx.arc(1050, 110, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 246, 232, 0.85)';
    for (let i = 0; i < 4; i += 1) {
      const cx = ((i * 340 + 120 - time * 12) % (FIELD.width + 300)) - 150;
      const cy = 70 + i * 36;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 70, 20, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 40, cy + 6, 50, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Far hills, near hills, then the ground.
    ctx.fillStyle = PALETTE.hillFar[stage];
    ctx.beginPath();
    ctx.moveTo(0, 520);
    for (let x = 0; x <= FIELD.width; x += 80) {
      ctx.lineTo(x, 500 + Math.sin((x + distancePx * 0.15) * 0.006) * 26);
    }
    ctx.lineTo(FIELD.width, FIELD.groundY);
    ctx.lineTo(0, FIELD.groundY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = PALETTE.hillNear[stage];
    ctx.beginPath();
    ctx.moveTo(0, 580);
    for (let x = 0; x <= FIELD.width; x += 80) {
      ctx.lineTo(x, 566 + Math.sin((x + distancePx * 0.3) * 0.008) * 18);
    }
    ctx.lineTo(FIELD.width, FIELD.groundY);
    ctx.lineTo(0, FIELD.groundY);
    ctx.closePath();
    ctx.fill();

    // The red barn on the horizon, and a fence line scrolling past.
    const barnX = 880 - ((distancePx * 0.4) % 1600);
    ctx.fillStyle = '#a83c2a';
    ctx.fillRect(barnX, 470, 150, 110);
    ctx.fillStyle = '#7e2c1e';
    ctx.beginPath();
    ctx.moveTo(barnX - 12, 472);
    ctx.lineTo(barnX + 75, 420);
    ctx.lineTo(barnX + 162, 472);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f2ead8';
    ctx.fillRect(barnX + 58, 520, 34, 60);
    ctx.strokeStyle = '#f2ead8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(barnX + 58, 520);
    ctx.lineTo(barnX + 92, 580);
    ctx.moveTo(barnX + 92, 520);
    ctx.lineTo(barnX + 58, 580);
    ctx.stroke();

    ctx.fillStyle = PALETTE.ground[stage];
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = PALETTE.grass[stage];
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 10);
    // Grass tufts and fallen leaves scrolling with the world.
    for (let i = 0; i < 26; i += 1) {
      const gx = ((i * 173 - distancePx) % (FIELD.width + 80) + FIELD.width + 80) % (FIELD.width + 80) - 40;
      ctx.strokeStyle = PALETTE.grass[stage];
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(gx, FIELD.groundY + 12);
      ctx.lineTo(gx - 4, FIELD.groundY + 2);
      ctx.moveTo(gx + 4, FIELD.groundY + 12);
      ctx.lineTo(gx + 8, FIELD.groundY + 3);
      ctx.stroke();
      const lx = ((i * 271 + 90 - distancePx * 1.15) % (FIELD.width + 60) + FIELD.width + 60) % (FIELD.width + 60) - 30;
      const ly = FIELD.groundY - 120 + ((i * 53) % 110);
      ctx.fillStyle = ['#d2691e', '#e8a33c', '#c94f38'][i % 3];
      ctx.save();
      ctx.translate(lx, ly + Math.sin(time * 2 + i) * 6);
      ctx.rotate(Math.sin(time + i) * 0.4);
      ctx.beginPath();
      ctx.ellipse(0, 0, 7, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawKitchen(distancePx, time) {
    // Inside the farmhouse: warm walls, a window on the evening, hanging
    // pans, and a checkered floor the turkey skids across.
    ctx.fillStyle = '#f7d9a8';
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
    ctx.fillStyle = '#e8c48d';
    ctx.fillRect(0, 0, FIELD.width, 26);
    // Window with the dusk outside.
    ctx.fillStyle = '#7a5230';
    ctx.fillRect(180, 90, 220, 190);
    const win = ctx.createLinearGradient(0, 100, 0, 270);
    win.addColorStop(0, '#ff9e57');
    win.addColorStop(1, '#e2603f');
    ctx.fillStyle = win;
    ctx.fillRect(192, 102, 196, 166);
    ctx.fillStyle = '#7a5230';
    ctx.fillRect(284, 102, 12, 166);
    ctx.fillRect(192, 178, 196, 12);
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(330, 140, 22, 0, Math.PI * 2);
    ctx.fill();
    // Hanging pans and a shelf of jars.
    for (let i = 0; i < 4; i += 1) {
      const px = 520 + i * 120;
      ctx.strokeStyle = '#5a4632';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(px, 26);
      ctx.lineTo(px, 70);
      ctx.stroke();
      ctx.fillStyle = i % 2 ? '#4a4a52' : '#8a8a92';
      ctx.beginPath();
      ctx.arc(px, 96, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#33333a';
      ctx.beginPath();
      ctx.arc(px, 96, 18, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#7a5230';
    ctx.fillRect(980, 300, 260, 14);
    for (let i = 0; i < 4; i += 1) {
      ctx.fillStyle = ['#c94f38', '#5da244', '#e8c96a', '#3e5f8a'][i];
      ctx.fillRect(1000 + i * 58, 262, 34, 38);
    }
    // Checkered floor.
    for (let x = 0; x < FIELD.width; x += 64) {
      for (let y = FIELD.groundY; y < FIELD.height; y += 49) {
        const offset = ((x + distancePx) / 64 + (y - FIELD.groundY) / 49) % 2;
        ctx.fillStyle = offset < 1 ? '#d9b98a' : '#b98d5f';
        ctx.fillRect(x - (distancePx % 64), y, 64, 49);
      }
    }
    ctx.fillStyle = '#8a6a44';
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 8);
  }

  function drawHud(state, best) {
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(0, 0, FIELD.width, 64);
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText(`SCORE ${Math.floor(state.score)}`, 24, 42);
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`BEST ${best}`, 24, 58);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText(`${Math.floor(state.distanceM)} m / ${ESCAPE_METRES} m`, FIELD.width / 2, 42);
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(STAGES[state.stageIndex].name.toUpperCase(), FIELD.width / 2, 60);
    // Hearts and the dash meter, top right.
    for (let i = 0; i < LIVES; i += 1) {
      heart(FIELD.width - 40 - i * 34, 30, 26, i < state.lives);
    }
    const dashReady = state.turkey.dashCooldown <= 0;
    ctx.fillStyle = 'rgba(255, 246, 232, 0.25)';
    ctx.fillRect(FIELD.width - 148, 48, 120, 8);
    ctx.fillStyle = dashReady ? '#7fd07f' : '#e8c96a';
    const dashFrac = dashReady ? 1 : 1 - state.turkey.dashCooldown / TURKEY.dashCooldown;
    ctx.fillRect(FIELD.width - 148, 48, 120 * dashFrac, 8);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '12px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(dashReady ? 'DASH READY (SHIFT)' : 'DASH…', FIELD.width - 28, 46);
    ctx.textAlign = 'left';

    // Stage banner when a new stage begins.
    if (state.stageBanner > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, state.stageBanner);
      ctx.textAlign = 'center';
      ctx.fillStyle = PALETTE.text;
      ctx.font = 'bold 44px system-ui, sans-serif';
      ctx.fillText(STAGES[state.stageIndex].name === 'Kitchen' ? 'THE KITCHEN — WATCH THE OVENS!' : `THE ${STAGES[state.stageIndex].name.toUpperCase()}!`, FIELD.width / 2, 170);
      ctx.restore();
    }
    // Controls hint, faint at the bottom.
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255, 246, 232, 0.55)';
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText('SPACE / CLICK — jump      ↓ — duck under knives      SHIFT — dash through hay      P — pause      M — mute', FIELD.width / 2, FIELD.height - 12);
  }

  function panel(x, y, width, height) {
    ctx.fillStyle = PALETTE.panel;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, 18);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 246, 232, 0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(24, 14, 8, 0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(240, 110, 800, 470);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23c';
    ctx.font = 'bold 84px system-ui, sans-serif';
    ctx.fillText('GOBBLE RUN', FIELD.width / 2, 210);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.fillText('Escape the farm — don\'t become dinner!', FIELD.width / 2, 258);
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('The farmer is behind you with his carving knife.', FIELD.width / 2, 292);
    ctx.fillText('Dodge the ovens, jump the fences, grab the corn,', FIELD.width / 2, 322);
    ctx.fillText('and reach the forest 1500 m away.', FIELD.width / 2, 352);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('SPACE / ↑ / CLICK — jump      ↓ — duck under knives', FIELD.width / 2, 412);
    ctx.fillText('SHIFT / → — dash through hay bales', FIELD.width / 2, 444);
    if (best > 0) {
      ctx.fillStyle = '#ffd23c';
      ctx.font = 'bold 22px system-ui, sans-serif';
      ctx.fillText(`BEST SCORE ${best}`, FIELD.width / 2, 486);
    }
    ctx.fillStyle = '#fff6e8';
    ctx.font = 'bold 26px system-ui, sans-serif';
    const blink = Math.floor(state.time * 2) % 2 === 0;
    if (blink) ctx.fillText('PRESS SPACE OR CLICK TO RUN', FIELD.width / 2, 540);
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(24, 14, 8, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(440, 260, 400, 180);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.fillText('PAUSED', FIELD.width / 2, 330);
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('Press P or click to keep running', FIELD.width / 2, 380);
  }

  function drawOver(state, best) {
    ctx.fillStyle = state.escaped ? 'rgba(20, 60, 24, 0.55)' : 'rgba(60, 12, 8, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(290, 130, 700, 430);
    ctx.textAlign = 'center';
    if (state.escaped) {
      ctx.fillStyle = '#7fd07f';
      ctx.font = 'bold 80px system-ui, sans-serif';
      ctx.fillText('ESCAPED!', FIELD.width / 2, 230);
      ctx.fillStyle = PALETTE.text;
      ctx.font = '24px system-ui, sans-serif';
      ctx.fillText('You made it to the forest — no Thanksgiving dinner', FIELD.width / 2, 280);
      ctx.fillText('for you this year, brave turkey!', FIELD.width / 2, 312);
    } else {
      ctx.fillStyle = '#ff8a7a';
      ctx.font = 'bold 80px system-ui, sans-serif';
      ctx.fillText('CAUGHT!', FIELD.width / 2, 230);
      ctx.fillStyle = PALETTE.text;
      ctx.font = '24px system-ui, sans-serif';
      ctx.fillText('The farmer got you… dinner is served.', FIELD.width / 2, 280);
      ctx.fillText('Shake him off and run again!', FIELD.width / 2, 312);
    }
    ctx.fillStyle = '#ffd23c';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText(`SCORE ${Math.floor(state.score)}      BEST ${best}`, FIELD.width / 2, 380);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText(`Distance ${Math.floor(state.distanceM)} m   •   Corn ${state.corn}`, FIELD.width / 2, 420);
    ctx.fillStyle = '#fff6e8';
    ctx.font = 'bold 26px system-ui, sans-serif';
    const blink = Math.floor(state.time * 2) % 2 === 0;
    if (blink) ctx.fillText('PRESS SPACE OR CLICK TO RUN AGAIN', FIELD.width / 2, 500);
  }

  function draw(state, screen, best, farmerX) {
    fit();
    const scale = canvas.width / FIELD.width;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    const t = state.turkey;
    if (t.shake > 0) {
      ctx.translate((Math.random() - 0.5) * 10 * t.shake * 3, (Math.random() - 0.5) * 8 * t.shake * 3);
    }
    drawBackground(state.stageIndex, state.distancePx, state.time);
    for (const obstacle of state.obstacles) {
      if (!obstacle.active) continue;
      if (obstacle.kind === 'bale') drawBale(obstacle);
      else if (obstacle.kind === 'fence') drawFence(obstacle);
      else if (obstacle.kind === 'pumpkin') drawPumpkin(obstacle);
      else if (obstacle.kind === 'oven') drawOven(obstacle, state.time);
    }
    for (const pickup of state.pickups) {
      if (pickup.active) drawCorn(pickup);
    }
    for (const knife of state.knives) {
      if (knife.active) drawKnife(knife);
    }
    drawParticles(state.particles);
    // The farmer chases from the left; the turkey runs just ahead of him.
    drawFarmer(farmerX, FIELD.groundY, t.runPhase, state.farmer.armUp, state.time);
    drawTurkey(t.x, t.feetY, t.runPhase, t.ducking, t.invuln, state.time);

    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state, best);
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(state, best);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  return { draw, fit };
}
