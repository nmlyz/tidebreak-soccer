// Player creation, formation homes and stamina-aware movement.
import { FORMATION, HAIR_COLORS, SKIN_TONES, TEAMS, WORLD, clamp } from "./config.js";

export function createTeams() {
  const players = [];
  for (let team = 0; team < 2; team++) {
    FORMATION.forEach((slot, index) => {
      players.push({
        id: team * 8 + index, team, role: slot.role, number: slot.number,
        name: TEAMS[team].names[index], homeSlot: slot,
        x: 0, y: 0, vx: 0, vy: 0, faceX: team === 0 ? 1 : -1, faceY: 0,
        pace: slot.pace, stamina: 1, runPhase: index * 0.7,
        kickCooldown: 0, tackleCooldown: 0, stumble: 0, dive: 0, celebrate: 0,
        decisionTimer: 0.4 + index * 0.13,
        skin: SKIN_TONES[(index * 2 + team * 3) % SKIN_TONES.length],
        hair: HAIR_COLORS[(index + team * 2) % HAIR_COLORS.length],
        hairStyle: (index + team) % 3,
      });
    });
  }
  return players;
}

export function formationHome(player, attackDirection) {
  const slot = player.homeSlot;
  return {
    x: attackDirection > 0 ? slot.x : WORLD.width - slot.x,
    y: slot.y,
  };
}

export function resetToFormation(state, kickoffTeam = 0) {
  for (const player of state.players) {
    const home = formationHome(player, state.attackDirection[player.team]);
    player.x = home.x; player.y = home.y;
    player.vx = 0; player.vy = 0;
    player.faceX = state.attackDirection[player.team]; player.faceY = 0;
    player.stumble = 0; player.dive = 0; player.celebrate = 0;
  }
  const striker = state.players[kickoffTeam * 8 + 7];
  const midfielder = state.players[kickoffTeam * 8 + 5];
  striker.x = WORLD.width / 2 - state.attackDirection[kickoffTeam] * 14;
  striker.y = WORLD.height / 2;
  midfielder.x = WORLD.width / 2 - state.attackDirection[kickoffTeam] * 62;
  midfielder.y = WORLD.height / 2 + 38;
  state.ball.x = WORLD.width / 2; state.ball.y = WORLD.height / 2;
  state.ball.z = 0; state.ball.vx = 0; state.ball.vy = 0; state.ball.vz = 0;
  state.ball.owner = striker; state.ball.lastTouch = kickoffTeam;
  state.ball.intendedReceiver = null; state.ball.trail.length = 0;
  state.activePlayer = kickoffTeam === 0 ? striker : state.players[5];
}

export function movePlayerToward(player, target, dt, options = {}) {
  const dx = target.x - player.x, dy = target.y - player.y;
  const dist = Math.hypot(dx, dy);
  const sprinting = Boolean(options.sprint) && player.stamina > 0.04;
  const baseSpeed = (options.speed ?? 205) * player.pace;
  const staminaFactor = 0.72 + player.stamina * 0.28;
  const speed = baseSpeed * staminaFactor * (sprinting ? 1.38 : 1) * (player.stumble > 0 ? 0.35 : 1);
  if (dist > 4) {
    const step = Math.min(dist, speed * dt);
    player.vx = (dx / dist) * speed; player.vy = (dy / dist) * speed;
    player.x += (dx / dist) * step; player.y += (dy / dist) * step;
    player.faceX = dx / dist; player.faceY = dy / dist;
    player.runPhase += dt * (sprinting ? 13 : 9.5);
    if (sprinting) player.stamina = clamp(player.stamina - dt * 0.16, 0, 1);
    else player.stamina = clamp(player.stamina - dt * 0.012, 0.25, 1);
  } else {
    player.vx *= 0.7; player.vy *= 0.7;
    player.stamina = clamp(player.stamina + dt * 0.045, 0, 1);
  }
  player.x = clamp(player.x, 8, WORLD.width - 8);
  player.y = clamp(player.y, 10, WORLD.height - 10);
  return dist;
}

export function recoverStamina(player, dt, exertion) {
  if (exertion < 0.35) player.stamina = clamp(player.stamina + dt * 0.035, 0, 1);
}

export function nearestPlayer(players, point, filter = () => true) {
  let best = null, bestDist = Infinity;
  for (const player of players) {
    if (!filter(player)) continue;
    const dist = Math.hypot(player.x - point.x, player.y - point.y);
    if (dist < bestDist) { best = player; bestDist = dist; }
  }
  return best;
}

export function teamPlayers(state, team) { return state.players.filter((p) => p.team === team); }
