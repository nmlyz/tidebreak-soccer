// Broadcast scoreboard, stamina, radar, commentary, banners and menus.
import { DIFFICULTIES, TEAMS, VIEW, WORLD, clamp, formatClock, worldToScreen } from "./config.js";
import { possessionPercent } from "./match.js";
import { roundRect } from "./render-pitch.js";

export function drawHud(ctx, state) {
  drawScoreboard(ctx, state);
  drawStaminaAndPlayer(ctx, state);
  drawRadar(ctx, state);
  drawCommentary(ctx, state);
  drawAimGuide(ctx, state);
  if (state.banner && state.mode !== "title") drawBanner(ctx, state);
  if (state.mode === "title") drawTitleScreen(ctx, state);
  if (state.mode === "paused") drawPauseScreen(ctx, state);
  if (state.mode === "fulltime") drawFullTimeScreen(ctx, state);
}

function panel(ctx, x, y, width, height, fill = "rgba(5,18,28,0.88)") {
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, width, height, 10); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.22)"; ctx.lineWidth = 1; ctx.stroke();
}

function drawScoreboard(ctx, state) {
  const x = 28, y = 24;
  panel(ctx, x, y, 386, 58);
  ctx.fillStyle = TEAMS[0].shirt; roundRect(ctx, x + 8, y + 8, 74, 42, 7); ctx.fill();
  ctx.fillStyle = TEAMS[1].shirt; roundRect(ctx, x + 196, y + 8, 74, 42, 7); ctx.fill();
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffffff"; ctx.font = "900 21px Trebuchet MS, sans-serif";
  ctx.fillText(TEAMS[0].short, x + 45, y + 30);
  ctx.fillText(TEAMS[1].short, x + 233, y + 30);
  ctx.font = "900 30px Trebuchet MS, sans-serif";
  ctx.fillText(`${state.score[0]} - ${state.score[1]}`, x + 139, y + 30);
  ctx.fillStyle = "#ffe45e"; ctx.font = "900 22px Trebuchet MS, sans-serif";
  ctx.fillText(formatClock(state.clockMinutes), x + 326, y + 24);
  ctx.fillStyle = "#cfe6ec"; ctx.font = "700 10px Trebuchet MS, sans-serif";
  ctx.fillText(state.mode === "fulltime" ? "FULL TIME" : "COASTAL CUP", x + 326, y + 45);
  // Possession strip under the score bug.
  const possession = possessionPercent(state);
  ctx.fillStyle = TEAMS[0].accent; ctx.fillRect(x + 8, y + 63, 370 * possession[0] / 100, 4);
  ctx.fillStyle = TEAMS[1].accent; ctx.fillRect(x + 8 + 370 * possession[0] / 100, y + 63, 370 * possession[1] / 100, 4);
}

function drawStaminaAndPlayer(ctx, state) {
  const player = state.activePlayer;
  if (!player) return;
  const x = 28, y = VIEW.height - 72;
  panel(ctx, x, y, 292, 50);
  ctx.textAlign = "left"; ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffffff"; ctx.font = "800 15px Trebuchet MS, sans-serif";
  ctx.fillText(`#${player.number} ${player.name} · ${player.role}`, x + 14, y + 16);
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  roundRect(ctx, x + 14, y + 31, 190, 9, 5); ctx.fill();
  const staminaColor = player.stamina > 0.45 ? "#35d0ba" : player.stamina > 0.22 ? "#f2c230" : "#ff5a4e";
  ctx.fillStyle = staminaColor;
  roundRect(ctx, x + 14, y + 31, 190 * clamp(player.stamina, 0, 1), 9, 5); ctx.fill();
  ctx.fillStyle = "#cfe6ec"; ctx.font = "700 10px Trebuchet MS, sans-serif";
  ctx.fillText("STAMINA", x + 214, y + 36);
  if (state.charging) {
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    roundRect(ctx, x + 14, y - 18, 264, 11, 6); ctx.fill();
    ctx.fillStyle = state.charge > 0.82 ? "#ff5a4e" : "#ffe45e";
    roundRect(ctx, x + 14, y - 18, 264 * clamp(state.charge, 0, 1), 11, 6); ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.font = "800 10px Trebuchet MS, sans-serif";
    ctx.fillText("SHOT POWER", x + 14, y - 27);
  }
}

