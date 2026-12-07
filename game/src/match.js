// Match state, clock, goals, restarts, fouls, half-time and full-time.
import { TEAMS, WORLD, clamp } from "./config.js";
import { createBall, spawnConfetti, tryCollectBall, updateFreeBall, updateParticles } from "./ball-physics.js";
import { createTeams, nearestPlayer, resetToFormation } from "./players.js";
import { createRng } from "./rng.js";

export function createMatchState(audio, seed = 7) {
  const state = {
    audio, rng: createRng(seed),
    mode: "title", previousMode: "play",
    players: createTeams(), ball: createBall(),
    attackDirection: [1, -1],
    score: [0, 0], clockMinutes: 0, durationSeconds: 180, elapsedSeconds: 0,
    half: 1, halfAnnounced: false,
    activePlayer: null, difficulty: 1,
    banner: null, commentary: "Welcome to Breakwater Arena. Tidebreak in teal, Emberfall in crimson.",
    commentaryTimer: 0, crowdExcitement: 0.25,
    particles: [], events: [],
    stats: { shots: [0, 0], passes: [0, 0], possession: [0, 0], tackles: [0, 0] },
    charge: 0, charging: false, passTarget: null,
    restartTimer: 0, kickoffGrace: 0, goalTimer: 0, lastScorer: null,
    muted: false, shotScene: null, frozen: false, time: 0,
  };
  resetToFormation(state, 0);
  return state;
}

export function startMatch(state) {
  state.score = [0, 0];
  state.clockMinutes = 0; state.elapsedSeconds = 0;
  state.half = 1; state.halfAnnounced = false;
  state.attackDirection = [1, -1];
  state.stats = { shots: [0, 0], passes: [0, 0], possession: [0, 0], tackles: [0, 0] };
  for (const player of state.players) player.stamina = 1;
  state.particles.length = 0;
  resetToFormation(state, 0);
  state.mode = "play";
  state.restartTimer = 0.9;
  state.kickoffGrace = 2.4;
  showBanner(state, "KICK OFF", "Tidebreak get the Coastal Cup match under way", 1.6);
  setCommentary(state, "Under the lights at Breakwater Arena, Tidebreak kick off against Emberfall.");
  state.audio?.whistle(false);
}

export function showBanner(state, title, subtitle, seconds = 2.2) {
  state.banner = { title, subtitle, timer: seconds, total: seconds };
}
export function setCommentary(state, text) {
  state.commentary = text;
  state.commentaryTimer = 5;
}

export function updateMatch(state, dt) {
  state.time += dt;
  if (state.banner) {
    state.banner.timer -= dt;
    if (state.banner.timer <= 0) state.banner = null;
  }
  state.commentaryTimer = Math.max(0, state.commentaryTimer - dt);
  state.crowdExcitement = clamp(state.crowdExcitement - dt * 0.12, 0.18, 1);
  state.audio?.setCrowdExcitement(state.crowdExcitement);
  updateParticles(state, dt);
  drainEvents(state);

  if (state.mode === "goal") {
    state.goalTimer -= dt;
    updateFreeBall(state, dt * 0.35);
    if (state.goalTimer <= 0) {
      const kickoffTeam = 1 - state.lastScorer.team;
      resetToFormation(state, kickoffTeam);
      state.mode = "play";
      state.restartTimer = 0.9;
      state.kickoffGrace = 2.4;
      setCommentary(state, `${TEAMS[kickoffTeam].name} restart from the centre spot.`);
    }
    return;
  }
  if (state.mode !== "play") return;

  if (state.restartTimer > 0) {
    state.restartTimer -= dt;
    return;
  }

  state.kickoffGrace = Math.max(0, state.kickoffGrace - dt);
  state.elapsedSeconds += dt;
  state.clockMinutes = (state.elapsedSeconds / state.durationSeconds) * 90;
  if (state.ball.owner) state.stats.possession[state.ball.owner.team] += dt;

  if (!state.halfAnnounced && state.clockMinutes >= 45) {
    state.halfAnnounced = true;
    state.half = 2;
    state.attackDirection = [-1, 1];
    resetToFormation(state, 1);
    showBanner(state, "HALF TIME", `Tidebreak ${state.score[0]} - ${state.score[1]} Emberfall · teams switch ends`, 2.6);
    setCommentary(state, "Half time. The teams switch ends, and Emberfall restart the match.");
    state.audio?.whistle(true);
    state.restartTimer = 2.2;
    return;
  }
  if (state.clockMinutes >= 90) {
    state.clockMinutes = 90;
    state.mode = "fulltime";
    const result = state.score[0] === state.score[1]
      ? "Honours even at Breakwater Arena"
      : `${TEAMS[state.score[0] > state.score[1] ? 0 : 1].name} take the Coastal Cup points`;
    showBanner(state, "FULL TIME", result, 99);
    setCommentary(state, `Full time: Tidebreak ${state.score[0]}, Emberfall ${state.score[1]}. ${result}.`);
    state.audio?.whistle(true);
    state.crowdExcitement = 0.85;
    return;
  }

  const outcome = updateFreeBall(state, dt);
  if (outcome?.type === "goal") { registerGoal(state, outcome.scoringTeam); return; }
  tryCollectBall(state);
  checkBallOutOfPlay(state);
  drainEvents(state);
}

