import {
  ENEMIES,
  PALETTE,
  TOTAL_HOSTILES,
  WEAPONS,
  WORLD,
  ZONE_PHASE_SECONDS,
  ZONE_RADII,
  ZONE_SHRINK_SECONDS,
  angleDiff,
  circleRect,
  clamp,
  dist,
  lerp,
  pick,
  pointSegDist,
  rand,
  rng,
  segRect,
} from "./data";
import type {
  EngineCallbacks,
  EnemyKind,
  FeedItem,
  GameResult,
  HudState,
  Tone,
  WeaponSpec,
} from "./types";
import { sfx } from "./audio";
import { createGround, renderGame } from "./render";

export interface Obstacle {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: "container" | "crate" | "rock" | "wall";
  tint: number;
  rot: number;
}

export interface WeaponState {
  spec: WeaponSpec;
  mag: number;
  reserve: number;
  reloadT: number;
  cooldown: number;
}

export interface PlayerState {
  x: number;
  y: number;
  r: number;
  angle: number;
  hp: number;
  armor: number;
  speed: number;
  dashCd: number;
  dashTime: number;
  dashX: number;
  dashY: number;
  invuln: number;
  weapons: WeaponState[];
  weaponIndex: number;
  medkits: number;
  muzzle: number;
  recoil: number;
  bloom: number;
  hurtFlash: number;
  healGlow: number;
  ghostT: number;
  knockX: number;
  knockY: number;
  moving: number;
  medkitT: number;
}

export interface EnemyState {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  r: number;
  hp: number;
  maxHp: number;
  angle: number;
  fireT: number;
  telegraph: number;
  teleAngle: number;
  strafe: number;
  strafeT: number;
  flash: number;
  attackCd: number;
  elite: boolean;
  spawnT: number;
  moving: number;
  lunge: number;
}

export interface BulletState {
  x: number;
  y: number;
  px: number;
  py: number;
  vx: number;
  vy: number;
  dmg: number;
  friendly: boolean;
  color: string;
  r: number;
  life: number;
  pierce: number;
  hits: number[];
  width: number;
}

export type ParticleKind = "spark" | "dot" | "smoke" | "ring" | "shell" | "leaf";

export interface ParticleState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  kind: ParticleKind;
  rot: number;
  vr: number;
  drag: number;
  grav: number;
  grow: number;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  life: number;
  maxLife: number;
  text: string;
  color: string;
  size: number;
}

export interface LootState {
  id: number;
  x: number;
  y: number;
  kind: "health" | "armor" | "ammo";
  bob: number;
  supply: boolean;
}

export interface FeedInternal extends FeedItem {
  expires: number;
}

export interface ZoneState {
  phase: number;
  radius: number;
  from: number;
  target: number;
  timer: number;
  shrinking: boolean;
  shrinkT: number;
}

interface TouchAim {
  active: boolean;
  x: number;
  y: number;
  mag: number;
}

const FIRE_SOUND: Record<string, Parameters<typeof sfx.play>[0]> = {
  ar: "shoot_ar",
  smg: "shoot_smg",
  shotgun: "shoot_shotgun",
  sniper: "shoot_sniper",
};

export class ZoneBreachEngine {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  callbacks: EngineCallbacks;

  w = 0;
  h = 0;
  dpr = 1;
  zoom = 1;
  camX = WORLD / 2;
  camY = WORLD / 2;
  aimX = WORLD / 2;
  aimY = WORLD / 2;
  aimScreenX = 0;
  aimScreenY = 0;
  mouseActive = false;
  touchAim: TouchAim = { active: false, x: 1, y: 0, mag: 0 };
  moveTouch = { active: false, x: 0, y: 0 };
  fireHeld = false;
  keys = new Set<string>();

  paused = false;
  over = false;
  private destroyed = false;
  time = 0;
  shake = 0;
  hitStop = 0;
  redFlash = 0;
  zoneFlash = 0;
  hudT = 0;

  player!: PlayerState;
  enemies: EnemyState[] = [];
  bullets: BulletState[] = [];
  particles: ParticleState[] = [];
  texts: FloatingText[] = [];
  loots: LootState[] = [];
  obstacles: Obstacle[] = [];
  feed: FeedInternal[] = [];
  feedId = 1;
  ground: HTMLCanvasElement | null = null;

  score = 0;
  kills = 0;
  spawned = 0;
  spawnT = 0;
  streak = 0;
  comboUntil = 0;
  bestCombo = 0;
  shotsFired = 0;
  shotsHit = 0;
  supplyT = 16;
  zone: ZoneState = {
    phase: 0,
    radius: ZONE_RADII[0],
    from: ZONE_RADII[0],
    target: ZONE_RADII[0],
    timer: ZONE_PHASE_SECONDS[0],
    shrinking: false,
    shrinkT: 0,
  };
  zoneDamageT = 0;
  lastHitSfx = 0;
  private enemyId = 1;
  private lootId = 1;
  private raf = 0;
  private lastTs = 0;
  private boundLoop: (ts: number) => void;

