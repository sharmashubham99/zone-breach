import type { GameResult, HighScore } from "./types";

const KEY = "zone-breach.highscores.v1";
const TAG_KEY = "zone-breach.tag.v1";
const MAX_ENTRIES = 8;

export function getHighScores(): HighScore[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as HighScore[];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((s) => s && typeof s.score === "number")
      .sort((a, b) => b.score - a.score)
      .slice(0, MAX_ENTRIES);
  } catch {
    return [];
  }
}

export function saveHighScore(result: GameResult, tag: string): HighScore[] {
  const clean = (tag || "ACE").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 3) || "ACE";
  const entry: HighScore = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    tag: clean.padEnd(3, "·"),
    score: Math.max(0, Math.floor(result.score)),
    kills: result.kills,
    time: result.time,
    won: result.won,
    date: Date.now(),
  };
  const next = [...getHighScores(), entry].sort((a, b) => b.score - a.score).slice(0, MAX_ENTRIES);
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
    localStorage.setItem(TAG_KEY, clean);
  } catch {
    /* storage may be unavailable */
  }
  return next;
}

export function getSavedTag(): string {
  try {
    return localStorage.getItem(TAG_KEY) || "";
  } catch {
    return "";
  }
}

export function isTopScore(score: number): boolean {
  const scores = getHighScores();
  return score > 0 && (scores.length < MAX_ENTRIES || score > scores[scores.length - 1].score);
}

export function bestScore(): number {
  const s = getHighScores();
  return s.length ? s[0].score : 0;
}
