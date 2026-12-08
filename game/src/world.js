// world.js — the match simulation: players, ball physics, AI, goals, clock.
// Pure game logic; drawing lives in render.js, input in input.js.

import {
  PITCH, GOAL_MOUTH, GOAL_DEPTH, MATCH_SECONDS, GOAL_CELEBRATION_SECONDS,
  KICKOFF_FREEZE_SECONDS, PLAYER_RADIUS, BALL_RADIUS, WALK_SPEED,
  SPRINT_SPEED, AI_SPEED, DRIBBLE_PULL, KICK_COOLDOWN, PASS_POWER,
  SHOT_POWER, SHOT_RISE, BALL_FRICTION, BALL_GRAVITY, STAMINA_MAX,
  STAMINA_DRAIN_PER_SECOND, STAMINA_REGEN_PER_SECOND, STAMINA_LOW,
  STEAL_CHANCE_PER_SECOND, AI_THINK_SECONDS, TEAMS,
} from './data.js';
import { mulberry32, clamp, distance, angleTo } from './random.js';

export const PITCH_CX = PITCH.x + PITCH.w / 2;
export const PITCH_CY = PITCH.y + PITCH.h / 2;

export function goalLineX(teamId) {
  // The goal a team DEFENDS: Mochi defends the left line, Kiko the right.
  return teamId === 'mochi' ? PITCH.x : PITCH.x + PITCH.w;
}

export function attackGoalX(teamId) {
  return teamId === 'mochi' ? PITCH.x + PITCH.w : PITCH.x;
}

export function createMatch(seed) {
  const rng = mulberry32(seed || 20261207);
  const state = {
    phase: 'title', // title | kickoff | play | goal | end
    rng,
    seed: seed || 20261207,
    players: [],
    ball: { x: PITCH_CX, y: PITCH_CY, z: 0, vx: 0, vy: 0, vz: 0, owner: null, trail: [] },
    score: { mochi: 0, kiko: 0 },
    clock: MATCH_SECONDS,
    controlledIndex: 0,
    phaseTimer: 0,
    lastGoalTeam: null,
    goalScorer: null,
    crowdExcitement: 0.3,
    winner: null,
    events: [],
    time: 0,
    shotCharge: 0, // 0..1: SPACE held while the controlled cat owns the ball
    shotFlash: 0, // seconds left to show the SHOT! label after a shot
  };
  for (const teamId of ['mochi', 'kiko']) {
    const team = TEAMS[teamId];
    team.cats.forEach((cat) => {
      state.players.push({
        team: teamId,
        name: cat.name,
        role: cat.role,
        homeX: cat.spot[0],
        homeY: cat.spot[1],
        x: cat.spot[0],
        y: cat.spot[1],
        vx: 0,
        vy: 0,
        face: team.attacksRight ? 0 : Math.PI,
        stamina: STAMINA_MAX,
        kickCooldown: 0,
        aiTimer: rng() * AI_THINK_SECONDS,
        targetX: cat.spot[0],
        targetY: cat.spot[1],
        controlled: false,
        bob: rng() * Math.PI * 2,
      });
    });
  }
  state.players[0].controlled = true;
  return state;
}

export function controlledPlayer(state) {
  return state.players[state.controlledIndex];
}

function resetPositions(state, kickoffTeamId) {
  for (const p of state.players) {
    p.x = p.homeX;
    p.y = p.homeY;
    p.vx = 0;
    p.vy = 0;
    p.stamina = STAMINA_MAX;
    p.kickCooldown = 0;
    p.face = p.team === 'mochi' ? 0 : Math.PI;
  }
  const striker = state.players.find(
    (p) => p.team === kickoffTeamId && p.role === 'Striker',
  );
  state.ball.x = PITCH_CX;
  state.ball.y = PITCH_CY;
  state.ball.z = 0;
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.ball.vz = 0;
  state.ball.owner = striker || null;
  state.ball.trail = [];
  state.shotCharge = 0;
  state.shotFlash = 0;
  // The kickoff striker stands just behind the ball.
  if (striker) {
    striker.x = PITCH_CX - (kickoffTeamId === 'mochi' ? 26 : -26);
    striker.y = PITCH_CY;
  }
}

