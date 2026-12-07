// Shared match geometry, teams, formations and tuning for Tidebreak Soccer.
export const VIEW = { width: 1280, height: 720 };
export const PITCH = { x: 112, y: 92, width: 1056, height: 536 };
export const WORLD = { width: 1050, height: 680 };
export const GOAL = { halfWidth: 62, depth: 34, crossbar: 34 };
export const BALL_RADIUS = 9;
export const PLAYER_RADIUS = 15;

export const TEAMS = [
  {
    name: "Tidebreak", short: "TID", motto: "Ride the break",
    shirt: "#0e7c86", shirtDark: "#07545e", trim: "#f4fbf7", shorts: "#f4fbf7",
    socks: "#0e7c86", keeper: "#f2c230", accent: "#35d0ba",
    names: ["Maren Vale", "Ivo Park", "Sena Holt", "Ruth Calder", "Noa Fenwick", "Alba Rios", "Kian Mercer", "Tova Lind"],
  },
  {
    name: "Emberfall", short: "EMB", motto: "Spark and surge",
    shirt: "#b51f35", shirtDark: "#7c1224", trim: "#ffb340", shorts: "#21151c",
    socks: "#b51f35", keeper: "#7c4dff", accent: "#ff7a45",
    names: ["Dario Voss", "Mira Solace", "Petr Hale", "June Okafor", "Silas Brand", "Ines Marlow", "Rocco Fenn", "Ada Kestrel"],
  },
];

// Eight-a-side shape: keeper, three defenders, three midfielders, one striker.
// Coordinates are in world units for a team attacking left to right.
export const FORMATION = [
  { role: "GK", number: 1, x: 42, y: 340, pace: 0.82 },
  { role: "LB", number: 3, x: 205, y: 128, pace: 0.98 },
  { role: "CB", number: 4, x: 168, y: 340, pace: 0.92 },
  { role: "RB", number: 2, x: 205, y: 552, pace: 0.98 },
  { role: "LM", number: 8, x: 408, y: 132, pace: 1.03 },
  { role: "CM", number: 6, x: 372, y: 340, pace: 0.97 },
  { role: "RM", number: 7, x: 408, y: 548, pace: 1.03 },
  { role: "ST", number: 9, x: 468, y: 340, pace: 1.08 },
];

export const DIFFICULTIES = [
  { label: "Harbour", aiSpeed: 0.9, press: 0.75, shotError: 46, tackle: 0.42 },
  { label: "Coastal", aiSpeed: 1.0, press: 1.0, shotError: 30, tackle: 0.58 },
  { label: "Tempest", aiSpeed: 1.09, press: 1.22, shotError: 18, tackle: 0.72 },
];

export const SKIN_TONES = ["#f2c9a4", "#dfa06f", "#b9744a", "#7c4a2d", "#f7d7b5", "#c98a5e"];
export const HAIR_COLORS = ["#201713", "#4a2c17", "#8a5a2b", "#d9b36a", "#111111", "#6e6259"];

export function clamp(value, low, high) { return Math.max(low, Math.min(high, value)); }
export function distance(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
export function worldToScreen(point) {
  return {
    x: PITCH.x + (point.x / WORLD.width) * PITCH.width,
    y: PITCH.y + (point.y / WORLD.height) * PITCH.height,
  };
}
export function screenToWorld(point) {
  return {
    x: ((point.x - PITCH.x) / PITCH.width) * WORLD.width,
    y: ((point.y - PITCH.y) / PITCH.height) * WORLD.height,
  };
}
export function formatClock(minutes) {
  const totalSeconds = Math.max(0, Math.floor(minutes * 60));
  return `${String(Math.floor(totalSeconds / 60)).padStart(2, "0")}:${String(totalSeconds % 60).padStart(2, "0")}`;
}
