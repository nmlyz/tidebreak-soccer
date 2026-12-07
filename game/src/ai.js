// Team shape, pressing, support runs, carrier decisions and keeper play.
import { DIFFICULTIES, WORLD, clamp, distance } from "./config.js";
import { formationHome, movePlayerToward, nearestPlayer, teamPlayers } from "./players.js";
import { kickBall } from "./ball-physics.js";

export function goalCentreFor(state, team) {
  return { x: state.attackDirection[team] > 0 ? WORLD.width : 0, y: WORLD.height / 2 };
}
export function ownGoalCentreFor(state, team) {
  return { x: state.attackDirection[team] > 0 ? 0 : WORLD.width, y: WORLD.height / 2 };
}

function shiftedHome(state, player) {
  const home = formationHome(player, state.attackDirection[player.team]);
  const ball = state.ball;
  const teamHasBall = ball.owner?.team === player.team;
  const pullX = teamHasBall ? 0.24 : 0.17;
  const pullY = teamHasBall ? 0.13 : 0.2;
  let x = home.x + (ball.x - WORLD.width / 2) * pullX;
  let y = home.y + (ball.y - WORLD.height / 2) * pullY;
  if (teamHasBall && player.role !== "GK") {
    // Wide players stretch the pitch; the striker pins the last defender.
    if (["LM", "RM", "LB", "RB"].includes(player.role)) y += (home.y < WORLD.height / 2 ? -34 : 34);
    if (player.role === "ST") x += state.attackDirection[player.team] * 42;
  }
  return { x: clamp(x, 24, WORLD.width - 24), y: clamp(y, 28, WORLD.height - 28) };
}

export function updateTeamAi(state, dt) {
  const difficulty = DIFFICULTIES[state.difficulty];
  const ball = state.ball;
  const owner = ball.owner;
  for (const player of state.players) {
    player.kickCooldown = Math.max(0, player.kickCooldown - dt);
    player.tackleCooldown = Math.max(0, player.tackleCooldown - dt);
    player.stumble = Math.max(0, player.stumble - dt);
    player.dive = Math.max(0, player.dive - dt);
    player.celebrate = Math.max(0, player.celebrate - dt);
    if (player === state.activePlayer && player.team === 0 && state.mode === "play") continue;
    if (player.role === "GK") { updateKeeper(state, player, dt); continue; }
    if (owner === player) { updateCarrier(state, player, dt, difficulty); continue; }

    const teammates = teamPlayers(state, player.team).filter((p) => p.role !== "GK");
    const rankedByBall = [...teammates].sort((a, b) => distance(a, ball) - distance(b, ball));
    const rank = rankedByBall.indexOf(player);
    const loose = !owner;
    const defending = owner && owner.team !== player.team;
    const speedScale = player.team === 1 ? difficulty.aiSpeed : 1;
    let target = shiftedHome(state, player);
    let sprint = false;

    if (loose && rank < 2 && ball.z < 42) {
      target = predictedBallPoint(state, 0.32);
      sprint = rank === 0;
    } else if (defending && rank === 0) {
      // First defender presses the carrier's front foot.
      target = { x: owner.x + owner.faceX * 18, y: owner.y + owner.faceY * 18 };
      sprint = distance(player, owner) > 95;
      maybeAiTackle(state, player, owner, difficulty);
    } else if (defending && rank === 1 && difficulty.press > 0.8) {
      // Second defender screens the pass into midfield instead of chasing too.
      const goal = ownGoalCentreFor(state, player.team);
      target = { x: (owner.x + goal.x) / 2, y: owner.y * 0.62 + goal.y * 0.38 };
      sprint = distance(player, target) > 150;
    } else if (owner?.team === player.team && player.role === "ST") {
      const goal = goalCentreFor(state, player.team);
      target = { x: clamp(ball.x + state.attackDirection[player.team] * 190, 70, WORLD.width - 70), y: goal.y + (ball.y < goal.y ? 105 : -105) };
      sprint = distance(player, target) > 130;
    }
    movePlayerToward(player, target, dt, { speed: 198 * speedScale, sprint });
  }
}

function predictedBallPoint(state, seconds) {
  const ball = state.ball;
  return {
    x: clamp(ball.x + ball.vx * seconds, 12, WORLD.width - 12),
    y: clamp(ball.y + ball.vy * seconds, 12, WORLD.height - 12),
  };
}

function maybeAiTackle(state, defender, carrier, difficulty) {
  if (defender.tackleCooldown > 0 || carrier.role === "GK" || state.kickoffGrace > 0) return;
  if (distance(defender, carrier) > 31) return;
  defender.tackleCooldown = 1.6;
  state.audio?.tackle();
  const chance = defender.team === 1 ? difficulty.tackle * 0.68 : 0.5;
  if (state.rng.chance(chance)) {
    state.ball.owner = defender;
    state.ball.intendedReceiver = null;
    carrier.stumble = 0.45;
    if (defender.team === 0) state.activePlayer = defender;
    state.events.push({ type: "tackle-won", player: defender });
  } else if (state.rng.chance(0.16)) {
    state.events.push({ type: "foul", player: defender, victim: carrier });
  } else {
    defender.stumble = 0.55;
    state.events.push({ type: "tackle-missed", player: defender });
  }
}

