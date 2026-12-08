// shots.js — scripted scenes for the four screenshots.
// Each scene drives the REAL game state (same world, same renderer),
// with a fixed seed and a fixed setup, so the shots are true renders.

import { PITCH, MATCH_SECONDS } from './data.js';
import { PITCH_CX, PITCH_CY, startMatch } from './world.js';

function placePlayers(state, spots) {
  // spots: { name: [x, y, face] }
  for (const p of state.players) {
    const s = spots[p.name];
    if (!s) continue;
    p.x = s[0];
    p.y = s[1];
    p.face = s[2] === undefined ? p.face : s[2];
    p.vx = 0;
    p.vy = 0;
  }
}

function setBall(state, x, y, vx, vy, vz) {
  state.ball.x = x;
  state.ball.y = y;
  state.ball.z = 0;
  state.ball.vx = vx || 0;
  state.ball.vy = vy || 0;
  state.ball.vz = vz || 0;
  state.ball.owner = null;
}

export function stageShot(state, name) {
  // Start from a fresh match so every scene is deterministic.
  startMatch(state);
  state.phaseTimer = 0;

  if (name === 'start') {
    state.phase = 'title';
    state.time = 1.2;
    return true;
  }

  if (name === 'play') {
    state.phase = 'play';
    state.score.mochi = 1;
    state.score.kiko = 0;
    state.clock = 83; // 01:23 left, mid-match
    state.time = 4.0;
    state.crowdExcitement = 0.55;
    placePlayers(state, {
      // Suki ahead-right of Mochi, inside the pass cone, so the pass lane shows.
      Mochi: [PITCH_CX - 30, PITCH_CY + 40, 0],
      Suki: [PITCH_CX + 230, PITCH_CY - 70, 0.3],
      Tama: [PITCH.x + 220, PITCH_CY + 90, 0],
      Kiko: [PITCH_CX + 180, PITCH_CY + 140, Math.PI],
      Milo: [PITCH_CX + 330, PITCH_CY + 110, Math.PI],
      Nala: [PITCH.x + PITCH.w - 130, PITCH_CY - 40, Math.PI],
    });
    // Mochi dribbling the ball toward Kiko's goal, mid-sprint so the
    // stamina bar reads part-full, shot half-charged.
    const mochi = state.players.find((p) => p.name === 'Mochi');
    state.ball.owner = mochi;
    state.ball.x = PITCH_CX - 10;
    state.ball.y = PITCH_CY + 40;
    state.controlledIndex = state.players.indexOf(mochi);
    for (const p of state.players) p.controlled = false;
    mochi.controlled = true;
    mochi.stamina = 55;
    state.shotCharge = 0.65;
    return true;
  }

  if (name === 'feature') {
    // The goal moment: ball in the net, GOAL banner, crowd roaring.
    state.phase = 'goal';
    state.phaseTimer = 1.6;
    state.score.mochi = 2;
    state.score.kiko = 0;
    state.clock = 61;
    state.time = 6.0;
    state.lastGoalTeam = 'mochi';
    state.crowdExcitement = 1;
    placePlayers(state, {
      Mochi: [PITCH.x + PITCH.w - 260, PITCH_CY - 70, 0],
      Suki: [PITCH.x + PITCH.w - 420, PITCH_CY + 120, 0.4],
      Tama: [PITCH_CX, PITCH_CY - 150, 0],
      Kiko: [PITCH.x + PITCH.w - 220, PITCH_CY + 110, Math.PI],
      Milo: [PITCH.x + PITCH.w - 480, PITCH_CY - 40, Math.PI],
      Nala: [PITCH.x + PITCH.w - 60, PITCH_CY + 60, Math.PI],
    });
    // The rising shot: ball still climbing into the net, trail behind it.
    setBall(state, PITCH.x + PITCH.w + 10, PITCH_CY + 10, 0, 0, 140);
    state.ball.z = 70;
    state.ball.trail = [
      { x: PITCH.x + PITCH.w - 180, y: PITCH_CY + 42, z: 8 },
      { x: PITCH.x + PITCH.w - 120, y: PITCH_CY + 30, z: 30 },
      { x: PITCH.x + PITCH.w - 60, y: PITCH_CY + 18, z: 52 },
    ];
    return true;
  }

  if (name === 'end') {
    state.phase = 'end';
    state.score.mochi = 3;
    state.score.kiko = 1;
    state.clock = 0;
    state.winner = 'mochi';
    state.time = 8.0;
    placePlayers(state, {
      Mochi: [PITCH_CX - 60, PITCH_CY, 0],
      Suki: [PITCH_CX - 200, PITCH_CY - 90, 0.3],
      Tama: [PITCH_CX - 200, PITCH_CY + 90, -0.3],
      Kiko: [PITCH_CX + 180, PITCH_CY - 80, Math.PI],
      Milo: [PITCH_CX + 180, PITCH_CY + 80, Math.PI],
      Nala: [PITCH_CX + 320, PITCH_CY, Math.PI],
    });
    setBall(state, PITCH_CX, PITCH_CY, 0, 0, 0);
    return true;
  }

  return false;
}

export const SHOT_NAMES = ['start', 'play', 'feature', 'end'];
export { MATCH_SECONDS };
