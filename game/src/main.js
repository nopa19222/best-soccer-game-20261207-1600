// Emberwick Cup — the game itself: loop, states, control and scoring.
// One clear job: run the match from kickoff to full time.
import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  PITCH,
  GOAL_MOUTH_TOP,
  GOAL_MOUTH_BOTTOM,
  MATCH_SECONDS,
  GOAL_CELEBRATION_SECONDS,
  KICKOFF_PAUSE_SECONDS,
  WALK_SPEED,
  SPRINT_SPEED,
  SHOOT_SPEED,
  PASS_SPEED,
  STAMINA_MAX,
  STAMINA_DRAIN_PER_SECOND,
  STAMINA_REGEN_PER_SECOND,
  SPRINT_MIN_STAMINA,
  HOME_TEAM,
  AWAY_TEAM,
  HOME_SPOTS,
  mirrorSpot,
  mulberry32,
  clamp,
} from './config.js';
import { SoundBoard } from './audio.js';
import { InputState } from './input.js';
import {
  makeBall,
  makePlayer,
  distance,
  movePlayer,
  separatePlayers,
  stepBall,
  dribbleBall,
  kickBall,
  resetKickoff,
} from './physics.js';
import {
  updateAwayPlayer,
  updateHomeTeammate,
  pickControlledPlayer,
  pickPassTarget,
} from './ai.js';
import { drawWorld } from './render.js';
import { readShotParams, applyShotPreset, makeConfetti, stepConfetti, drawConfetti } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

export function buildCrowd(random) {
  const crowd = [];
  const colors = ['#f2c14e', '#e07a5f', '#81b29a', '#f4f1de', '#e07a9a', '#8ecae6', '#ffb703'];
  const addFan = (x, y) => crowd.push({ x, y, color: colors[Math.floor(random() * colors.length)], phase: random() * Math.PI * 2 });
  for (let x = 16; x < CANVAS_WIDTH - 16; x += 13) {
    addFan(x, 70 + random() * 14);
    addFan(x, 700 + random() * 12);
  }
  for (let y = 100; y < 690; y += 13) {
    addFan(14 + random() * 20, y);
    addFan(1252 + random() * 16, y);
  }
  return crowd;
}

export function createMatch(seed) {
  const random = mulberry32(seed);
  const homePlayers = HOME_SPOTS.map((spot, i) => makePlayer(HOME_TEAM, spot, [1, 4, 5, 9, 11][i]));
  const awayPlayers = HOME_SPOTS.map((spot, i) => makePlayer(AWAY_TEAM, mirrorSpot(spot), [1, 3, 6, 8, 10][i]));
  return {
    phase: 'menu',
    scoreHome: 0,
    scoreAway: 0,
    secondsLeft: MATCH_SECONDS,
    kickoffTimer: 0,
    goalTimer: 0,
    lastScorerName: '',
    excitement: 0.3,
    ball: makeBall(),
    homePlayers,
    awayPlayers,
    controlled: homePlayers[3],
    crowd: buildCrowd(random),
    confetti: [],
    random,
    time: 0,
  };
}

function resetMatch(state) {
  const fresh = createMatch(7);
  state.phase = 'kickoff';
  state.scoreHome = 0;
  state.scoreAway = 0;
  state.secondsLeft = MATCH_SECONDS;
  state.kickoffTimer = KICKOFF_PAUSE_SECONDS;
  state.goalTimer = 0;
  state.lastScorerName = '';
  state.excitement = 0.4;
  state.ball = fresh.ball;
  state.homePlayers = fresh.homePlayers;
  state.awayPlayers = fresh.awayPlayers;
  state.controlled = fresh.homePlayers[3];
  state.confetti = [];
}

function startMatch(state, sounds) {
  sounds.unlock();
  sounds.playClick();
  state.phase = 'kickoff';
  state.kickoffTimer = KICKOFF_PAUSE_SECONDS;
  sounds.playWhistle(1);
}

function celebrateGoal(state, scorer, sounds) {
  if (scorer === 'home') {
    state.scoreHome += 1;
    state.lastScorerName = HOME_TEAM.name;
  } else {
    state.scoreAway += 1;
    state.lastScorerName = AWAY_TEAM.name;
  }
  state.phase = 'goal';
  state.goalTimer = GOAL_CELEBRATION_SECONDS;
  state.excitement = 1;
  // The ball stays in the net while the crowd celebrates.
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.ball.vz = 0;
  state.confetti = makeConfetti(state.ball.x, state.ball.y, state.random);
  sounds.playGoalCheer();
  sounds.playWhistle(1);
}

function updateControlledPlayer(state, input, dt) {
  const player = state.controlled;
  const move = input.moveVector();
  const wantsSprint = input.isSprinting() && player.stamina > SPRINT_MIN_STAMINA && (move.x !== 0 || move.y !== 0);
  const speed = wantsSprint ? SPRINT_SPEED : WALK_SPEED;
  if (wantsSprint) {
    player.stamina = Math.max(0, player.stamina - STAMINA_DRAIN_PER_SECOND * dt);
  } else {
    player.stamina = Math.min(STAMINA_MAX, player.stamina + STAMINA_REGEN_PER_SECOND * dt);
  }
  player.vx = move.x * speed;
  player.vy = move.y * speed;
  movePlayer(player, player.vx, player.vy, dt);
}

