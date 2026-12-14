import { ENEMIES, WORLD, ZONE_RADII, clamp, dist } from "./data";
import type { ZoneBreachEngine, EnemyState, Obstacle, ParticleState } from "./engine";

/* ------------------------------------------------------------------ utils */

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function shadow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, stretch = 1) {
  ctx.save();
  ctx.translate(x + 4, y + 7);
  ctx.scale(stretch, 0.55);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 1.25);
  g.addColorStop(0, "rgba(0,0,0,0.48)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/* ----------------------------------------------------------------- ground */

export function createGround(random: () => number): HTMLCanvasElement {
  const S = 0.5;
  const c = document.createElement("canvas");
  c.width = Math.round(WORLD * S);
  c.height = Math.round(WORLD * S);
  const g = c.getContext("2d");
  if (!g) return c;
  g.scale(S, S);

  g.fillStyle = "#1a231e";
  g.fillRect(0, 0, WORLD, WORLD);

  const sheen = g.createRadialGradient(WORLD * 0.48, WORLD * 0.42, 120, WORLD / 2, WORLD / 2, WORLD * 0.7);
  sheen.addColorStop(0, "rgba(80,103,76,0.34)");
  sheen.addColorStop(0.45, "rgba(50,68,54,0.12)");
  sheen.addColorStop(1, "rgba(4,8,6,0.5)");
  g.fillStyle = sheen;
  g.fillRect(0, 0, WORLD, WORLD);

  // terrain patches
  const patchColors = ["#28352a", "#333b2b", "#3b3a2c", "#1c2b22", "#2f3d31", "#45422f"];
  for (let i = 0; i < 340; i++) {
    const x = random() * WORLD;
    const y = random() * WORLD;
    const rx = 28 + random() * 190;
    const ry = rx * (0.45 + random() * 0.8);
    g.save();
    g.translate(x, y);
    g.rotate(random() * Math.PI);
    g.fillStyle = patchColors[Math.floor(random() * patchColors.length)];
    g.globalAlpha = 0.1 + random() * 0.2;
    g.beginPath();
    g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  // dirt roads
  g.save();
  g.strokeStyle = "#4b4638";
  g.lineCap = "round";
  g.globalAlpha = 0.55;
  const road = (pts: number[][], width: number) => {
    g.lineWidth = width;
    g.beginPath();
    g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    g.stroke();
    g.save();
    g.globalAlpha = 0.5;
    g.strokeStyle = "#5f5945";
    g.lineWidth = width * 0.5;
    g.stroke();
    g.restore();
  };
  road([
    [0, 740],
    [520, 880],
    [980, 1210],
    [1430, 1290],
    [2010, 1660],
    [2600, 1720],
  ], 118);
  road([
    [1300, 0],
    [1240, 460],
    [1320, 980],
    [1240, 1620],
    [1360, 2600],
  ], 96);
  road([
    [340, 2600],
    [560, 2060],
    [1080, 1760],
    [1900, 1150],
    [2320, 240],
  ], 72);
  g.restore();

  // concrete pads
  for (let i = 0; i < 11; i++) {
    const x = 150 + random() * (WORLD - 400);
    const y = 150 + random() * (WORLD - 400);
    const w = 240 + random() * 260;
    const h = 200 + random() * 240;
    g.globalAlpha = 0.25 + random() * 0.12;
    g.fillStyle = "#3c443c";
    g.fillRect(x, y, w, h);
    g.strokeStyle = "rgba(120,130,115,0.25)";
    g.lineWidth = 3;
    g.strokeRect(x + 8, y + 8, w - 16, h - 16);
  }
  g.globalAlpha = 1;

  // grid
  g.strokeStyle = "rgba(160,180,150,0.055)";
  g.lineWidth = 1.5;
  const step = 130;
  g.beginPath();
  for (let x = 0; x <= WORLD; x += step) {
    g.moveTo(x, 0);
    g.lineTo(x, WORLD);
  }
  for (let y = 0; y <= WORLD; y += step) {
    g.moveTo(0, y);
    g.lineTo(WORLD, y);
  }
  g.stroke();

  // cracks and grass tufts
  g.strokeStyle = "rgba(10,16,12,0.4)";
  for (let i = 0; i < 150; i++) {
    let x = random() * WORLD;
    let y = random() * WORLD;
    g.lineWidth = 1 + random() * 1.6;
    g.beginPath();
    g.moveTo(x, y);
    for (let k = 0; k < 4; k++) {
      x += (random() - 0.5) * 46;
      y += (random() - 0.5) * 46;
      g.lineTo(x, y);
    }
    g.stroke();
  }
  for (let i = 0; i < 520; i++) {
    const x = random() * WORLD;
    const y = random() * WORLD;
    g.strokeStyle = random() < 0.5 ? "rgba(94,114,80,0.32)" : "rgba(66,86,60,0.36)";
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (random() - 0.5) * 12, y - 5 - random() * 10);
    g.stroke();
  }

  // border
  g.fillStyle = "#101713";
  g.fillRect(0, 0, WORLD, 60);
  g.fillRect(0, WORLD - 60, WORLD, 60);
  g.fillRect(0, 0, 60, WORLD);
  g.fillRect(WORLD - 60, 0, 60, WORLD);
  g.strokeStyle = "rgba(255,122,26,0.3)";
  g.lineWidth = 4;
  g.strokeRect(64, 64, WORLD - 128, WORLD - 128);

  return c;
}

/* -------------------------------------------------------------- obstacles */

function drawObstacle(ctx: CanvasRenderingContext2D, o: Obstacle) {
  const { x, y, w, h } = o;
  ctx.save();
  ctx.fillStyle = "rgba(0,0,0,0.34)";
  rr(ctx, x + 10, y + 14, w, h, 8);
  ctx.fill();

  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(o.rot);
  ctx.translate(-w / 2, -h / 2);

  if (o.kind === "container") {
    ctx.fillStyle = o.tint > 0.5 ? "#3d4a3e" : "#44504a";
    rr(ctx, 0, 0, w, h, 4);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.fillRect(4, 4, w - 8, 5);
    ctx.strokeStyle = "rgba(0,0,0,0.3)";
    ctx.lineWidth = 2;
    const across = w > h;
    const n = Math.floor((across ? w : h) / 16);
    for (let i = 1; i < n; i++) {
      ctx.beginPath();
      if (across) {
        ctx.moveTo(i * 16, 6);
        ctx.lineTo(i * 16, h - 6);
      } else {
        ctx.moveTo(6, i * 16);
        ctx.lineTo(w - 6, i * 16);
      }
      ctx.stroke();
    }
    ctx.strokeStyle = "#2b3630";
    ctx.lineWidth = 3;
    rr(ctx, 1.5, 1.5, w - 3, h - 3, 4);
    ctx.stroke();
    ctx.fillStyle = "rgba(255,122,26,0.82)";
    if (across) ctx.fillRect(w * 0.12, h * 0.36, w * 0.16, h * 0.28);
    else ctx.fillRect(w * 0.36, h * 0.12, w * 0.28, h * 0.16);
  } else if (o.kind === "crate") {
    ctx.fillStyle = o.tint > 0.5 ? "#5a4c33" : "#4c4936";
    rr(ctx, 0, 0, w, h, 3);
    ctx.fill();
    ctx.fillStyle = "rgba(240,220,170,0.1)";
    ctx.fillRect(4, 4, w - 8, 4);
    ctx.strokeStyle = "rgba(24,20,12,0.55)";
    ctx.lineWidth = 4;
    rr(ctx, 4, 4, w - 8, h - 8, 2);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(6, 6);
    ctx.lineTo(w - 6, h - 6);
    ctx.moveTo(w - 6, 6);
    ctx.lineTo(6, h - 6);
    ctx.stroke();
    ctx.fillStyle = "rgba(255,122,26,0.5)";
    ctx.fillRect(w * 0.44, h * 0.44, w * 0.12, h * 0.12);
  } else if (o.kind === "rock") {
    ctx.fillStyle = o.tint > 0.5 ? "#4c5147" : "#454d49";
    ctx.beginPath();
    const pts = 7;
    for (let i = 0; i < pts; i++) {
      const a = (i / pts) * Math.PI * 2;
      const rr2 = 0.74 + ((i * 37) % 10) / 34;
      const px = w / 2 + Math.cos(a) * (w / 2) * rr2;
      const py = h / 2 + Math.sin(a) * (h / 2) * rr2;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(20,26,22,0.7)";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = "rgba(190,200,170,0.13)";
    ctx.beginPath();
    ctx.ellipse(w * 0.4, h * 0.34, w * 0.22, h * 0.16, -0.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = "#4b5049";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "rgba(220,225,200,0.1)";
    ctx.fillRect(0, 0, w, 5);
    ctx.strokeStyle = "rgba(20,26,22,0.55)";
    ctx.lineWidth = 2;
    ctx.strokeRect(2, 2, w - 4, h - 4);
    ctx.strokeStyle = "rgba(20,26,22,0.4)";
    ctx.lineWidth = 1.5;
    const stripes = Math.max(2, Math.floor(w / 34));
    for (let i = 0; i < stripes; i++) {
      ctx.beginPath();
      ctx.moveTo((i / stripes) * w + 6, h * 0.55);
      ctx.lineTo((i / stripes) * w + 12, h);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/* ------------------------------------------------------------------ actors */

function weaponLength(id: string) {
  switch (id) {
    case "sniper":
      return 46;
    case "shotgun":
      return 34;
    case "smg":
      return 26;
    default:
      return 32;
  }
}

function drawEnemy(ctx: CanvasRenderingContext2D, e: EnemyState, ts: number, target: { x: number; y: number }) {
  const spec = ENEMIES[e.kind];
  const sc = (e.spawnT < 1 ? 0.6 + 0.4 * e.spawnT : 1) * 1.12;
  shadow(ctx, e.x, e.y, e.r, 1.05);

  // spawn ring
  if (e.spawnT < 1) {
    ctx.save();
    ctx.globalAlpha = 1 - e.spawnT;
    ctx.strokeStyle = "#ff7a1a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.r + 20 * (1 - e.spawnT) + 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // shot windup laser — readable before it hurts
  if (e.telegraph > 0) {
    const total = e.kind === "marksman" ? 0.78 : 0.3;
    const alpha = clamp(1 - e.telegraph / total, 0.2, 1);
    ctx.save();
    ctx.globalAlpha = alpha * (e.kind === "marksman" ? 0.7 : 0.4);
    ctx.strokeStyle = e.kind === "marksman" ? "#ff4d6a" : "#ff9a4d";
    ctx.lineWidth = 1.4;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(e.x, e.y);
    ctx.lineTo(target.x, target.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(target.x, target.y, 12 + Math.sin(ts / 60) * 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.scale(sc, sc);
  // feet
  ctx.fillStyle = "#1b231d";
  const step = Math.sin(ts / 90 + e.id) * e.moving * 5;
  ctx.beginPath();
  ctx.ellipse(-6, 11 + step, 7, 5, 0, 0, Math.PI * 2);
  ctx.ellipse(-6, -11 - step, 7, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(e.angle);
  const body = e.kind === "heavy" ? "#3b2230" : "#332521";
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(0, 0, e.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = e.elite ? "#ffc35c" : "rgba(0,0,0,0.45)";
  ctx.lineWidth = e.elite ? 2.5 : 2;
  ctx.stroke();

  // shoulder plates
  ctx.fillStyle = "#26201c";
  ctx.beginPath();
  ctx.ellipse(-3, -e.r * 0.7, e.r * 0.5, e.r * 0.34, 0, 0, Math.PI * 2);
  ctx.ellipse(-3, e.r * 0.7, e.r * 0.5, e.r * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();

  // helmet
  ctx.fillStyle = e.elite ? "#6b4a1f" : "#2c3630";
  ctx.beginPath();
  ctx.arc(2, 0, e.r * 0.64, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = spec.color;
  ctx.beginPath();
  ctx.arc(e.r * 0.28, 0, e.r * 0.32, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(0,0,0,0.5)";
  ctx.fillRect(e.r * 0.3, -e.r * 0.22, e.r * 0.2, e.r * 0.44);

  // weapon
  const len = e.kind === "marksman" ? 38 : e.kind === "heavy" ? 34 : e.kind === "rusher" ? 16 : 26;
  ctx.fillStyle = "#181d1a";
  if (e.kind === "rusher") {
    ctx.strokeStyle = "#cfd8c7";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(8, 7);
    ctx.lineTo(20, 13);
    ctx.moveTo(8, -7);
    ctx.lineTo(20, -13);
    ctx.stroke();
  } else {
    ctx.fillRect(8, 3, len, e.kind === "heavy" ? 8 : 5);
    ctx.fillStyle = "#3a423c";
    ctx.fillRect(8, 1, len * 0.4, e.kind === "heavy" ? 10 : 7);
    if (e.kind === "marksman") {
      ctx.fillStyle = "#151a17";
      ctx.fillRect(18, 0, 12, 3);
    }
    if (e.flash > 0.1) {
      ctx.save();
      ctx.globalAlpha = e.flash;
      ctx.fillStyle = "#ffd377";
      ctx.beginPath();
      ctx.moveTo(8 + len, 0);
      ctx.lineTo(8 + len + 16, -5);
      ctx.lineTo(8 + len + 22, 0);
      ctx.lineTo(8 + len + 16, 5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  if (e.flash > 0.05) {
    ctx.globalAlpha = e.flash * 0.75;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(0, 0, e.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  // health bar
  if (e.hp < e.maxHp) {
    const w = Math.max(30, e.r * 2.2);
    const pct = clamp(e.hp / e.maxHp, 0, 1);
    ctx.fillStyle = "rgba(0,0,0,0.6)";
    ctx.fillRect(e.x - w / 2, e.y - e.r - 15, w, 4);
    ctx.fillStyle = pct > 0.5 ? "#c9f26b" : pct > 0.25 ? "#ffb15c" : "#ff4d4d";
    ctx.fillRect(e.x - w / 2, e.y - e.r - 15, w * pct, 4);
  }

  if (e.elite) {
    ctx.fillStyle = "#ffc35c";
    ctx.save();
    ctx.translate(e.x, e.y - e.r - 24);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-3, -3, 6, 6);
    ctx.restore();
    if (e.kind === "heavy") {
      ctx.font = "600 9px 'Chakra Petch', sans-serif";
      ctx.fillStyle = "rgba(255,195,92,0.8)";
      ctx.textAlign = "center";
      ctx.fillText("ELITE", e.x, e.y - e.r - 32);
    }
  }
}

function drawPlayer(ctx: CanvasRenderingContext2D, engine: ZoneBreachEngine, ts: number) {
  const p = engine.player;
  const w = p.weapons[p.weaponIndex];
  const R = p.r * 1.34;
  shadow(ctx, p.x, p.y, R, 1.12);

  // channel ring for medkit
  if (p.medkitT > 0) {
    const pct = 1 - p.medkitT / 0.8;
    ctx.save();
    ctx.strokeStyle = "rgba(125,255,168,0.9)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, R + 13, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(p.x, p.y);

  // healing aura
  if (p.healGlow > 0) {
    ctx.globalAlpha = p.healGlow * 0.42;
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, R + 22);
    g.addColorStop(0, "#7dffa8");
    g.addColorStop(1, "rgba(125,255,168,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, R + 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  if (p.invuln > 0) {
    ctx.strokeStyle = "rgba(201,242,107,0.85)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, R + 8, 0, Math.PI * 2);
    ctx.stroke();
  }

  const step = Math.sin(ts / 78) * p.moving * 6;
  ctx.fillStyle = "#1b241d";
  ctx.beginPath();
  ctx.ellipse(-8, 13 + step, 7.5, 5.5, 0, 0, Math.PI * 2);
  ctx.ellipse(-8, -13 - step, 7.5, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(p.angle);

  // arms braced on the weapon
  ctx.strokeStyle = "#77805f";
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(3, 11);
  ctx.lineTo(20, 13);
  ctx.moveTo(4, -8);
  ctx.lineTo(25, -4);
  ctx.stroke();

  // legs hint / torso
  ctx.fillStyle = "#3d4b33";
  ctx.beginPath();
  ctx.ellipse(0, 0, R * 1.02, R * 0.9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(8,14,10,0.9)";
  ctx.lineWidth = 3;
  ctx.stroke();

  // shoulder pads
  ctx.fillStyle = "#2f3b2a";
  ctx.beginPath();
  ctx.ellipse(-2, -R * 0.72, R * 0.46, R * 0.32, 0, 0, Math.PI * 2);
  ctx.ellipse(-2, R * 0.72, R * 0.46, R * 0.32, 0, 0, Math.PI * 2);
  ctx.fill();

  // chest rig
  ctx.fillStyle = "#6a6747";
  rr(ctx, -R * 0.62, -R * 0.62, R * 1.05, R * 1.24, 4);
  ctx.fill();
  ctx.strokeStyle = "rgba(24,30,20,0.8)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // pouches
  ctx.fillStyle = "#333d28";
  for (let i = 0; i < 3; i++) ctx.fillRect(R * 0.18, -R * 0.5 + i * R * 0.36, R * 0.36, R * 0.24);
  // plate carrier
  if (p.armor > 0) {
    ctx.fillStyle = "rgba(124,215,255,0.5)";
    rr(ctx, -R * 0.36, -R * 0.5, R * 0.3, R, 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(124,215,255,0.9)";
    ctx.lineWidth = 1.2;
    rr(ctx, -R * 0.36, -R * 0.5, R * 0.3, R, 2);
    ctx.stroke();
  }

  // head + operator cap (top-down: head reads as a small cap disc, no helmet ring)
  ctx.fillStyle = "#c7ad83";
  ctx.beginPath();
  ctx.arc(R * 0.22, 0, R * 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#4e5b3f";
  ctx.beginPath();
  ctx.arc(R * 0.16, 0, R * 0.4, Math.PI * 0.48, Math.PI * 1.52);
  ctx.fill();
  ctx.strokeStyle = "#232d20";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(R * 0.16, 0, R * 0.4, Math.PI * 0.48, Math.PI * 1.52);
  ctx.stroke();
  // headset
  ctx.strokeStyle = "#1d2620";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(R * 0.2, R * 0.36);
  ctx.lineTo(-R * 0.16, R * 0.42);
  ctx.stroke();

  // weapon
  const wid = w.spec.id;
  const len = weaponLength(wid);
  ctx.fillStyle = "#151b17";
  rr(ctx, 6, -4.5, len, 9, 2);
  ctx.fill();
  ctx.fillStyle = "#3b463d";
  rr(ctx, 8, -6.5, len * 0.42, 12, 2);
  ctx.fill();
  ctx.fillStyle = "#20261f";
  ctx.fillRect(16, 4, 8, 8);
  if (wid === "sniper") {
    ctx.fillStyle = "#121714";
    ctx.fillRect(16, -11, 18, 5);
    ctx.fillStyle = "#9fe6f2";
    ctx.fillRect(20, -10.4, 5, 3.4);
    ctx.fillStyle = "#20261f";
    ctx.fillRect(10, 5, 5, 9);
  }
  if (wid === "shotgun") {
    ctx.fillStyle = "#63492f";
    ctx.fillRect(6, 3, len * 0.72, 6);
    ctx.fillStyle = "#20261f";
    ctx.fillRect(14, 4, 6, 7);
  }
  if (wid === "smg") {
    ctx.fillStyle = "#252d25";
    ctx.fillRect(14, 4, 6, 10);
  }
  // configurable trim so the equipped weapon reads at a glance
  ctx.fillStyle = w.spec.color;
  ctx.fillRect(20, -7.5, len * 0.2, 3);
  ctx.fillStyle = "rgba(0,0,0,0.4)";
  ctx.fillRect(6 + len - 4, -2.5, 4, 5);

  // muzzle flash
  if (p.muzzle > 0.02) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, p.muzzle * 1.25);
    ctx.translate(6 + len + 5, 0);
    const fg = ctx.createRadialGradient(0, 0, 0, 0, 0, 26);
    fg.addColorStop(0, "rgba(255,248,220,0.95)");
    fg.addColorStop(0.4, "rgba(255,177,92,0.8)");
    fg.addColorStop(1, "rgba(255,122,26,0)");
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff6d8";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(34, -5);
    ctx.lineTo(21, 0);
    ctx.lineTo(34, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  if (p.hurtFlash > 0) {
    ctx.globalAlpha = p.hurtFlash * 0.5;
    ctx.fillStyle = "#ff4d4d";
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  // aim guide
  const tipX = p.x + Math.cos(p.angle) * (R + len);
  const tipY = p.y + Math.sin(p.angle) * (R + len);
  const guide = ctx.createLinearGradient(tipX, tipY, tipX + Math.cos(p.angle) * 300, tipY + Math.sin(p.angle) * 300);
  guide.addColorStop(0, "rgba(201,242,107,0.3)");
  guide.addColorStop(1, "rgba(201,242,107,0)");
  ctx.strokeStyle = guide;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  ctx.lineTo(tipX + Math.cos(p.angle) * 300, tipY + Math.sin(p.angle) * 300);
  ctx.stroke();
}

/* ------------------------------------------------------------------ world */

function drawLoot(ctx: CanvasRenderingContext2D, engine: ZoneBreachEngine, ts: number) {
  for (const l of engine.loots) {
    const bob = Math.sin(ts / 320 + l.bob) * 3;
    const colors = { health: "#7dffa8", armor: "#7cd7ff", ammo: "#ffd377" } as const;
    const color = colors[l.kind];
    if (l.supply) {
      ctx.save();
      ctx.globalAlpha = 0.2;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(l.x, l.y, 24 + Math.sin(ts / 240 + l.bob) * 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.save();
    ctx.translate(l.x, l.y + bob);
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath();
    ctx.ellipse(3, 14, 14, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.rotate(Math.sin(ts / 700 + l.bob) * 0.1);
    ctx.fillStyle = "#17201b";
    rr(ctx, -11, -11, 22, 22, 4);
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    rr(ctx, -11, -11, 22, 22, 4);
    ctx.stroke();
    ctx.fillStyle = color;
    if (l.kind === "health") {
      ctx.fillRect(-2, -7, 4, 14);
      ctx.fillRect(-7, -2, 14, 4);
    } else if (l.kind === "armor") {
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(7, -4);
      ctx.lineTo(6, 4);
      ctx.lineTo(0, 8);
      ctx.lineTo(-6, 4);
      ctx.lineTo(-7, -4);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillRect(-6, -6, 4, 12);
      ctx.fillRect(-1, -6, 4, 12);
      ctx.fillRect(4, -6, 3, 12);
    }
    ctx.restore();
  }
}

function drawBullet(ctx: CanvasRenderingContext2D, b: ZoneBreachEngine["bullets"][number]) {
  const len = Math.min(46, Math.hypot(b.vx, b.vy) * 0.024);
  const m = Math.hypot(b.vx, b.vy) || 1;
  const x2 = b.x - (b.vx / m) * len;
  const y2 = b.y - (b.vy / m) * len;
  ctx.lineCap = "round";
  ctx.globalAlpha = 0.55;
  ctx.strokeStyle = "rgba(10,6,3,0.85)";
  ctx.lineWidth = b.width * 3.6;
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.globalAlpha = 0.4;
  ctx.strokeStyle = b.color;
  ctx.lineWidth = b.width * 2.2;
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = "#fff6d8";
  ctx.lineWidth = Math.max(1.4, b.width);
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  const glow = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, 9);
  glow.addColorStop(0, b.color);
  glow.addColorStop(1, "rgba(255,255,255,0)");
  ctx.globalAlpha = 0.75;
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(b.x, b.y, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawParticle(ctx: CanvasRenderingContext2D, p: ParticleState) {
  const t = p.life / p.maxLife;
  ctx.globalAlpha = clamp(t, 0, 1);
  if (p.kind === "spark") {
    ctx.strokeStyle = p.color;
    ctx.lineWidth = Math.max(1, p.size * 0.8);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x - p.vx * 0.022, p.y - p.vy * 0.022);
    ctx.stroke();
  } else if (p.kind === "ring") {
    ctx.globalAlpha = clamp(t, 0, 1) * 0.65;
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size + p.grow * (1 - t) * 26, 0, Math.PI * 2);
    ctx.stroke();
  } else if (p.kind === "shell") {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillStyle = p.color;
    ctx.fillRect(-2, -1, 4, 2);
    ctx.restore();
  } else if (p.kind === "smoke") {
    ctx.fillStyle = p.color;
    ctx.globalAlpha = clamp(t * 0.28, 0, 1);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/* ------------------------------------------------------------------ render */

export function renderGame(engine: ZoneBreachEngine, ts: number) {
  const ctx = engine.ctx;
  const { w, h, zoom, dpr } = engine;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = "#0a100d";
  ctx.fillRect(0, 0, w, h);

  const trauma = engine.shake * engine.shake;
  const shakeX = Math.sin(ts * 0.071) * 26 * trauma + (Math.random() - 0.5) * 10 * trauma;
  const shakeY = Math.cos(ts * 0.093) * 22 * trauma + (Math.random() - 0.5) * 10 * trauma;

  // player sits slightly below center so there is more forward vision
  const anchorY = h * 0.54;
  const sceneZoom = Math.min(1.05, zoom * 0.9);
  const viewW = w / sceneZoom;
  const viewH = h / sceneZoom;
  const camTop = engine.camY - anchorY / sceneZoom;
  const camLeft = engine.camX - w / 2 / sceneZoom;
  const left = camLeft;
  const top = camTop;

  ctx.save();
  ctx.translate(w / 2 + shakeX, anchorY + shakeY);
  ctx.scale(sceneZoom, sceneZoom);
  ctx.translate(-engine.camX, -engine.camY);

  // ground
  if (engine.ground) {
    const S = engine.ground.width / WORLD;
    const pad = 80;
    const sx = clamp((left - pad) * S, 0, engine.ground.width);
    const sy = clamp((top - pad) * S, 0, engine.ground.height);
    const sw = clamp((viewW + pad * 2) * S, 1, engine.ground.width - sx);
    const sh = clamp((viewH + pad * 2) * S, 1, engine.ground.height - sy);
    ctx.drawImage(engine.ground, sx, sy, sw, sh, sx / S, sy / S, sw / S, sh / S);
  }

  // zone area
  const zone = engine.zone;
  ctx.save();
  ctx.beginPath();
  ctx.rect(left - 100, top - 100, viewW + 200, viewH + 200);
  ctx.arc(WORLD / 2, WORLD / 2, zone.radius, 0, Math.PI * 2, true);
  ctx.fillStyle = "rgba(108,28,14,0.2)";
  ctx.fill("evenodd");
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = "rgba(69,226,192,0.55)";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(WORLD / 2, WORLD / 2, zone.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "rgba(69,226,192,0.9)";
  ctx.lineWidth = 1.6;
  ctx.setLineDash([18, 16]);
  ctx.lineDashOffset = -ts / 40;
  ctx.beginPath();
  ctx.arc(WORLD / 2, WORLD / 2, zone.radius - 9, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  if (zone.shrinking) {
    ctx.globalAlpha = 0.25 + Math.sin(ts / 130) * 0.15;
    ctx.strokeStyle = "#45e2c0";
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.arc(WORLD / 2, WORLD / 2, zone.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  // next-circle hint markers
  if (zone.phase < ZONE_RADII.length - 1) {
    const next = zone.shrinking ? zone.target : ZONE_RADII[zone.phase + 1];
    ctx.strokeStyle = "rgba(69,226,192,0.22)";
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 20]);
    ctx.beginPath();
    ctx.arc(WORLD / 2, WORLD / 2, next, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();

  drawLoot(ctx, engine, ts);

  // obstacles
  for (const o of engine.obstacles) {
    if (o.x + o.w < left - 120 || o.x > left + viewW + 120 || o.y + o.h < top - 120 || o.y > top + viewH + 120)
      continue;
    drawObstacle(ctx, o);
  }

  // actors, depth sorted
  const actors: Array<{ y: number; kind: "player" | "enemy"; enemy?: EnemyState }> = engine.enemies.map((e) => ({
    y: e.y,
    kind: "enemy" as const,
    enemy: e,
  }));
  actors.push({ y: engine.player.y, kind: "player" });
  actors.sort((a, b) => a.y - b.y);
  for (const a of actors) {
    if (a.kind === "player") drawPlayer(ctx, engine, ts);
    else if (a.enemy) drawEnemy(ctx, a.enemy, ts, engine.player);
  }

  // bullets
  for (const b of engine.bullets) drawBullet(ctx, b);

  // particles
  for (const p of engine.particles) drawParticle(ctx, p);

  // floating text
  for (const t of engine.texts) {
    const alpha = clamp(t.life / t.maxLife, 0, 1);
    ctx.save();
    ctx.globalAlpha = Math.min(1, alpha * 1.6);
    ctx.font = `700 ${t.size}px 'Chakra Petch', 'Rajdhani', sans-serif`;
    ctx.textAlign = "center";
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(7,11,10,0.85)";
    ctx.strokeText(t.text, t.x, t.y);
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x, t.y);
    ctx.restore();
  }

  ctx.restore();

  /* ----- screen space FX ----- */
  const p = engine.player;
  // low health / damage vignette
  if (p.hp < 45 || engine.redFlash > 0) {
    const intensity = Math.max(engine.redFlash * 0.34, p.hp < 35 ? (1 - p.hp / 35) * 0.34 : 0);
    const grad = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.72);
    grad.addColorStop(0, "rgba(255,30,30,0)");
    grad.addColorStop(1, `rgba(200,20,20,${clamp(intensity, 0, 0.6)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }
  if (engine.zoneFlash > 0) {
    const g2 = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.2, w / 2, h / 2, Math.max(w, h) * 0.7);
    g2.addColorStop(0, "rgba(69,226,192,0)");
    g2.addColorStop(1, `rgba(69,226,192,${engine.zoneFlash * 0.32})`);
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, w, h);
  }

  // soft vignette
  const vig = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.42, w / 2, h / 2, Math.max(w, h) * 0.78);
  vig.addColorStop(0, "rgba(4,8,6,0)");
  vig.addColorStop(1, "rgba(4,8,6,0.55)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  // crosshair
  if (engine.mouseActive && !engine.over) {
    const sp = engine.player.weapons[engine.player.weaponIndex].spec.spread + engine.player.bloom * 0.05;
    const gap = 6 + sp * 210;
    const cx = engine.aimScreenX;
    const cy = engine.aimScreenY;
    ctx.save();
    ctx.strokeStyle = "rgba(232,239,221,0.9)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - gap - 9, cy);
    ctx.lineTo(cx - gap, cy);
    ctx.moveTo(cx + gap, cy);
    ctx.lineTo(cx + gap + 9, cy);
    ctx.moveTo(cx, cy - gap - 9);
    ctx.lineTo(cx, cy - gap);
    ctx.moveTo(cx, cy + gap);
    ctx.lineTo(cx, cy + gap + 9);
    ctx.stroke();
    ctx.fillStyle = engine.player.hp < 35 ? "#ff4d4d" : "#c9f26b";
    ctx.beginPath();
    ctx.arc(cx, cy, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // outside-zone screen arrows
  const zd = dist(p.x, p.y, WORLD / 2, WORLD / 2);
  if (zd > engine.zone.radius) {
    const a = Math.atan2(WORLD / 2 - p.y, WORLD / 2 - p.x);
    ctx.save();
    ctx.translate(w / 2 + Math.cos(a) * (Math.min(w, h) * 0.31), h / 2 + Math.sin(a) * (Math.min(w, h) * 0.31));
    ctx.rotate(a);
    ctx.globalAlpha = 0.55 + Math.sin(ts / 160) * 0.3;
    ctx.fillStyle = "#ff4d4d";
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(-10, -11);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-10, 11);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // off-screen hostile indicators (critical on phones without the radar)
  if (!engine.over) {
    const px = w / 2 + (p.x - engine.camX) * sceneZoom;
    const py = anchorY + (p.y - engine.camY) * sceneZoom;
    const margin = 26;
    const near = engine.enemies
      .map((e) => ({ e, d: dist(e.x, e.y, p.x, p.y) }))
      .filter((o) => o.d < 1000)
      .sort((a, b) => a.d - b.d)
      .slice(0, 4);
    for (const { e } of near) {
      const sx = w / 2 + (e.x - engine.camX) * sceneZoom;
      const sy = anchorY + (e.y - engine.camY) * sceneZoom;
      if (sx > margin && sx < w - margin && sy > margin && sy < h - margin) continue;
      const a = Math.atan2(sy - py, sx - px);
      const rx = (w / 2 - margin) / Math.max(0.001, Math.abs(Math.cos(a)));
      const ry = (h / 2 - margin) / Math.max(0.001, Math.abs(Math.sin(a)));
      const rr = Math.min(rx, ry);
      const ex = px + Math.cos(a) * rr;
      const ey = py + Math.sin(a) * rr;
      ctx.save();
      ctx.translate(ex, ey);
      ctx.rotate(a);
      ctx.globalAlpha = 0.75;
      ctx.fillStyle = e.elite ? "#ffc35c" : "#ff6a45";
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(-5, -6.5);
      ctx.lineTo(-2, 0);
      ctx.lineTo(-5, 6.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  // tactical map
  if (w >= 1024 && !engine.over) drawRadar(engine, ts);
}

function drawRadar(engine: ZoneBreachEngine, ts: number) {
  const ctx = engine.ctx;
  const size = clamp(Math.min(engine.w, engine.h) * 0.21, 118, 166);
  const x = engine.w - size - 24;
  const y = engine.h - size - 24;
  const cx = x + size / 2;
  const cy = y + size / 2;
  const k = size / WORLD;

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, size / 2, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = "rgba(7,13,11,0.78)";
  ctx.fillRect(x, y, size, size);

  // grid
  ctx.strokeStyle = "rgba(201,242,107,0.09)";
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(x + (size / 4) * i, y);
    ctx.lineTo(x + (size / 4) * i, y + size);
    ctx.moveTo(x, y + (size / 4) * i);
    ctx.lineTo(x + size, y + (size / 4) * i);
    ctx.stroke();
  }

  // obstacles
  ctx.fillStyle = "rgba(120,140,118,0.22)";
  for (const o of engine.obstacles) {
    ctx.fillRect(x + o.x * k, y + o.y * k, Math.max(1, o.w * k), Math.max(1, o.h * k));
  }

  // zone
  ctx.strokeStyle = "rgba(69,226,192,0.75)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(x + (WORLD / 2) * k, y + (WORLD / 2) * k, engine.zone.radius * k, 0, Math.PI * 2);
  ctx.stroke();

  // loot
  for (const l of engine.loots) {
    ctx.fillStyle = l.kind === "health" ? "#7dffa8" : l.kind === "armor" ? "#7cd7ff" : "#ffd377";
    ctx.fillRect(x + l.x * k - 1.5, y + l.y * k - 1.5, 3, 3);
  }

  // enemies
  for (const e of engine.enemies) {
    const pulse = e.elite ? 3.4 : 2.6;
    ctx.fillStyle = e.elite ? "#ffc35c" : "#ff5b45";
    ctx.beginPath();
    ctx.arc(x + e.x * k, y + e.y * k, pulse, 0, Math.PI * 2);
    ctx.fill();
  }

  const p = engine.player;
  ctx.save();
  ctx.translate(x + p.x * k, y + p.y * k);
  ctx.rotate(p.angle);
  ctx.fillStyle = "#e8efdd";
  ctx.beginPath();
  ctx.moveTo(6, 0);
  ctx.lineTo(-4, -4);
  ctx.lineTo(-2, 0);
  ctx.lineTo(-4, 4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // sweep line
  ctx.strokeStyle = "rgba(201,242,107,0.13)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(cx, cy, size / 2, ts / 2400, ts / 2400 + 1.4);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = "rgba(201,242,107,0.32)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(cx, cy, size / 2 - 0.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "rgba(7,13,11,0.9)";
  ctx.fillRect(x + 8, y + 6, 62, 14);
  ctx.strokeStyle = "rgba(201,242,107,0.3)";
  ctx.strokeRect(x + 8, y + 6, 62, 14);
  ctx.font = "600 9px 'Chakra Petch', sans-serif";
  ctx.fillStyle = "#c9f26b";
  ctx.textAlign = "left";
  ctx.fillText("TACMAP", x + 15, y + 16);
  ctx.restore();
}
