// Emberwick Cup — everything the eye sees, drawn on one canvas.
// One clear job: pitch, crowd, players, ball, scoreboard and overlays.
import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  PITCH,
  GOAL_MOUTH_TOP,
  GOAL_MOUTH_BOTTOM,
  GOAL_DEPTH,
  PLAYER_RADIUS,
  BALL_RADIUS,
  HOME_TEAM,
  AWAY_TEAM,
  formatClock,
  clamp,
} from './config.js';

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

export function drawCrowd(ctx, crowd, excitement, time) {
  for (const fan of crowd) {
    const bounce = excitement > 0.2 ? Math.abs(Math.sin(time * 9 + fan.phase)) * 10 * excitement : 0;
    ctx.fillStyle = fan.color;
    ctx.beginPath();
    ctx.arc(fan.x, fan.y - bounce, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawPitch(ctx) {
  // Stands.
  ctx.fillStyle = '#274b2e';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  // Mowing stripes.
  const stripes = 12;
  const stripeWidth = (PITCH.right - PITCH.left) / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2f9e44' : '#2b8f3e';
    ctx.fillRect(PITCH.left + i * stripeWidth, PITCH.top, stripeWidth + 1, PITCH.bottom - PITCH.top);
  }
  // Pitch border.
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.left, PITCH.top, PITCH.right - PITCH.left, PITCH.bottom - PITCH.top);
  // Halfway line and centre circle.
  const centerX = (PITCH.left + PITCH.right) / 2;
  const centerY = (PITCH.top + PITCH.bottom) / 2;
  ctx.beginPath();
  ctx.moveTo(centerX, PITCH.top);
  ctx.lineTo(centerX, PITCH.bottom);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(centerX, centerY, 78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(centerX, centerY, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes and six-yard boxes, both ends.
  for (const side of [-1, 1]) {
    const boxX = side === -1 ? PITCH.left : PITCH.right - 170;
    ctx.strokeRect(boxX, centerY - 130, 170, 260);
    const sixX = side === -1 ? PITCH.left : PITCH.right - 70;
    ctx.strokeRect(sixX, centerY - 78, 70, 156);
    // Penalty spot.
    ctx.beginPath();
    ctx.arc(side === -1 ? PITCH.left + 118 : PITCH.right - 118, centerY, 4, 0, Math.PI * 2);
    ctx.fill();
    // Corner arcs.
    const cornerX = side === -1 ? PITCH.left : PITCH.right;
    for (const cornerY of [PITCH.top, PITCH.bottom]) {
      ctx.beginPath();
      ctx.arc(cornerX, cornerY, 18, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

export function drawGoals(ctx) {
  const centerY = (PITCH.top + PITCH.bottom) / 2;
  for (const side of [-1, 1]) {
    const goalX = side === -1 ? PITCH.left - GOAL_DEPTH : PITCH.right;
    // Net.
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(goalX, GOAL_MOUTH_TOP, GOAL_DEPTH, GOAL_MOUTH_BOTTOM - GOAL_MOUTH_TOP);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1;
    for (let y = GOAL_MOUTH_TOP; y <= GOAL_MOUTH_BOTTOM; y += 12) {
      ctx.beginPath();
      ctx.moveTo(goalX, y);
      ctx.lineTo(goalX + GOAL_DEPTH, y);
      ctx.stroke();
    }
    for (let x = goalX; x <= goalX + GOAL_DEPTH; x += 10) {
      ctx.beginPath();
      ctx.moveTo(x, GOAL_MOUTH_TOP);
      ctx.lineTo(x, GOAL_MOUTH_BOTTOM);
      ctx.stroke();
    }
    // Posts and crossbar.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(side === -1 ? PITCH.left : PITCH.right, GOAL_MOUTH_TOP);
    ctx.lineTo(goalX, GOAL_MOUTH_TOP);
    ctx.lineTo(goalX, GOAL_MOUTH_BOTTOM);
    ctx.lineTo(side === -1 ? PITCH.left : PITCH.right, GOAL_MOUTH_BOTTOM);
    ctx.stroke();
    void centerY;
  }
}

function drawPlayer(ctx, player, controlled, time) {
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(player.x + 2, player.y + PLAYER_RADIUS - 2, PLAYER_RADIUS, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Controlled-player ring.
  if (controlled === player) {
    ctx.strokeStyle = '#ffe14d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, PLAYER_RADIUS + 7, 0, Math.PI * 2);
    ctx.stroke();
    const bob = Math.sin(time * 5) * 4;
    ctx.fillStyle = '#ffe14d';
    ctx.beginPath();
    ctx.moveTo(player.x, player.y - PLAYER_RADIUS - 16 + bob);
    ctx.lineTo(player.x - 7, player.y - PLAYER_RADIUS - 26 + bob);
    ctx.lineTo(player.x + 7, player.y - PLAYER_RADIUS - 26 + bob);
    ctx.closePath();
    ctx.fill();
  }
  // Body: shirt circle, head, boots hint.
  ctx.fillStyle = player.team.shirt;
  ctx.beginPath();
  ctx.arc(player.x, player.y, PLAYER_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = player.team.trim;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(player.x, player.y, PLAYER_RADIUS, 0, Math.PI * 2);
  ctx.stroke();
  // Facing tick.
  ctx.strokeStyle = player.team.trim;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(player.x, player.y);
  ctx.lineTo(player.x + player.facing * 10, player.y);
  ctx.stroke();
  // Shirt number.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.number), player.x, player.y + 0.5);
  // Stamina bar under the controlled player.
  if (controlled === player) {
    const barWidth = 44;
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(player.x - barWidth / 2, player.y + PLAYER_RADIUS + 8, barWidth, 5);
    ctx.fillStyle = player.stamina > 30 ? '#7CFC66' : '#ffb020';
    ctx.fillRect(player.x - barWidth / 2, player.y + PLAYER_RADIUS + 8, barWidth * clamp(player.stamina, 0, 100) / 100, 5);
  }
}

export function drawBall(ctx, ball) {
  // Trail when the ball flies.
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 380) {
    for (let i = 0; i < ball.trail.length; i++) {
      const point = ball.trail[i];
      const alpha = (i / ball.trail.length) * 0.35;
      ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(point.x, point.y - (point.z || 0), BALL_RADIUS * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Shadow stays on the grass; the ball rises above it on a shot.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 3, BALL_RADIUS * (1 - ball.z / 220), BALL_RADIUS * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
  const drawY = ball.y - ball.z;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, drawY, BALL_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222222';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(ball.x, drawY, BALL_RADIUS, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#222222';
  ctx.beginPath();
  ctx.arc(ball.x, drawY, 3, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2 + 0.4;
    ctx.beginPath();
    ctx.arc(ball.x + Math.cos(angle) * 6, drawY + Math.sin(angle) * 6, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawScoreboard(ctx, scoreHome, scoreAway, secondsLeft, phase) {
  const boardX = CANVAS_WIDTH / 2 - 260;
  const boardWidth = 520;
  ctx.fillStyle = 'rgba(10,20,12,0.88)';
  roundRect(ctx, boardX, 8, boardWidth, 48, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, boardX, 8, boardWidth, 48, 10);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = HOME_TEAM.shirt;
  ctx.fillRect(boardX + 12, 20, 14, 14);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 19px Arial, sans-serif';
  ctx.fillText(HOME_TEAM.short, boardX + 62, 32);
  ctx.fillStyle = AWAY_TEAM.shirt;
  ctx.fillRect(boardX + boardWidth - 26, 20, 14, 14);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(AWAY_TEAM.short, boardX + boardWidth - 62, 32);
  ctx.font = 'bold 26px Arial, sans-serif';
  ctx.fillText(`${scoreHome} - ${scoreAway}`, CANVAS_WIDTH / 2 - 40, 32);
  ctx.font = 'bold 20px Arial, sans-serif';
  ctx.fillStyle = secondsLeft <= 10 && phase === 'playing' ? '#ff5a5a' : '#ffe14d';
  ctx.fillText(formatClock(secondsLeft), CANVAS_WIDTH / 2 + 60, 32);
  ctx.font = '12px Arial, sans-serif';
  ctx.fillStyle = '#cfe8d2';
  ctx.textAlign = 'left';
  ctx.fillText('EMBERWICK CUP', 16, 32);
  ctx.textAlign = 'right';
  ctx.fillText(phase === 'fulltime' ? 'FULL TIME' : '2:00 MATCH', CANVAS_WIDTH - 16, 32);
}

export function drawHintBar(ctx, controlledName) {
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(0, CANVAS_HEIGHT - 26, CANVAS_WIDTH, 26);
  ctx.fillStyle = '#e8f5e9';
  ctx.font = '13px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    `WASD / Arrows move  •  SPACE shoot  •  X pass  •  Click shoot at cursor  •  SHIFT sprint  •  You control #${controlledName}  •  M mute`,
    CANVAS_WIDTH / 2,
    CANVAS_HEIGHT - 13,
  );
}

export function drawGoalBanner(ctx, scorerName, scoreHome, scoreAway, time) {
  const pulse = 1 + Math.sin(time * 8) * 0.03;
  ctx.save();
  ctx.translate(CANVAS_WIDTH / 2, 300);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, -260, -58, 520, 116, 16);
  ctx.fill();
  ctx.strokeStyle = '#ffe14d';
  ctx.lineWidth = 3;
  roundRect(ctx, -260, -58, 520, 116, 16);
  ctx.stroke();
  ctx.fillStyle = '#ffe14d';
  ctx.font = 'bold 56px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('GOAL!', 0, -14);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px Arial, sans-serif';
  ctx.fillText(`${scorerName}  •  ${HOME_TEAM.short} ${scoreHome} - ${scoreAway} ${AWAY_TEAM.short}`, 0, 32);
  ctx.restore();
}

export function drawMenu(ctx) {
  ctx.fillStyle = 'rgba(6,24,10,0.72)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffe14d';
  ctx.font = 'bold 64px Arial, sans-serif';
  ctx.fillText('EMBERWICK CUP', CANVAS_WIDTH / 2, 190);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px Arial, sans-serif';
  ctx.fillText('Crimson Comets  vs  Azure Falcons', CANVAS_WIDTH / 2, 250);
  ctx.font = '18px Arial, sans-serif';
  ctx.fillStyle = '#d7ead9';
  ctx.fillText('A two-minute street-football final under the lights. Outplay the Falcons,', CANVAS_WIDTH / 2, 310);
  ctx.fillText('bend a shot past their keeper, and lift the Emberwick Cup.', CANVAS_WIDTH / 2, 336);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 17px Arial, sans-serif';
  ctx.fillText('WASD / Arrows — move     SPACE — shoot     X — pass', CANVAS_WIDTH / 2, 400);
  ctx.fillText('Mouse click — shoot at cursor     SHIFT — sprint     M — mute', CANVAS_WIDTH / 2, 428);
  ctx.fillStyle = '#ffe14d';
  ctx.font = 'bold 24px Arial, sans-serif';
  ctx.fillText('Press ENTER or CLICK to kick off', CANVAS_WIDTH / 2, 500);
  ctx.fillStyle = '#9fc7a5';
  ctx.font = '14px Arial, sans-serif';
  ctx.fillText('First to the final whistle wins. A draw goes to the Comets on away goals? No — a draw is a draw. Play for the win.', CANVAS_WIDTH / 2, 560);
}

export function drawFullTime(ctx, scoreHome, scoreAway) {
  ctx.fillStyle = 'rgba(6,24,10,0.78)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const winner =
    scoreHome > scoreAway
      ? 'CRIMSON COMETS WIN THE CUP!'
      : scoreAway > scoreHome
        ? 'AZURE FALCONS TAKE IT'
        : "IT'S A DRAW AT EMBERWICK";
  ctx.fillStyle = '#ffe14d';
  ctx.font = 'bold 44px Arial, sans-serif';
  ctx.fillText('FULL TIME', CANVAS_WIDTH / 2, 220);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px Arial, sans-serif';
  ctx.fillText(winner, CANVAS_WIDTH / 2, 285);
  ctx.font = 'bold 72px Arial, sans-serif';
  ctx.fillText(`${HOME_TEAM.short} ${scoreHome} - ${scoreAway} ${AWAY_TEAM.short}`, CANVAS_WIDTH / 2, 380);
  ctx.font = '18px Arial, sans-serif';
  ctx.fillStyle = '#d7ead9';
  ctx.fillText('Crimson Comets vs Azure Falcons  •  Emberwick Cup Final', CANVAS_WIDTH / 2, 450);
  ctx.fillStyle = '#ffe14d';
  ctx.font = 'bold 22px Arial, sans-serif';
  ctx.fillText('Press R or CLICK to play again', CANVAS_WIDTH / 2, 520);
}

export function drawWorld(ctx, state, time) {
  drawCrowd(ctx, state.crowd, state.excitement, time);
  drawPitch(ctx);
  drawGoals(ctx);
  const players = [...state.homePlayers, ...state.awayPlayers];
  players.sort((a, b) => a.y - b.y);
  for (const player of players) {
    drawPlayer(ctx, player, state.controlled, time);
  }
  drawBall(ctx, state.ball);
  drawScoreboard(ctx, state.scoreHome, state.scoreAway, state.secondsLeft, state.phase);
  if (state.phase === 'playing' || state.phase === 'goal' || state.phase === 'kickoff') {
    drawHintBar(ctx, state.controlled ? state.controlled.number : 0);
  }
  if (state.phase === 'goal') {
    drawGoalBanner(ctx, state.lastScorerName, state.scoreHome, state.scoreAway, time);
  }
  if (state.phase === 'menu') drawMenu(ctx);
  if (state.phase === 'fulltime') drawFullTime(ctx, state.scoreHome, state.scoreAway);
}