function drawRadar(ctx, state) {
  const width = 196, height = 118, x = VIEW.width - width - 28, y = VIEW.height - height - 24;
  panel(ctx, x, y, width, height, "rgba(5,24,20,0.82)");
  ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 1.2;
  ctx.strokeRect(x + 10, y + 10, width - 20, height - 20);
  ctx.beginPath(); ctx.moveTo(x + width / 2, y + 10); ctx.lineTo(x + width / 2, y + height - 10); ctx.stroke();
  ctx.beginPath(); ctx.arc(x + width / 2, y + height / 2, 17, 0, Math.PI * 2); ctx.stroke();
  for (const player of state.players) {
    const px = x + 10 + (player.x / WORLD.width) * (width - 20);
    const py = y + 10 + (player.y / WORLD.height) * (height - 20);
    ctx.fillStyle = player === state.activePlayer ? "#ffe45e" : TEAMS[player.team].accent;
    ctx.beginPath(); ctx.arc(px, py, player === state.activePlayer ? 4.4 : 3.4, 0, Math.PI * 2); ctx.fill();
  }
  const bx = x + 10 + (state.ball.x / WORLD.width) * (width - 20);
  const by = y + 10 + (state.ball.y / WORLD.height) * (height - 20);
  ctx.fillStyle = "#ffffff"; ctx.strokeStyle = "#17242b";
  ctx.beginPath(); ctx.arc(bx, by, 3.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
}

function drawCommentary(ctx, state) {
  const width = 610, x = (VIEW.width - width) / 2, y = VIEW.height - 58;
  panel(ctx, x, y, width, 38, "rgba(5,18,28,0.78)");
  ctx.fillStyle = "#ffe45e"; ctx.font = "900 11px Trebuchet MS, sans-serif";
  ctx.textAlign = "left"; ctx.textBaseline = "middle";
  ctx.fillText("LIVE", x + 16, y + 20);
  ctx.fillStyle = "#f4fbf7"; ctx.font = "700 14px Trebuchet MS, sans-serif";
  ctx.fillText(fitText(ctx, state.commentary, width - 82), x + 58, y + 20);
}

function fitText(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let result = text;
  while (result.length > 8 && ctx.measureText(`${result}…`).width > maxWidth) result = result.slice(0, -1);
  return `${result}…`;
}

function drawAimGuide(ctx, state) {
  if (state.mode !== "play" || !state.aimPoint || state.ball.owner?.team !== 0) return;
  const from = worldToScreen(state.ball);
  const to = state.aimPoint;
  ctx.strokeStyle = state.charging ? "rgba(255,228,94,0.95)" : "rgba(255,255,255,0.38)";
  ctx.lineWidth = state.charging ? 4 : 2;
  ctx.setLineDash([8, 7]);
  ctx.beginPath(); ctx.moveTo(from.x, from.y - 8); ctx.lineTo(to.x, to.y); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = state.charging ? "#ffe45e" : "rgba(255,255,255,0.75)";
  ctx.beginPath(); ctx.arc(to.x, to.y, 5, 0, Math.PI * 2); ctx.fill();
}

function drawBanner(ctx, state) {
  const banner = state.banner;
  const progress = 1 - banner.timer / banner.total;
  const scale = progress < 0.12 ? 0.82 + progress * 1.5 : 1;
  const alpha = banner.timer < 0.35 ? banner.timer / 0.35 : 1;
  ctx.save();
  ctx.globalAlpha = clamp(alpha, 0, 1);
  ctx.translate(VIEW.width / 2, 158);
  ctx.scale(scale, scale);
  panel(ctx, -290, -46, 580, 92, "rgba(5,18,28,0.9)");
  ctx.fillStyle = banner.title === "GOAL!" ? "#ffe45e" : "#ffffff";
  ctx.font = "900 44px Trebuchet MS, sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(banner.title, 0, -13);
  ctx.fillStyle = "#cfe6ec"; ctx.font = "700 18px Trebuchet MS, sans-serif";
  ctx.fillText(banner.subtitle, 0, 26);
  ctx.restore();
}

function drawTitleScreen(ctx, state) {
  ctx.fillStyle = "rgba(3,12,20,0.58)";
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 290, 92, 700, 536, "rgba(5,20,30,0.94)");
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillStyle = "#35d0ba"; ctx.font = "900 17px Trebuchet MS, sans-serif";
  ctx.fillText("BREAKWATER ARENA · COASTAL CUP", VIEW.width / 2, 138);
  ctx.fillStyle = "#ffffff"; ctx.font = "900 66px Trebuchet MS, sans-serif";
  ctx.fillText("TIDEBREAK", VIEW.width / 2, 196);
  ctx.fillStyle = "#ffe45e"; ctx.font = "900 44px Trebuchet MS, sans-serif";
  ctx.fillText("SOCCER", VIEW.width / 2, 248);
  ctx.fillStyle = "#cfe6ec"; ctx.font = "700 18px Trebuchet MS, sans-serif";
  ctx.fillText("Tidebreak (teal) vs Emberfall (crimson) · eight-a-side", VIEW.width / 2, 292);
  ctx.font = "600 16px Trebuchet MS, sans-serif";
  const lines = [
    "WASD / arrows — move        Shift — sprint (stamina)",
    "Space / click — pass to the highlighted team-mate",
    "L — through ball        Hold K — charge a rising shot",
    "E — tackle / press        Q — switch player        Mouse — aim",
    "P — pause        M — sound        R — restart match",
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 338 + i * 29));
  ctx.fillStyle = "#ffffff"; ctx.font = "800 17px Trebuchet MS, sans-serif";
  ctx.fillText(`Difficulty: ${DIFFICULTIES[state.difficulty].label}  (1 / 2 / 3)      Match: ${state.durationSeconds / 60} min  (T)`, VIEW.width / 2, 510);
  const pulse = 0.72 + Math.sin(state.time * 4) * 0.28;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = "#ffe45e"; ctx.font = "900 25px Trebuchet MS, sans-serif";
  ctx.fillText("PRESS ENTER OR CLICK TO KICK OFF", VIEW.width / 2, 566);
  ctx.globalAlpha = 1;
}