function tryShoot(state, input, sounds) {
  const player = state.controlled;
  if (!player || player.kickCooldown > 0) return;
  if (distance(player.x, player.y, state.ball.x, state.ball.y) > 52) return;
  const goalCenterY = (GOAL_MOUTH_TOP + GOAL_MOUTH_BOTTOM) / 2;
  let targetX = PITCH.right;
  let targetY = goalCenterY;
  const click = input.consumeClickShoot();
  if (click) {
    targetX = click.x;
    targetY = click.y;
  } else {
    // Aim inside the mouth, biased by where the cursor sits.
    targetY = clamp(goalCenterY + (input.mouse.y - goalCenterY) * 0.35, GOAL_MOUTH_TOP + 14, GOAL_MOUTH_BOTTOM - 14);
  }
  kickBall(state.ball, player.x, player.y, targetX, targetY, SHOOT_SPEED, 170);
  player.kickCooldown = 0.45;
  player.hasBall = false;
  sounds.playKick(1);
}

function tryPass(state, input, sounds) {
  const player = state.controlled;
  if (!player || player.kickCooldown > 0) return;
  if (distance(player.x, player.y, state.ball.x, state.ball.y) > 52) return;
  const move = input.moveVector();
  const aimX = move.x !== 0 || move.y !== 0 ? move.x : player.facing;
  const aimY = move.y;
  const target = pickPassTarget(player, state.homePlayers, aimX, aimY);
  if (!target) return;
  kickBall(state.ball, player.x, player.y, target.x, target.y, PASS_SPEED, 40);
  player.kickCooldown = 0.35;
  player.hasBall = false;
  sounds.playPass();
}

// The away side shoots when it carries the ball into range.
function updateAwayShooting(state, sounds) {
  const goalY = (GOAL_MOUTH_TOP + GOAL_MOUTH_BOTTOM) / 2;
  for (const player of state.awayPlayers) {
    if (player.keeper || !player.hasBall || player.kickCooldown > 0) continue;
    if (player.x < 330 && Math.abs(player.y - goalY) < 190) {
      const aimY = clamp(goalY + (state.random() - 0.5) * 110, GOAL_MOUTH_TOP + 12, GOAL_MOUTH_BOTTOM - 12);
      kickBall(state.ball, player.x, player.y, PITCH.left, aimY, SHOOT_SPEED * 0.92, 150);
      player.kickCooldown = 0.8;
      player.hasBall = false;
      sounds.playKick(0.8);
    }
  }
}

function updatePlaying(state, input, sounds, dt) {
  state.secondsLeft -= dt;
  if (state.secondsLeft <= 0) {
    state.secondsLeft = 0;
    state.phase = 'fulltime';
    state.excitement = 0.7;
    sounds.playWhistle(3);
    return;
  }
  state.controlled = pickControlledPlayer(state.homePlayers, state.ball) || state.controlled;
  updateControlledPlayer(state, input, dt);
  if (input.consumeShoot()) tryShoot(state, input, sounds);
  if (input.consumePass()) tryPass(state, input, sounds);
  const click = input.clickShoot;
  if (click) tryShoot(state, input, sounds);

  for (const player of state.homePlayers) {
    if (player !== state.controlled) updateHomeTeammate(player, state.ball, dt);
  }
  for (const player of state.awayPlayers) {
    updateAwayPlayer(player, state.ball, state.awayPlayers, dt);
  }
  const allPlayers = [...state.homePlayers, ...state.awayPlayers];
  for (const player of allPlayers) dribbleBall(player, state.ball, dt);
  updateAwayShooting(state, sounds);
  separatePlayers(allPlayers);
  const scorer = stepBall(state.ball, dt, () => sounds.playBounce());
  if (scorer) celebrateGoal(state, scorer, sounds);
  state.excitement = Math.max(0.25, state.excitement - dt * 0.12);
}

export function updateGame(state, input, sounds, dt) {
  state.time += dt;
  if (input.consumeMute()) sounds.toggleMute();
  if (state.phase === 'menu') {
    if (input.consumeStart() || input.clickShoot) {
      input.consumeClickShoot();
      startMatch(state, sounds);
    }
    return;
  }
  if (state.phase === 'fulltime') {
    stepConfetti(state.confetti, dt);
    if (input.consumeRestart() || input.clickShoot) {
      input.consumeClickShoot();
      sounds.playClick();
      resetMatch(state);
      sounds.playWhistle(1);
    }
    return;
  }
  if (state.phase === 'goal') {
    stepConfetti(state.confetti, dt);
    state.goalTimer -= dt;
    stepBall(state.ball, dt, null);
    if (state.goalTimer <= 0) {
      resetKickoff([...state.homePlayers, ...state.awayPlayers], state.ball, 'home');
      state.controlled = state.homePlayers[3];
      state.phase = 'kickoff';
      state.kickoffTimer = KICKOFF_PAUSE_SECONDS;
    }
    return;
  }
  if (state.phase === 'kickoff') {
    state.kickoffTimer -= dt;
    if (state.kickoffTimer <= 0) {
      state.phase = 'playing';
      sounds.playWhistle(1);
    }
    return;
  }
  updatePlaying(state, input, sounds, dt);
}

export function startGame() {
  const { shot, seed } = readShotParams();
  const state = createMatch(seed);
  const sounds = new SoundBoard();
  const input = new InputState(canvas);
  if (shot) applyShotPreset(state, shot);
  window.__game = state;
  window.__sounds = sounds;

  let last = performance.now();
  let firstFrame = true;
  function frame(now) {
    const dt = Math.min(0.033, Math.max(0.001, (now - last) / 1000));
    last = now;
    updateGame(state, input, sounds, dt);
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    drawWorld(ctx, state, state.time);
    drawConfetti(ctx, state.confetti);
    if (firstFrame) {
      firstFrame = false;
      window.__shotReady = true;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

startGame();
