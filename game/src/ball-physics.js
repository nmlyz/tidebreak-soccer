// Ball flight, dribbling contact, posts, interceptions and keeper saves.
import { BALL_RADIUS, GOAL, WORLD, clamp } from "./config.js";

export function createBall() {
  return {
    x: WORLD.width / 2, y: WORLD.height / 2, z: 0,
    vx: 0, vy: 0, vz: 0, spin: 0, rotation: 0,
    owner: null, lastTouch: 0, intendedReceiver: null,
    shotBy: null, trail: [], heldByKeeper: 0,
  };
}

export function kickBall(state, player, target, power, lift = 0, kind = "pass") {
  const ball = state.ball;
  const dx = target.x - ball.x, dy = target.y - ball.y;
  const dist = Math.max(1, Math.hypot(dx, dy));
  ball.vx = (dx / dist) * power;
  ball.vy = (dy / dist) * power;
  ball.vz = lift;
  ball.spin = kind === "shot" ? clamp(dy / dist, -1, 1) * 55 : 0;
  ball.owner = null;
  ball.lastTouch = player.team;
  ball.shotBy = kind === "shot" ? player : null;
  ball.heldByKeeper = 0;
  player.kickCooldown = 0.45;
  state.audio?.kick(clamp(power / 720, 0.15, 1));
  spawnGrassParticles(state, ball.x, ball.y, kind === "shot" ? 14 : 6);
}

export function dribbleBall(state, dt) {
  const ball = state.ball, owner = ball.owner;
  if (!owner) return;
  const touch = 20 + Math.hypot(owner.vx, owner.vy) * 0.035;
  const targetX = owner.x + owner.faceX * touch;
  const targetY = owner.y + owner.faceY * touch;
  const blend = clamp(dt * 14, 0, 1);
  ball.x += (targetX - ball.x) * blend;
  ball.y += (targetY - ball.y) * blend;
  ball.z = Math.max(0, ball.z - dt * 90);
  ball.vx = owner.vx; ball.vy = owner.vy; ball.vz = 0;
  ball.rotation += Math.hypot(owner.vx, owner.vy) * dt * 0.055;
  ball.lastTouch = owner.team;
}

export function updateFreeBall(state, dt) {
  const ball = state.ball;
  if (ball.owner) { dribbleBall(state, dt); return null; }
  ball.trail.push({ x: ball.x, y: ball.y, z: ball.z, life: 0.28 });
  if (ball.trail.length > 26) ball.trail.shift();
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.vy += ball.spin * dt;
  ball.spin *= Math.pow(0.35, dt);
  if (ball.z > 0 || ball.vz > 0) {
    ball.z += ball.vz * dt;
    ball.vz -= 520 * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      if (Math.abs(ball.vz) > 130) { ball.vz = -ball.vz * 0.42; spawnGrassParticles(state, ball.x, ball.y, 5); }
      else ball.vz = 0;
    }
  }
  const friction = ball.z > 2 ? 0.32 : 0.62;
  const decay = Math.pow(1 - friction, dt);
  ball.vx *= decay; ball.vy *= decay;
  ball.rotation += Math.hypot(ball.vx, ball.vy) * dt * 0.045;
  return checkPostsAndGoal(state);
}

function checkPostsAndGoal(state) {
  const ball = state.ball;
  const centreY = WORLD.height / 2;
  for (const side of [0, WORLD.width]) {
    for (const postY of [centreY - GOAL.halfWidth, centreY + GOAL.halfWidth]) {
      const dx = ball.x - side, dy = ball.y - postY;
      const dist = Math.hypot(dx, dy);
      if (dist < BALL_RADIUS + 5 && ball.z < GOAL.crossbar + 8) {
        const nx = dx / (dist || 1), ny = dy / (dist || 1);
        ball.x = side + nx * (BALL_RADIUS + 6);
        ball.y = postY + ny * (BALL_RADIUS + 6);
        const dot = ball.vx * nx + ball.vy * ny;
        ball.vx = (ball.vx - 2 * dot * nx) * 0.72;
        ball.vy = (ball.vy - 2 * dot * ny) * 0.72;
        state.audio?.post();
        state.events.push({ type: "post" });
        return null;
      }
    }
    const crossing = side === 0 ? ball.x < -BALL_RADIUS : ball.x > WORLD.width + BALL_RADIUS;
    if (crossing && Math.abs(ball.y - centreY) < GOAL.halfWidth) {
      if (ball.z <= GOAL.crossbar) return { type: "goal", scoringTeam: side === 0 ? teamAttacking(state, -1) : teamAttacking(state, 1) };
      if (ball.z < GOAL.crossbar + 16 && Math.abs(ball.vx) > 80) {
        ball.vx *= -0.45; ball.vz = Math.abs(ball.vz) * 0.4 + 60;
        ball.x = side === 0 ? BALL_RADIUS : WORLD.width - BALL_RADIUS;
        state.audio?.post();
        state.events.push({ type: "bar" });
      }
    }
  }
  return null;
}

