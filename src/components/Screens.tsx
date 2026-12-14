import { useRef, useState } from "react";
import { WEAPONS, formatScore, formatTime } from "../game/data";
import type { GameResult, HighScore, HudState } from "../game/types";
import { cn } from "../utils/cn";

/* ---------------------------------------------------------------- shared */

export function Logo({ className = "" }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <span className="relative flex h-9 w-9 items-center justify-center">
        <svg viewBox="0 0 40 40" className="h-9 w-9" aria-hidden>
          <circle cx="20" cy="20" r="14" fill="none" stroke="#ff7a1a" strokeWidth="2.4" />
          <circle cx="20" cy="20" r="7" fill="none" stroke="#c9f26b" strokeWidth="1.4" opacity="0.7" />
          <path d="M20 1v8M20 31v8M1 20h8M31 20h8" stroke="#e8efdd" strokeWidth="2" strokeLinecap="round" />
          <circle cx="20" cy="20" r="2.6" fill="#ff7a1a" />
        </svg>
      </span>
      <div className="leading-none">
        <div className="font-display text-[22px] tracking-[0.08em] text-bone">
          ZONE<span className="text-flame">BREACH</span>
        </div>
        <div className="mt-0.5 text-[8px] font-semibold uppercase tracking-[0.34em] text-sage/50">
          Tactical survival
        </div>
      </div>
    </div>
  );
}

