// Night stadium, crowd, advertising boards, striped pitch, markings and goals.
import { GOAL, PITCH, VIEW, WORLD, worldToScreen } from "./config.js";
import { createRng } from "./rng.js";

const crowdRng = createRng(20261208);
const CROWD = Array.from({ length: 2600 }, () => ({
  x: crowdRng.range(8, VIEW.width - 8),
  y: crowdRng.range(8, VIEW.height - 8),
  phase: crowdRng.range(0, Math.PI * 2),
  color: crowdRng.pick(["#f2c9a4", "#dfa06f", "#b9744a", "#7c4a2d", "#35d0ba", "#ff7a45", "#f4fbf7", "#35506b", "#b51f35", "#f2c230"]),
  size: crowdRng.range(2.2, 4.4),
}));
const BOARDS = ["TIDEBREAK", "EMBERFALL", "COASTAL CUP", "BREAKWATER ARENA", "RIDE THE BREAK", "SPARK AND SURGE"];

export function drawStadium(ctx, state) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, "#081827"); sky.addColorStop(0.55, "#0c2b33"); sky.addColorStop(1, "#06131d");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawCrowd(ctx, state);
  drawFloodlights(ctx);
  drawBoards(ctx);
}

function drawCrowd(ctx, state) {
  const bounce = 1 + state.crowdExcitement * 3.2;
  for (const fan of CROWD) {
    const inPitch = fan.x > PITCH.x - 34 && fan.x < PITCH.x + PITCH.width + 34
      && fan.y > PITCH.y - 30 && fan.y < PITCH.y + PITCH.height + 34;
    if (inPitch) continue;
    const y = fan.y + Math.sin(state.time * (3 + state.crowdExcitement * 5) + fan.phase) * bounce * 0.35;
    ctx.fillStyle = fan.color;
    ctx.globalAlpha = 0.82;
    ctx.beginPath(); ctx.arc(fan.x, y, fan.size * 0.55, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 0.55;
    ctx.fillRect(fan.x - fan.size * 0.55, y + fan.size * 0.45, fan.size * 1.1, fan.size * 0.9);
  }
  ctx.globalAlpha = 1;
  // Stand roofs and tiers frame the bowl.
  ctx.fillStyle = "rgba(4,14,24,0.55)";
  ctx.fillRect(0, 0, VIEW.width, 18);
  ctx.fillRect(0, VIEW.height - 16, VIEW.width, 16);
}

function drawFloodlights(ctx) {
  for (const x of [70, VIEW.width - 70]) {
    const glow = ctx.createRadialGradient(x, 42, 4, x, 42, 190);
    glow.addColorStop(0, "rgba(255,250,205,0.5)");
    glow.addColorStop(1, "rgba(255,250,205,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(x - 190, 0, 380, 240);
    ctx.fillStyle = "#dcecf2";
    for (let row = 0; row < 2; row++) for (let col = 0; col < 4; col++) {
      ctx.beginPath(); ctx.arc(x - 24 + col * 16, 30 + row * 14, 5, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawBoards(ctx) {
  const topY = PITCH.y - 27, bottomY = PITCH.y + PITCH.height + 8;
  const boardWidth = (PITCH.width + 70) / 6;
  ctx.font = "800 13px Trebuchet MS, sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  BOARDS.forEach((label, i) => {
    for (const y of [topY, bottomY]) {
      const x = PITCH.x - 35 + i * boardWidth;
      ctx.fillStyle = i % 2 ? "#102a3d" : "#0e7c86";
      if (label === "EMBERFALL" || label === "SPARK AND SURGE") ctx.fillStyle = "#7c1224";
      roundRect(ctx, x + 2, y, boardWidth - 4, 19, 3); ctx.fill();
      ctx.fillStyle = "#f4fbf7";
      ctx.fillText(label, x + boardWidth / 2, y + 10);
    }
  });
}

export function drawPitch(ctx, state) {
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.55)"; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8;
  ctx.fillStyle = "#2e8b47";
  ctx.fillRect(PITCH.x - 18, PITCH.y - 8, PITCH.width + 36, PITCH.height + 16);
  ctx.restore();
  const stripes = 14;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 ? "#2f9e4f" : "#278544";
    ctx.fillRect(PITCH.x + (PITCH.width / stripes) * i, PITCH.y, PITCH.width / stripes + 1, PITCH.height);
  }
  // Subtle worn grass speckle, fixed so the pitch does not shimmer.
  const speckle = createRng(99);
  ctx.fillStyle = "rgba(255,255,220,0.05)";
  for (let i = 0; i < 420; i++) {
    ctx.fillRect(PITCH.x + speckle.range(0, PITCH.width), PITCH.y + speckle.range(0, PITCH.height), 3, 1.4);
  }
  drawMarkings(ctx);
  drawGoal(ctx, 0);
  drawGoal(ctx, 1);
  void state;
}

function pitchPoint(x, y) { return worldToScreen({ x, y }); }
function line(ctx, a, b) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }

function drawMarkings(ctx) {
  ctx.strokeStyle = "rgba(250,255,250,0.92)";
  ctx.lineWidth = 2.4;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.width, PITCH.height);
  line(ctx, pitchPoint(WORLD.width / 2, 0), pitchPoint(WORLD.width / 2, WORLD.height));
  const centre = pitchPoint(WORLD.width / 2, WORLD.height / 2);
  ctx.beginPath(); ctx.ellipse(centre.x, centre.y, 92, 72, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = "#fff";
  ctx.beginPath(); ctx.arc(centre.x, centre.y, 3.5, 0, Math.PI * 2); ctx.fill();
  for (const side of [0, 1]) {
    const dir = side === 0 ? 1 : -1;
    const goalX = side === 0 ? 0 : WORLD.width;
    box(ctx, goalX, dir, 165, 150);
    box(ctx, goalX, dir, 62, 78);
    const spot = pitchPoint(goalX + dir * 112, WORLD.height / 2);
    ctx.beginPath(); ctx.arc(spot.x, spot.y, 3.2, 0, Math.PI * 2); ctx.fill();
    const arcCentre = pitchPoint(goalX + dir * 112, WORLD.height / 2);
    ctx.beginPath();
    ctx.ellipse(arcCentre.x, arcCentre.y, 82, 64, 0, side === 0 ? -0.95 : Math.PI - 0.95, side === 0 ? 0.95 : Math.PI + 0.95, side !== 0);
    ctx.stroke();
  }
  for (const [x, y] of [[0, 0], [WORLD.width, 0], [0, WORLD.height], [WORLD.width, WORLD.height]]) {
    const corner = pitchPoint(x, y);
    ctx.beginPath(); ctx.arc(corner.x, corner.y, 11, 0, Math.PI * 2); ctx.stroke();
  }
}

function box(ctx, goalX, dir, depth, halfHeight) {
  const a = pitchPoint(goalX, WORLD.height / 2 - halfHeight);
  const b = pitchPoint(goalX + dir * depth, WORLD.height / 2 + halfHeight);
  ctx.strokeRect(Math.min(a.x, b.x), a.y, Math.abs(b.x - a.x), b.y - a.y);
}

function drawGoal(ctx, side) {
  const goalX = side === 0 ? 0 : WORLD.width;
  const outward = side === 0 ? -1 : 1;
  const top = pitchPoint(goalX, WORLD.height / 2 - GOAL.halfWidth);
  const bottom = pitchPoint(goalX, WORLD.height / 2 + GOAL.halfWidth);
  const depthPx = GOAL.depth;
  ctx.fillStyle = "rgba(240,250,255,0.16)";
  ctx.fillRect(Math.min(top.x, top.x + outward * depthPx), top.y, depthPx, bottom.y - top.y);
  ctx.strokeStyle = "rgba(240,250,255,0.42)";
  ctx.lineWidth = 1;
  for (let i = 0; i <= 5; i++) {
    const y = top.y + ((bottom.y - top.y) / 5) * i;
    line(ctx, { x: top.x, y }, { x: top.x + outward * depthPx, y });
  }
  for (let i = 0; i <= 4; i++) {
    const x = top.x + outward * (depthPx / 4) * i;
    line(ctx, { x, y: top.y }, { x, y: bottom.y });
  }
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 4;
  line(ctx, top, bottom);
  ctx.fillStyle = "#ffffff";
  for (const post of [top, bottom]) { ctx.beginPath(); ctx.arc(post.x, post.y, 4.5, 0, Math.PI * 2); ctx.fill(); }
}

export function roundRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}