function teamAttacking(state, direction) {
  return state.attackDirection[0] === direction ? 0 : 1;
}

export function tryCollectBall(state) {
  const ball = state.ball;
  if (ball.owner || ball.z > 30) return null;
  const speed = Math.hypot(ball.vx, ball.vy);
  let best = null, bestDist = Infinity;
  for (const player of state.players) {
    if (player.kickCooldown > 0.28 || player.stumble > 0) continue;
    const reach = player.role === "GK" ? 34 : player === ball.intendedReceiver ? 34 : 24;
    const dist = Math.hypot(player.x - ball.x, player.y - ball.y);
    if (dist < reach && dist < bestDist) { best = player; bestDist = dist; }
  }
  if (!best) return null;
  const isShot = Boolean(ball.shotBy) && ball.shotBy.team !== best.team;
  if (best.role === "GK" && (isShot || speed > 330)) {
    best.dive = 0.65;
    if (speed > 620 && state.rng.chance(0.38)) {
      // A strong shot can spill loose for a rebound instead of always sticking.
      ball.vx = -ball.vx * 0.28 + state.rng.range(-90, 90);
      ball.vy = state.rng.range(-190, 190);
      ball.vz = 90; ball.shotBy = null; ball.lastTouch = best.team;
      state.events.push({ type: "save-spill", player: best });
      return best;
    }
    ball.owner = best; ball.heldByKeeper = 1.15;
    ball.vx = 0; ball.vy = 0; ball.vz = 0; ball.z = 8;
    ball.intendedReceiver = null;
    state.events.push({ type: isShot ? "save" : "keeper-claim", player: best });
    return best;
  }
  const isInterception = ball.intendedReceiver && best.team !== ball.intendedReceiver.team && best.role !== "GK";
  if (isInterception && speed > 285 && state.rng.chance(0.5)) {
    ball.vx *= 0.35; ball.vy += state.rng.range(-120, 120);
    ball.lastTouch = best.team;
    state.events.push({ type: "block", player: best });
    return best;
  }
  if (speed > 470 && best !== ball.intendedReceiver) {
    // Fast balls deflect off bodies rather than teleporting into possession.
    ball.vx *= -0.24; ball.vy = ball.vy * 0.35 + state.rng.range(-150, 150);
    ball.lastTouch = best.team; ball.shotBy = null;
    state.events.push({ type: "block", player: best });
    return best;
  }
  ball.owner = best;
  best.decisionTimer = Math.max(best.decisionTimer, 0.75);
  ball.vx = 0; ball.vy = 0; ball.vz = 0; ball.z = 0;
  ball.shotBy = null;
  if (best.team === 0 && best.role !== "GK") state.activePlayer = best;
  const received = ball.intendedReceiver === best;
  ball.intendedReceiver = null;
  state.events.push({ type: received ? "pass-received" : "won-ball", player: best });
  return best;
}

export function spawnGrassParticles(state, x, y, count) {
  for (let i = 0; i < count; i++) {
    state.particles.push({
      x, y, z: 2,
      vx: state.rng.range(-55, 55), vy: state.rng.range(-45, 45), vz: state.rng.range(25, 95),
      life: state.rng.range(0.25, 0.55), maxLife: 0.55,
      color: state.rng.pick(["#9be15d", "#5da84f", "#d8f3a5"]), size: state.rng.range(1.5, 3.2),
    });
  }
}

export function spawnConfetti(state, team) {
  const colors = team === 0 ? ["#35d0ba", "#f4fbf7", "#f2c230", "#0e7c86"] : ["#ff7a45", "#ffb340", "#f4fbf7", "#b51f35"];
  for (let i = 0; i < 150; i++) {
    state.particles.push({
      x: state.rng.range(60, WORLD.width - 60), y: state.rng.range(0, WORLD.height * 0.55), z: state.rng.range(90, 190),
      vx: state.rng.range(-35, 35), vy: state.rng.range(-10, 45), vz: state.rng.range(-55, -18),
      life: state.rng.range(1.6, 3.2), maxLife: 3.2,
      color: state.rng.pick(colors), size: state.rng.range(2.5, 5), confetti: true,
      rotation: state.rng.range(0, Math.PI * 2),
    });
  }
}

export function updateParticles(state, dt) {
  for (const particle of state.particles) {
    particle.life -= dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.z += particle.vz * dt;
    if (!particle.confetti) particle.vz -= 260 * dt;
    else particle.rotation += dt * 5;
    if (particle.z < 0) particle.z = 0;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const point of state.ball.trail) point.life -= dt;
  state.ball.trail = state.ball.trail.filter((p) => p.life > 0);
}
