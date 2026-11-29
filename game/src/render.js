// Ember Clash — the painter. Every pixel on screen comes from here: the dusk
// arena, the two fighters drawn as vector figures, the HUD, the banners and
// the hit effects. It only reads game state, never changes it.

import { FLOOR_Y, MAX_HEALTH, METER_MAX, PALETTE, VIEW } from './settings.js';

const TAU = Math.PI * 2;

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function lerp(a, b, t) { return a + (b - a) * t; }

// ---------------------------------------------------------------- sky & arena

function drawSky(ctx, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, 560);
  sky.addColorStop(0, '#1b1033');
  sky.addColorStop(0.42, '#4b2350');
  sky.addColorStop(0.68, '#a03d40');
  sky.addColorStop(0.88, '#e8703a');
  sky.addColorStop(1, '#2a1420');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.w, 560);

  // Low burning sun.
  const sun = ctx.createRadialGradient(640, 470, 10, 640, 470, 190);
  sun.addColorStop(0, 'rgba(255, 214, 130, 0.95)');
  sun.addColorStop(0.35, 'rgba(255, 150, 60, 0.55)');
  sun.addColorStop(1, 'rgba(255, 120, 40, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(380, 240, 520, 460);
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(640, 472, 58, 0, TAU);
  ctx.fill();

  // Stars fading in at the top.
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  for (let i = 0; i < 40; i++) {
    const sx = (i * 173.3) % VIEW.w;
    const sy = (i * 97.7) % 150;
    const tw = 0.25 + 0.45 * Math.abs(Math.sin(t * 0.7 + i));
    ctx.globalAlpha = tw * (1 - sy / 220);
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;

  // Far pine ridge, two layers of silhouette.
  drawRidge(ctx, 560, 150, '#3a1f3d');
  drawRidge(ctx, 560, 95, '#241327');
}

function drawRidge(ctx, baseY, h, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, baseY);
  for (let x = 0; x <= VIEW.w; x += 14) {
    const peak = ((x * 37) % 100) / 100;
    ctx.lineTo(x, baseY - 20 - peak * h);
  }
  ctx.lineTo(VIEW.w, baseY);
  ctx.closePath();
  ctx.fill();
}

function drawArena(ctx, t) {
  // Stone floor with a warm centre glow.
  const floor = ctx.createLinearGradient(0, FLOOR_Y - 30, 0, VIEW.h);
  floor.addColorStop(0, '#4a3a44');
  floor.addColorStop(0.25, '#33272e');
  floor.addColorStop(1, '#171017');
  ctx.fillStyle = floor;
  ctx.fillRect(0, FLOOR_Y - 26, VIEW.w, VIEW.h - FLOOR_Y + 26);

  // Floor glow where the sun hits.
  const glow = ctx.createRadialGradient(640, FLOOR_Y, 20, 640, FLOOR_Y, 480);
  glow.addColorStop(0, 'rgba(255, 140, 60, 0.22)');
  glow.addColorStop(1, 'rgba(255, 140, 60, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(140, FLOOR_Y - 26, 1000, 140);

  // Flagstones.
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    const x = 40 + i * 140;
    ctx.beginPath();
    ctx.moveTo(x, FLOOR_Y + 8);
    ctx.lineTo(x - 26, VIEW.h);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, FLOOR_Y + 46);
  ctx.lineTo(VIEW.w, FLOOR_Y + 46);
  ctx.stroke();

  // The fighting line: a glowing ember crack down the middle.
  ctx.strokeStyle = 'rgba(255, 122, 26, 0.85)';
  ctx.lineWidth = 3;
  ctx.shadowColor = '#ff7a1a';
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.moveTo(640, FLOOR_Y - 24);
  ctx.lineTo(640, FLOOR_Y + 108);
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Braziers at both ends, flames alive.
  drawBrazier(ctx, 62, FLOOR_Y - 8, t, '#ff7a1a');
  drawBrazier(ctx, 1218, FLOOR_Y - 8, t + 2, '#5ec8f2');

  // Twin banners on the back wall.
  drawWallBanner(ctx, 150, 150, '#c22e1f', '🔥');
  drawWallBanner(ctx, 1130, 150, '#2e6fb0', '❄');
}

