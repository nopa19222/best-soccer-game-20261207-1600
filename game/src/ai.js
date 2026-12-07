// Emberwick Cup — the other team and your own teammates.
// One clear job: decide where every player without the ball should run.
import {
  PITCH,
  GOAL_MOUTH_TOP,
  GOAL_MOUTH_BOTTOM,
  AI_SPEED,
  KEEPER_SPEED,
  clamp,
} from './config.js';
import { distance, movePlayer } from './physics.js';

function steerToward(player, targetX, targetY, speed, dt) {
  const dx = targetX - player.x;
  const dy = targetY - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 4) {
    player.vx = 0;
    player.vy = 0;
    return;
  }
  const vx = (dx / dist) * speed;
  const vy = (dy / dist) * speed;
  player.vx = vx;
  player.vy = vy;
  movePlayer(player, vx, vy, dt);
}

// The keeper guards the mouth: tracks the ball's height, rushes a close ball.
export function updateKeeper(player, ball, ownGoalX, dt) {
  const mouthCenter = (GOAL_MOUTH_TOP + GOAL_MOUTH_BOTTOM) / 2;
  const ballClose = distance(player.x, player.y, ball.x, ball.y) < 190;
  const guardX = ownGoalX + (ownGoalX < 700 ? 34 : -34);
  if (ballClose) {
    steerToward(player, ball.x, ball.y, KEEPER_SPEED + 60, dt);
    return;
  }
  const targetY = clamp(
    mouthCenter + (ball.y - mouthCenter) * 0.45,
    GOAL_MOUTH_TOP + 18,
    GOAL_MOUTH_BOTTOM - 18,
  );
  steerToward(player, guardX, targetY, KEEPER_SPEED, dt);
}

// An outfield opponent: the two nearest press the ball, the rest hold shape.
export function updateAwayPlayer(player, ball, awayPlayers, dt) {
  if (player.keeper) {
    updateKeeper(player, ball, PITCH.right, dt);
    return;
  }
  const pressers = [...awayPlayers]
    .filter((p) => !p.keeper)
    .sort((a, b) => distance(a.x, a.y, ball.x, ball.y) - distance(b.x, b.y, ball.x, ball.y))
    .slice(0, 2);
  if (pressers.includes(player)) {
    const closing = distance(player.x, player.y, ball.x, ball.y) < 60;
    steerToward(player, ball.x, ball.y, closing ? AI_SPEED + 30 : AI_SPEED, dt);
    return;
  }
  // Hold a shifted home spot: the shape slides toward the ball.
  const shiftX = (ball.x - (PITCH.left + PITCH.right) / 2) * 0.22;
  const shiftY = (ball.y - (PITCH.top + PITCH.bottom) / 2) * 0.18;
  steerToward(player, player.homeX + shiftX, player.homeY + shiftY, AI_SPEED * 0.8, dt);
}

// A home teammate without the ball: drift to a shifted spot, or carry the
// ball upfield when it falls to them.
export function updateHomeTeammate(player, ball, dt) {
  if (player.keeper) {
    updateKeeper(player, ball, PITCH.left, dt);
    return;
  }
  if (player.hasBall) {
    const targetX = PITCH.right - 90;
    const targetY = (GOAL_MOUTH_TOP + GOAL_MOUTH_BOTTOM) / 2 + (player.number % 2 === 0 ? -50 : 50);
    steerToward(player, targetX, targetY, AI_SPEED * 0.85, dt);
    return;
  }
  const shiftX = (ball.x - (PITCH.left + PITCH.right) / 2) * 0.25;
  const shiftY = (ball.y - (PITCH.top + PITCH.bottom) / 2) * 0.2;
  steerToward(player, player.homeX + shiftX, player.homeY + shiftY, AI_SPEED * 0.75, dt);
}

// Pick the home outfield player nearest the ball: that is who you control.
export function pickControlledPlayer(homePlayers, ball) {
  let best = null;
  let bestDist = Infinity;
  for (const player of homePlayers) {
    if (player.keeper) continue;
    const dist = distance(player.x, player.y, ball.x, ball.y);
    if (dist < bestDist) {
      bestDist = dist;
      best = player;
    }
  }
  return best;
}

// Find the best pass target: the teammate furthest upfield in a direction.
export function pickPassTarget(controlled, homePlayers, aimX, aimY) {
  let best = null;
  let bestScore = -Infinity;
  for (const player of homePlayers) {
    if (player === controlled || player.keeper) continue;
    const dx = player.x - controlled.x;
    const dy = player.y - controlled.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 30) continue;
    const alignment = (dx * aimX + dy * aimY) / (dist * (Math.hypot(aimX, aimY) || 1));
    const score = alignment * 2 + player.x / PITCH.right - dist / 900;
    if (score > bestScore) {
      bestScore = score;
      best = player;
    }
  }
  return best;
}
