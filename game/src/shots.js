// Seeded screenshot scenes: real match states rendered by the game's own code.
import { WORLD } from "./config.js";
import { spawnConfetti } from "./ball-physics.js";
import { resetToFormation } from "./players.js";
import { setCommentary, showBanner } from "./match.js";

function place(state, team, index, x, y, faceX = 1, faceY = 0) {
  const player = state.players[team * 8 + index];
  player.x = x; player.y = y; player.vx = faceX * 120; player.vy = faceY * 80;
  player.faceX = faceX; player.faceY = faceY;
  player.runPhase = index * 1.35 + team;
  return player;
}

function baseScene(state, score, minutes, possession) {
  state.attackDirection = [1, -1];
  state.half = minutes < 45 ? 1 : 2;
  if (state.half === 2) state.attackDirection = [-1, 1];
  resetToFormation(state, 0);
  state.mode = "play";
  state.frozen = true;
  state.score = [...score];
  state.clockMinutes = minutes;
  state.elapsedSeconds = (minutes / 90) * state.durationSeconds;
  state.stats = {
    shots: [7, 5], passes: [86, 74], tackles: [9, 8],
    possession: [possession, 100 - possession],
  };
  state.crowdExcitement = 0.55;
  state.time = 12.4;
}

export function applyShotScene(state, name) {
  if (name === "cover") return coverScene(state);
  if (name === "corner") return cornerScene(state);
  if (name === "goal") return goalScene(state);
  if (name === "fulltime") return fullTimeScene(state);
  return false;
}

// Cover: Tidebreak's striker shapes to shoot, runners and pressers all around.
function coverScene(state) {
  baseScene(state, [2, 1], 34 + 18 / 60, 57);
  // Tidebreak attacking right.
  place(state, 0, 0, 62, 348, 1); place(state, 0, 1, 300, 118, 1, 0.3);
  place(state, 0, 2, 268, 352, 1); place(state, 0, 3, 330, 566, 1, -0.3);
  place(state, 0, 4, 690, 118, 1, 0.45); place(state, 0, 5, 612, 318, 1, 0.1);
  place(state, 0, 6, 742, 548, 1, -0.5);
  const striker = place(state, 0, 7, 812, 392, 1, -0.35);
  striker.stamina = 0.68;
  // Emberfall defending their goal on the right.
  place(state, 1, 0, 982, 386, -1); place(state, 1, 1, 842, 210, -1, 0.4);
  place(state, 1, 2, 884, 438, -1, -0.3); place(state, 1, 3, 806, 574, -1, -0.4);
  place(state, 1, 4, 612, 150, -1, 0.3); place(state, 1, 5, 700, 470, -1, -0.2);
  place(state, 1, 6, 560, 560, -1, -0.3); place(state, 1, 7, 452, 330, -1);
  state.ball.owner = striker;
  state.ball.x = 836; state.ball.y = 382; state.ball.z = 0;
  state.ball.lastTouch = 0;
  state.activePlayer = striker;
  state.passTarget = state.players[6];
  state.charging = true; state.charge = 0.62;
  state.aimPoint = { x: 1152, y: 322 };
  setCommentary(state, "Tova Lind drives at the box — Tidebreak hunting a third!");
  state.crowdExcitement = 0.82;
  return true;
}

// Corner: a packed box, the taker over the ball, both teams set.
function cornerScene(state) {
  baseScene(state, [1, 1], 57 + 42 / 60, 49);
  state.attackDirection = [1, -1]; state.half = 1;
  place(state, 0, 0, 70, 340, 1); place(state, 0, 1, 360, 150, 1, 0.2);
  place(state, 0, 2, 330, 430, 1); place(state, 0, 3, 470, 560, 1, -0.2);
  const taker = place(state, 0, 4, 1006, 54, 0.4, 1);
  place(state, 0, 5, 760, 250, 1, 0.3); place(state, 0, 6, 888, 500, 1, -0.4);
  place(state, 0, 7, 918, 330, 1);
  place(state, 1, 0, 978, 352, -1); place(state, 1, 1, 892, 238, -1, 0.3);
  place(state, 1, 2, 902, 420, -1, -0.3); place(state, 1, 3, 842, 540, -1, -0.4);
  place(state, 1, 4, 700, 180, -1, 0.3); place(state, 1, 5, 742, 452, -1, -0.2);
  place(state, 1, 6, 610, 300, -1); place(state, 1, 7, 500, 372, -1);
  state.ball.owner = taker;
  state.ball.x = 1030; state.ball.y = 40; state.ball.z = 0;
  state.activePlayer = taker;
  taker.stamina = 0.54;
  showBanner(state, "CORNER", "Tidebreak corner · bodies pack the Emberfall box", 99);
  setCommentary(state, "Noa Fenwick swings it in — Lind and Voss rise together!");
  state.crowdExcitement = 0.78;
  return true;
}