function registerGoal(state, scoringTeam) {
  state.score[scoringTeam]++;
  const scorer = state.ball.shotBy?.team === scoringTeam
    ? state.ball.shotBy
    : nearestPlayer(state.players, state.ball, (p) => p.team === scoringTeam && p.role !== "GK");
  state.lastScorer = scorer;
  state.mode = "goal";
  state.goalTimer = 3.4;
  state.crowdExcitement = 1;
  for (const player of state.players) {
    if (player.team === scoringTeam) player.celebrate = 3.2;
  }
  if (scorer) scorer.celebrate = 3.4;
  spawnConfetti(state, scoringTeam);
  showBanner(state, "GOAL!", `${scorer.name} scores for ${TEAMS[scoringTeam].name} · ${state.score[0]} - ${state.score[1]}`, 3.2);
  setCommentary(state, `GOAL! ${scorer.name} finds the net and the Breakwater crowd erupts. Tidebreak ${state.score[0]} - ${state.score[1]} Emberfall.`);
  state.audio?.cheer();
  state.audio?.whistle(false);
  state.ball.shotBy = null;
}

function checkBallOutOfPlay(state) {
  const ball = state.ball;
  if (ball.owner || state.mode !== "play") return;
  const centreY = WORLD.height / 2;
  if (ball.y < -8 || ball.y > WORLD.height + 8) {
    const awarded = 1 - ball.lastTouch;
    const spot = { x: clamp(ball.x, 40, WORLD.width - 40), y: ball.y < 0 ? 16 : WORLD.height - 16 };
    awardRestart(state, awarded, spot, "THROW-IN", `${TEAMS[awarded].name} throw-in on the touchline.`);
    return;
  }
  if (ball.x < -14 || ball.x > WORLD.width + 14) {
    if (Math.abs(ball.y - centreY) < 62) return; // goal handling owns this lane
    const defendingTeam = state.attackDirection[0] === (ball.x < 0 ? 1 : -1) ? 0 : 1;
    const attackingTeam = 1 - defendingTeam;
    if (ball.lastTouch === defendingTeam) {
      const spot = { x: ball.x < 0 ? 22 : WORLD.width - 22, y: ball.y < centreY ? 22 : WORLD.height - 22 };
      awardRestart(state, attackingTeam, spot, "CORNER", `Corner to ${TEAMS[attackingTeam].name}. Bodies pack the box.`);
    } else {
      const keeper = state.players[defendingTeam * 8];
      const spot = { x: ball.x < 0 ? 92 : WORLD.width - 92, y: centreY };
      awardRestart(state, defendingTeam, spot, "GOAL KICK", `${keeper.name} gathers for the goal kick.`);
    }
  }
}

export function awardRestart(state, team, spot, label, commentary) {
  const taker = nearestPlayer(state.players, spot, (p) => p.team === team && p.role !== "GK")
    || state.players[team * 8 + 5];
  taker.x = spot.x; taker.y = spot.y;
  taker.faceX = state.attackDirection[team]; taker.faceY = 0;
  state.ball.x = spot.x + state.attackDirection[team] * 16;
  state.ball.y = spot.y;
  state.ball.z = 0; state.ball.vx = 0; state.ball.vy = 0; state.ball.vz = 0;
  state.ball.owner = taker; state.ball.lastTouch = team;
  state.ball.intendedReceiver = null; state.ball.shotBy = null; state.ball.trail.length = 0;
  if (team === 0) state.activePlayer = taker;
  state.restartTimer = 0.85;
  showBanner(state, label, commentary, 1.15);
  setCommentary(state, commentary);
  state.audio?.whistle(false);
}

function drainEvents(state) {
  while (state.events.length) {
    const event = state.events.shift();
    if (event.type === "shot") {
      setCommentary(state, `${event.player.name} lets fly for ${TEAMS[event.player.team].name}!`);
      state.crowdExcitement = Math.max(state.crowdExcitement, 0.72);
    } else if (event.type === "save") {
      setCommentary(state, `Saved! ${event.player.name} throws a strong hand at it.`);
      state.crowdExcitement = Math.max(state.crowdExcitement, 0.8);
      state.audio?.groan();
    } else if (event.type === "save-spill") {
      setCommentary(state, `${event.player.name} parries it loose — rebound chance!`);
      state.crowdExcitement = 0.9;
    } else if (event.type === "post") {
      setCommentary(state, "Off the post! So close, and the crowd gasps as one.");
      state.crowdExcitement = 0.88;
    } else if (event.type === "bar") {
      setCommentary(state, "Clipped the bar and over. Inches from a famous goal.");
    } else if (event.type === "tackle-won") {
      state.stats.tackles[event.player.team]++;
      setCommentary(state, `${event.player.name} steps in and wins it cleanly for ${TEAMS[event.player.team].name}.`);
    } else if (event.type === "foul" && state.mode === "play") {
      const victimTeam = event.victim.team;
      awardRestart(state, victimTeam, { x: clamp(event.victim.x, 50, WORLD.width - 50), y: clamp(event.victim.y, 40, WORLD.height - 40) },
        "FREE KICK", `Foul by ${event.player.name}. Free kick to ${TEAMS[victimTeam].name}.`);
    } else if (event.type === "pass" && state.rng.chance(0.18)) {
      setCommentary(state, `${event.player.name} threads it toward ${event.receiver.name}.`);
    }
  }
}

export function possessionPercent(state) {
  const total = state.stats.possession[0] + state.stats.possession[1];
  if (total <= 0) return [50, 50];
  const first = Math.round((state.stats.possession[0] / total) * 100);
  return [first, 100 - first];
}
