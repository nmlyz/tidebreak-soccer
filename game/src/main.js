// Tidebreak Soccer entry point: game loop, player controls and rendering order.
import { WORLD, clamp, screenToWorld } from "./config.js";
import { createMatchAudio } from "./audio.js";
import { createInput } from "./input.js";
import { createMatchState, setCommentary, startMatch, updateMatch } from "./match.js";
import { choosePassReceiver, goalCentreFor, updateTeamAi } from "./ai.js";
import { kickBall, spawnGrassParticles } from "./ball-physics.js";
import { movePlayerToward, nearestPlayer } from "./players.js";
import { drawPitch, drawStadium } from "./render-pitch.js";
import { drawPlayersAndBall } from "./render-players.js";
import { drawHud } from "./render-hud.js";
import { applyShotScene } from "./shots.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const statusLine = document.getElementById("status");
const audio = createMatchAudio();
const input = createInput(canvas);
const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed")) || 7;
const state = createMatchState(audio, seed);
const shotName = params.get("shot");
if (shotName) {
  state.shotScene = shotName;
  applyShotScene(state, shotName);
}
window.__tidebreak = state;

function announce(text) { statusLine.textContent = text; }

function aimDirection() {
  const move = input.moveVector();
  if (move.active) return move;
  const mouseWorld = screenToWorld(input.mouse);
  const dx = mouseWorld.x - state.activePlayer.x;
  const dy = mouseWorld.y - state.activePlayer.y;
  const length = Math.hypot(dx, dy) || 1;
  return { x: dx / length, y: dy / length, active: true };
}

function refreshPassTarget() {
  const owner = state.ball.owner;
  if (!owner || owner.team !== 0 || owner.role === "GK") { state.passTarget = null; return; }
  state.passTarget = choosePassReceiver(state, owner, aimDirection(), false);
}

function playerPass(through = false) {
  const owner = state.ball.owner;
  if (!owner || owner.team !== 0 || owner.kickCooldown > 0) return;
  const receiver = choosePassReceiver(state, owner, aimDirection(), through);
  if (!receiver) return;
  const leadSeconds = through ? 0.85 : 0.38;
  const direction = state.attackDirection[0];
  const target = {
    x: clamp(receiver.x + receiver.vx * leadSeconds + (through ? direction * 85 : 0), 18, WORLD.width - 18),
    y: clamp(receiver.y + receiver.vy * leadSeconds, 18, WORLD.height - 18),
  };
  const dist = Math.hypot(target.x - state.ball.x, target.y - state.ball.y);
  state.ball.intendedReceiver = receiver;
  kickBall(state, owner, target, clamp(dist * (through ? 2.5 : 2.2), 330, 700), dist > 330 ? 75 : 0, "pass");
  state.stats.passes[0]++;
  state.activePlayer = receiver;
  setCommentary(state, through
    ? `${owner.name} slides it through for ${receiver.name} to chase.`
    : `${owner.name} picks out ${receiver.name}.`);
}

function playerShoot() {
  const owner = state.ball.owner;
  if (!owner || owner.team !== 0 || owner.kickCooldown > 0) return;
  const goal = goalCentreFor(state, 0);
  const mouseWorld = screenToWorld(input.mouse);
  const move = input.moveVector();
  let targetY = goal.y + clamp((mouseWorld.y - goal.y) * 0.55, -58, 58);
  if (move.active) targetY = goal.y + move.y * 52;
  const power = 520 + state.charge * 330;
  const lift = 35 + state.charge * 150;
  kickBall(state, owner, { x: goal.x, y: targetY }, power, lift, "shot");
  state.stats.shots[0]++;
  setCommentary(state, `${owner.name} strikes it ${state.charge > 0.75 ? "with real venom" : "low and hard"}!`);
  state.crowdExcitement = Math.max(state.crowdExcitement, 0.75);
}

function playerTackle() {
  const player = state.activePlayer;
  if (!player || player.tackleCooldown > 0 || state.ball.owner?.team === 0) return;
  player.tackleCooldown = 0.85;
  audio.tackle();
  spawnGrassParticles(state, player.x, player.y, 8);
  const carrier = state.ball.owner;
  if (carrier && carrier.team === 1 && carrier.role !== "GK") {
    const dist = Math.hypot(player.x - carrier.x, player.y - carrier.y);
    if (dist < 46) {
      if (state.rng.chance(0.72)) {
        state.ball.owner = player;
        carrier.stumble = 0.5;
        state.stats.tackles[0]++;
        setCommentary(state, `${player.name} wins the tackle and Tidebreak break forward!`);
      } else if (state.rng.chance(0.22)) {
        state.events.push({ type: "foul", player, victim: carrier });
      } else {
        player.stumble = 0.6;
        setCommentary(state, `${carrier.name} rides the challenge and keeps going.`);
      }
      return;
    }
  }
  // A short lunge toward the ball when it is loose.
  const dx = state.ball.x - player.x, dy = state.ball.y - player.y;
  const length = Math.hypot(dx, dy) || 1;
  player.x += (dx / length) * 22;
  player.y += (dy / length) * 22;
  player.faceX = dx / length; player.faceY = dy / length;
}