  constructor(canvas: HTMLCanvasElement, callbacks: EngineCallbacks) {
    this.canvas = canvas;
    this.callbacks = callbacks;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) throw new Error("Canvas 2D not available");
    this.ctx = ctx;
    this.boundLoop = this.loop.bind(this);
    this.resize();
    this.buildWorld();
    this.ground = createGround(rng(1337));
    this.resetPlayer();
    this.initialSpawn();
    this.pushFeed("DROP COMPLETE — 30 HOSTILES INBOUND", "zone");
    this.pushFeed("STAY INSIDE THE ZONE", "info");
    this.emitHud();
    (window as unknown as { __zoneBreach?: ZoneBreachEngine }).__zoneBreach = this;
    this.raf = requestAnimationFrame(this.boundLoop);
  }

  /* ---------------------------------------------------------------- setup */

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(320, Math.round(rect.width || window.innerWidth));
    const h = Math.max(320, Math.round(rect.height || window.innerHeight));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = w;
    this.h = h;
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
    const shortSide = Math.min(w, h);
    this.zoom = clamp(shortSide / 760, 0.7, 1.22) * (w > 1200 ? 1.02 : 1);
    if (this.player) {
      this.camX = this.player.x;
      this.camY = this.player.y;
    }
  }

  resetPlayer() {
    this.player = {
      x: WORLD / 2,
      y: WORLD / 2,
      r: 19,
      angle: -Math.PI / 2,
      hp: 100,
      armor: 0,
      speed: 252,
      dashCd: 0,
      dashTime: 0,
      dashX: 0,
      dashY: 0,
      invuln: 0,
      weapons: WEAPONS.map((spec) => ({
        spec,
        mag: spec.magSize,
        reserve: spec.reserveStart,
        reloadT: 0,
        cooldown: 0,
      })),
      weaponIndex: 0,
      medkits: 3,
      muzzle: 0,
      recoil: 0,
      bloom: 0,
      hurtFlash: 0,
      healGlow: 0,
      ghostT: 0,
      knockX: 0,
      knockY: 0,
      moving: 0,
      medkitT: 0,
    };
    this.camX = this.player.x;
    this.camY = this.player.y;
    this.aimX = this.player.x;
    this.aimY = this.player.y - 200;
  }

  buildWorld() {
    this.obstacles = [];
    const r = rng(88231);
    const margin = 130;
    const center = WORLD / 2;
    const cells = 6;
    const cell = WORLD / cells;
    for (let gx = 0; gx < cells; gx++) {
      for (let gy = 0; gy < cells; gy++) {
        if (r() < 0.22) continue;
        const cx = gx * cell + cell * (0.25 + r() * 0.5);
        const cy = gy * cell + cell * (0.25 + r() * 0.5);
        if (Math.abs(cx - center) < 300 && Math.abs(cy - center) < 300) continue;
        const count = r() < 0.4 ? 2 : 1;
        for (let i = 0; i < count; i++) {
          const roll = r();
          let kind: Obstacle["kind"] = "crate";
          let w = 60;
          let h = 60;
          if (roll < 0.3) {
            kind = "container";
            w = r() < 0.5 ? 150 : 70;
            h = w === 150 ? 66 : 145;
          } else if (roll < 0.62) {
            kind = "crate";
            w = 48 + r() * 26;
            h = 48 + r() * 26;
          } else if (roll < 0.86) {
            kind = "rock";
            w = 54 + r() * 52;
            h = 46 + r() * 46;
          } else {
            kind = "wall";
            w = r() < 0.5 ? 180 : 50;
            h = w === 180 ? 40 : 150;
          }
          const x = clamp(cx + (r() - 0.5) * 110 - w / 2, margin, WORLD - margin - w);
          const y = clamp(cy + (r() - 0.5) * 110 - h / 2, margin, WORLD - margin - h);
          if (Math.abs(x + w / 2 - center) < 190 && Math.abs(y + h / 2 - center) < 190) continue;
          if (this.obstacles.some((o) => this.rectsOverlap(o, { x, y, w, h }))) continue;
          this.obstacles.push({ x, y, w, h, kind, tint: r(), rot: (r() - 0.5) * 0.04 });
        }
      }
    }
  }

  private rectsOverlap(a: Obstacle, b: { x: number; y: number; w: number; h: number }) {
    const pad = 34;
    return (
      a.x - pad < b.x + b.w &&
      a.x + a.w + pad > b.x &&
      a.y - pad < b.y + b.h &&
      a.y + a.h + pad > b.y
    );
  }

  initialSpawn() {
    this.player.invuln = 1.4;
    this.spawnEnemy("grunt", 390);
    this.spawnEnemy("rusher", 560);
  }

  /* ---------------------------------------------------------------- input */

  setMoveVector(x: number, y: number, active: boolean) {
    this.moveTouch = { x, y, active };
  }

  setTouchAim(x: number, y: number, mag: number, active: boolean) {
    this.touchAim = { x, y, mag, active };
    if (active) this.mouseActive = false;
  }

  get sceneZoom() {
    return Math.min(1.05, this.zoom * 0.9);
  }

  get anchorY() {
    return this.h * 0.54;
  }

  screenToWorld(sx: number, sy: number) {
    return {
      x: (sx - this.w / 2) / this.sceneZoom + this.camX,
      y: (sy - this.anchorY) / this.sceneZoom + this.camY,
    };
  }

  setAimScreen(x: number, y: number) {
    this.aimScreenX = x;
    this.aimScreenY = y;
    this.mouseActive = true;
    this.touchAim.active = false;
    const wp = this.screenToWorld(x, y);
    this.aimX = wp.x;
    this.aimY = wp.y;
  }

  setFiring(f: boolean) {
    this.fireHeld = f;
  }

  /** Tap / drag aiming on touch screens with gentle magnetism. */
  aimTouchScreen(sx: number, sy: number, active: boolean) {
    this.aimScreenX = sx;
    this.aimScreenY = sy;
    this.mouseActive = false;
    if (!active) {
      this.touchAim.active = false;
      this.touchAim.mag = 0;
      this.fireHeld = false;
      return;
    }
    const wp = this.screenToWorld(sx, sy);
    const dx = wp.x - this.player.x;
    const wy = wp.y;
    const dy = wy - this.player.y;
    const m = Math.hypot(dx, dy) || 1;
    this.touchAim = { active: true, x: dx / m, y: dy / m, mag: 1 };
  }

  setPaused(p: boolean) {
    this.paused = p;
    if (!p) this.lastTs = 0;
  }

  triggerDash() {
    const p = this.player;
    if (this.over || p.dashCd > 0) return;
    let dx = 0;
    let dy = 0;
    if (this.moveTouch.active && Math.hypot(this.moveTouch.x, this.moveTouch.y) > 0.15) {
      dx = this.moveTouch.x;
      dy = this.moveTouch.y;
    } else {
      const kx = (this.keys.has("d") ? 1 : 0) - (this.keys.has("a") ? 1 : 0);
      const ky = (this.keys.has("s") ? 1 : 0) - (this.keys.has("w") ? 1 : 0);
      if (kx || ky) {
        dx = kx;
        dy = ky;
      } else {
        dx = Math.cos(p.angle);
        dy = Math.sin(p.angle);
      }
    }
    const m = Math.hypot(dx, dy) || 1;
    p.dashX = dx / m;
    p.dashY = dy / m;
    p.dashTime = 0.17;
    p.dashCd = 1.7;
    p.invuln = 0.28;
    this.shake = Math.max(this.shake, 0.14);
    for (let i = 0; i < 8; i++) {
      this.spawnBurst(p.x, p.y, PALETTE.acid, 1, 90, "dot");
    }
    sfx.play("dash");
  }

  reload() {
    const p = this.player;
    const w = p.weapons[p.weaponIndex];
    if (w.reloadT > 0 || w.mag >= w.spec.magSize || w.reserve <= 0 || this.over) return;
    w.reloadT = w.spec.reload;
    sfx.play("reload");
  }

  selectWeapon(i: number) {
    if (i < 0 || i >= this.player.weapons.length || this.over) return;
    if (this.player.weaponIndex === i) return;
    this.player.weaponIndex = i;
    this.player.weapons[i].reloadT = 0;
    this.player.bloom = 0;
    sfx.play("click");
  }

  cycleWeapon() {
    this.selectWeapon((this.player.weaponIndex + 1) % this.player.weapons.length);
  }

  useMedkit() {
    const p = this.player;
    if (this.over || p.medkits <= 0 || p.hp >= 100 || p.medkitT > 0) return;
    p.medkits--;
    p.medkitT = 0.8;
    this.pushFeed("PATCHING UP — 0.8s", "loot");
    sfx.play("reload");
    this.emitHud();
  }

  private completeMedkit() {
    const p = this.player;
    p.hp = Math.min(100, p.hp + 45);
    p.healGlow = 1;
    this.texts.push({
      x: p.x,
      y: p.y - 34,
      vy: -46,
      life: 1,
      maxLife: 1,
      text: "+45 HP",
      color: "#7dffa8",
      size: 20,
    });
    for (let i = 0; i < 16; i++) this.spawnBurst(p.x, p.y, "#7dffa8", 1, 120, "dot");
    this.particles.push({
      x: p.x,
      y: p.y,
      vx: 0,
      vy: 0,
      life: 0.5,
      maxLife: 0.5,
      size: 18,
      color: "#7dffa8",
      kind: "ring",
      rot: 0,
      vr: 0,
      drag: 0,
      grav: 0,
      grow: 1.2,
    });
    sfx.play("pickup");
  }

  /* --------------------------------------------------------------- update */

  private loop(ts: number) {
    if (this.destroyed) return;
    if (!this.lastTs) this.lastTs = ts;
    const raw = (ts - this.lastTs) / 1000;
    this.lastTs = ts;
    const dt = clamp(raw, 0, 0.05);
    if (!this.paused) {
      if (this.over) {
        this.updateAftermath(dt);
      } else if (this.hitStop > 0) {
        this.hitStop -= dt;
        this.updateCamera(dt);
      } else {
        this.update(dt);
      }
    }
    renderGame(this, ts);
    this.raf = requestAnimationFrame(this.boundLoop);
  }

  private updateAftermath(dt: number) {
    this.shake = Math.max(0, this.shake - dt * 1.25);
    this.redFlash = Math.max(0, this.redFlash - dt * 1.4);
    this.zoneFlash = Math.max(0, this.zoneFlash - dt * 1.4);
    this.player.muzzle = Math.max(0, this.player.muzzle - dt * 7);
    this.updateParticles(dt);
    this.updateCamera(dt);
  }

  private update(dt: number) {
    this.time += dt;
    this.shake = Math.max(0, this.shake - dt * 1.9);
    this.redFlash = Math.max(0, this.redFlash - dt * 2.4);
    this.zoneFlash = Math.max(0, this.zoneFlash - dt * 2);
    this.hudT += dt;
    this.lastHitSfx = Math.max(0, this.lastHitSfx - dt);

    // survival score — the ring pays you to stay alive
    if (!this.player || this.player.hp <= 0) return;
    const inside = dist(this.player.x, this.player.y, WORLD / 2, WORLD / 2) < this.zone.radius;
    if (inside) this.score += dt * (6 + this.zone.phase * 4);

    this.updatePlayer(dt);
    this.updateWeapons(dt);
    this.updateZone(dt);
    this.updateEnemies(dt);
    this.updateBullets(dt);
    this.updateLoot(dt);
    this.updateParticles(dt);
    this.updateCamera(dt);
    this.updateSpawning(dt);

    if (this.streak > 0 && this.time > this.comboUntil) this.streak = 0;

    if (this.hudT >= 0.08) {
      this.hudT = 0;
      this.emitHud();
    }
  }

  private get moveVector() {
    let x = 0;
    let y = 0;
    if (this.moveTouch.active) {
      x = this.moveTouch.x;
      y = this.moveTouch.y;
    } else {
      x = (this.keys.has("d") || this.keys.has("arrowright") ? 1 : 0) -
        (this.keys.has("a") || this.keys.has("arrowleft") ? 1 : 0);
      y = (this.keys.has("s") || this.keys.has("arrowdown") ? 1 : 0) -
        (this.keys.has("w") || this.keys.has("arrowup") ? 1 : 0);
    }
    const m = Math.hypot(x, y);
    return m > 1 ? { x: x / m, y: y / m, mag: 1 } : { x, y, mag: m };
  }

  private updatePlayer(dt: number) {
    const p = this.player;
    p.dashCd = Math.max(0, p.dashCd - dt);
    p.dashTime = Math.max(0, p.dashTime - dt);
    p.invuln = Math.max(0, p.invuln - dt);
    p.muzzle = Math.max(0, p.muzzle - dt * 7);
    p.recoil = Math.max(0, p.recoil - dt * 26);
    p.bloom = Math.max(0, p.bloom - dt * 1.5);
    p.hurtFlash = Math.max(0, p.hurtFlash - dt * 3.4);
    p.healGlow = Math.max(0, p.healGlow - dt * 1.4);
    if (p.medkitT > 0) {
      p.medkitT -= dt;
      if (p.medkitT <= 0) {
        p.medkitT = 0;
        this.completeMedkit();
      }
    }

    // aim
    if (this.touchAim.active && this.touchAim.mag > 0.12) {
      let a = Math.atan2(this.touchAim.y, this.touchAim.x);
      const target = this.findAimAssist(a);
      if (target) a += angleDiff(a, target) * 0.85;
      p.angle = a;
    } else if (this.mouseActive) {
      p.angle = Math.atan2(this.aimY - p.y, this.aimX - p.x);
    }

    const mv = this.moveVector;
    p.moving = lerp(p.moving, mv.mag > 0.1 ? 1 : 0, 1 - Math.pow(0.001, dt));
    if (p.dashTime > 0) {
      p.x += p.dashX * 780 * dt;
      p.y += p.dashY * 780 * dt;
      p.ghostT -= dt;
      if (p.ghostT <= 0) {
        p.ghostT = 0.035;
        this.particles.push({
          x: p.x,
          y: p.y,
          vx: 0,
          vy: 0,
          life: 0.26,
          maxLife: 0.26,
          size: p.r,
          color: "#b9f26b",
          kind: "ring",
          rot: 0,
          vr: 0,
          drag: 0,
          grav: 0,
          grow: 0.4,
        });
      }
    } else {
      const speed = p.speed * (mv.mag > 0.1 ? 1 : 0);
      p.x += mv.x * speed * dt;
      p.y += mv.y * speed * dt;
      if (mv.mag > 0.55 && Math.random() < dt * 16) {
        this.spawnBurst(p.x - mv.x * 16, p.y - mv.y * 16, "#5b6b58", 1, 22, "dot");
      }
    }
    p.x += p.knockX * dt;
    p.y += p.knockY * dt;
    p.knockX *= Math.pow(0.002, dt);
    p.knockY *= Math.pow(0.002, dt);

    this.resolvePlayerObstacles();

    // soldiers have weight — no walking through bodies
    for (const e of this.enemies) {
      const dx = p.x - e.x;
      const dy = p.y - e.y;
      const dd = Math.hypot(dx, dy);
      const minD = p.r * 1.2 + e.r;
      if (dd > 0.001 && dd < minD) {
        const push = (minD - dd) * 0.55;
        p.x += (dx / dd) * push;
        p.y += (dy / dd) * push;
        e.x -= (dx / dd) * push * 0.45;
        e.y -= (dy / dd) * push * 0.45;
      }
    }

    // zone damage
    const zd = dist(p.x, p.y, WORLD / 2, WORLD / 2);
    if (zd > this.zone.radius - 6) {
      this.zoneDamageT += dt;
      this.damagePlayer((1.6 + this.zone.phase * 2.2) * dt, true);
      if (this.zoneDamageT > 1) {
        this.zoneDamageT = 0;
        this.spawnBurst(p.x, p.y, PALETTE.zone, 4, 60, "dot");
      }
      this.redFlash = Math.max(this.redFlash, 0.42);
    }
  }

  private resolvePlayerObstacles() {
    const p = this.player;
    for (let pass = 0; pass < 2; pass++) {
      for (const o of this.obstacles) {
        const push = circleRect(p.x, p.y, p.r, o.x, o.y, o.w, o.h);
        if (push) {
          p.x += push.x;
          p.y += push.y;
          if (Math.abs(push.x) > Math.abs(push.y)) p.dashX = 0;
          else p.dashY = 0;
        }
      }
    }
    p.x = clamp(p.x, 60, WORLD - 60);
    p.y = clamp(p.y, 60, WORLD - 60);
  }

  private findAimAssist(angle: number): number | null {
    let best: number | null = null;
    let bestScore = 0.5;
    for (const e of this.enemies) {
      const d = dist(this.player.x, this.player.y, e.x, e.y);
      if (d > 660) continue;
      const a = Math.atan2(e.y - this.player.y, e.x - this.player.x);
      const diff = Math.abs(angleDiff(angle, a));
      if (diff < 0.3) {
        const sc = Math.abs(diff) / 0.3 + d / 1400;
        if (sc < bestScore) {
          bestScore = sc;
          best = a;
        }
      }
    }
    return best;
  }

  private updateWeapons(dt: number) {
    const p = this.player;
    for (const w of p.weapons) {
      w.cooldown = Math.max(0, w.cooldown - dt);
      if (w.reloadT > 0) {
        w.reloadT -= dt;
        if (w.reloadT <= 0) {
          const need = w.spec.magSize - w.mag;
          const take = Math.min(need, w.reserve);
          w.mag += take;
          w.reserve -= take;
          w.reloadT = 0;
        }
      }
    }
    const w = p.weapons[p.weaponIndex];
    const firing = this.fireHeld || (this.touchAim.active && this.touchAim.mag > 0.2);
    if (firing && w.reloadT <= 0) {
      if (w.mag <= 0) {
        if (w.reserve > 0) this.reload();
        else {
          if (this.lastHitSfx <= 0) {
            sfx.play("empty");
            this.pushFeed(`${w.spec.short} — OUT OF AMMO`, "warn");
            this.lastHitSfx = 1.2;
          }
        }
      } else if (w.cooldown <= 0) {
        this.fire(w);
      }
    }

    // auto reload when idle and critically low
    if (!firing && w.mag === 0 && w.reserve > 0 && w.reloadT <= 0) this.reload();
  }

  private fire(w: WeaponState) {
    const p = this.player;
    const spec = w.spec;
    w.mag--;
    w.cooldown = spec.rate;
    p.muzzle = 1;
    p.recoil = Math.min(14, p.recoil + spec.recoil);
    p.bloom = Math.min(1.1, p.bloom + spec.spread * 4.5 + 0.05);
    this.shotsFired += spec.pellets;
    this.shake = Math.max(this.shake, spec.id === "shotgun" || spec.id === "sniper" ? 0.24 : 0.075);

    const baseAngle = p.angle;
    for (let i = 0; i < spec.pellets; i++) {
      const spread = spec.spread + p.bloom * 0.05;
      const a = baseAngle + (Math.random() - 0.5) * spread * 2 + (Math.random() - 0.5) * 0.01;
      const mx = p.x + Math.cos(baseAngle) * 30 + Math.cos(baseAngle + Math.PI / 2) * 6;
      const my = p.y + Math.sin(baseAngle) * 30 + Math.sin(baseAngle + Math.PI / 2) * 6;
      this.bullets.push({
        x: mx,
        y: my,
        px: mx,
        py: my,
        vx: Math.cos(a) * spec.bulletSpeed * rand(0.94, 1.06),
        vy: Math.sin(a) * spec.bulletSpeed * rand(0.94, 1.06),
        dmg: spec.damage,
        friendly: true,
        color: spec.color,
        r: spec.id === "sniper" ? 3.6 : spec.id === "shotgun" ? 3 : 2.6,
        life: spec.pelletsLife ?? 1.2,
        pierce: spec.pierce,
        hits: [],
        width: spec.id === "sniper" ? 3 : spec.id === "shotgun" ? 1.6 : 2.2,
      });
    }
    // muzzle particles + shell
    const mx = p.x + Math.cos(baseAngle) * 34;
    const my = p.y + Math.sin(baseAngle) * 34;
    for (let i = 0; i < 4; i++) this.spawnBurst(mx, my, spec.color, 1, 150, "spark", baseAngle);
    this.particles.push({
      x: p.x + Math.cos(baseAngle) * 12,
      y: p.y + Math.sin(baseAngle) * 12,
      vx: Math.cos(baseAngle + 1.9) * rand(50, 110),
      vy: Math.sin(baseAngle + 1.9) * rand(50, 110),
      life: 0.7,
      maxLife: 0.7,
      size: 2.2,
      color: "#e8c47a",
      kind: "shell",
      rot: Math.random() * 6,
      vr: rand(-12, 12),
      drag: 2.2,
      grav: 120,
      grow: 0,
    });
    sfx.play(FIRE_SOUND[spec.id]);
  }

  private updateZone(dt: number) {
    const z = this.zone;
    if (z.shrinking) {
      z.shrinkT -= dt;
      const t = clamp(1 - z.shrinkT / ZONE_SHRINK_SECONDS, 0, 1);
      const eased = t * t * (3 - 2 * t);
      z.radius = lerp(z.from, z.target, eased);
      if (z.shrinkT <= 0) {
        z.radius = z.target;
        z.shrinking = false;
        z.timer = ZONE_PHASE_SECONDS[z.phase] ?? 20;
      }
    } else if (z.phase < ZONE_RADII.length - 1) {
      z.timer -= dt;
      if (z.timer <= 0) {
        z.phase++;
        z.from = z.radius;
        z.target = ZONE_RADII[z.phase];
        z.shrinking = true;
        z.shrinkT = ZONE_SHRINK_SECONDS;
        this.pushFeed(`ZONE CLOSING — PHASE ${z.phase + 1}`, "zone");
        sfx.play("zone");
        this.zoneFlash = 0.8;
        this.shake = Math.max(this.shake, 0.12);
      }
    }

    for (const e of this.enemies) {
      if (dist(e.x, e.y, WORLD / 2, WORLD / 2) > z.radius - 4) {
        // The ring softens them up but only the operator can close the contract.
        e.hp = Math.max(1, e.hp - 5 * dt);
      }
    }
  }

  private updateEnemies(dt: number) {
    const p = this.player;
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      e.spawnT = Math.min(1, e.spawnT + dt * 3.2);
      e.flash = Math.max(0, e.flash - dt * 5);
      e.attackCd = Math.max(0, e.attackCd - dt);
      e.lunge = Math.max(0, e.lunge - dt * 3);
      e.fireT -= dt;
      const d = dist(e.x, e.y, p.x, p.y);
      const angleToPlayer = Math.atan2(p.y - e.y, p.x - e.x);
      e.angle = angleToPlayer;
      const spec = ENEMIES[e.kind];
      let moveX = 0;
      let moveY = 0;

      if (e.kind === "rusher") {
        if (d > 34) {
          moveX = Math.cos(angleToPlayer);
          moveY = Math.sin(angleToPlayer);
        }
        if (d < 66 && e.attackCd <= 0) {
          e.attackCd = 0.95;
          e.lunge = 1;
          this.damagePlayer(13);
          p.knockX += Math.cos(angleToPlayer) * 260;
          p.knockY += Math.sin(angleToPlayer) * 260;
          for (let k = 0; k < 8; k++)
            this.spawnBurst(p.x, p.y, "#ffb15c", 1, 140, "spark", angleToPlayer);
        }
      } else {
        const desired = e.kind === "heavy" ? 230 : spec.range * 0.72;
        const rad = e.kind === "marksman" ? 430 : desired;
        if (d > rad + 50) {
          moveX = Math.cos(angleToPlayer);
          moveY = Math.sin(angleToPlayer);
        } else if (d < rad - 90) {
          moveX = -Math.cos(angleToPlayer);
          moveY = -Math.sin(angleToPlayer);
        }
        e.strafeT -= dt;
        if (e.strafeT <= 0) {
          e.strafeT = rand(0.8, 2.2);
          e.strafe = Math.random() < 0.5 ? -1 : 1;
        }
        if (d < rad + 160) {
          moveX += Math.cos(angleToPlayer + Math.PI / 2) * e.strafe * 0.8;
          moveY += Math.sin(angleToPlayer + Math.PI / 2) * e.strafe * 0.8;
        }
        const los = this.hasLOS(e.x, e.y, p.x, p.y);
        if (los) {
          if (e.telegraph <= 0 && e.fireT <= 0) {
            e.telegraph = e.kind === "marksman" ? 0.78 : 0.34;
            e.teleAngle = angleToPlayer;
          }
          if (e.telegraph > 0) {
            e.telegraph -= dt;
            if (e.telegraph <= 0) {
              if (e.kind === "marksman") {
                this.enemyShoot(e, e.teleAngle, 0.014, 1500, 15, 6);
                e.fireT = spec.fireInterval * rand(0.85, 1.25);
              } else if (e.kind === "heavy") {
                for (let k = 0; k < 4; k++)
                  this.enemyShoot(e, e.teleAngle + (k - 1.5) * 0.07, 0.07, 760, 7, 4.5);
                e.fireT = spec.fireInterval * rand(0.9, 1.15);
              } else {
                this.enemyShoot(e, e.teleAngle + rand(-0.07, 0.07), 0.06, 820, spec.damage, 3);
                e.fireT = spec.fireInterval * rand(0.75, 1.2);
              }
            }
          }
        } else if (e.telegraph > 0) {
          e.telegraph = 0;
        }
      }

      const m = Math.hypot(moveX, moveY);
      if (m > 0.01) {
        const engageSpeed = e.kind === "rusher" ? 1 : 0.8;
      const sp = spec.speed * engageSpeed * (e.elite ? 1.12 : 1) * (e.lunge > 0 ? 1.8 : 1);
        e.x += (moveX / m) * sp * dt;
        e.y += (moveY / m) * sp * dt;
        e.moving = lerp(e.moving, 1, 1 - Math.pow(0.001, dt));
      } else {
        e.moving = lerp(e.moving, 0, 1 - Math.pow(0.001, dt));
      }

      // separation
      for (const other of this.enemies) {
        if (other === e) continue;
        const dx = e.x - other.x;
        const dy = e.y - other.y;
        const dd = Math.hypot(dx, dy);
        const min = e.r + other.r + 4;
        if (dd > 0.001 && dd < min) {
          e.x += (dx / dd) * (min - dd) * 0.5;
          e.y += (dy / dd) * (min - dd) * 0.5;
        }
      }

      // obstacles
      for (const o of this.obstacles) {
        const push = circleRect(e.x, e.y, e.r, o.x, o.y, o.w, o.h);
        if (push) {
          e.x += push.x;
          e.y += push.y;
        }
      }
      e.x = clamp(e.x, 50, WORLD - 50);
      e.y = clamp(e.y, 50, WORLD - 50);

      if (Math.random() < dt * 5 && e.moving > 0.4) {
        this.spawnBurst(e.x, e.y + e.r * 0.7, "#4b584b", 1, 18, "dot");
      }
    }
  }

  private hasLOS(x1: number, y1: number, x2: number, y2: number) {
    for (const o of this.obstacles) {
      if (segRect(x1, y1, x2, y2, o.x, o.y, o.w, o.h)) return false;
    }
    return true;
  }

  private enemyShoot(
    e: EnemyState,
    angle: number,
    spread: number,
    speed: number,
    dmg: number,
    radius: number
  ) {
    const a = angle + rand(-spread, spread);
    const mx = e.x + Math.cos(a) * (e.r + 12);
    const my = e.y + Math.sin(a) * (e.r + 12);
    this.bullets.push({
      x: mx,
      y: my,
      px: mx,
      py: my,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      dmg,
      friendly: false,
      color: e.kind === "marksman" ? "#ff6b8a" : "#ff9a4d",
      r: radius,
      life: 1.8,
      pierce: 0,
      hits: [],
      width: radius,
    });
    e.flash = 1;
    for (let i = 0; i < 3; i++)
      this.spawnBurst(mx, my, e.kind === "marksman" ? "#ff6b8a" : "#ffb15c", 1, 100, "spark", a);
    sfx.play(e.kind === "heavy" ? "shoot_smg" : "shoot_ar");
  }

  private updateBullets(dt: number) {
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.px = b.x;
      b.py = b.y;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      let dead = b.life <= 0;

      if (!dead) {
        for (const o of this.obstacles) {
          if (segRect(b.px, b.py, b.x, b.y, o.x, o.y, o.w, o.h)) {
            for (let k = 0; k < 4; k++)
              this.spawnBurst(b.x, b.y, b.color, 1, 130, "spark", Math.atan2(-b.vy, -b.vx));
            dead = true;
            break;
          }
        }
      }

      if (!dead && b.friendly) {
        for (const e of this.enemies) {
          if (b.hits.includes(e.id)) continue;
          if (pointSegDist(e.x, e.y, b.px, b.py, b.x, b.y) < e.r + b.r + 2) {
            this.hitEnemy(e, b.dmg, b.x, b.y, Math.atan2(b.vy, b.vx));
            b.hits.push(e.id);
            this.shotsHit++;
            if (b.pierce > 0) b.pierce--;
            else dead = true;
            if (dead) break;
          }
        }
      } else if (!dead) {
        const p = this.player;
        if (p.invuln <= 0 && pointSegDist(p.x, p.y, b.px, b.py, b.x, b.y) < p.r + b.r) {
          this.damagePlayer(b.dmg);
          dead = true;
        }
      }

      if (b.x < 20 || b.x > WORLD - 20 || b.y < 20 || b.y > WORLD - 20) dead = true;
      if (dead) {
        this.bullets.splice(i, 1);
      }
    }
  }

  private hitEnemy(e: EnemyState, dmg: number, x: number, y: number, angle: number) {
    e.hp -= dmg;
    e.flash = Math.min(1, e.flash + 0.7);
    this.texts.push({
      x: x + rand(-8, 8),
      y: y - 16,
      vy: -46,
      life: 0.62,
      maxLife: 0.62,
      text: `${Math.round(dmg)}`,
      color: "#ffe8b8",
      size: 15,
    });
    for (let i = 0; i < 4; i++) this.spawnBurst(x, y, "#ffcf8a", 1, 140, "spark", angle);
    for (let i = 0; i < 2; i++) this.spawnBurst(x, y, "#8f2f22", 1, 70, "dot");
    if (this.lastHitSfx <= 0) {
      sfx.play("hit");
      this.lastHitSfx = 0.045;
    }
    if (e.hp <= 0) this.killEnemy(e, true);
  }

  killEnemy(e: EnemyState, byPlayer: boolean) {
    const idx = this.enemies.indexOf(e);
    if (idx < 0) return;
    this.enemies.splice(idx, 1);
    if (!byPlayer) {
      return;
    }
    this.kills++;
    this.streak++;
    this.comboUntil = this.time + 4;
    this.bestCombo = Math.max(this.bestCombo, this.streak);
    const mult = this.multiplier;
    const gain = Math.round(ENEMIES[e.kind].score * (e.elite ? 1.55 : 1) * mult);
    this.score += gain;
    this.shake = Math.min(1, this.shake + 0.38);
    this.hitStop = 0.045;
    const p = this.player;
    p.hp = Math.min(100, p.hp + 2);
    this.texts.push({
      x: e.x,
      y: e.y - 30,
      vy: -60,
      life: 1,
      maxLife: 1,
      text: `+${gain}`,
      color: "#c9f26b",
      size: 24,
    });
    this.texts.push({
      x: e.x,
      y: e.y - 54,
      vy: -34,
      life: 1.1,
      maxLife: 1.1,
      text: mult > 1 ? `ELIMINATED  ×${mult}` : "ELIMINATED",
      color: "#ffb15c",
      size: 14,
    });
    for (let i = 0; i < 16; i++)
      this.spawnBurst(e.x, e.y, i % 3 === 0 ? "#ff7a1a" : "#f2c48a", 1, rand(90, 300), "spark");
    for (let i = 0; i < 8; i++) this.spawnBurst(e.x, e.y, "#7a3226", 1, rand(40, 140), "dot");
    for (let i = 0; i < 3; i++) {
      this.particles.push({
        x: e.x,
        y: e.y,
        vx: 0,
        vy: 0,
        life: 0.4,
        maxLife: 0.4,
        size: e.r,
        color: "#ffb15c",
        kind: "ring",
        rot: 0,
        vr: 0,
        drag: 0,
        grav: 0,
        grow: 0.5,
      });
    }
    const callouts: Record<number, string> = {
      3: "TRIPLE THREAT",
      5: "RAMPAGE",
      8: "UNSTOPPABLE",
      12: "ONE-MAN ARMY",
      16: "ZONE BREAKER",
    };
    if (callouts[this.streak]) {
      this.texts.push({
        x: p.x,
        y: p.y - 72,
        vy: -26,
        life: 1.5,
        maxLife: 1.5,
        text: callouts[this.streak],
        color: "#ffd377",
        size: 26,
      });
      this.shake = Math.min(1, this.shake + 0.16);
    }
    sfx.play("kill");
    this.pushFeed(`YOU ∕ ${e.elite ? "ELITE " : ""}${ENEMIES[e.kind].label} DOWN`, "kill");
    this.dropLoot(e.x, e.y, e.kind === "heavy");
    if (this.kills >= TOTAL_HOSTILES) this.finish(true);
  }

  private updateLoot(dt: number) {
    this.supplyT -= dt;
    if (this.supplyT <= 0 && !this.over) {
      this.supplyT = 24;
      this.spawnSupplyDrop();
    }
    const p = this.player;
    for (let i = this.loots.length - 1; i >= 0; i--) {
      const l = this.loots[i];
      l.bob += dt * 3;
      const d = dist(l.x, l.y, p.x, p.y);
      if (d < 38 + p.r) {
        this.collect(l);
        this.loots.splice(i, 1);
        continue;
      }
      if (d < 220) {
        l.x += ((p.x - l.x) / d) * 90 * dt;
        l.y += ((p.y - l.y) / d) * 90 * dt;
      }
    }
  }

  private collect(l: LootState) {
    const p = this.player;
    if (l.kind === "health") {
      if (p.hp >= 100) {
        this.score += 25;
        this.texts.push({
          x: p.x,
          y: p.y - 30,
          vy: -50,
          life: 0.8,
          maxLife: 0.8,
          text: "+25",
          color: "#7dffa8",
          size: 17,
        });
      } else {
        p.hp = Math.min(100, p.hp + 38);
        this.texts.push({
          x: p.x,
          y: p.y - 30,
          vy: -50,
          life: 0.9,
          maxLife: 0.9,
          text: "+38 HP",
          color: "#7dffa8",
          size: 18,
        });
      }
      p.healGlow = 0.8;
    } else if (l.kind === "armor") {
      p.armor = Math.min(100, p.armor + 45);
      this.texts.push({
        x: p.x,
        y: p.y - 30,
        vy: -50,
        life: 0.9,
        maxLife: 0.9,
        text: "+45 ARMOR",
        color: "#7cd7ff",
        size: 17,
      });
    } else {
      for (const w of p.weapons) {
        w.reserve = Math.min(w.spec.reserveMax, w.reserve + Math.ceil(w.spec.reserveMax * 0.28));
      }
      this.texts.push({
        x: p.x,
        y: p.y - 30,
        vy: -50,
        life: 0.9,
        maxLife: 0.9,
        text: "+AMMO",
        color: "#ffd377",
        size: 17,
      });
    }
    for (let i = 0; i < 10; i++)
      this.spawnBurst(l.x, l.y, l.kind === "health" ? "#7dffa8" : l.kind === "armor" ? "#7cd7ff" : "#ffd377", 1, 130, "dot");
    this.particles.push({
      x: l.x,
      y: l.y,
      vx: 0,
      vy: 0,
      life: 0.45,
      maxLife: 0.45,
      size: 16,
      color: l.kind === "health" ? "#7dffa8" : l.kind === "armor" ? "#7cd7ff" : "#ffd377",
      kind: "ring",
      rot: 0,
      vr: 0,
      drag: 0,
      grav: 0,
      grow: 0.8,
    });
    this.pushFeed(l.kind === "health" ? "HEALTH KIT ACQUIRED" : l.kind === "armor" ? "PLATE CARRIER EQUIPPED" : "AMMO RESUPPLIED", "loot");
    sfx.play("pickup");
  }

  private dropLoot(x: number, y: number, rich: boolean) {
    const roll = Math.random();
    if (roll < 0.42)
      this.loots.push({
        id: this.lootId++,
        x: x + rand(-12, 12),
        y: y + rand(-12, 12),
        kind: "health",
        bob: Math.random() * 6,
        supply: rich,
      });
    else if (roll < 0.75)
      this.loots.push({
        id: this.lootId++,
        x: x + rand(-12, 12),
        y: y + rand(-12, 12),
        kind: "armor",
        bob: Math.random() * 6,
        supply: rich,
      });
    else
      this.loots.push({
        id: this.lootId++,
        x: x + rand(-12, 12),
        y: y + rand(-12, 12),
        kind: "ammo",
        bob: Math.random() * 6,
        supply: rich,
      });
  }

  private spawnSupplyDrop() {
    const angle = rand(0, Math.PI * 2);
    const d = rand(0.25, 0.62) * this.zone.radius;
    const x = clamp(WORLD / 2 + Math.cos(angle) * d, 100, WORLD - 100);
    const y = clamp(WORLD / 2 + Math.sin(angle) * d, 100, WORLD - 100);
    const kinds: LootState["kind"][] = ["health", "armor", "ammo"];
    for (let i = 0; i < 3; i++) {
      this.loots.push({
        id: this.lootId++,
        x: x + Math.cos((i / 3) * Math.PI * 2) * 42,
        y: y + Math.sin((i / 3) * Math.PI * 2) * 42,
        kind: kinds[i],
        bob: i,
        supply: true,
      });
    }
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      life: 1.2,
      maxLife: 1.2,
      size: 30,
      color: "#ffd377",
      kind: "ring",
      rot: 0,
      vr: 0,
      drag: 0,
      grav: 0,
      grow: 2.4,
    });
    this.pushFeed("SUPPLY DROP DETECTED", "loot");
    sfx.play("pickup");
  }

  private spawnEnemy(kind: EnemyKind, forcedDist?: number) {
    const spec = ENEMIES[kind];
    const p = this.player;
    let x = 0;
    let y = 0;
    for (let attempt = 0; attempt < 12; attempt++) {
      const angle = rand(0, Math.PI * 2);
      const d = forcedDist ?? rand(600, 900);
      x = clamp(p.x + Math.cos(angle) * d, 100, WORLD - 100);
      y = clamp(p.y + Math.sin(angle) * d, 100, WORLD - 100);
      if (dist(x, y, WORLD / 2, WORLD / 2) > this.zone.radius * 0.94) continue;
      if (this.obstacles.some((o) => x > o.x - 40 && x < o.x + o.w + 40 && y > o.y - 40 && y < o.y + o.h + 40)) continue;
      break;
    }
    const elite = this.spawned > 9 && Math.random() < 0.18;
    const hpScale = 1 + Math.min(0.7, this.kills * 0.016);
    this.enemies.push({
      id: this.enemyId++,
      kind,
      x,
      y,
      r: spec.radius * (elite ? 1.14 : 1),
      hp: spec.hp * hpScale * (elite ? 1.5 : 1),
      maxHp: spec.hp * hpScale * (elite ? 1.5 : 1),
      angle: Math.atan2(p.y - y, p.x - x),
      fireT: rand(1.4, 2.4),
      telegraph: 0,
      teleAngle: 0,
      strafe: Math.random() < 0.5 ? -1 : 1,
      strafeT: rand(0.4, 1.8),
      flash: 0,
      attackCd: rand(0.3, 0.8),
      elite,
      spawnT: 0,
      moving: 0,
      lunge: 0,
    });
    this.spawned++;
    for (let i = 0; i < 8; i++)
      this.spawnBurst(x, y, "#ff7a1a", 1, 120, "dot");
  }

  private updateSpawning(dt: number) {
    if (this.over) return;
    this.spawnT -= dt;
    const cap = Math.min(9, 4 + Math.floor(this.kills / 2.5));
    if (this.spawnT <= 0 && this.spawned < TOTAL_HOSTILES && this.enemies.length < cap) {
      this.spawnT = Math.max(0.75, 2.6 - this.kills * 0.045);
      const kinds: EnemyKind[] = ["grunt", "grunt", "rusher"];
      if (this.kills >= 4) kinds.push("marksman", "grunt");
      if (this.kills >= 8) kinds.push("heavy", "rusher", "marksman");
      if (this.kills >= 14) kinds.push("heavy", "marksman", "rusher");
      this.spawnEnemy(pick(kinds));
      sfx.play("spawn");
    }
  }

  private damagePlayer(amount: number, zone = false) {
    const p = this.player;
    if (this.over || p.invuln > 0) return;
    let dmg = amount;
    if (!zone && p.armor > 0) {
      const absorbed = Math.min(p.armor, dmg * 0.55);
      p.armor -= absorbed;
      dmg -= absorbed;
    }
    p.hp -= dmg;
    if (!zone) {
      p.invuln = Math.max(p.invuln, 0.14);
      this.shake = Math.min(1, this.shake + 0.24);
      p.hurtFlash = 1;
      this.redFlash = Math.min(1, this.redFlash + 0.5);
      sfx.play("hurt");
    }
    if (p.hp <= 0) {
      p.hp = 0;
      this.finish(false);
    }
  }

  private finish(won: boolean) {
    if (this.over) return;
    this.over = true;
    this.fireHeld = false;
    const p = this.player;
    if (won) {
      this.score += 750 + Math.round(Math.max(0, 420 - this.time) * 3);
      this.shake = 1;
      sfx.play("winner");
      for (let i = 0; i < 50; i++)
        this.spawnBurst(p.x + rand(-90, 90), p.y + rand(-90, 90), pick(["#ff7a1a", "#c9f26b", "#45e2c0", "#ffd377"]), 1, 250, "spark");
      this.pushFeed("LAST ONE STANDING", "zone");
    } else {
      this.shake = 1;
      sfx.play("loser");
      for (let i = 0; i < 40; i++)
        this.spawnBurst(p.x, p.y, i % 2 ? "#ff4d4d" : "#ff9a4d", 1, rand(80, 300), "spark");
      this.pushFeed("KIA — MATCH ENDED", "warn");
    }
    const result: GameResult = {
      score: Math.floor(this.score),
      kills: this.kills,
      total: TOTAL_HOSTILES,
      time: this.time,
      won,
      bestCombo: this.bestCombo,
      accuracy: this.shotsFired ? Math.min(1, this.shotsHit / this.shotsFired) : 0,
    };
    this.callbacks.onGameOver(result);
    this.emitHud();
  }

  /* -------------------------------------------------------------- helpers */

  get multiplier() {
    return 1 + Math.min(4, Math.floor(this.streak / 2));
  }

  spawnBurst(
    x: number,
    y: number,
    color: string,
    count: number,
    power: number,
    kind: ParticleKind,
    angle?: number
  ) {
    if (this.particles.length > 420) return;
    for (let i = 0; i < count; i++) {
      const a = angle !== undefined ? angle + rand(-0.7, 0.7) : rand(0, Math.PI * 2);
      const sp = rand(power * 0.35, power);
      const life = kind === "smoke" ? rand(0.5, 1.1) : rand(0.18, 0.55);
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life,
        maxLife: life,
        size: kind === "smoke" ? rand(6, 16) : rand(1.4, 3.6),
        color,
        kind,
        rot: Math.random() * 6,
        vr: rand(-8, 8),
        drag: kind === "smoke" ? 1.4 : 3.4,
        grav: 0,
        grow: kind === "smoke" ? 16 : 0,
      });
    }
  }

  private updateParticles(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= Math.pow(0.02, dt * pt.drag * 0.5);
      pt.vy *= Math.pow(0.02, dt * pt.drag * 0.5);
      pt.vy += pt.grav * dt;
      pt.rot += pt.vr * dt;
      pt.size += pt.grow * dt;
    }
    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.life -= dt;
      t.y += t.vy * dt;
      t.vy *= 0.94;
      if (t.life <= 0) this.texts.splice(i, 1);
    }
  }

  private updateCamera(dt: number) {
    const p = this.player;
    const lookX = Math.cos(p.angle) * 62;
    const lookY = Math.sin(p.angle) * 62;
    const k = 1 - Math.pow(0.0008, dt);
    this.camX = lerp(this.camX, p.x + lookX, k);
    this.camY = lerp(this.camY, p.y + lookY, k);
    const z = this.sceneZoom;
    const halfW = this.w / 2 / z;
    const halfH = this.h / 2 / z;
    this.camX = clamp(this.camX, halfW - 130, WORLD - halfW + 130);
    this.camY = clamp(this.camY, halfH - 130, WORLD - halfH + 130);
  }

  pushFeed(text: string, tone: Tone) {
    const item: FeedInternal = { id: this.feedId++, text, tone, expires: this.time + 5.5 };
    this.feed.unshift(item);
    if (this.feed.length > 6) this.feed.pop();
    this.callbacks.onFeed?.(item);
  }

  private emitHud() {
    const p = this.player;
    const w = p.weapons[p.weaponIndex];
    const z = this.zone;
    const zoneDist = dist(p.x, p.y, WORLD / 2, WORLD / 2);
    const hud: HudState = {
      hp: Math.max(0, Math.ceil(p.hp)),
      armor: Math.max(0, Math.ceil(p.armor)),
      score: Math.floor(this.score),
      combo: this.streak,
      multiplier: this.multiplier,
      comboTimer: this.streak > 0 ? clamp((this.comboUntil - this.time) / 4, 0, 1) : 0,
      kills: this.kills,
      alive: Math.max(1, TOTAL_HOSTILES + 1 - this.kills),
      total: TOTAL_HOSTILES,
      phase: z.phase,
      phaseTotal: ZONE_RADII.length,
      zoneTimer: z.shrinking ? 0 : Math.max(0, z.timer),
      zoneShrinking: z.shrinking,
      outsideZone: zoneDist > z.radius,
      zoneDistance: Math.max(0, Math.round(zoneDist - z.radius)),
      time: this.time,
      dash: 1 - clamp(p.dashCd / 1.7, 0, 1),
      medkits: p.medkits,
      weapons: p.weapons.map((ws) => ({
        id: ws.spec.id,
        name: ws.spec.name,
        short: ws.spec.short,
        mag: ws.mag,
        magSize: ws.spec.magSize,
        reserve: ws.reserve,
        color: ws.spec.color,
        owned: true,
      })),
      activeWeapon: p.weaponIndex,
      reloading: w.reloadT,
      reloadDuration: w.spec.reload,
      feed: this.feed.filter((f) => f.expires > this.time).slice(0, 4),
      lowHp: p.hp < 35,
      spread: w.spec.spread + p.bloom * 0.05,
      weaponColor: w.spec.color,
      ammoEmpty: w.mag === 0 && w.reserve === 0,
    };
    this.callbacks.onHud(hud);
  }

  destroy() {
    this.destroyed = true;
    if ((window as unknown as { __zoneBreach?: ZoneBreachEngine }).__zoneBreach === this)
      delete (window as unknown as { __zoneBreach?: ZoneBreachEngine }).__zoneBreach;
    cancelAnimationFrame(this.raf);
    this.keys.clear();
  }
}