function updateCarrier(state, player, dt, difficulty) {
  const ball = state.ball;
  const goal = goalCentreFor(state, player.team);
  const goalDist = distance(player, goal);
  const nearestOpponent = nearestPlayer(state.players, player, (p) => p.team !== player.team && p.role !== "GK");
  const pressure = nearestOpponent ? distance(player, nearestOpponent) : 999;
  player.decisionTimer -= dt;

  if (goalDist < 262 && Math.abs(player.y - goal.y) < 215 && player.decisionTimer <= 0) {
    const error = player.team === 1 ? difficulty.shotError : 34;
    const target = { x: goal.x, y: goal.y + state.rng.range(-52, 52) + state.rng.range(-error, error) * 0.35 };
    kickBall(state, player, target, clamp(560 + (300 - goalDist) * 0.7, 560, 760), state.rng.range(55, 145), "shot");
    state.stats.shots[player.team]++;
    state.events.push({ type: "shot", player });
    player.decisionTimer = 0.8;
    return;
  }
  if (player.decisionTimer <= 0 && (pressure < 92 || state.rng.chance(0.34))) {
    const receiver = choosePassReceiver(state, player);
    if (receiver) {
      const lead = { x: receiver.x + receiver.vx * 0.35, y: receiver.y + receiver.vy * 0.35 };
      ball.intendedReceiver = receiver;
      kickBall(state, player, lead, clamp(distance(player, receiver) * 2.15, 300, 620), distance(player, receiver) > 300 ? 70 : 0, "pass");
      state.stats.passes[player.team]++;
      state.events.push({ type: "pass", player, receiver });
      player.decisionTimer = 0.9;
      return;
    }
  }
  if (player.decisionTimer <= 0) player.decisionTimer = state.rng.range(0.35, 0.8);

  // Dribble toward goal, veering away from the closest presser.
  let target = { x: goal.x, y: goal.y + clamp((player.y - goal.y) * 0.35, -120, 120) };
  if (nearestOpponent && pressure < 120) {
    target.y += player.y < nearestOpponent.y ? -95 : 95;
    target.x -= state.attackDirection[player.team] * 30;
  }
  const speedScale = player.team === 1 ? difficulty.aiSpeed : 1;
  movePlayerToward(player, target, dt, { speed: 202 * speedScale, sprint: pressure > 105 && goalDist > 240 });
}

export function choosePassReceiver(state, passer, direction = null, through = false) {
  const goal = goalCentreFor(state, passer.team);
  let best = null, bestScore = -Infinity;
  for (const mate of teamPlayers(state, passer.team)) {
    if (mate === passer || mate.role === "GK") continue;
    const dx = mate.x - passer.x, dy = mate.y - passer.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 55 || dist > 520) continue;
    let score = -Math.abs(dist - 230) * 0.35;
    score += (state.attackDirection[passer.team] * dx) * (through ? 0.85 : 0.42);
    score -= Math.abs(mate.y - goal.y) * 0.08;
    const nearestOpponent = nearestPlayer(state.players, mate, (p) => p.team !== passer.team);
    if (nearestOpponent) score += clamp(distance(mate, nearestOpponent), 0, 170) * 0.55;
    // Prefer a clear passing lane: penalise opponents standing on the line.
    for (const opponent of state.players) {
      if (opponent.team === passer.team) continue;
      const laneT = clamp(((opponent.x - passer.x) * dx + (opponent.y - passer.y) * dy) / (dist * dist), 0, 1);
      const laneDist = Math.hypot(opponent.x - (passer.x + dx * laneT), opponent.y - (passer.y + dy * laneT));
      if (laneT > 0.15 && laneT < 0.9 && laneDist < 55) score -= (55 - laneDist) * 2.4;
    }
    if (direction?.active) {
      const alignment = (dx / dist) * direction.x + (dy / dist) * direction.y;
      score += alignment * 260;
      if (alignment < -0.25) score -= 220;
    }
    if (score > bestScore) { bestScore = score; best = mate; }
  }
  return best;
}

function updateKeeper(state, keeper, dt) {
  const ball = state.ball;
  const ownGoal = ownGoalCentreFor(state, keeper.team);
  if (ball.owner === keeper) {
    ball.heldByKeeper -= dt;
    movePlayerToward(keeper, { x: ownGoal.x + state.attackDirection[keeper.team] * 58, y: WORLD.height / 2 }, dt, { speed: 150 });
    if (ball.heldByKeeper <= 0) {
      const receiver = choosePassReceiver(state, keeper) || teamPlayers(state, keeper.team)[5];
      ball.intendedReceiver = receiver;
      kickBall(state, keeper, { x: receiver.x, y: receiver.y }, 560, 150, "pass");
      state.stats.passes[keeper.team]++;
      state.events.push({ type: "keeper-distribution", player: keeper, receiver });
    }
    return;
  }
  const ballThreat = Math.abs(ball.x - ownGoal.x);
  const lineX = ownGoal.x + state.attackDirection[keeper.team] * clamp(52 - ballThreat * 0.035, 24, 52);
  const targetY = clamp(WORLD.height / 2 + (ball.y - WORLD.height / 2) * 0.58, WORLD.height / 2 - 92, WORLD.height / 2 + 92);
  const looseClose = !ball.owner && distance(keeper, ball) < 150 && ball.z < 26;
  const target = looseClose ? predictedBallPoint(state, 0.2) : { x: lineX, y: targetY };
  movePlayerToward(keeper, target, dt, { speed: looseClose ? 245 : 215, sprint: looseClose });
  if (ball.shotBy && ball.shotBy.team !== keeper.team) keeper.faceX = Math.sign(ball.x - keeper.x) || keeper.faceX;
}