function drawBrazier(ctx, x, y, t, color) {
  ctx.fillStyle = '#241a20';
  ctx.fillRect(x - 16, y - 46, 32, 46);
  ctx.fillStyle = '#3a2a30';
  ctx.fillRect(x - 24, y - 54, 48, 12);
  const flick = Math.sin(t * 9 + x) * 0.5 + Math.sin(t * 17 + x * 2) * 0.5;
  const h = 34 + flick * 5;
  const grad = ctx.createLinearGradient(0, y - 54, 0, y - 54 - h);
  grad.addColorStop(0, color);
  grad.addColorStop(1, '#ffe08a');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x - 12, y - 54);
  ctx.quadraticCurveTo(x - 16, y - 54 - h * 0.6, x, y - 54 - h);
  ctx.quadraticCurveTo(x + 16, y - 54 - h * 0.6, x + 12, y - 54);
  ctx.closePath();
  ctx.fill();
}

function drawWallBanner(ctx, x, y, color, mark) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x - 26, y);
  ctx.lineTo(x + 26, y);
  ctx.lineTo(x + 26, y + 120);
  ctx.lineTo(x, y + 98);
  ctx.lineTo(x - 26, y + 120);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = '30px serif';
  ctx.textAlign = 'center';
  ctx.fillText(mark, x, y + 52);
}

// ------------------------------------------------------------------- fighters