function switchPlayer() {
  const candidates = state.players.filter((p) => p.team === 0 && p.role !== "GK" && p !== state.activePlayer);
  const next = nearestPlayer(candidates, state.ball);
  if (next) {
    state.activePlayer = next;
    announce(`Controlling ${next.name}`);
  }
}

function handleMenuKeys() {
  if (input.justPressed("1")) { state.difficulty = 0; audio.ui(); }
  if (input.justPressed("2")) { state.difficulty = 1; audio.ui(); }
  if (input.justPressed("3")) { state.difficulty = 2; audio.ui(); }
  if (input.justPressed("t") && state.mode === "title") {
    state.durationSeconds = state.durationSeconds === 120 ? 180 : state.durationSeconds === 180 ? 300 : 120;
    audio.ui();
  }
  if (input.justPressed("m")) {
    state.muted = audio.toggleMute();
    setCommentary(state, state.muted ? "Sound off." : "Sound on. The Breakwater crowd returns.");
  }
  if ((input.justPressed("enter") || input.mouse.clicked) && (state.mode === "title" || state.mode === "fulltime")) {
    audio.unlock();
    startMatch(state);
    announce("Kick off. Tidebreak versus Emberfall.");
    return true;
  }
  if (input.justPressed("r") && state.mode !== "title") {
    audio.unlock();
    startMatch(state);
    return true;
  }
  if (input.justPressed("p") || input.justPressed("escape")) {
    if (state.mode === "play") { state.previousMode = "play"; state.mode = "paused"; }
    else if (state.mode === "paused") state.mode = "play";
  }
  return false;
}

function updateControlledPlayer(dt) {
  const player = state.activePlayer;
  if (!player) return;
  const move = input.moveVector();
  if (move.active) {
    const sprint = input.held("shift");
    const target = { x: player.x + move.x * 120, y: player.y + move.y * 120 };
    movePlayerToward(player, target, dt, { speed: state.ball.owner === player ? 196 : 212, sprint });
  } else {
    player.vx *= 0.72; player.vy *= 0.72;
    player.stamina = clamp(player.stamina + dt * 0.05, 0, 1);
  }
  if (input.justPressed("q")) switchPlayer();
  if (input.justPressed("space") || input.mouse.clicked) playerPass(false);
  if (input.justPressed("l")) playerPass(true);
  if (input.justPressed("e") || input.justPressed("j")) playerTackle();
  if (input.held("k") && state.ball.owner === player) {
    state.charging = true;
    state.charge = clamp(state.charge + dt * 1.45, 0, 1);
  } else if (state.charging) {
    playerShoot();
    state.charging = false;
    state.charge = 0;
  }
  state.aimPoint = { x: input.mouse.x, y: input.mouse.y };
  refreshPassTarget();
}

function autoSwitchWhenDefending() {
  if (state.ball.owner?.team !== 1) return;
  const nearest = nearestPlayer(state.players, state.ball.owner, (p) => p.team === 0 && p.role !== "GK");
  if (nearest && nearest !== state.activePlayer) {
    const currentDist = Math.hypot(state.activePlayer.x - state.ball.x, state.activePlayer.y - state.ball.y);
    const nearestDist = Math.hypot(nearest.x - state.ball.x, nearest.y - state.ball.y);
    if (nearestDist + 70 < currentDist) state.activePlayer = nearest;
  }
}

function render() {
  drawStadium(ctx, state);
  drawPitch(ctx, state);
  drawPlayersAndBall(ctx, state);
  drawHud(ctx, state);
}

let lastTimestamp = performance.now();
function frame(timestamp) {
  const dt = clamp((timestamp - lastTimestamp) / 1000, 0, 1 / 30);
  lastTimestamp = timestamp;
  if (!state.frozen) {
    const consumed = handleMenuKeys();
    if (!consumed && state.mode === "play" && state.restartTimer <= 0) {
      updateControlledPlayer(dt);
      autoSwitchWhenDefending();
    }
    if (state.mode === "play" && state.restartTimer <= 0) updateTeamAi(state, dt);
    updateMatch(state, dt);
    input.endFrame();
  }
  render();
  requestAnimationFrame(frame);
}
render();
requestAnimationFrame(frame);