export function SoundToggle({
  muted,
  onToggle,
  light = false,
}: {
  muted: boolean;
  onToggle: () => void;
  light?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={muted ? "Enable sound" : "Mute sound"}
      className={cn(
        "flex items-center gap-2 border px-3 py-1.5 text-[9px] font-semibold uppercase tracking-[0.18em] transition active:scale-95",
        light
          ? "border-white/15 bg-white/5 text-bone hover:border-acid/50"
          : "border-line bg-panel/80 text-sage hover:border-acid/40 hover:text-bone"
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", muted ? "bg-danger" : "bg-acid")} />
      {muted ? "Audio off" : "Audio on"}
    </button>
  );
}

function Crest({ kind }: { kind: "victory" | "defeat" }) {
  return (
    <svg viewBox="0 0 48 48" className="h-11 w-11" fill="none" aria-hidden>
      {kind === "victory" ? (
        <>
          <path d="M10 8h28v10c0 8-6 14-14 14S10 26 10 18V8z" fill="#ff7a1a" fillOpacity="0.15" stroke="#ffb15c" strokeWidth="2" />
          <path d="M24 14l2.4 5 5.5.6-4 3.9 1 5.5-4.9-2.7-4.9 2.7 1-5.5-4-3.9 5.5-.6L24 14z" fill="#ffd377" />
          <path d="M18 38h12M24 32v6" stroke="#ffb15c" strokeWidth="2" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="24" cy="18" r="10" fill="#ff4d4d" fillOpacity="0.12" stroke="#ff4d4d" strokeWidth="2" />
          <path d="M18 12l12 12M30 12L18 24" stroke="#ff4d4d" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M24 32v8M17 40h14" stroke="#ff4d4d" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
        </>
      )}
    </svg>
  );
}

function StatCell({
  label,
  value,
  accent,
  sub,
}: {
  label: string;
  value: string;
  accent?: string;
  sub?: string;
}) {
  return (
    <div className="relative border border-white/8 bg-black/25 px-3 py-2.5">
      <div className="text-[8px] font-semibold uppercase tracking-[0.2em] text-sage/50">{label}</div>
      <div className="mt-0.5 font-num text-[19px] font-bold leading-tight" style={{ color: accent || "#e8efdd" }}>
        {value}
      </div>
      {sub && <div className="text-[8px] uppercase tracking-widest text-sage/35">{sub}</div>}
    </div>
  );
}

export function HighScoreTable({
  scores,
  highlightId,
  max = 5,
  dense = false,
}: {
  scores: HighScore[];
  highlightId?: string | null;
  max?: number;
  dense?: boolean;
}) {
  const rows = scores.slice(0, max);
  return (
    <div className="w-full">
      <div className="grid grid-cols-[26px_1fr_58px] gap-2 border-b border-white/10 pb-1.5 text-[8px] font-semibold uppercase tracking-[0.2em] text-sage/40">
        <span>#</span>
        <span>Operator</span>
        <span className="text-right">Score</span>
      </div>
      {rows.length === 0 ? (
        <div className="flex flex-col items-center gap-1.5 py-6 text-center">
          <span className="text-[10px] uppercase tracking-[0.18em] text-sage/50">No records yet</span>
          <span className="max-w-[170px] text-[9px] leading-relaxed tracking-wide text-sage/35">
            Be the first name on the board.
          </span>
        </div>
      ) : (
        <ul className={cn("divide-y divide-white/5", dense ? "text-[10px]" : "text-[11px]")}>
          {rows.map((s, i) => (
            <li
              key={s.id}
              className={cn(
                "grid grid-cols-[26px_1fr_58px] items-center gap-2 py-1.5",
                s.id === highlightId && "bg-acid/8"
              )}
            >
              <span
                className={cn(
                  "font-num text-[11px] font-bold",
                  i === 0 ? "text-flame" : i === 1 ? "text-bone/80" : "text-sage/40"
                )}
              >
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="flex min-w-0 items-center gap-1.5">
                <span
                  className={cn(
                    "truncate font-num font-bold tracking-[0.16em]",
                    s.id === highlightId ? "text-acid" : "text-bone/90"
                  )}
                >
                  {s.tag}
                </span>
                {s.won && (
                  <span className="border border-flame/40 bg-flame/10 px-1 text-[7px] font-bold uppercase tracking-wider text-flame-2">
                    win
                  </span>
                )}
                <span className="ml-auto shrink-0 pr-2 text-[8px] tabular-nums text-sage/35">
                  {s.kills}K · {formatTime(s.time)}
                </span>
              </span>
              <span className="text-right font-num text-[13px] font-bold tabular-nums text-bone">
                {formatScore(s.score)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function WeaponChip({ id, name, stat }: { id: string; name: string; stat: string }) {
  return (
    <div className="flex items-center gap-2 border border-white/8 bg-black/25 px-2 py-1.5">
      <svg viewBox="0 0 40 20" className="h-4 w-8 shrink-0" aria-hidden>
        <path
          d={
            id === "shotgun"
              ? "M2 9h26v3H2zM26 8h10v5H26zM8 12h5v4H8z"
              : id === "sniper"
                ? "M4 9h24v2H4zM24 8h14v4H24zM12 6h8v3h-8zM25 11l4 3"
                : id === "smg"
                  ? "M6 9h20v3H6zM24 8h8v5h-8zM12 12h4v5h-4z"
                  : "M3 9h27v3H3zM27 8h9v5h-9zM12 12h4v5h-4zM20 7h5v2h-5z"
          }
          fill="#a9b8a8"
          fillOpacity="0.55"
        />
      </svg>
      <div className="min-w-0 leading-tight">
        <div className="truncate text-[9px] font-bold tracking-wider text-bone/85">{name}</div>
        <div className="text-[7px] uppercase tracking-[0.14em] text-sage/35">{stat}</div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------- start menu */

export function StartScreen({
  onStart,
  scores,
  muted,
  onToggleMute,
}: {
  onStart: () => void;
  scores: HighScore[];
  muted: boolean;
  onToggleMute: () => void;
}) {
  const [tab, setTab] = useState<"brief" | "records">("brief");
  const panelRef = useRef<HTMLDivElement | null>(null);
  const best = scores.length ? scores[0].score : 0;

  const openRecords = () => {
    setTab("records");
    requestAnimationFrame(() => panelRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }));
  };

  return (
    <div
      className={cn(
        "thin-scroll relative h-full w-full overflow-y-auto overflow-x-hidden bg-ink",
        tab === "records" && "menu-records-open"
      )}
    >
      {/* backdrop */}
      <div className="pointer-events-none absolute inset-0">
        <img
          src={`${import.meta.env.BASE_URL}images/hero.jpg`}
          alt=""
          className="h-full w-full object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/82 to-ink/35" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-transparent to-ink/70" />
        <div
          className="absolute inset-0 opacity-[0.16]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(201,242,107,0.24) 1px, transparent 1px), linear-gradient(90deg, rgba(201,242,107,0.24) 1px, transparent 1px)",
            backgroundSize: "64px 64px",
            maskImage: "radial-gradient(ellipse 70% 60% at 60% 40%, black, transparent)",
          }}
        />
        <div className="absolute -left-20 top-1/4 h-72 w-72 rounded-full bg-flame/10 blur-[100px]" />
        <div className="absolute right-0 top-0 h-[420px] w-[420px] rounded-full bg-zone/8 blur-[120px]" />
      </div>

      <div className="relative z-10 flex min-h-full flex-col">
        <header className="menu-header flex items-center justify-between gap-3 border-b border-white/8 px-4 py-3 sm:px-8">
          <Logo />
          <div className="flex items-center gap-2 sm:gap-3">
            <span className="hidden items-center gap-2 border border-white/10 bg-white/5 px-2.5 py-1.5 text-[9px] font-semibold uppercase tracking-[0.18em] text-sage/70 sm:flex">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-acid" />
              Season 04 · Ranked
            </span>
            <SoundToggle muted={muted} onToggle={onToggleMute} light />
          </div>
        </header>

        <main className="menu-main mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 items-center gap-7 px-5 py-6 sm:px-8 lg:grid-cols-[1.06fr_0.94fr] lg:gap-10 lg:py-8">
          {/* left */}
          <div className="menu-hero animate-fade-up">
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex items-center gap-1.5 border border-flame/35 bg-flame/10 px-2 py-1 text-[9px] font-bold uppercase tracking-[0.2em] text-flame-2">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-flame" />
                Server Asia-07
              </span>
              <span className="text-[9px] font-semibold uppercase tracking-[0.22em] text-sage/45">
                30 hostiles · one survivor
              </span>
            </div>

            <h1 className="menu-title mt-4 font-display text-[clamp(4.2rem,13vw,8.2rem)] leading-[0.8] tracking-[0.01em] text-bone">
              ZONE
              <br />
              <span className="relative inline-block">
                <span className="bg-gradient-to-br from-flame-2 via-flame to-ember bg-clip-text text-transparent">
                  BREACH
                </span>
                <span className="absolute -right-3 top-3 hidden h-1 w-24 bg-flame/70 sm:block" />
              </span>
            </h1>

            <p className="menu-copy mt-4 max-w-md text-[12px] leading-relaxed text-sage/80 sm:text-[13.5px]">
              Drop into a shrinking kill zone. Outgun 30 hostiles, loot the field and hold
              your ground. The ring does not wait — and neither do they.
            </p>

            <div className="menu-cta mt-6 flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={onStart}
                className="btn-primary clip-btn group flex items-center justify-center gap-3 px-8 py-4 text-left"
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5 transition-transform group-hover:translate-x-0.5" fill="currentColor" aria-hidden>
                  <path d="M6 4l14 8-14 8V4z" />
                </svg>
                <span className="font-display text-[27px] leading-none tracking-[0.06em]">Deploy now</span>
                <span className="ml-2 border-l border-black/25 pl-3 text-[8px] font-bold uppercase leading-tight tracking-[0.16em] text-ink/60">
                  30P
                  <br />
                  Solos
                </span>
              </button>
              <button
                type="button"
                onClick={openRecords}
                className="btn-ghost clip-btn flex items-center justify-center gap-2 px-5 py-4 text-[10px] font-bold uppercase tracking-[0.18em] lg:hidden"
              >
                Records
                <span className="font-num text-acid">{scores.length ? formatScore(best) : "—"}</span>
              </button>
              <div className="hidden flex-col gap-1 border-l border-white/10 pl-4 lg:flex">
                <span className="text-[8px] uppercase tracking-[0.2em] text-sage/40">Personal best</span>
                <span className="font-num text-[20px] font-bold leading-none text-acid">
                  {best ? formatScore(best) : "— — —"}
                </span>
              </div>
            </div>

            <div className="menu-hint mt-5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[9px] uppercase tracking-[0.14em] text-sage/45">
              <span className="hidden sm:inline">
                Press <kbd className="border border-white/20 px-1 text-sage/80">Enter</kbd> to deploy
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-1 w-1 rounded-full bg-acid/60" /> Keyboard + touch ready
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-1 w-1 rounded-full bg-acid/60" /> No download
              </span>
            </div>

            <div className="menu-stats mt-6 grid max-w-md grid-cols-3 divide-x divide-white/10 border border-white/10 bg-ink/40 backdrop-blur-sm">
              {[
                { v: "30", l: "Hostiles" },
                { v: "06", l: "Zone phases" },
                { v: "04", l: "Weapons" },
              ].map((s) => (
                <div key={s.l} className="px-3 py-2.5">
                  <div className="font-display text-[26px] leading-none text-bone">{s.v}</div>
                  <div className="text-[8px] font-semibold uppercase tracking-[0.16em] text-sage/40">
                    {s.l}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* right */}
          <div ref={panelRef} className="menu-brief animate-fade-up panel clip-corner relative p-3.5 sm:p-5" style={{ animationDelay: "120ms" }}>
            <div className="pointer-events-none absolute right-3 top-3 h-8 w-8 border-r border-t border-acid/25" />
            <div className="pointer-events-none absolute bottom-3 left-3 h-8 w-8 border-b border-l border-acid/25" />

            <div className="flex items-center justify-between">
              <div>
                <div className="text-[8px] font-semibold uppercase tracking-[0.28em] text-flame/80">
                  Deployment terminal
                </div>
                <h2 className="font-display text-[25px] leading-none text-bone">
                  {tab === "brief" ? "Field briefing" : "Local records"}
                </h2>
              </div>
              <div className="flex border border-white/10">
                <button
                  type="button"
                  onClick={() => setTab("brief")}
                  className="menu-brief-close relative z-10 hidden items-center px-2 text-[10px] font-bold text-sage/60"
                  aria-label="Close records"
                >
                  ✕
                </button>
                {(["brief", "records"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => (t === "records" ? openRecords() : setTab("brief"))}
                    className={cn(
                      "px-2.5 py-1 text-[8px] font-bold uppercase tracking-[0.16em] transition",
                      tab === t ? "bg-acid/15 text-acid" : "text-sage/45 hover:text-bone"
                    )}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="my-3 hairline" />

            {tab === "brief" ? (
              <div className="animate-fade-in space-y-2.5">
                {[
                  {
                    n: "01",
                    t: "Drop & engage",
                    d: "Move with WASD or the left stick. Aim with mouse or the right stick — it fires automatically.",
                  },
                  {
                    n: "02",
                    t: "Loot the dead",
                    d: "Kills drop health, plates and ammo. Supply drops hit the field every 24 seconds.",
                  },
                  {
                    n: "03",
                    t: "Beat the ring",
                    d: "Six phases shrink the zone. Stay inside, chain eliminations for a score multiplier.",
                  },
                ].map((s) => (
                  <div key={s.n} className="flex gap-3 border border-white/7 bg-black/20 px-2.5 py-2">
                    <span className="font-display text-[22px] leading-none text-flame/70">{s.n}</span>
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-bone/90">
                        {s.t}
                      </div>
                      <p className="mt-0.5 text-[10.5px] leading-relaxed text-sage/60">{s.d}</p>
                    </div>
                  </div>
                ))}

                <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                  {WEAPONS.map((w) => (
                    <WeaponChip key={w.id} id={w.id} name={w.name} stat={`${w.damage} DMG · ${w.magSize} MAG`} />
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-x-3 gap-y-1 border-t border-white/10 pt-2.5 text-[8.5px] uppercase tracking-[0.1em] text-sage/50">
                  <span className="flex justify-between"><span>Move</span><span className="text-bone/70">WASD</span></span>
                  <span className="flex justify-between"><span>Fire</span><span className="text-bone/70">Mouse 1</span></span>
                  <span className="flex justify-between"><span>Dash</span><span className="text-bone/70">Shift</span></span>
                  <span className="flex justify-between"><span>Reload</span><span className="text-bone/70">R</span></span>
                  <span className="flex justify-between"><span>Medkit</span><span className="text-bone/70">E</span></span>
                  <span className="flex justify-between"><span>Swap</span><span className="text-bone/70">Q / 1-4</span></span>
                </div>
              </div>
            ) : (
              <div className="animate-fade-in">
                <HighScoreTable scores={scores} max={6} dense />
                <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2 text-[8px] uppercase tracking-[0.16em] text-sage/35">
                  <span>Stored on this device</span>
                  <span>{scores.length}/8 slots used</span>
                </div>
              </div>
            )}
          </div>
        </main>

        <footer className="menu-footer relative border-t border-white/8 bg-ink/70 px-4 py-2 backdrop-blur-sm sm:px-8">
          <div className="flex items-center justify-between gap-4 overflow-hidden">
            <div className="flex shrink-0 items-center gap-2 text-[8px] font-bold uppercase tracking-[0.2em] text-flame/80">
              <span className="h-1 w-1 animate-pulse rounded-full bg-flame" /> Field tip
            </div>
            <div className="relative flex-1 overflow-hidden">
              <div className="animate-ticker flex w-max gap-10 whitespace-nowrap text-[9px] uppercase tracking-[0.14em] text-sage/45">
                {[0, 1].map((i) => (
                  <span key={i} className="flex gap-10">
                    <span>Dash through bullets — you are briefly untouchable</span>
                    <span className="text-sage/25">//</span>
                    <span>Chain eliminations within 4s to raise your multiplier</span>
                    <span className="text-sage/25">//</span>
                    <span>Ammo is finite. Reload behind cover</span>
                    <span className="text-sage/25">//</span>
                    <span>The ring shrinks six times. Position early</span>
                    <span className="text-sage/25">//</span>
                  </span>
                ))}
              </div>
            </div>
            <div className="hidden shrink-0 text-[8px] uppercase tracking-[0.16em] text-sage/25 sm:block">
              v1.0 · Canvas engine
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ pause */

export function PauseScreen({
  hud,
  onResume,
  onMenu,
  muted,
  onToggleMute,
}: {
  hud: HudState | null;
  onResume: () => void;
  onMenu: () => void;
  muted: boolean;
  onToggleMute: () => void;
}) {
  return (
    <div className="pause-overlay thin-scroll absolute inset-0 z-40 flex items-start justify-center overflow-y-auto bg-ink/72 p-4 backdrop-blur-[3px] sm:items-center">
      <div className="animate-pop panel clip-corner relative w-full max-w-md p-5">
        <div className="absolute -top-px left-6 right-6 h-px bg-gradient-to-r from-transparent via-flame/60 to-transparent" />
        <div className="text-[9px] font-semibold uppercase tracking-[0.3em] text-flame/80">Match paused</div>
        <h2 className="mt-1 font-display text-[46px] leading-none text-bone">HOLD POSITION</h2>
        <p className="mt-1 text-[11px] text-sage/60">
          Take a breath, operator. The zone clock is frozen.
        </p>

        {hud && (
          <div className="mt-4 grid grid-cols-3 gap-1.5">
            <StatCell label="Score" value={formatScore(hud.score)} accent="#c9f26b" />
            <StatCell label="Kills" value={`${hud.kills}`} accent="#ffb15c" sub={`${hud.alive} alive`} />
            <StatCell label="Time" value={formatTime(hud.time)} />
          </div>
        )}

        <div className="mt-4 space-y-2">
          <button type="button" onClick={onResume} className="btn-primary clip-btn w-full py-3.5 font-display text-[24px] tracking-[0.06em]">
            RESUME MATCH
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={onToggleMute} className="btn-ghost clip-btn-sm px-3 py-2.5 text-[9px] font-bold uppercase tracking-[0.16em]">
              {muted ? "Enable audio" : "Mute audio"}
            </button>
            <button type="button" onClick={onMenu} className="clip-btn-sm border border-danger/25 bg-danger/10 px-3 py-2.5 text-[9px] font-bold uppercase tracking-[0.16em] text-danger/90 transition hover:bg-danger/20">
              Abandon match
            </button>
          </div>
        </div>

        <div className="pause-controls mt-4 border-t border-white/10 pt-3">
          <div className="text-[8px] font-semibold uppercase tracking-[0.24em] text-sage/35">Controls</div>
          <div className="mt-1.5 grid grid-cols-2 gap-x-4 gap-y-1 text-[9px] uppercase tracking-[0.1em] text-sage/50">
            <span className="flex justify-between"><span>Move</span><span className="text-bone/70">WASD</span></span>
            <span className="flex justify-between"><span>Fire</span><span className="text-bone/70">Mouse 1</span></span>
            <span className="flex justify-between"><span>Dash</span><span className="text-bone/70">Shift</span></span>
            <span className="flex justify-between"><span>Reload</span><span className="text-bone/70">R</span></span>
            <span className="flex justify-between"><span>Medkit</span><span className="text-bone/70">E</span></span>
            <span className="flex justify-between"><span>Resume</span><span className="text-bone/70">Esc</span></span>
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------- game over */

export function GameOverScreen({
  result,
  scores,
  saved,
  highlightId,
  isRecord,
  initialTag,
  onSave,
  onRestart,
  onMenu,
  muted,
  onToggleMute,
}: {
  result: GameResult;
  scores: HighScore[];
  saved: boolean;
  highlightId: string | null;
  isRecord: boolean;
  initialTag: string;
  onSave: (tag: string) => void;
  onRestart: () => void;
  onMenu: () => void;
  muted: boolean;
  onToggleMute: () => void;
}) {
  const [tag, setTag] = useState(initialTag || "");
  const place = Math.max(1, result.total + 1 - result.kills);
  const accuracy = Math.round(result.accuracy * 100);

  return (
    <div className="thin-scroll absolute inset-0 z-40 overflow-y-auto bg-ink/78 p-3 backdrop-blur-[3px] sm:p-5">
      <div className="mx-auto flex min-h-full max-w-[860px] items-center justify-center">
        <div className="animate-pop panel clip-corner relative w-full">
          <div
            className={cn(
              "absolute left-0 right-0 top-0 h-[3px]",
              result.won
                ? "bg-gradient-to-r from-transparent via-flame to-transparent"
                : "bg-gradient-to-r from-transparent via-danger/80 to-transparent"
            )}
          />
          <div className="pointer-events-none absolute right-4 top-4 opacity-20">
            <Crest kind={result.won ? "victory" : "defeat"} />
          </div>

          <div className="p-4 sm:p-6">
            <div className="text-[9px] font-bold uppercase tracking-[0.3em] text-flame/80">
              {result.won ? "Match complete · Last one standing" : "Match ended · Operator down"}
            </div>
            <div className="flex items-end gap-3">
              <h2
                className={cn(
                  "font-display text-[clamp(2.6rem,9vw,4.4rem)] leading-[0.85]",
                  result.won ? "text-bone text-glow" : "text-bone"
                )}
              >
                {result.won ? "VICTORY ROYALE" : "ELIMINATED"}
              </h2>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] uppercase tracking-[0.16em] text-sage/55">
              <span>
                Placed <span className={result.won ? "font-bold text-acid" : "font-bold text-danger"}>#{place}</span> / {result.total + 1}
              </span>
              <span className="text-sage/20">·</span>
              <span>{result.won ? "Chicken dinner secured" : "Rest up and redeploy"}</span>
              {isRecord && (
                <span className="border border-acid/40 bg-acid/10 px-1.5 py-0.5 text-[8px] font-bold tracking-widest text-acid">
                  New personal best
                </span>
              )}
            </div>

            <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-[1.12fr_0.88fr]">
              <div>
                <div className="border border-white/10 bg-black/25 p-3">
                  <div className="text-[8px] font-semibold uppercase tracking-[0.24em] text-sage/40">Final score</div>
                  <div className="font-num text-[46px] font-bold leading-none text-acid sm:text-[54px]">
                    {formatScore(result.score)}
                  </div>
                </div>
                <div className="mt-1.5 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                  <StatCell label="Kills" value={`${result.kills}`} accent="#ffb15c" sub={`of ${result.total}`} />
                  <StatCell label="Time" value={formatTime(result.time)} />
                  <StatCell label="Combo" value={`${result.bestCombo}`} accent="#c9f26b" sub="best" />
                  <StatCell label="Accuracy" value={`${accuracy}%`} accent="#7cd7ff" />
                </div>

                {!saved && isRecord && result.score > 0 && (
                  <form
                    className="mt-2.5 border border-flame/20 bg-flame/5 p-2.5"
                    onSubmit={(e) => {
                      e.preventDefault();
                      onSave(tag);
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor="callsign" className="text-[8px] font-bold uppercase tracking-[0.18em] text-flame-2">
                        Log your call sign
                      </label>
                      <span className="text-[8px] uppercase tracking-widest text-sage/35">3 chars</span>
                    </div>
                    <div className="mt-1.5 flex gap-1.5">
                      <input
                        id="callsign"
                        className="callsign clip-corner-sm w-full px-2.5 py-2 font-num text-[14px] font-bold outline-none"
                        value={tag}
                        onChange={(e) => setTag(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 3))}
                        placeholder="ACE"
                        maxLength={3}
                        autoComplete="off"
                        spellCheck={false}
                      />
                      <button type="submit" className="btn-primary clip-corner-sm shrink-0 px-3.5 py-2 text-[10px] font-bold uppercase tracking-[0.14em]">
                        Save
                      </button>
                    </div>
                  </form>
                )}
                {!saved && !isRecord && (
                  <div className="mt-2.5 border border-white/10 bg-black/25 px-2.5 py-2 text-[9px] uppercase tracking-[0.16em] text-sage/50">
                    Final score did not reach the top 8
                  </div>
                )}
                {saved && (
                  <div className="mt-2.5 flex items-center gap-2 border border-acid/25 bg-acid/5 px-2.5 py-2 text-[9px] uppercase tracking-[0.16em] text-acid">
                    <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="currentColor" aria-hidden>
                      <path d="M7.6 14.4L3.2 10l1.4-1.4 3 3L15.4 3.8 16.8 5.2z" />
                    </svg>
                    Score saved to local board
                  </div>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-[20px] leading-none text-bone">Local records</h3>
                  <span className="font-num text-[9px] tracking-widest text-sage/35">{scores.length}/8</span>
                </div>
                <div className="mt-1.5 border border-white/8 bg-black/25 px-2.5 py-2">
                  <HighScoreTable scores={scores} highlightId={highlightId} max={5} dense />
                </div>
                <div className="mt-2 border border-acid/15 bg-acid/5 px-2.5 py-2">
                  <div className="flex items-center gap-1.5 text-[8px] font-bold uppercase tracking-[0.18em] text-acid/80">
                    <span className="h-1 w-1 rounded-full bg-acid" /> Next drop
                  </div>
                  <p className="mt-1 text-[9.5px] leading-relaxed text-sage/55">
                    {result.won
                      ? "Flawless. Chain multipliers and finish faster to push the board higher."
                      : "Keep moving, reload behind cover, and save your dash for the rushers."}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={onRestart}
                className="btn-primary clip-btn flex flex-1 items-center justify-center gap-2.5 py-3.5"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
                  <path d="M20 12a8 8 0 11-2.4-5.7M20 4v5h-5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span className="font-display text-[25px] leading-none tracking-[0.06em]">REDEPLOY</span>
                <span className="ml-1 border border-black/20 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-widest text-ink/60">R</span>
              </button>
              <button
                type="button"
                onClick={onMenu}
                className="btn-ghost clip-btn flex items-center justify-center px-5 py-3.5 text-[10px] font-bold uppercase tracking-[0.16em]"
              >
                Main menu
              </button>
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={muted ? "Unmute" : "Mute"}
                className="btn-ghost clip-btn flex items-center justify-center px-3.5 py-3.5"
              >
                <span className={cn("mr-1.5 h-1.5 w-1.5 rounded-full", muted ? "bg-danger" : "bg-acid")} />
                <span className="text-[9px] font-bold uppercase tracking-[0.14em]">
                  {muted ? "Audio off" : "Audio on"}
                </span>
              </button>
            </div>
            <p className="mt-2 text-center text-[8px] uppercase tracking-[0.2em] text-sage/30 sm:text-left">
              Press R to redeploy · High scores are stored on this device
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