// Draw one fighter as a vector figure. Pose comes from state + stateT, so the
// picture always matches the rules: a jab reaches, a kick extends, a block
// guards, a KO lies flat.
function drawFighter(ctx, f, t) {
  const pal = PALETTE[f.element];
  const s = f.state;
  const st = f.stateT;
  const dir = f.facing;
  const flash = f.flashT > 0;

  ctx.save();
  ctx.translate(f.x, f.y);
  if (s === 'down' || s === 'ko') {
    // Lying flat, head toward the centre of the arena.
    ctx.translate(0, -14);
    ctx.rotate(dir * -Math.PI / 2 * 0.94);
    ctx.translate(0, 0);
  }
  ctx.scale(dir, 1);

  const bob = s === 'idle' ? Math.sin(t * 3 + f.slot * 2) * 2 : 0;
  const walkSwing = s === 'walk' ? Math.sin(f.walkPhase) * 14 : 0;
  const crouch = s === 'block' ? 10 : s === 'jab' || s === 'kick' ? 4 : 0;
  const lean = s === 'hurt' ? -14 : s === 'jab' ? 8 : s === 'kick' ? 12 : s === 'win' ? -6 : 0;

  ctx.translate(lean, -crouch + bob);

  // Shadow (skip while lying: the floor already holds it).
  if (s !== 'down' && s !== 'ko') {
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(-lean, crouch - bob + 2, 46, 9, 0, 0, TAU);
    ctx.fill();
  }

  const hipY = -88;
  const shoulderY = -128;
  const headY = -152;

  // Back leg.
  drawLimb(ctx, 0, hipY, -walkSwing * 0.7 - (s === 'kick' ? 0 : 10), 0, pal.clothDark, 9);
  // Front leg — extends hard on a kick.
  if (s === 'kick') {
    const ext = Math.min(1, st / 0.16);
    const reach = 74 * ext;
    drawLimb(ctx, 0, hipY, reach, -26 * ext, pal.cloth, 10);
  } else {
    drawLimb(ctx, 0, hipY, walkSwing * 0.7 + 12, 0, pal.cloth, 9);
  }

  // Torso: sash + belt.
  ctx.fillStyle = flash ? '#ffffff' : pal.cloth;
  ctx.beginPath();
  ctx.moveTo(-20, shoulderY + 4);
  ctx.lineTo(20, shoulderY + 4);
  ctx.lineTo(16, hipY + 6);
  ctx.lineTo(-16, hipY + 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = flash ? '#ffffff' : pal.trim;
  ctx.fillRect(-19, hipY - 2, 38, 7);
  // Chest emblem: flame for Ember, snowflake for Frost.
  ctx.fillStyle = flash ? '#ffffff' : pal.flameHot;
  if (f.element === 'ember') {
    ctx.beginPath();
    ctx.arc(2, shoulderY + 26, 7, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(2, shoulderY + 12);
    ctx.lineTo(9, shoulderY + 26);
    ctx.lineTo(-5, shoulderY + 26);
    ctx.closePath();
    ctx.fill();
  } else {
    drawFlake(ctx, 2, shoulderY + 24, 9);
  }

  // Head + crest / hair.
  ctx.fillStyle = flash ? '#ffffff' : pal.skin;
  ctx.beginPath();
  ctx.arc(4, headY, 15, 0, TAU);
  ctx.fill();
  // Headband.
  ctx.fillStyle = flash ? '#ffffff' : pal.glow;
  ctx.fillRect(-11, headY - 8, 30, 5);
  if (f.element === 'ember') {
    // Flame crest.
    ctx.fillStyle = flash ? '#ffffff' : pal.hair;
    ctx.beginPath();
    ctx.moveTo(-8, headY - 8);
    ctx.quadraticCurveTo(-2, headY - 34, 8, headY - 26);
    ctx.quadraticCurveTo(16, headY - 14, 10, headY - 6);
    ctx.closePath();
    ctx.fill();
  } else {
    // Ice spikes.
    ctx.fillStyle = flash ? '#ffffff' : pal.hair;
    ctx.beginPath();
    ctx.moveTo(-10, headY - 6);
    ctx.lineTo(-2, headY - 30);
    ctx.lineTo(4, headY - 10);
    ctx.lineTo(10, headY - 28);
    ctx.lineTo(14, headY - 6);
    ctx.closePath();
    ctx.fill();
  }
  // Eye.
  ctx.fillStyle = '#1a1216';
  ctx.fillRect(12, headY - 3, 4, 4);

  // Back arm.
  drawLimb(ctx, -6, shoulderY + 8, -26, 34, pal.clothDark, 8);
  // Front arm — punches out on a jab, guards on a block, raises on a win.
  if (s === 'jab') {
    const ext = Math.min(1, st / 0.07);
    drawLimb(ctx, 6, shoulderY + 8, 26 + 52 * ext, -6, pal.cloth, 9);
    // Fist glow.
    ctx.fillStyle = pal.glow;
    ctx.beginPath();
    ctx.arc(26 + 52 * ext, shoulderY + 2, 9, 0, TAU);
    ctx.fill();
  } else if (s === 'block') {
    drawLimb(ctx, 6, shoulderY + 8, 22, -30, pal.cloth, 9);
    drawLimb(ctx, 6, shoulderY + 8, 24, -6, pal.clothDark, 8);
    // Guard shimmer.
    ctx.strokeStyle = f.element === 'ember' ? 'rgba(255,180,80,0.8)' : 'rgba(160,220,255,0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(30, shoulderY - 8, 26, -1.2, 1.2);
    ctx.stroke();
  } else if (s === 'win') {
    drawLimb(ctx, 6, shoulderY + 8, 10, -72, pal.cloth, 9);
  } else if (s === 'hurt') {
    drawLimb(ctx, 6, shoulderY + 8, -14, 20, pal.cloth, 9);
  } else {
    drawLimb(ctx, 6, shoulderY + 8, 22 + Math.sin(t * 3 + f.slot) * 3, 30, pal.cloth, 8);
  }

  // Element aura: embers rising off Ember, snow motes around Frost.
  if (f.element === 'ember' && s !== 'down' && s !== 'ko') {
    ctx.fillStyle = 'rgba(255, 150, 50, 0.8)';
    for (let i = 0; i < 4; i++) {
      const ay = -((t * 40 + i * 47) % 170);
      ctx.globalAlpha = 0.9 - (-ay) / 200;
      ctx.fillRect(-14 + ((i * 13 + t * 9) % 28), ay, 3, 3);
    }
    ctx.globalAlpha = 1;
  } else if (f.element === 'frost' && s !== 'down' && s !== 'ko') {
    ctx.fillStyle = 'rgba(190, 230, 255, 0.85)';
    for (let i = 0; i < 4; i++) {
      const ay = -((t * 22 + i * 53) % 160);
      ctx.globalAlpha = 0.8 - (-ay) / 220;
      drawFlake(ctx, -16 + ((i * 17 + t * 5) % 32), ay, 3);
    }
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}

function drawLimb(ctx, x1, y1, x2, y2, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function drawFlake(ctx, x, y, r) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = ctx.fillStyle;
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 3; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(-r, 0);
    ctx.lineTo(r, 0);
    ctx.stroke();
  }
  ctx.restore();
}

// ------------------------------------------------------------------ projectiles

function drawBolt(ctx, bolt, t) {
  const warm = bolt.element === 'ember';
  const color = warm ? '#ff7a1a' : '#5ec8f2';
  const hot = warm ? '#ffe08a' : '#e8fbff';
  ctx.save();
  ctx.translate(bolt.x, bolt.y);
  const dir = Math.sign(bolt.vx);
  ctx.scale(dir, 1);
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 46);
  glow.addColorStop(0, warm ? 'rgba(255,180,80,0.9)' : 'rgba(160,220,255,0.9)');
  glow.addColorStop(1, 'rgba(255,120,40,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 46, 0, TAU);
  ctx.fill();
  if (warm) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-24, -12);
    ctx.quadraticCurveTo(6, -26, 26, 0);
    ctx.quadraticCurveTo(6, 26, -24, 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = hot;
    ctx.beginPath();
    ctx.arc(8, 0, 11, 0, TAU);
    ctx.fill();
  } else {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(28, 0);
    ctx.lineTo(-16, -14);
    ctx.lineTo(-24, 0);
    ctx.lineTo(-16, 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = hot;
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(-8, -7);
    ctx.lineTo(-12, 0);
    ctx.lineTo(-8, 7);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

// ---------------------------------------------------------------------- effects

function drawParticles(ctx, particles) {
  for (const p of particles) {
    const a = clamp(p.life / p.maxLife, 0, 1);
    ctx.globalAlpha = a;
    ctx.fillStyle = p.color;
    if (p.kind === 'spark') {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.life * 9);
      ctx.fillRect(-p.size, -1.2, p.size * 2, 2.4);
      ctx.fillRect(-1.2, -p.size, 2.4, p.size * 2);
      ctx.restore();
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * a + 0.5, 0, TAU);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function drawEmbers(ctx, embers) {
  for (const e of embers) {
    ctx.globalAlpha = 0.35 + 0.4 * Math.abs(Math.sin(e.tw * 2));
    ctx.fillStyle = e.warm ? '#ffb347' : '#bfe9ff';
    ctx.fillRect(e.x, e.y, e.size, e.size);
  }
  ctx.globalAlpha = 1;
}

// ------------------------------------------------------------------------- HUD

function drawHealthBar(ctx, f, x, y, w, alignRight) {
  const frac = clamp(f.health / MAX_HEALTH, 0, 1);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  if (f.element === 'ember') {
    grad.addColorStop(0, '#ff5a1f');
    grad.addColorStop(1, '#ffb347');
  } else {
    grad.addColorStop(0, '#5ec8f2');
    grad.addColorStop(1, '#bfe9ff');
  }
  // Frame.
  ctx.fillStyle = 'rgba(10,8,14,0.85)';
  ctx.beginPath();
  ctx.moveTo(x - 6, y);
  ctx.lineTo(x + w + 6, y);
  ctx.lineTo(x + w, y + 26);
  ctx.lineTo(x, y + 26);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Fill, draining toward the centre.
  const fw = (w - 8) * frac;
  ctx.fillStyle = frac < 0.25 ? '#ff2e2e' : grad;
  if (alignRight) ctx.fillRect(x + w - 4 - fw, y + 4, fw, 18);
  else ctx.fillRect(x + 4, y + 4, fw, 18);
  // Segment ticks.
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  for (let i = 1; i < 4; i++) ctx.fillRect(x + (w * i) / 4, y + 4, 2, 18);

  // Name + round pips.
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = alignRight ? 'right' : 'left';
  ctx.fillStyle = '#fff';
  ctx.shadowColor = 'rgba(0,0,0,0.8)';
  ctx.shadowBlur = 4;
  ctx.fillText(f.name, alignRight ? x + w : x, y + 52);
  ctx.shadowBlur = 0;
  for (let i = 0; i < 2; i++) {
    ctx.beginPath();
    ctx.arc((alignRight ? x + w - 12 - i * 26 : x + 12 + i * 26), y + 66, 7, 0, TAU);
    ctx.fillStyle = i < f.roundsWon ? '#ffd166' : 'rgba(255,255,255,0.22)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

function drawMeter(ctx, f, x, y, w, alignRight) {
  const frac = clamp(f.meter / METER_MAX, 0, 1);
  ctx.fillStyle = 'rgba(10,8,14,0.85)';
  ctx.fillRect(x, y, w, 10);
  ctx.fillStyle = frac >= 1 ? '#ffe08a' : (f.element === 'ember' ? '#ff7a1a' : '#5ec8f2');
  if (frac >= 1) {
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = 10;
  }
  const fw = w * frac;
  if (alignRight) ctx.fillRect(x + w - fw, y, fw, 10);
  else ctx.fillRect(x, y, fw, 10);
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, w, 10);
  if (frac >= 1) {
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe08a';
    ctx.fillText('READY — FIREBALL', x + w / 2, y + 26);
  }
}

function drawHUD(ctx, snap) {
  const [p1, p2] = snap.fighters;
  drawHealthBar(ctx, p1, 40, 26, 480, false);
  drawHealthBar(ctx, p2, 760, 26, 480, true);
  drawMeter(ctx, p1, 40, 100, 220, false);
  drawMeter(ctx, p2, 1020, 100, 220, true);

  // Timer hexagon.
  ctx.save();
  ctx.translate(640, 44);
  ctx.fillStyle = 'rgba(10,8,14,0.9)';
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i - Math.PI / 6;
    const px = Math.cos(a) * 40;
    const py = Math.sin(a) * 40;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = snap.timer <= 10 ? '#ff5a3c' : '#fff';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(snap.timer), 0, 2);
  ctx.restore();
  ctx.textBaseline = 'alphabetic';

  // Controls reminder, small, at the bottom.
  ctx.font = '15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fillText('P1  A/D 移动 · W 跳 · S 格挡 · F 直拳 · G 重踢 · H 火球     P2  ←/→ 移动 · ↑ 跳 · ↓ 格挡 · , 直拳 · . 重踢 · / 冰锥', 640, 706);
}

function drawBanner(ctx, banner) {
  if (!banner) return;
  const p = clamp(banner.t / 0.18, 0, 1); // pop-in
  const fade = banner.t > banner.dur - 0.3 ? clamp((banner.dur - banner.t) / 0.3, 0, 1) : 1;
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.translate(640, 300);
  ctx.scale(0.7 + 0.3 * p, 0.7 + 0.3 * p);
  ctx.textAlign = 'center';
  ctx.font = '900 110px sans-serif';
  ctx.shadowColor = banner.text === 'K.O.' ? '#ff2e1f' : '#ff7a1a';
  ctx.shadowBlur = 42;
  ctx.fillStyle = banner.text === 'K.O.' ? '#ff3b28' : '#ffe9b0';
  ctx.fillText(banner.text, 0, 0);
  ctx.shadowBlur = 0;
  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(20,8,8,0.9)';
  ctx.strokeText(banner.text, 0, 0);
  if (banner.sub) {
    ctx.font = 'bold 30px sans-serif';
    ctx.fillStyle = '#fff';
    ctx.shadowColor = 'rgba(0,0,0,0.9)';
    ctx.shadowBlur = 8;
    ctx.fillText(banner.sub, 0, 52);
  }
  ctx.restore();
}

function drawTitle(ctx, snap, t) {
  ctx.fillStyle = 'rgba(12,6,18,0.55)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';
  const pulse = 1 + Math.sin(t * 2.4) * 0.02;
  ctx.save();
  ctx.translate(640, 250);
  ctx.scale(pulse, pulse);
  ctx.font = '900 118px sans-serif';
  ctx.shadowColor = '#ff7a1a';
  ctx.shadowBlur = 46;
  const grad = ctx.createLinearGradient(0, -70, 0, 30);
  grad.addColorStop(0, '#ffe08a');
  grad.addColorStop(0.5, '#ff7a1a');
  grad.addColorStop(1, '#c22e1f');
  ctx.fillStyle = grad;
  ctx.fillText('EMBER CLASH', 0, 0);
  ctx.shadowBlur = 0;
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(30,8,8,0.85)';
  ctx.strokeText('EMBER CLASH', 0, 0);
  ctx.restore();

  ctx.font = 'bold 30px sans-serif';
  ctx.fillStyle = '#bfe9ff';
  ctx.shadowColor = 'rgba(0,0,0,0.8)';
  ctx.shadowBlur = 6;
  ctx.fillText('EMBER  vs  FROST', 640, 320);
  ctx.font = '22px sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText('双人对战格斗 · 火与冰的黄昏决斗', 640, 360);
  ctx.font = 'bold 26px sans-serif';
  ctx.fillStyle = Math.sin(t * 4) > 0 ? '#ffd166' : '#fff';
  ctx.fillText('CLICK OR PRESS ENTER TO FIGHT', 640, 430);
  ctx.shadowBlur = 0;

  ctx.font = '17px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText('P1 — A/D 移动 · W 跳 · S 格挡 · F 直拳 · G 重踢 · H 火球', 640, 500);
  ctx.fillText('P2 — ←/→ 移动 · ↑ 跳 · ↓ 格挡 · , 直拳 · . 重踢 · / 冰锥', 640, 528);
  ctx.fillText('先赢两回合者胜 · 气满可放远程招', 640, 556);
}

function drawMatchEnd(ctx, snap) {
  const w = snap.winner;
  ctx.fillStyle = 'rgba(12,6,18,0.6)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';
  ctx.font = '900 92px sans-serif';
  ctx.shadowColor = w.element === 'ember' ? '#ff7a1a' : '#5ec8f2';
  ctx.shadowBlur = 40;
  ctx.fillStyle = '#ffe9b0';
  ctx.fillText(`${w.name} WINS`, 640, 250);
  ctx.shadowBlur = 0;
  ctx.font = '28px sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText('CHAMPION OF THE EMBER ARENA', 640, 305);
  ctx.font = '22px sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText('CLICK OR PRESS ENTER FOR A REMATCH', 640, 360);
}

// --------------------------------------------------------------------- painter

export class Painter {
  draw(ctx, snap, t) {
    ctx.clearRect(0, 0, VIEW.w, VIEW.h);
    ctx.save();
    // Screen shake: trauma squared, a few pixels at most.
    const mag = snap.shake * snap.shake * 11;
    if (mag > 0.2) {
      ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
    }
    drawSky(ctx, t);
    drawArena(ctx, t);
    drawEmbers(ctx, snap.embers);
    for (const bolt of snap.bolts) drawBolt(ctx, bolt, t);
    // Draw the loser first so the winner stands in front on a KO.
    const ordered = [...snap.fighters].sort((a, b) => (a.state === 'down' || a.state === 'ko' ? -1 : 0) - (b.state === 'down' || b.state === 'ko' ? -1 : 0));
    for (const f of ordered) drawFighter(ctx, f, t);
    drawParticles(ctx, snap.particles);
    ctx.restore();

    if (snap.phase !== 'title') drawHUD(ctx, snap);
    drawBanner(ctx, snap.banner);
    if (snap.phase === 'title') drawTitle(ctx, snap, t);
    if (snap.phase === 'matchEnd') drawMatchEnd(ctx, snap);
  }
}