function drawPauseScreen(ctx, state) {
  ctx.fillStyle = "rgba(3,12,20,0.62)"; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 390, 190, 500, 330);
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffffff"; ctx.font = "900 44px Trebuchet MS, sans-serif";
  ctx.fillText("PAUSED", VIEW.width / 2, 248);
  ctx.font = "700 19px Trebuchet MS, sans-serif"; ctx.fillStyle = "#cfe6ec";
  ctx.fillText(`Tidebreak ${state.score[0]} - ${state.score[1]} Emberfall · ${formatClock(state.clockMinutes)}`, VIEW.width / 2, 304);
  drawStatsLines(ctx, state, 352);
  ctx.fillStyle = "#ffe45e"; ctx.font = "800 18px Trebuchet MS, sans-serif"; ctx.textAlign = "center";
  ctx.fillText("P resume · R restart · M sound", VIEW.width / 2, 478);
}

function drawStatsLines(ctx, state, startY) {
  const possession = possessionPercent(state);
  const rows = [
    ["Possession", `${possession[0]}%`, `${possession[1]}%`],
    ["Shots", state.stats.shots[0], state.stats.shots[1]],
    ["Passes", state.stats.passes[0], state.stats.passes[1]],
    ["Tackles won", state.stats.tackles[0], state.stats.tackles[1]],
  ];
  ctx.font = "700 17px Trebuchet MS, sans-serif";
  rows.forEach((row, i) => {
    const y = startY + i * 30;
    ctx.fillStyle = "#35d0ba"; ctx.textAlign = "right"; ctx.fillText(String(row[1]), VIEW.width / 2 - 130, y);
    ctx.fillStyle = "#cfe6ec"; ctx.textAlign = "center"; ctx.fillText(row[0], VIEW.width / 2, y);
    ctx.fillStyle = "#ff7a45"; ctx.textAlign = "left"; ctx.fillText(String(row[2]), VIEW.width / 2 + 130, y);
  });
}

function drawFullTimeScreen(ctx, state) {
  ctx.fillStyle = "rgba(3,12,20,0.5)"; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 340, 150, 600, 420, "rgba(5,20,30,0.94)");
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffe45e"; ctx.font = "900 52px Trebuchet MS, sans-serif";
  ctx.fillText("FULL TIME", VIEW.width / 2, 208);
  ctx.fillStyle = "#ffffff"; ctx.font = "900 34px Trebuchet MS, sans-serif";
  ctx.fillText(`TIDEBREAK ${state.score[0]} - ${state.score[1]} EMBERFALL`, VIEW.width / 2, 268);
  ctx.fillStyle = "#cfe6ec"; ctx.font = "700 17px Trebuchet MS, sans-serif";
  ctx.fillText(state.score[0] === state.score[1] ? "A hard-fought draw under the lights" : `${state.score[0] > state.score[1] ? "Tidebreak" : "Emberfall"} win the Coastal Cup match`, VIEW.width / 2, 306);
  drawStatsLines(ctx, state, 356);
  ctx.fillStyle = "#ffe45e"; ctx.font = "900 21px Trebuchet MS, sans-serif"; ctx.textAlign = "center";
  ctx.fillText("PRESS ENTER FOR A REMATCH", VIEW.width / 2, 522);
}
