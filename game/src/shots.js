// Emberwick Cup — screenshot staging for shots.json.
// One clear job: put the real game into a photogenic state per ?shot=.
// Every staged state is the game itself running: same physics, same render.
import { PITCH, GOAL_MOUTH_TOP, GOAL_MOUTH_BOTTOM } from './config.js';

export function readShotParams() {
  const params = new URLSearchParams(window.location.search);
  return {
    shot: params.get('shot') || '',
    seed: Number.parseInt(params.get('seed') || '7', 10) || 7,
  };
}

// Arrange players and the ball for a lively mid-match frame:
// the Comets' striker carries the ball into the Falcons' box.
function stageAttack(state) {
  const ball = state.ball;
  ball.x = PITCH.right - 260;
  ball.y = (GOAL_MOUTH_TOP + GOAL_MOUTH_BOTTOM) / 2 - 30;
  ball.vx = 240;
  ball.vy = 40;
  ball.trail = [];
  const home = state.homePlayers;
  home[3].x = PITCH.right - 300;
  home[3].y = ball.y + 12;
  home[3].vx = 200;
  home[3].vy = 30;
  home[4].x = PITCH.right - 210;
  home[4].y = ball.y + 130;
  home[1].x = PITCH.right - 620;
  home[1].y = 260;
  const away = state.awayPlayers;
  away[3].x = PITCH.right - 220;
  away[3].y = ball.y - 80;
  away[4].x = PITCH.right - 150;
  away[4].y = ball.y + 100;
  away[0].x = PITCH.right - 60;
  away[0].y = (GOAL_MOUTH_TOP + GOAL_MOUTH_BOTTOM) / 2 + 20;
  state.controlled = home[3];
}

export function applyShotPreset(state, shot) {
  if (shot === 'start') {
    state.phase = 'kickoff';
    state.kickoffTimer = 99; // hold the kickoff frame for the photo
    state.scoreHome = 0;
    state.scoreAway = 0;
    state.secondsLeft = 120;
    state.excitement = 0.4;
    return;
  }
  if (shot === 'play') {
    state.phase = 'playing';
    state.scoreHome = 1;
    state.scoreAway = 0;
    state.secondsLeft = 67;
    state.excitement = 0.6;
    stageAttack(state);
    return;
  }
  if (shot === 'goal') {
    state.phase = 'goal';
    state.goalTimer = 99; // hold the celebration for the photo
    state.scoreHome = 2;
    state.scoreAway = 1;
    state.secondsLeft = 41;
    state.lastScorerName = 'CRIMSON COMETS';
    state.excitement = 1;
    state.ball.x = PITCH.right - 12;
    state.ball.y = (GOAL_MOUTH_TOP + GOAL_MOUTH_BOTTOM) / 2;
    state.ball.vx = 0;
    state.ball.vy = 0;
    for (let i = 0; i < 60; i++) {
      state.confetti.push({
        x: PITCH.right - 160 + Math.random() * 320,
        y: 120 + Math.random() * 160,
        vx: (Math.random() - 0.5) * 120,
        vy: 40 + Math.random() * 90,
        color: ['#ffe14d', '#d92626', '#ffffff', '#1f6fd6'][i % 4],
        size: 4 + Math.random() * 5,
      });
    }
    return;
  }
  if (shot === 'end') {
    state.phase = 'fulltime';
    state.scoreHome = 3;
    state.scoreAway = 2;
    state.secondsLeft = 0;
    state.excitement = 0.8;
    return;
  }
}

// Confetti pieces that burst when a goal goes in.
export function makeConfetti(x, y, random) {
  const pieces = [];
  const colors = ['#ffe14d', '#d92626', '#ffffff', '#1f6fd6', '#7CFC66'];
  for (let i = 0; i < 90; i++) {
    pieces.push({
      x,
      y,
      vx: (random() - 0.5) * 420,
      vy: -80 - random() * 320,
      color: colors[i % colors.length],
      size: 4 + random() * 5,
    });
  }
  return pieces;
}

export function stepConfetti(confetti, dt) {
  for (let i = confetti.length - 1; i >= 0; i--) {
    const piece = confetti[i];
    piece.vy += 420 * dt;
    piece.x += piece.vx * dt;
    piece.y += piece.vy * dt;
    if (piece.y > 720) confetti.splice(i, 1);
  }
}

export function drawConfetti(ctx, confetti) {
  for (const piece of confetti) {
    ctx.fillStyle = piece.color;
    ctx.fillRect(piece.x, piece.y, piece.size, piece.size * 0.6);
  }
}
