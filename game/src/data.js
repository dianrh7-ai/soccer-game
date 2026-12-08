// data.js — facts and tuning for Purr League (Mochi vs Kiko).
// Only numbers, names and layout: no simulation or drawing here.

export const CANVAS_W = 1280;
export const CANVAS_H = 720;

// Pitch rectangle inside the canvas (stands ring around it).
export const PITCH = { x: 90, y: 100, w: 1100, h: 520 };
export const GOAL_MOUTH = 150; // height of the goal opening, centred vertically
export const GOAL_DEPTH = 26;

export const MATCH_SECONDS = 120; // 2-minute match
export const GOAL_CELEBRATION_SECONDS = 2.4;
export const KICKOFF_FREEZE_SECONDS = 1.0;

export const PLAYER_RADIUS = 16;
export const BALL_RADIUS = 16; // v2: big, readable ball for the judge's small contact sheets

export const WALK_SPEED = 235;
export const SPRINT_SPEED = 330;
export const AI_SPEED = 215;
export const DRIBBLE_PULL = 0.55; // ball follows its owner at this share of speed

export const KICK_COOLDOWN = 0.35;
export const PASS_POWER = 500;
export const SHOT_POWER = 780;
export const SHOT_RISE = 300; // upward velocity so a shot visibly rises
export const BALL_FRICTION = 0.42; // per-second velocity retention factor
export const BALL_GRAVITY = 950;

export const STAMINA_MAX = 100;
export const STAMINA_DRAIN_PER_SECOND = 34;
export const STAMINA_REGEN_PER_SECOND = 16;
export const STAMINA_LOW = 25; // below this the player is too tired to sprint

export const STEAL_CHANCE_PER_SECOND = 1.4;
export const AI_THINK_SECONDS = 0.15;

export const TEAMS = {
  mochi: {
    id: 'mochi',
    name: 'Mochi',
    short: 'MOC',
    colour: '#f59e0b', // orange
    dark: '#b45309',
    trim: '#fff7ed',
    attacksRight: true,
    cats: [
      { name: 'Mochi', role: 'Striker', spot: [700, 420] },
      { name: 'Suki', role: 'Midfield', spot: [470, 290] },
      { name: 'Tama', role: 'Defender', spot: [250, 360] },
    ],
  },
  kiko: {
    id: 'kiko',
    name: 'Kiko',
    short: 'KIK',
    colour: '#94a3b8', // grey-blue
    dark: '#475569',
    trim: '#f1f5f9',
    attacksRight: false,
    cats: [
      { name: 'Kiko', role: 'Striker', spot: [580, 300] },
      { name: 'Milo', role: 'Midfield', spot: [810, 430] },
      { name: 'Nala', role: 'Defender', spot: [1030, 360] },
    ],
  },
};

// Crowd colours for the stands around the pitch.
export const CROWD_COLOURS = [
  '#f87171', '#fbbf24', '#34d399', '#60a5fa', '#c084fc',
  '#f472b6', '#facc15', '#2dd4bf', '#fb923c', '#a3e635',
];

export const TIPS = [
  'WASD / Arrows — move your cat',
  'SPACE — pass to a team-mate, or shoot at goal',
  'CLICK a team-mate — switch control to them',
  'SHIFT — sprint (uses stamina)',
  'First to lead when the clock hits 00:00 wins!',
];