export function startMatch(state) {
  state.score.mochi = 0;
  state.score.kiko = 0;
  state.clock = MATCH_SECONDS;
  state.lastGoalTeam = null;
  state.goalScorer = null;
  state.winner = null;
  state.crowdExcitement = 0.3;
  state.controlledIndex = 0;
  for (const p of state.players) p.controlled = false;
  state.players[0].controlled = true;
  resetPositions(state, 'mochi');
  state.phase = 'kickoff';
  state.phaseTimer = KICKOFF_FREEZE_SECONDS;
  state.events.push('whistle');
}

export function teamHasBall(state, teamId) {
  return !!state.ball.owner && state.ball.owner.team === teamId;
}

function nearestTeammateToBall(state, teamId) {
  let best = null;
  let bestD = Infinity;
  for (const p of state.players) {
    if (p.team !== teamId) continue;
    const d = distance(p.x, p.y, state.ball.x, state.ball.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

export function passTarget(state, kicker) {
  // Nearest team-mate roughly ahead of the kicker's facing direction.
  let best = null;
  let bestScore = Infinity;
  for (const p of state.players) {
    if (p.team !== kicker.team || p === kicker) continue;
    const d = distance(kicker.x, kicker.y, p.x, p.y);
    if (d > 560) continue;
    const a = angleTo(kicker.x, kicker.y, p.x, p.y);
    let diff = Math.abs(a - kicker.face);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (diff > 1.15) continue; // outside the forward cone
    const score = d + diff * 220;
    if (score < bestScore) {
      bestScore = score;
      best = p;
    }
  }
  return best;
}

// passBall: a pass travels to the team-mate ahead — firm, flat, catchable.
export function passBall(state, kicker, target) {
  const ball = state.ball;
  const tx = target.x + target.vx * 0.25;
  const ty = target.y + target.vy * 0.25;
  const a = angleTo(ball.x, ball.y, tx, ty);
  ball.vx = Math.cos(a) * PASS_POWER;
  ball.vy = Math.sin(a) * PASS_POWER;
  ball.vz = 0;
  ball.owner = null;
  kicker.kickCooldown = KICK_COOLDOWN;
  kicker.face = a;
  state.shotCharge = 0;
  state.events.push('pass');
}

// shootBall: a shot rises toward goal. A controlled player's shot is
// charged by holding SPACE (shotCharge 0..1): harder and higher.
export function shootBall(state, kicker) {
  const ball = state.ball;
  const gx = attackGoalX(kicker.team);
  const gy = PITCH_CY + (state.rng() - 0.5) * (GOAL_MOUTH - 50);
  const charge = kicker.controlled ? (state.shotCharge || 0) : 1;
  const power = SHOT_POWER * (0.55 + 0.45 * charge);
  const rise = SHOT_RISE * (0.4 + 0.6 * charge);
  const a = angleTo(ball.x, ball.y, gx, gy);
  ball.vx = Math.cos(a) * power;
  ball.vy = Math.sin(a) * power;
  ball.vz = rise;
  ball.owner = null;
  kicker.kickCooldown = KICK_COOLDOWN;
  kicker.face = a;
  state.shotCharge = 0;
  state.shotFlash = 1.2;
  state.events.push('shot');
}

export function kickBall(state, kicker) {
  if (kicker.kickCooldown > 0) return false;
  const ball = state.ball;
  const d = distance(kicker.x, kicker.y, ball.x, ball.y);
  const canKick = ball.owner === kicker || (ball.owner === null && d < 34 && ball.z < 30);
  if (!canKick) return false;

  const target = passTarget(state, kicker);
  const gx = attackGoalX(kicker.team);
  if (target && distance(kicker.x, kicker.y, gx, PITCH_CY) > 240) {
    passBall(state, kicker, target);
  } else {
    shootBall(state, kicker);
  }
  return true;
}

export function switchControlToNearest(state, x, y) {
  let best = null;
  let bestD = Infinity;
  for (let i = 0; i < state.players.length; i++) {
    const p = state.players[i];
    if (p.team !== 'mochi') continue;
    const d = distance(p.x, p.y, x, y);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  if (best !== null && best !== state.controlledIndex) {
    state.players[state.controlledIndex].controlled = false;
    state.controlledIndex = best;
    state.players[best].controlled = true;
    state.events.push('click');
  }
}

function movePlayer(state, p, tx, ty, speed, dt) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.sqrt(dx * dx + dy * dy);
  if (d < 4) {
    p.vx *= 0.8;
    p.vy *= 0.8;
    return;
  }
  const nx = dx / d;
  const ny = dy / d;
  p.vx = nx * speed;
  p.vy = ny * speed;
  p.face = Math.atan2(ny, nx);
}

function clampToPitch(p) {
  p.x = clamp(p.x, PITCH.x + PLAYER_RADIUS, PITCH.x + PITCH.w - PLAYER_RADIUS);
  p.y = clamp(p.y, PITCH.y + PLAYER_RADIUS, PITCH.y + PITCH.h - PLAYER_RADIUS);
}

function thinkAI(state, p) {
  const ball = state.ball;
  const ownGoalX = goalLineX(p.team);
  const atkGoalX = attackGoalX(p.team);
  const myTeamHasBall = teamHasBall(state, p.team);
  const oppHasBall = !!ball.owner && ball.owner.team !== p.team;
  const nearestMine = nearestTeammateToBall(state, p.team);
  const isNearest = nearestMine === p;

  if (ball.owner === p) {
    // Dribbling: run at the goal, shoot when close, pass when a mate is open.
    const dGoal = distance(p.x, p.y, atkGoalX, PITCH_CY);
    if (dGoal < 270) {
      kickBall(state, p);
      p.targetX = atkGoalX;
      p.targetY = PITCH_CY;
    } else {
      const mate = passTarget(state, p);
      if (mate && state.rng() < 0.35) {
        kickBall(state, p);
      }
      p.targetX = atkGoalX;
      p.targetY = PITCH_CY + (state.rng() - 0.5) * 220;
    }
    return;
  }

  if (myTeamHasBall) {
    // Support: push up into space, shifted toward the ball.
    p.targetX = p.homeX + (ball.x - p.homeX) * 0.35;
    p.targetY = p.homeY + (ball.y - p.homeY) * 0.35;
    return;
  }

  if (oppHasBall || ball.owner === null) {
    if (p.role === 'Defender') {
      // Stay goal-side between the ball and our own goal.
      const gx = ownGoalX + (p.team === 'mochi' ? 95 : -95);
      p.targetX = gx + (ball.x - gx) * 0.25;
      p.targetY = PITCH_CY + (ball.y - PITCH_CY) * 0.45;
      return;
    }
    if (isNearest) {
      p.targetX = ball.x;
      p.targetY = ball.y;
      return;
    }
    p.targetX = p.homeX + (ball.x - p.homeX) * 0.25;
    p.targetY = p.homeY + (ball.y - p.homeY) * 0.25;
  }
}

function updateBall(state, dt) {
  const ball = state.ball;
  if (ball.owner) {
    // Dribble: the ball rides just ahead of its owner.
    const o = ball.owner;
    const aheadX = o.x + Math.cos(o.face) * 20;
    const aheadY = o.y + Math.sin(o.face) * 20;
    ball.x += (aheadX - ball.x) * Math.min(1, dt * 14);
    ball.y += (aheadY - ball.y) * Math.min(1, dt * 14);
    ball.vx = o.vx * DRIBBLE_PULL;
    ball.vy = o.vy * DRIBBLE_PULL;
    ball.z = 0;
    ball.vz = 0;
    ball.trail.length = 0; // no flight trail while the ball is dribbled

    // A nearby opponent can steal it.
    for (const p of state.players) {
      if (p.team === o.team) continue;
      if (distance(p.x, p.y, ball.x, ball.y) < 22) {
        if (state.rng() < STEAL_CHANCE_PER_SECOND * dt) {
          ball.owner = null;
          ball.vx = (state.rng() - 0.5) * 260;
          ball.vy = (state.rng() - 0.5) * 260;
          state.events.push('steal');
          break;
        }
      }
    }
    return;
  }

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;
  // Remember the flight path so the renderer can draw a visible trail.
  ball.trail.push({ x: ball.x, y: ball.y, z: ball.z });
  if (ball.trail.length > 12) ball.trail.shift();
  if (ball.z > 0) ball.vz -= BALL_GRAVITY * dt;
  if (ball.z <= 0) {
    if (ball.vz < -140) {
      ball.vz = -ball.vz * 0.35;
      state.events.push('bounce');
    } else {
      ball.z = 0;
      ball.vz = 0;
    }
  }
  const retain = Math.pow(BALL_FRICTION, dt);
  ball.vx *= retain;
  ball.vy *= retain;
  if (Math.abs(ball.vx) < 4) ball.vx = 0;
  if (Math.abs(ball.vy) < 4) ball.vy = 0;

  // A slow, low ball near a player is picked up (dribble starts).
  if (ball.z < 24 && Math.hypot(ball.vx, ball.vy) < 190) {
    for (const p of state.players) {
      if (distance(p.x, p.y, ball.x, ball.y) < 24) {
        ball.owner = p;
        break;
      }
    }
  }

  // Walls: bounce everywhere except through the goal mouths.
  const inMouth = Math.abs(ball.y - PITCH_CY) < GOAL_MOUTH / 2;
  if (ball.x < PITCH.x + BALL_RADIUS && !inMouth) {
    ball.x = PITCH.x + BALL_RADIUS;
    ball.vx = Math.abs(ball.vx) * 0.55;
    state.events.push('bounce');
  }
  if (ball.x > PITCH.x + PITCH.w - BALL_RADIUS && !inMouth) {
    ball.x = PITCH.x + PITCH.w - BALL_RADIUS;
    ball.vx = -Math.abs(ball.vx) * 0.55;
    state.events.push('bounce');
  }
  if (ball.y < PITCH.y + BALL_RADIUS) {
    ball.y = PITCH.y + BALL_RADIUS;
    ball.vy = Math.abs(ball.vy) * 0.55;
  }
  if (ball.y > PITCH.y + PITCH.h - BALL_RADIUS) {
    ball.y = PITCH.y + PITCH.h - BALL_RADIUS;
    ball.vy = -Math.abs(ball.vy) * 0.55;
  }
  // Inside the net: stop the ball gently.
  if (ball.x < PITCH.x - GOAL_DEPTH) {
    ball.x = PITCH.x - GOAL_DEPTH;
    ball.vx = 0;
  }
  if (ball.x > PITCH.x + PITCH.w + GOAL_DEPTH) {
    ball.x = PITCH.x + PITCH.w + GOAL_DEPTH;
    ball.vx = 0;
  }
}

function checkGoal(state) {
  const ball = state.ball;
  if (ball.owner) return;
  const inMouth = Math.abs(ball.y - PITCH_CY) < GOAL_MOUTH / 2 - 4;
  if (!inMouth) return;
  if (ball.x <= PITCH.x - 2) {
    // Kiko scores in Mochi's (left) goal.
    onGoal(state, 'kiko');
  } else if (ball.x >= PITCH.x + PITCH.w + 2) {
    onGoal(state, 'mochi');
  }
}

function onGoal(state, scoringTeam) {
  state.score[scoringTeam] += 1;
  state.lastGoalTeam = scoringTeam;
  state.goalScorer = state.ball.owner ? null : scoringTeam;
  state.phase = 'goal';
  state.phaseTimer = GOAL_CELEBRATION_SECONDS;
  state.crowdExcitement = 1;
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.events.push('goal');
}

function endMatch(state) {
  state.phase = 'end';
  if (state.score.mochi > state.score.kiko) state.winner = 'mochi';
  else if (state.score.kiko > state.score.mochi) state.winner = 'kiko';
  else state.winner = 'draw';
  state.events.push('whistle3');
}

export function update(state, input, dt) {
  state.time += dt;
  state.shotFlash = Math.max(0, (state.shotFlash || 0) - dt);
  state.crowdExcitement += (0.3 - state.crowdExcitement) * dt * 0.4;
  // Crowd perks up when the ball is near either goal.
  const nearGoal =
    Math.min(
      Math.abs(state.ball.x - PITCH.x),
      Math.abs(state.ball.x - (PITCH.x + PITCH.w)),
    ) < 220;
  if (nearGoal && state.phase === 'play') {
    state.crowdExcitement = Math.min(1, state.crowdExcitement + dt * 0.5);
  }

  if (state.phase === 'title') {
    for (const p of state.players) {
      p.bob += dt * 2;
      p.x = p.homeX + Math.sin(p.bob) * 3;
    }
    return;
  }

  if (state.phase === 'kickoff') {
    state.phaseTimer -= dt;
    if (state.phaseTimer <= 0) {
      state.phase = 'play';
      state.events.push('whistle');
    }
    return;
  }

  if (state.phase === 'goal') {
    state.phaseTimer -= dt;
    updateBall(state, dt);
    if (state.phaseTimer <= 0) {
      const conceding = state.lastGoalTeam === 'mochi' ? 'kiko' : 'mochi';
      resetPositions(state, conceding);
      state.phase = 'kickoff';
      state.phaseTimer = KICKOFF_FREEZE_SECONDS;
    }
    return;
  }

  if (state.phase === 'end') return;

  // Phase: play.
  state.clock -= dt;
  if (state.clock <= 0) {
    state.clock = 0;
    endMatch(state);
    return;
  }

  const ctrl = controlledPlayer(state);

  // Controlled player.
  if (input) {
    const mv = { x: 0, y: 0 };
    if (input.left) mv.x -= 1;
    if (input.right) mv.x += 1;
    if (input.up) mv.y -= 1;
    if (input.down) mv.y += 1;
    const len = Math.hypot(mv.x, mv.y);
    if (len > 0) {
      const wantSprint = input.sprint && ctrl.stamina > STAMINA_LOW;
      const speed = wantSprint ? SPRINT_SPEED : WALK_SPEED;
      ctrl.vx = (mv.x / len) * speed;
      ctrl.vy = (mv.y / len) * speed;
      ctrl.face = Math.atan2(mv.y / len, mv.x / len);
      if (wantSprint) {
        ctrl.stamina = Math.max(0, ctrl.stamina - STAMINA_DRAIN_PER_SECOND * dt);
      }
    } else {
      ctrl.vx *= 0.8;
      ctrl.vy *= 0.8;
    }
    if (!input.sprint || len === 0) {
      ctrl.stamina = Math.min(
        STAMINA_MAX,
        ctrl.stamina + STAMINA_REGEN_PER_SECOND * dt,
      );
    }
    // Charging a shot: holding SPACE while the controlled cat owns the
    // ball builds shot power (0..1 in half a second); releasing SPACE
    // fires the kick. Let go and the charge fades fast.
    if (state.ball.owner === ctrl && input.spaceHeld) {
      state.shotCharge = Math.min(1, (state.shotCharge || 0) + dt / 0.5);
    } else if (!input.spaceHeld) {
      state.shotCharge = Math.max(0, (state.shotCharge || 0) - dt * 2);
    }
    if (input.kickQueued) {
      kickBall(state, ctrl);
      input.kickQueued = false;
    }
    if (input.clickX !== null && input.clickY !== null) {
      switchControlToNearest(state, input.clickX, input.clickY);
      input.clickX = null;
      input.clickY = null;
    }
    if (input.switchQueued) {
      input.switchQueued = false;
      // Cycle to the next Mochi cat.
      const mochi = state.players.filter((p) => p.team === 'mochi');
      const cur = mochi.indexOf(ctrl);
      const next = mochi[(cur + 1) % mochi.length];
      state.players[state.controlledIndex].controlled = false;
      state.controlledIndex = state.players.indexOf(next);
      next.controlled = true;
    }
  }

  // AI players.
  for (const p of state.players) {
    if (p.controlled) continue;
    p.aiTimer -= dt;
    if (p.aiTimer <= 0) {
      p.aiTimer = AI_THINK_SECONDS;
      thinkAI(state, p);
    }
    const speed = p.role === 'Striker' && teamHasBall(state, p.team) ? AI_SPEED + 25 : AI_SPEED;
    movePlayer(state, p, p.targetX, p.targetY, speed, dt);
    p.stamina = Math.min(STAMINA_MAX, p.stamina + STAMINA_REGEN_PER_SECOND * dt);
  }

  // Integrate positions and cool down kicks.
  for (const p of state.players) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.kickCooldown = Math.max(0, p.kickCooldown - dt);
    clampToPitch(p);
  }

  updateBall(state, dt);
  checkGoal(state);
}
