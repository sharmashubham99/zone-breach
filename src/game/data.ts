import type { EnemySpec, WeaponSpec } from "./types";

export const WORLD = 2600;
export const TOTAL_HOSTILES = 30;

export const WEAPONS: WeaponSpec[] = [
  {
    id: "ar",
    name: "VK-71 RIFLE",
    short: "VK-71",
    damage: 25,
    rate: 0.108,
    magSize: 30,
    reserveStart: 150,
    reserveMax: 300,
    reload: 1.45,
    spread: 0.045,
    bulletSpeed: 1250,
    pellets: 1,
    pierce: 0,
    color: "#ffd377",
    recoil: 2.2,
  },
  {
    id: "smg",
    name: "WASP-9 SMG",
    short: "WASP",
    damage: 14,
    rate: 0.062,
    magSize: 42,
    reserveStart: 210,
    reserveMax: 420,
    reload: 1.3,
    spread: 0.11,
    bulletSpeed: 1050,
    pellets: 1,
    pierce: 0,
    color: "#ffc35c",
    recoil: 1.3,
  },
  {
    id: "shotgun",
    name: "BREACH-12",
    short: "BRCH",
    damage: 13,
    rate: 0.62,
    magSize: 7,
    reserveStart: 42,
    reserveMax: 84,
    reload: 1.85,
    spread: 0.24,
    bulletSpeed: 980,
    pellets: 8,
    pierce: 1,
    color: "#ffe2a1",
    recoil: 6,
    pelletsLife: 0.34,
  },
  {
    id: "sniper",
    name: "LONGBOW .50",
    short: "LBOW",
    damage: 108,
    rate: 0.82,
    magSize: 5,
    reserveStart: 20,
    reserveMax: 40,
    reload: 2.15,
    spread: 0.008,
    bulletSpeed: 2100,
    pellets: 1,
    pierce: 2,
    color: "#d8f7ff",
    recoil: 7,
  },
];

export const WEAPON_MAP: Record<string, WeaponSpec> = Object.fromEntries(
  WEAPONS.map((w) => [w.id, w])
);

export const ENEMIES: Record<EnemySpec["kind"], EnemySpec> = {
  grunt: {
    kind: "grunt",
    hp: 50,
    speed: 118,
    radius: 19,
    damage: 8,
    range: 300,
    score: 100,
    color: "#e0603a",
    plate: "#2c3630",
    label: "RAIDER",
    fireInterval: 1.7,
  },
  rusher: {
    kind: "rusher",
    hp: 40,
    speed: 200,
    radius: 17,
    damage: 13,
    range: 60,
    score: 130,
    color: "#f0a13c",
    plate: "#3a2b22",
    label: "STALKER",
    fireInterval: 0.9,
  },
  marksman: {
    kind: "marksman",
    hp: 48,
    speed: 92,
    radius: 18,
    damage: 15,
    range: 470,
    score: 160,
    color: "#d64f6a",
    plate: "#292d38",
    label: "MARKSMAN",
    fireInterval: 2.2,
  },
  heavy: {
    kind: "heavy",
    hp: 185,
    speed: 82,
    radius: 26,
    damage: 8,
    range: 320,
    score: 260,
    color: "#b04bd6",
    plate: "#2b3036",
    label: "JUGGERNAUT",
    fireInterval: 2.5,
  },
};

export const ZONE_RADII = [1500, 1180, 900, 660, 480, 330];
export const ZONE_PHASE_SECONDS = [17, 19, 19, 18, 16, 999];
export const ZONE_SHRINK_SECONDS = 5;

export const PALETTE = {
  bg: "#080c0b",
  ground: "#1b241f",
  groundDark: "#131b17",
  groundLight: "#26332a",
  sand: "#3a3a2b",
  zone: "#45e2c0",
  flame: "#ff7a1a",
  acid: "#c9f26b",
  danger: "#ff4d4d",
  bone: "#e8efdd",
};

export const clamp = (v: number, min: number, max: number) =>
  v < min ? min : v > max ? max : v;

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export const rand = (min: number, max: number) => min + Math.random() * (max - min);

export const randInt = (min: number, max: number) =>
  Math.floor(min + Math.random() * (max - min + 1));

export const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

export function angleDiff(a: number, b: number) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function dist(x1: number, y1: number, x2: number, y2: number) {
  return Math.hypot(x2 - x1, y2 - y1);
}

export function formatTime(secs: number) {
  const s = Math.max(0, Math.floor(secs));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

/** Seeded pseudo-random generator so the island is consistent per run. */
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Circle vs axis-aligned rect resolution. Returns push-out vector. */
export function circleRect(
  cx: number,
  cy: number,
  r: number,
  rx: number,
  ry: number,
  rw: number,
  rh: number
) {
  const nx = clamp(cx, rx, rx + rw);
  const ny = clamp(cy, ry, ry + rh);
  const dx = cx - nx;
  const dy = cy - ny;
  const d2 = dx * dx + dy * dy;
  if (d2 > r * r) return null;
  const d = Math.sqrt(d2);
  if (d === 0) {
    // Center inside rect: push out via nearest edge.
    const left = cx - rx;
    const right = rx + rw - cx;
    const top = cy - ry;
    const bottom = ry + rh - cy;
    const m = Math.min(left, right, top, bottom);
    if (m === left) return { x: -(left + r), y: 0 };
    if (m === right) return { x: right + r, y: 0 };
    if (m === top) return { x: 0, y: -(top + r) };
    return { x: 0, y: bottom + r };
  }
  const overlap = r - d;
  return { x: (dx / d) * overlap, y: (dy / d) * overlap };
}

/** Segment vs rect intersection test. */
export function segRect(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  rx: number,
  ry: number,
  rw: number,
  rh: number
) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  let t0 = 0;
  let t1 = 1;
  const p = [-dx, dx, -dy, dy];
  const q = [x1 - rx, rx + rw - x1, y1 - ry, ry + rh - y1];
  for (let i = 0; i < 4; i++) {
    if (p[i] === 0) {
      if (q[i] < 0) return false;
    } else {
      const t = q[i] / p[i];
      if (p[i] < 0) {
        if (t > t1) return false;
        if (t > t0) t0 = t;
      } else {
        if (t < t0) return false;
        if (t < t1) t1 = t;
      }
    }
  }
  return true;
}

export function pointSegDist(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const l2 = dx * dx + dy * dy;
  if (l2 === 0) return Math.hypot(px - x1, py - y1);
  let t = ((px - x1) * dx + (py - y1) * dy) / l2;
  t = clamp(t, 0, 1);
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

export function formatScore(n: number) {
  return Math.floor(n).toLocaleString("en-US");
}
