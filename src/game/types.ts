export type Screen = "menu" | "playing" | "paused" | "over";

export type Tone = "kill" | "warn" | "loot" | "zone" | "info";

export interface FeedItem {
  id: number;
  text: string;
  tone: Tone;
}

export interface HudWeapon {
  id: string;
  name: string;
  short: string;
  mag: number;
  magSize: number;
  reserve: number;
  color: string;
  owned: boolean;
}

export interface HudState {
  hp: number;
  armor: number;
  score: number;
  combo: number;
  multiplier: number;
  comboTimer: number;
  kills: number;
  alive: number;
  total: number;
  phase: number;
  phaseTotal: number;
  zoneTimer: number;
  zoneShrinking: boolean;
  outsideZone: boolean;
  zoneDistance: number;
  time: number;
  dash: number;
  medkits: number;
  weapons: HudWeapon[];
  activeWeapon: number;
  reloading: number;
  reloadDuration: number;
  feed: FeedItem[];
  lowHp: boolean;
  spread: number;
  weaponColor: string;
  ammoEmpty: boolean;
}

export interface GameResult {
  score: number;
  kills: number;
  total: number;
  time: number;
  won: boolean;
  bestCombo: number;
  accuracy: number;
}

export interface HighScore {
  id: string;
  tag: string;
  score: number;
  kills: number;
  time: number;
  won: boolean;
  date: number;
}

export interface EngineCallbacks {
  onHud: (state: HudState) => void;
  onGameOver: (result: GameResult) => void;
  onFeed?: (item: FeedItem) => void;
  onPauseRequest?: () => void;
}

export interface WeaponSpec {
  id: string;
  name: string;
  short: string;
  damage: number;
  rate: number;
  magSize: number;
  reserveStart: number;
  reserveMax: number;
  reload: number;
  spread: number;
  bulletSpeed: number;
  pellets: number;
  pierce: number;
  color: string;
  recoil: number;
  pelletsLife?: number;
}

export type EnemyKind = "grunt" | "rusher" | "marksman" | "heavy";

export interface EnemySpec {
  kind: EnemyKind;
  hp: number;
  speed: number;
  radius: number;
  damage: number;
  range: number;
  score: number;
  color: string;
  plate: string;
  label: string;
  fireInterval: number;
}

export interface Vec {
  x: number;
  y: number;
}
