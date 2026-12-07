// Emberwick Cup — ball and player physics plus goals and kickoffs.
// One clear job: move things, bounce the ball, spot a goal, reset play.
import {
  PITCH,
  GOAL_MOUTH_TOP,
  GOAL_MOUTH_BOTTOM,
  GOAL_DEPTH,
  BALL_RADIUS,
  BALL_FRICTION,
  BALL_MAX_SPEED,
  PLAYER_RADIUS,
  clamp,
} from './config.js';

export function makeBall() {
  return {
    x: (PITCH.left + PITCH.right) / 2,
    y: (PITCH.top + PITCH.bottom) / 2,
    vx: 0,
    vy: 0,
    // z is the ball's height above the grass: shots rise, then drop.
    z: 0,
    vz: 0,
    trail: [],
  };
}

export function makePlayer(team, spot, number) {
  return {
    team,
    number,
    homeX: spot.x,
    homeY: spot.y,
    keeper: !!spot.keeper,
    x: spot.x,
    y: spot.y,
    vx: 0,
    vy: 0,
    facing: team.attackDirection,
    stamina: 100,
    hasBall: false,
    kickCooldown: 0,
  };
}

export function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

export function movePlayer(player, dx, dy, dt) {
  player.x = clamp(player.x + dx * dt, PITCH.left + PLAYER_RADIUS, PITCH.right - PLAYER_RADIUS);
  player.y = clamp(player.y + dy * dt, PITCH.top + PLAYER_RADIUS, PITCH.bottom - PLAYER_RADIUS);
  if (dx !== 0 || dy !== 0) player.facing = dx >= 0 ? 1 : -1;
  player.kickCooldown = Math.max(0, player.kickCooldown - dt);
}

// Keep two players from standing inside each other.
export function separatePlayers(players) {
  for (let i = 0; i < players.length; i++) {
    for (let j = i + 1; j < players.length; j++) {
      const a = players[i];
      const b = players[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const min = PLAYER_RADIUS * 2 - 2;
      if (dist > 0.01 && dist < min) {
        const push = (min - dist) / 2;
        const nx = dx / dist;
        const ny = dy / dist;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
      }
    }
  }
}

// Roll the ball, let it bounce off the pitch edges, and report a goal.
// Returns 'home' | 'away' | null: who just scored.
export function stepBall(ball, dt, onBounce) {
  const decay = Math.exp(-BALL_FRICTION * dt);
  ball.vx *= decay;
  ball.vy *= decay;
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > BALL_MAX_SPEED) {
    ball.vx = (ball.vx / speed) * BALL_MAX_SPEED;
    ball.vy = (ball.vy / speed) * BALL_MAX_SPEED;
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;

  // Shot arc: the ball rises and falls back to the grass.
  if (ball.z > 0 || ball.vz !== 0) {
    ball.vz -= 520 * dt;
    ball.z += ball.vz * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = 0;
    }
  }

  ball.trail.push({ x: ball.x, y: ball.y, z: ball.z });
  if (ball.trail.length > 14) ball.trail.shift();

  const inMouth = ball.y > GOAL_MOUTH_TOP && ball.y < GOAL_MOUTH_BOTTOM;
  if (ball.x - BALL_RADIUS <= PITCH.left) {
    if (inMouth) {
      // The ball is inside the goal mouth: let it travel into the net.
      if (ball.x - BALL_RADIUS <= PITCH.left - GOAL_DEPTH) return 'away';
    } else {
      ball.x = PITCH.left + BALL_RADIUS;
      ball.vx = Math.abs(ball.vx) * 0.7;
      if (onBounce) onBounce();
    }
  }
  if (ball.x + BALL_RADIUS >= PITCH.right) {
    if (inMouth) {
      if (ball.x + BALL_RADIUS >= PITCH.right + GOAL_DEPTH) return 'home';
    } else {
      ball.x = PITCH.right - BALL_RADIUS;
      ball.vx = -Math.abs(ball.vx) * 0.7;
      if (onBounce) onBounce();
    }
  }
  if (ball.y - BALL_RADIUS <= PITCH.top) {
    ball.y = PITCH.top + BALL_RADIUS;
    ball.vy = Math.abs(ball.vy) * 0.7;
    if (onBounce) onBounce();
  }
  if (ball.y + BALL_RADIUS >= PITCH.bottom) {
    ball.y = PITCH.bottom - BALL_RADIUS;
    ball.vy = -Math.abs(ball.vy) * 0.7;
    if (onBounce) onBounce();
  }
  return null;
}

// A player close to a slow ball takes it with them (dribbling).
export function dribbleBall(player, ball, dt) {
  const dist = distance(player.x, player.y, ball.x, ball.y);
  if (dist < PLAYER_RADIUS + BALL_RADIUS + 8 && ball.z < 14) {
    const speed = Math.hypot(player.vx, player.vy);
    if (speed > 40) {
      const nx = player.vx / speed;
      const ny = player.vy / speed;
      const targetX = player.x + nx * (PLAYER_RADIUS + BALL_RADIUS + 2);
      const targetY = player.y + ny * (PLAYER_RADIUS + BALL_RADIUS + 2);
      ball.x += (targetX - ball.x) * Math.min(1, 14 * dt);
      ball.y += (targetY - ball.y) * Math.min(1, 14 * dt);
      ball.vx = player.vx * 0.9;
      ball.vy = player.vy * 0.9;
      player.hasBall = true;
      return true;
    }
    player.hasBall = dist < PLAYER_RADIUS + BALL_RADIUS + 2;
  } else {
    player.hasBall = false;
  }
  return player.hasBall;
}

export function kickBall(ball, fromX, fromY, targetX, targetY, speed, lift) {
  const dx = targetX - fromX;
  const dy = targetY - fromY;
  const dist = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / dist) * speed;
  ball.vy = (dy / dist) * speed;
  ball.vz = lift || 0;
  ball.z = Math.max(ball.z, 0);
}

export function resetKickoff(players, ball, concededBy) {
  // The team that conceded kicks off from the centre spot.
  for (const player of players) {
    player.x = player.homeX;
    player.y = player.homeY;
    player.vx = 0;
    player.vy = 0;
    player.hasBall = false;
    player.kickCooldown = 0;
  }
  ball.x = (PITCH.left + PITCH.right) / 2;
  ball.y = (PITCH.top + PITCH.bottom) / 2;
  ball.vx = 0;
  ball.vy = 0;
  ball.z = 0;
  ball.vz = 0;
  ball.trail = [];
  return concededBy;
}
