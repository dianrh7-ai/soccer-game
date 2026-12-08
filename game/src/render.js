// render.js — every pixel the game draws: stands, crowd, pitch, goals,
// cat players, ball, banners and the title / end screens.

import {
  CANVAS_W, CANVAS_H, PITCH, GOAL_MOUTH, GOAL_DEPTH, TEAMS, CROWD_COLOURS,
  BALL_RADIUS,
} from './data.js';
import { mulberry32, formatClock } from './random.js';
import { PITCH_CX, PITCH_CY, passTarget } from './world.js';

// Fixed crowd seats, generated once from a seed so every run looks the same.
const CROWD = [];
{
  const rng = mulberry32(777);
  const ring = 26;
  for (let x = 30; x < CANVAS_W - 20; x += 34) {
    for (const y of [28, 58]) {
      CROWD.push({ x: x + rng() * 8, y, c: CROWD_COLOURS[Math.floor(rng() * CROWD_COLOURS.length)], p: rng() * 6 });
    }
  }
  for (let x = 30; x < CANVAS_W - 20; x += 34) {
    CROWD.push({ x: x + rng() * 8, y: 692, c: CROWD_COLOURS[Math.floor(rng() * CROWD_COLOURS.length)], p: rng() * 6 });
  }
  for (let y = 130; y < 640; y += 34) {
    CROWD.push({ x: 26, y, c: CROWD_COLOURS[Math.floor(rng() * CROWD_COLOURS.length)], p: rng() * 6 });
    CROWD.push({ x: CANVAS_W - 26, y, c: CROWD_COLOURS[Math.floor(rng() * CROWD_COLOURS.length)], p: rng() * 6 });
  }
  void ring;
}

