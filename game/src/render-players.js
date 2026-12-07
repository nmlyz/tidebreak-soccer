// Animated kit-wearing players, the ball with height and spin, and particles.
import { TEAMS, worldToScreen } from "./config.js";

export function drawPlayersAndBall(ctx, state) {
  drawBallTrail(ctx, state);
  const sorted = [...state.players].sort((a, b) => a.y - b.y);
  for (const player of sorted) drawPlayer(ctx, state, player);
  drawBall(ctx, state);
  drawParticles(ctx, state);
}

function drawPlayer(ctx, state, player) {
  const pos = worldToScreen(player);
  const team = TEAMS[player.team];
  const speed = Math.hypot(player.vx, player.vy);
  const running = speed > 28;
  const stride = running ? Math.sin(player.runPhase) : 0;
  const bob = running ? Math.abs(Math.cos(player.runPhase)) * 2.2 : Math.sin(state.time * 2 + player.id) * 0.7;
  const celebrate = player.celebrate > 0;
  const jump = celebrate ? Math.abs(Math.sin(state.time * 7 + player.id)) * 9 : 0;
  const diveLean = player.dive > 0 ? (player.faceY >= 0 ? 1 : -1) * 13 : 0;
  const scale = 0.92 + (player.y / 680) * 0.18;

  // Ground shadow and control ring stay on the grass while the body moves above it.
  ctx.fillStyle = "rgba(0,0,0,0.32)";
  ctx.beginPath(); ctx.ellipse(pos.x, pos.y + 15 * scale, 15 * scale, 5 * scale, 0, 0, Math.PI * 2); ctx.fill();
  if (player === state.activePlayer && state.mode === "play") {
    ctx.strokeStyle = "#ffe45e"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(pos.x, pos.y + 15 * scale, 20, 7.5, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#ffe45e";
    ctx.beginPath();
    ctx.moveTo(pos.x - 7, pos.y - 48 * scale); ctx.lineTo(pos.x + 7, pos.y - 48 * scale); ctx.lineTo(pos.x, pos.y - 39 * scale);
    ctx.closePath(); ctx.fill();
  }
  if (state.passTarget === player) {
    ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.ellipse(pos.x, pos.y + 15 * scale, 24, 9, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.save();
  ctx.translate(pos.x + diveLean, pos.y - bob - jump);
  ctx.scale(scale, scale);
  if (player.stumble > 0.25) ctx.rotate(0.18 * Math.sign(player.faceX || 1));
  const shirt = player.role === "GK" ? team.keeper : team.shirt;
  const shirtDark = player.role === "GK" ? "#8a6d00" : team.shirtDark;
  if (player.team === 1 && player.role === "GK") ctx.fillStyle = shirt;

  // Legs, socks and boots.
  for (const side of [-1, 1]) {
    const swing = celebrate ? side * 5 : stride * 8 * side;
    ctx.strokeStyle = player.skin; ctx.lineWidth = 5; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(side * 5, 3); ctx.lineTo(side * 6 + swing * 0.55, 10); ctx.stroke();
    ctx.strokeStyle = team.socks; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(side * 6 + swing * 0.55, 9); ctx.lineTo(side * 6 + swing, 16); ctx.stroke();
    ctx.fillStyle = "#14181d";
    ctx.beginPath(); ctx.ellipse(side * 6 + swing + 2, 17.5, 5, 2.6, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Shorts.
  ctx.fillStyle = team.shorts;
  ctx.beginPath();
  ctx.moveTo(-10, -3); ctx.lineTo(10, -3); ctx.lineTo(9, 6); ctx.lineTo(2, 6); ctx.lineTo(0, 1); ctx.lineTo(-2, 6); ctx.lineTo(-9, 6);
  ctx.closePath(); ctx.fill();
  // Arms: raised in celebration, pumping while running, spread for a keeper.
  for (const side of [-1, 1]) {
    const armSwing = celebrate ? -24 : player.role === "GK" ? side * 7 : -stride * 7 * side;
    ctx.strokeStyle = shirt; ctx.lineWidth = 6; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(side * 10, -19); ctx.lineTo(side * 15, -11 + (celebrate ? -12 : 0)); ctx.stroke();
    ctx.strokeStyle = player.skin; ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(side * 15, -11 + (celebrate ? -12 : 0));
    ctx.lineTo(side * (celebrate ? 17 : 16), celebrate ? -31 : -2 + armSwing * 0.45);
    ctx.stroke();
    if (player.role === "GK") {
      ctx.fillStyle = "#f4fbf7";
      ctx.beginPath(); ctx.arc(side * 16, -2 + armSwing * 0.45, 4.2, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Torso with each club's own pattern: a white sash or an amber centre stripe.
  const torso = ctx.createLinearGradient(-11, -24, 11, 0);
  torso.addColorStop(0, shirt); torso.addColorStop(1, shirtDark);
  ctx.fillStyle = torso;
  ctx.beginPath();
  ctx.moveTo(-11, -23); ctx.quadraticCurveTo(0, -27, 11, -23);
  ctx.lineTo(9, -2); ctx.lineTo(-9, -2); ctx.closePath(); ctx.fill();
  ctx.save(); ctx.clip();
  if (player.role !== "GK" && player.team === 0) {
    ctx.strokeStyle = team.trim; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-13, -24); ctx.lineTo(12, -1); ctx.stroke();
  } else if (player.role !== "GK") {
    ctx.fillStyle = team.trim; ctx.fillRect(-3, -27, 6, 27);
  } else {
    ctx.fillStyle = "rgba(20,24,29,0.55)"; ctx.fillRect(-11, -13, 22, 4);
  }
  ctx.restore();
  ctx.fillStyle = player.team === 0 ? "#07333a" : "#ffffff";
  ctx.font = "800 9px Trebuchet MS, sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(String(player.number), 0, -13);
  // Head and hair.
  ctx.fillStyle = player.skin;
  ctx.beginPath(); ctx.arc(0, -31, 7.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = player.hair;
  if (player.hairStyle === 0) {
    ctx.beginPath(); ctx.arc(0, -33.5, 7.2, Math.PI, Math.PI * 2); ctx.fill();
  } else if (player.hairStyle === 1) {
    ctx.beginPath(); ctx.ellipse(0, -36, 7.4, 4.4, 0, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillRect(-7.4, -36, 3, 10); ctx.fillRect(4.4, -36, 3, 10);
  } else {
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.arc(i * 3.4, -37 + Math.abs(i), 2.7, 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.restore();
}

function drawBallTrail(ctx, state) {
  for (const point of state.ball.trail) {
    const pos = worldToScreen(point);
    ctx.fillStyle = `rgba(255,255,255,${Math.max(0, point.life) * 0.55})`;
    ctx.beginPath(); ctx.arc(pos.x, pos.y - point.z * 0.72, 5, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawBall(ctx, state) {
  const ball = state.ball;
  const pos = worldToScreen(ball);
  const lift = ball.z * 0.72;
  const radius = 8.5 + ball.z * 0.035;
  ctx.fillStyle = `rgba(0,0,0,${Math.max(0.1, 0.34 - ball.z * 0.0016)})`;
  ctx.beginPath(); ctx.ellipse(pos.x + ball.z * 0.12, pos.y + 7, radius * 1.05, radius * 0.38, 0, 0, Math.PI * 2); ctx.fill();
  const body = ctx.createRadialGradient(pos.x - 3, pos.y - lift - 3, 1, pos.x, pos.y - lift, radius + 2);
  body.addColorStop(0, "#ffffff"); body.addColorStop(0.72, "#eef4f2"); body.addColorStop(1, "#aebbb8");
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.arc(pos.x, pos.y - lift, radius, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(20,30,35,0.5)"; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = "#17242b";
  for (let i = 0; i < 5; i++) {
    const angle = ball.rotation + (i / 5) * Math.PI * 2;
    const px = pos.x + Math.cos(angle) * radius * 0.58;
    const py = pos.y - lift + Math.sin(angle) * radius * 0.58;
    ctx.beginPath();
    for (let k = 0; k < 5; k++) {
      const a = angle + (k / 5) * Math.PI * 2;
      const x = px + Math.cos(a) * 2.7, y = py + Math.sin(a) * 2.7;
      if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath(); ctx.fill();
  }
  ctx.beginPath(); ctx.arc(pos.x, pos.y - lift, 3, 0, Math.PI * 2); ctx.fill();
}

function drawParticles(ctx, state) {
  for (const particle of state.particles) {
    const pos = worldToScreen(particle);
    ctx.save();
    ctx.translate(pos.x, pos.y - particle.z * 0.72);
    if (particle.confetti) ctx.rotate(particle.rotation || 0);
    ctx.globalAlpha = Math.min(1, particle.life);
    ctx.fillStyle = particle.color;
    ctx.fillRect(-particle.size / 2, -particle.size / 2, particle.size, particle.confetti ? particle.size * 0.55 : particle.size);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}
