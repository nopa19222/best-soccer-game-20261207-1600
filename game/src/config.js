// Emberwick Cup — tuning and pitch constants.
// One clear job: every number the game balances on lives here.
export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;

export const HUD_HEIGHT = 64;

// Pitch rectangle (inside the stands).
export const PITCH = {
  left: 48,
  top: 92,
  right: 1232,
  bottom: 692,
};
export const GOAL_MOUTH_TOP = 300;
export const GOAL_MOUTH_BOTTOM = 420;
export const GOAL_DEPTH = 30;
export const PITCH_CENTER_X = (PITCH.left + PITCH.right) / 2;
export const PITCH_CENTER_Y = (PITCH.top + PITCH.bottom) / 2;

// A full match lasts two minutes of playing time.
export const MATCH_SECONDS = 120;
export const GOAL_CELEBRATION_SECONDS = 3.0;
export const KICKOFF_PAUSE_SECONDS = 1.2;

export const PLAYER_RADIUS = 15;
export const BALL_RADIUS = 9;

export const WALK_SPEED = 250;
export const SPRINT_SPEED = 345;
export const AI_SPEED = 232;
export const KEEPER_SPEED = 205;
export const DRIBBLE_PUSH = 300;
export const SHOOT_SPEED = 640;
export const PASS_SPEED = 500;
export const BALL_FRICTION = 0.55; // per second, exponential
export const BALL_MAX_SPEED = 780;
export const STAMINA_MAX = 100;
export const STAMINA_DRAIN_PER_SECOND = 34;
export const STAMINA_REGEN_PER_SECOND = 20;
export const SPRINT_MIN_STAMINA = 8;

// The two original clubs of the Emberwick Cup.
export const HOME_TEAM = {
  key: 'home',
  name: 'Crimson Comets',
  short: 'CRI',
  shirt: '#d92626',
  trim: '#ffffff',
  shorts: '#7d0f0f',
  attackDirection: 1, // attacks the right-hand goal
};

export const AWAY_TEAM = {
  key: 'away',
  name: 'Azure Falcons',
  short: 'AZU',
  shirt: '#1f6fd6',
  trim: '#ffffff',
  shorts: '#0d3f7d',
  attackDirection: -1, // attacks the left-hand goal
};

// Home formation spots (x, y) on the pitch; away mirrors them.
export const HOME_SPOTS = [
  { x: 108, y: 392, keeper: true },
  { x: 330, y: 240 },
  { x: 330, y: 544 },
  { x: 585, y: 300 },
  { x: 585, y: 484 },
];

export function mirrorSpot(spot) {
  return { x: PITCH.right - (spot.x - PITCH.left), y: spot.y, keeper: !!spot.keeper };
}

// Deterministic random helper so screenshots are reproducible.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

export function formatClock(secondsLeft) {
  const total = Math.max(0, Math.ceil(secondsLeft));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return String(minutes).padStart(2, '0') + ':' + String(seconds).padStart(2, '0');
}