function drawCrowd(ctx, state) {
  const excitement = state.crowdExcitement;
  for (const fan of CROWD) {
    const bounce = Math.abs(Math.sin(state.time * 9 + fan.p)) * excitement * 9;
    ctx.fillStyle = fan.c;
    ctx.beginPath();
    ctx.arc(fan.x, fan.y - bounce, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.arc(fan.x, fan.y + 5, 5, 0, Math.PI);
    ctx.fill();
  }
}

function drawPitch(ctx) {
  // Grass with mowing stripes.
  ctx.fillStyle = '#2e9e4f';
  ctx.fillRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  for (let i = 0; i < 10; i++) {
    if (i % 2 === 0) continue;
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(PITCH.x + (i * PITCH.w) / 10, PITCH.y, PITCH.w / 10, PITCH.h);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 3;
  // Boundary.
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(PITCH_CX, PITCH.y);
  ctx.lineTo(PITCH_CX, PITCH.y + PITCH.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH_CX, PITCH_CY, 80, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(PITCH_CX, PITCH_CY, 5, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes.
  const boxW = 130;
  const boxH = 300;
  ctx.strokeRect(PITCH.x, PITCH_CY - boxH / 2, boxW, boxH);
  ctx.strokeRect(PITCH.x + PITCH.w - boxW, PITCH_CY - boxH / 2, boxW, boxH);
  const sixW = 55;
  const sixH = 170;
  ctx.strokeRect(PITCH.x, PITCH_CY - sixH / 2, sixW, sixH);
  ctx.strokeRect(PITCH.x + PITCH.w - sixW, PITCH_CY - sixH / 2, sixW, sixH);
  // Penalty spots.
  ctx.beginPath();
  ctx.arc(PITCH.x + 92, PITCH_CY, 4, 0, Math.PI * 2);
  ctx.arc(PITCH.x + PITCH.w - 92, PITCH_CY, 4, 0, Math.PI * 2);
  ctx.fill();
}

function drawGoals(ctx) {
  const gy0 = PITCH_CY - GOAL_MOUTH / 2;
  const gy1 = PITCH_CY + GOAL_MOUTH / 2;
  for (const side of [0, 1]) {
    const x0 = side === 0 ? PITCH.x - GOAL_DEPTH : PITCH.x + PITCH.w;
    const x1 = side === 0 ? PITCH.x : PITCH.x + PITCH.w + GOAL_DEPTH;
    // Net.
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(Math.min(x0, x1), gy0, GOAL_DEPTH, GOAL_MOUTH);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    for (let gx = Math.min(x0, x1); gx <= Math.max(x0, x1); gx += 8) {
      ctx.beginPath();
      ctx.moveTo(gx, gy0);
      ctx.lineTo(gx, gy1);
      ctx.stroke();
    }
    for (let gy = gy0; gy <= gy1; gy += 10) {
      ctx.beginPath();
      ctx.moveTo(Math.min(x0, x1), gy);
      ctx.lineTo(Math.max(x0, x1), gy);
      ctx.stroke();
    }
    // Posts and crossbar.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x1, gy0);
    ctx.lineTo(x0, gy0);
    ctx.lineTo(x0, gy1);
    ctx.lineTo(x1, gy1);
    ctx.stroke();
  }
}

function drawCat(ctx, p, team) {
  const r = 16;
  // Controlled-player marker.
  if (p.controlled) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r + 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - r - 20);
    ctx.lineTo(p.x - 7, p.y - r - 30);
    ctx.lineTo(p.x + 7, p.y - r - 30);
    ctx.closePath();
    ctx.fill();
  }
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + r - 2, r * 0.9, r * 0.35, 0, 0, Math.PI * 2);
  ctx.fill();
  // Ears.
  ctx.fillStyle = team.colour;
  ctx.strokeStyle = team.dark;
  ctx.lineWidth = 2;
  const ear = 9;
  ctx.beginPath();
  ctx.moveTo(p.x - r + 4, p.y - r + 6);
  ctx.lineTo(p.x - r + 2, p.y - r - ear);
  ctx.lineTo(p.x - r + 13, p.y - r + 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(p.x + r - 4, p.y - r + 6);
  ctx.lineTo(p.x + r - 2, p.y - r - ear);
  ctx.lineTo(p.x + r - 13, p.y - r + 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Body.
  ctx.fillStyle = team.colour;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.dark;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // Face: eyes look toward the facing direction.
  const ex = Math.cos(p.face) * 5;
  const ey = Math.sin(p.face) * 5;
  ctx.fillStyle = '#1f2937';
  ctx.beginPath();
  ctx.arc(p.x - 5 + ex, p.y - 3 + ey, 2.2, 0, Math.PI * 2);
  ctx.arc(p.x + 5 + ex, p.y - 3 + ey, 2.2, 0, Math.PI * 2);
  ctx.fill();
  // Nose + whiskers.
  ctx.fillStyle = '#f472b6';
  ctx.beginPath();
  ctx.arc(p.x + ex * 0.6, p.y + 3 + ey * 0.6, 2, 0, Math.PI * 2);
  ctx.fill();
  // Name tag.
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillText(p.name, p.x + 1, p.y + r + 15);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(p.name, p.x, p.y + r + 14);
  // Stamina bar above the cat, so the system reads on the canvas itself.
  const barW = 34;
  const barH = 5;
  const bx = p.x - barW / 2;
  const byBar = p.y - r - 14;
  ctx.fillStyle = 'rgba(15,23,42,0.8)';
  ctx.fillRect(bx - 1, byBar - 1, barW + 2, barH + 2);
  ctx.fillStyle = p.stamina < 25 ? '#ef4444' : p.stamina < 55 ? '#f59e0b' : '#22c55e';
  ctx.fillRect(bx, byBar, barW * Math.max(0, p.stamina / 100), barH);
  if (p.controlled) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.strokeRect(bx - 1, byBar - 1, barW + 2, barH + 2);
  }
}

function drawBall(ctx, ball) {
  // Flight trail: fading ghosts of where the ball has been.
  const trail = ball.trail || [];
  for (let i = 0; i < trail.length; i++) {
    const t = trail[i];
    const f = (i + 1) / trail.length;
    ctx.fillStyle = 'rgba(255,255,255,' + (f * 0.35).toFixed(2) + ')';
    ctx.beginPath();
    ctx.arc(t.x, t.y - t.z, BALL_RADIUS * 0.55 * f + 2, 0, Math.PI * 2);
    ctx.fill();
  }
  const shadowScale = 1 - Math.min(0.5, ball.z / 260);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 4, BALL_RADIUS * shadowScale + 3, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  const by = ball.y - ball.z;
  const r = BALL_RADIUS + Math.min(4, ball.z / 90);
  // Yellow halo so the ball reads against the green even at contact-sheet size.
  ctx.strokeStyle = 'rgba(253,230,138,0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(ball.x, by, r + 4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, by, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1f2937';
  ctx.lineWidth = 3;
  ctx.stroke();
  // Soccer-ball patches: centre pentagon plus five spots.
  ctx.fillStyle = '#1f2937';
  ctx.beginPath();
  ctx.arc(ball.x, by, r * 0.28, 0, Math.PI * 2);
  ctx.fill();
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2 - Math.PI / 2;
    ctx.beginPath();
    ctx.arc(ball.x + Math.cos(a) * r * 0.72, by + Math.sin(a) * r * 0.72, r * 0.14, 0, Math.PI * 2);
    ctx.fill();
  }
  // Motion streak when the ball is fast.
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 320) {
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(ball.x, by);
    ctx.lineTo(ball.x - (ball.vx / speed) * 64, by - (ball.vy / speed) * 64);
    ctx.stroke();
  }
}