// Goal: the ball in the net, scorer celebrating, confetti over the pitch.
function goalScene(state) {
  baseScene(state, [3, 1], 78 + 9 / 60, 58);
  state.attackDirection = [1, -1]; state.half = 1;
  place(state, 0, 0, 76, 330, 1); place(state, 0, 1, 420, 140, 1, 0.3);
  place(state, 0, 2, 390, 470, 1); place(state, 0, 3, 520, 580, 1, -0.3);
  place(state, 0, 4, 760, 170, 1, 0.4); place(state, 0, 5, 700, 390, 1);
  place(state, 0, 6, 838, 520, 1, -0.4);
  const scorer = place(state, 0, 7, 946, 300, 0.6, -0.8);
  place(state, 1, 0, 986, 392, -1); place(state, 1, 1, 880, 220, -1, 0.3);
  place(state, 1, 2, 896, 452, -1, -0.3); place(state, 1, 3, 820, 570, -1, -0.4);
  place(state, 1, 4, 640, 190, -1, 0.3); place(state, 1, 5, 680, 500, -1, -0.2);
  place(state, 1, 6, 560, 320, -1); place(state, 1, 7, 470, 400, -1);
  for (const player of state.players) if (player.team === 0) player.celebrate = 2.6;
  state.players[9].celebrate = 0; state.players[10].celebrate = 0;
  state.mode = "goal";
  state.goalTimer = 99;
  state.ball.owner = null;
  state.ball.x = WORLD.width + 18; state.ball.y = 306; state.ball.z = 16;
  state.ball.vx = 0; state.ball.vy = 0;
  state.activePlayer = scorer;
  scorer.stamina = 0.47;
  spawnConfetti(state, 0);
  for (const particle of state.particles) particle.z = Math.max(20, particle.z - 55);
  showBanner(state, "GOAL!", "Tova Lind scores for Tidebreak · 3 - 1", 99);
  setCommentary(state, "GOAL! Lind bends it beyond Voss and the Breakwater crowd erupts!");
  state.crowdExcitement = 1;
  return true;
}

// Full time: result and match stats over the pitch, clock stopped at 90:00.
function fullTimeScene(state) {
  baseScene(state, [3, 1], 90, 58);
  state.attackDirection = [1, -1]; state.half = 2;
  place(state, 0, 0, 120, 340, 1); place(state, 0, 1, 330, 150, 1, 0.2);
  place(state, 0, 2, 300, 430, 1); place(state, 0, 3, 420, 560, 1, -0.2);
  place(state, 0, 4, 560, 180, 1, 0.3); place(state, 0, 5, 540, 360, 1);
  place(state, 0, 6, 640, 520, 1, -0.3); place(state, 0, 7, 720, 330, 1);
  place(state, 1, 0, 930, 340, -1); place(state, 1, 1, 760, 180, -1, 0.3);
  place(state, 1, 2, 780, 450, -1, -0.3); place(state, 1, 3, 680, 570, -1, -0.4);
  place(state, 1, 4, 560, 140, -1, 0.3); place(state, 1, 5, 600, 470, -1, -0.2);
  place(state, 1, 6, 470, 300, -1); place(state, 1, 7, 400, 400, -1);
  for (const player of state.players) { player.vx = 0; player.vy = 0; if (player.team === 0) player.celebrate = 2; }
  state.mode = "fulltime";
  state.ball.owner = state.players[7];
  state.ball.x = 742; state.ball.y = 338;
  state.activePlayer = state.players[7];
  state.banner = null;
  setCommentary(state, "Full time: Tidebreak 3, Emberfall 1. Tidebreak win the Coastal Cup match.");
  state.crowdExcitement = 0.9;
  return true;
}