// Dashed pass lane from the ball to the team-mate a SPACE kick would find.
function drawPassLane(ctx, state) {
  const kicker = state.ball.owner;
  if (!kicker) return;
  const target = passTarget(state, kicker);
  if (!target) return;
  const x0 = state.ball.x;
  const y0 = state.ball.y - state.ball.z;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(target.x, target.y);
  ctx.stroke();
  ctx.setLineDash([]);
  const a = Math.atan2(target.y - y0, target.x - x0);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(target.x, target.y);
  ctx.lineTo(target.x - Math.cos(a - 0.45) * 16, target.y - Math.sin(a - 0.45) * 16);
  ctx.lineTo(target.x - Math.cos(a + 0.45) * 16, target.y - Math.sin(a + 0.45) * 16);
  ctx.closePath();
  ctx.fill();
  // Pulsing ring on the team-mate who will receive the pass.
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(target.x, target.y, 24 + Math.sin(state.time * 6) * 3, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

// Charged-shot power meter above the ball, while SPACE is held.
function drawShotPower(ctx, state) {
  const charge = state.shotCharge || 0;
  if (charge <= 0.05) return;
  const ball = state.ball;
  const w = 130;
  const h = 14;
  const x = ball.x - w / 2;
  const y = ball.y - ball.z - 66;
  ctx.fillStyle = 'rgba(15,23,42,0.85)';
  ctx.beginPath();
  ctx.roundRect(x - 4, y - 4, w + 8, h + 8, 6);
  ctx.fill();
  ctx.fillStyle = '#334155';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = charge < 0.5 ? '#22c55e' : charge < 0.85 ? '#f59e0b' : '#ef4444';
  ctx.fillRect(x, y, w * charge, h);
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('SHOT POWER ' + Math.round(charge * 100) + '%', ball.x, y - 8);
}

function drawScoreStrip(ctx, state) {
  const w = 520;
  const h = 44;
  const x = PITCH_CX - w / 2;
  const y = 6;
  ctx.fillStyle = 'rgba(15,23,42,0.92)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f59e0b';
  ctx.fillText('MOCHI', x + 72, y + 29);
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('KIKO', x + w - 132, y + 29);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(state.score.mochi + '  —  ' + state.score.kiko, PITCH_CX - 28, y + 29);
  // Clock in its own chip inside the strip so the crowd never covers it.
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.roundRect(x + w - 78, y + 7, 68, 30, 7);
  ctx.fill();
  ctx.font = 'bold 17px monospace';
  ctx.fillStyle = '#fde68a';
  ctx.fillText(formatClock(state.clock), x + w - 44, y + 29);
}

function banner(ctx, lines, sub) {
  ctx.fillStyle = 'rgba(15,23,42,0.72)';
  ctx.fillRect(0, 250, CANVAS_W, 150);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText(lines, CANVAS_W / 2, 320);
  if (sub) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(sub, CANVAS_W / 2, 368);
  }
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(10,20,12,0.62)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 84px sans-serif';
  ctx.fillText('PURR LEAGUE', CANVAS_W / 2, 220);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText('Mochi  vs  Kiko  —  Cat Soccer Final', CANVAS_W / 2, 278);
  ctx.font = '20px sans-serif';
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText('3 v 3  •  2-minute match  •  Most goals wins', CANVAS_W / 2, 322);
  ctx.fillText('WASD / Arrows — move   •   SPACE hold — charge shot, release — pass / shoot   •   CLICK — switch team-mate', CANVAS_W / 2, 360);
  ctx.fillText('SHIFT — sprint (stamina)   •   P — pause', CANVAS_W / 2, 392);
  ctx.fillStyle = '#f59e0b';
  ctx.font = 'bold 28px sans-serif';
  const pulse = 0.85 + Math.sin(state.time * 4) * 0.15;
  ctx.globalAlpha = pulse;
  ctx.fillText('Press ENTER or CLICK to kick off!', CANVAS_W / 2, 452);
  ctx.globalAlpha = 1;
  // Team line-up chips.
  ctx.font = 'bold 18px sans-serif';
  ctx.fillStyle = '#f59e0b';
  ctx.fillText('MOCHI — Mochi, Suki, Tama', CANVAS_W / 2 - 230, 510);
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('KIKO — Kiko, Milo, Nala', CANVAS_W / 2 + 230, 510);
}

function drawEnd(ctx, state) {
  ctx.fillStyle = 'rgba(10,20,12,0.72)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 72px sans-serif';
  ctx.fillText('FULL TIME!', CANVAS_W / 2, 230);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText(
    'Mochi ' + state.score.mochi + '  —  ' + state.score.kiko + ' Kiko',
    CANVAS_W / 2,
    310,
  );
  let verdict;
  let colour = '#ffffff';
  if (state.winner === 'mochi') {
    verdict = 'MOCHI WINS!  Purr-fect victory!';
    colour = '#f59e0b';
  } else if (state.winner === 'kiko') {
    verdict = 'KIKO WINS!  The grey cats take it!';
    colour = '#94a3b8';
  } else {
    verdict = 'A DRAW!  Honours even in the Purr League.';
  }
  ctx.fillStyle = colour;
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(verdict, CANVAS_W / 2, 378);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '22px sans-serif';
  ctx.fillText('Press ENTER or CLICK to play again', CANVAS_W / 2, 440);
}

export function drawScene(ctx, state) {
  // Stands background.
  ctx.fillStyle = '#14532d';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  drawCrowd(ctx, state);
  drawPitch(ctx);
  drawGoals(ctx);
  // Players, sorted so lower ones draw on top.
  const sorted = [...state.players].sort((a, b) => a.y - b.y);
  for (const p of sorted) drawCat(ctx, p, TEAMS[p.team]);
  drawBall(ctx, state.ball);
  drawScoreStrip(ctx, state);
  // Visible depth: pass lane and charged-shot power while the controlled
  // cat owns the ball, plus the SHOT! flash right after a shot.
  if (
    (state.phase === 'play' || state.phase === 'kickoff') &&
    state.ball.owner && state.ball.owner.controlled
  ) {
    drawPassLane(ctx, state);
    drawShotPower(ctx, state);
  }
  if (state.shotFlash > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, state.shotFlash);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 40px sans-serif';
    ctx.fillText('SHOT!', CANVAS_W / 2, 116);
    ctx.restore();
  }

  if (state.phase === 'title') drawTitle(ctx, state);
  if (state.phase === 'goal') {
    const team = TEAMS[state.lastGoalTeam];
    banner(ctx, 'GOAL!  Meow!', team.name + ' scores — ' + state.score.mochi + ' : ' + state.score.kiko);
  }
  if (state.phase === 'kickoff' && state.time > 0.2) {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(15,23,42,0.75)';
    ctx.fillRect(PITCH_CX - 130, PITCH_CY - 110, 260, 52);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('KICK-OFF', PITCH_CX, PITCH_CY - 74);
  }
  if (state.phase === 'end') drawEnd(ctx, state);
}
