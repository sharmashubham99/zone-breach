import { formatScore, formatTime } from "../game/data";
import type { HudState } from "../game/types";
import { cn } from "../utils/cn";

interface Props {
  hud: HudState;
  muted: boolean;
  onPause: () => void;
  onToggleMute: () => void;
}

function IconButton({
  children,
  onClick,
  label,
}: {
  children: React.ReactNode;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="pointer-events-auto flex h-9 w-9 items-center justify-center border border-line/80 bg-ink/70 text-sage backdrop-blur-sm transition hover:border-acid/45 hover:text-bone active:scale-95"
    >
      {children}
    </button>
  );
}

function PauseIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden>
      <rect x="6" y="5" width="4" height="14" />
      <rect x="14" y="5" width="4" height="14" />
    </svg>
  );
}

function SoundIcon({ muted }: { muted: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" stroke="none" />
      {muted ? (
        <path d="M16 9l5 6M21 9l-5 6" strokeLinecap="round" />
      ) : (
        <>
          <path d="M16.5 8.5a5 5 0 010 7" strokeLinecap="round" />
          <path d="M19 6a8.5 8.5 0 010 12" strokeLinecap="round" opacity="0.6" />
        </>
      )}
    </svg>
  );
}

function CrossIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <circle cx="12" cy="12" r="5" />
      <path d="M12 2v4M12 18v4M2 12h4M18 12h4" strokeLinecap="round" />
    </svg>
  );
}

export function Hud({ hud, muted, onPause, onToggleMute }: Props) {
  const hpPct = Math.max(0, Math.min(100, hud.hp));
  const armorPct = Math.max(0, Math.min(100, hud.armor));
  const reloadPct =
    hud.reloading > 0 && hud.reloadDuration > 0
      ? 1 - hud.reloading / hud.reloadDuration
      : 1;
  const active = hud.weapons[hud.activeWeapon];

  return (
    <div className="pointer-events-none absolute inset-0 z-20 font-ui">
      {/* danger edge */}
      <div
        className={cn(
          "pointer-events-none absolute inset-0 transition-opacity duration-200",
          hud.lowHp ? "opacity-100" : "opacity-0"
        )}
        style={{ boxShadow: "inset 0 0 90px 8px rgba(200,20,20,0.45)" }}
      />

      {/* TOP LEFT — vitals */}
      <div className="absolute left-2 top-2 sm:left-4 sm:top-4">
        <div className="panel clip-corner-sm relative w-[116px] px-2 py-1.5 sm:w-[214px] sm:px-3.5 sm:py-3">
          <div className="flex items-center justify-between">
            <span className="text-[8px] font-semibold uppercase tracking-[0.24em] text-sage/60 sm:text-[9px]">
              Operator
            </span>
            <span className="flex items-center gap-1 text-[8px] font-semibold uppercase tracking-widest text-acid/80 sm:text-[9px]">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-acid" /> Live
            </span>
          </div>
          <div className="mt-1 flex items-end justify-between gap-2">
            <div className="flex items-baseline gap-1">
              <span
                className={cn(
                  "font-display text-[30px] leading-none sm:text-[38px]",
                  hud.lowHp ? "text-danger" : "text-bone"
                )}
              >
                {hud.hp}
              </span>
              <span className="text-[9px] font-semibold tracking-wider text-sage/50">HP</span>
            </div>
            <div className="mb-0.5 flex flex-col items-end gap-0.5">
              <div className="flex items-center gap-1 text-[9px] font-semibold tracking-wider text-[#7cd7ff]">
                <svg viewBox="0 0 24 24" className="h-3 w-3" fill="currentColor" aria-hidden>
                  <path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5l8-3z" />
                </svg>
                {hud.armor}
              </div>
              <div className="flex items-center gap-1 text-[9px] font-semibold tracking-wider text-sage/55">
                <span className="inline-block h-2.5 w-2 rounded-sm bg-[#7dffa8]/80" />
                {hud.medkits}
              </div>
            </div>
          </div>
          <div className="mt-1.5 h-1.5 bar-track">
            <div
              className="bar-fill h-full"
              style={{
                width: `${hpPct}%`,
                background:
                  hpPct > 55
                    ? "linear-gradient(90deg,#6f8f45,#c9f26b)"
                    : hpPct > 30
                      ? "linear-gradient(90deg,#b06a1d,#ffb15c)"
                      : "linear-gradient(90deg,#a01e1e,#ff4d4d)",
              }}
            />
          </div>
          <div className="mt-1 h-1 bar-track">
            <div
              className="bar-fill h-full bg-[#7cd7ff]"
              style={{ width: `${armorPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* TOP CENTER — alive + zone */}
      <div className="absolute left-1/2 top-2.5 -translate-x-1/2 sm:top-3">
        <div className="panel clip-corner-sm flex items-stretch px-1.5 py-1 sm:px-3.5 sm:py-2">
          <div className="flex items-center gap-2 pr-2 sm:gap-3 sm:pr-3">
            <div className="text-center">
              <div className="font-display text-[26px] leading-none text-bone sm:text-[34px]">
                {hud.alive}
              </div>
              <div className="text-[7px] font-semibold uppercase tracking-[0.22em] text-sage/55 sm:text-[8px]">
                Alive
              </div>
            </div>
            <div className="h-8 w-px bg-white/10" />
            <div className="text-center">
              <div className="font-display text-[26px] leading-none text-flame sm:text-[34px]">
                {hud.kills}
              </div>
              <div className="text-[7px] font-semibold uppercase tracking-[0.22em] text-sage/55 sm:text-[8px]">
                Kills
              </div>
            </div>
          </div>
          <div className="hud-desktop hud-desktop-zone hidden min-w-[104px] flex-col justify-center border-l border-white/10 pl-3 sm:flex">
            <div className="flex items-center justify-between gap-2">
              <span
                className={cn(
                  "text-[8px] font-bold uppercase tracking-[0.16em] sm:text-[9px]",
                  hud.zoneShrinking ? "animate-pulse text-danger" : "text-zone"
                )}
              >
                {hud.zoneShrinking ? "Closing" : "Zone"}
              </span>
              <span className="font-num text-[11px] font-bold text-bone/90 sm:text-[12px]">
                {hud.zoneShrinking ? "!" : formatTime(hud.zoneTimer)}
              </span>
            </div>
            <div className="mt-1 flex gap-0.5">
              {Array.from({ length: hud.phaseTotal }).map((_, i) => (
                <span
                  key={i}
                  className={cn(
                    "h-1 flex-1 skew-x-[-20deg]",
                    i <= hud.phase ? "bg-zone/80" : "bg-white/12"
                  )}
                />
              ))}
            </div>
            <div className="mt-0.5 text-[7px] uppercase tracking-widest text-sage/40 sm:text-[8px]">
              Phase {hud.phase + 1}/{hud.phaseTotal}
            </div>
          </div>
        </div>
        <div className="hud-mobile-zone panel clip-corner-sm mx-auto mt-1 flex w-[118px] items-center justify-between px-2 py-1 sm:hidden">
          <span className={cn("text-[7px] font-bold uppercase tracking-[0.14em]", hud.zoneShrinking ? "animate-pulse text-danger" : "text-zone")}>
            {hud.zoneShrinking ? "Closing" : "Zone"}
          </span>
          <div className="flex gap-0.5">
            {Array.from({ length: hud.phaseTotal }).map((_, i) => (
              <span key={i} className={cn("h-1 w-2 skew-x-[-20deg]", i <= hud.phase ? "bg-zone/80" : "bg-white/15")} />
            ))}
          </div>
          <span className="font-num text-[9px] font-bold text-bone/85">
            {hud.zoneShrinking ? "!" : formatTime(hud.zoneTimer)}
          </span>
        </div>
        {hud.outsideZone && (
          <div className="animate-danger mx-auto mt-1.5 w-fit border border-danger/60 bg-danger/15 px-2 py-0.5 text-center text-[7.5px] font-bold uppercase tracking-[0.1em] text-danger backdrop-blur-sm sm:text-[10px]">
            Outside zone · move in {hud.zoneDistance}m
          </div>
        )}
      </div>

      {/* TOP RIGHT — score + controls */}
      <div className="absolute right-2 top-2 flex flex-col items-end gap-1.5 sm:right-4 sm:top-4 sm:gap-2">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <div className="panel clip-corner-sm px-2 py-1 text-right sm:px-3.5 sm:py-2">
            <div className="text-[7px] font-semibold uppercase tracking-[0.24em] text-sage/55 sm:text-[8px]">
              Score
            </div>
            <div className="font-num text-[15px] font-bold leading-tight text-bone sm:text-[22px]">
              {formatScore(hud.score)}
            </div>
            {hud.multiplier > 1 && (
              <div className="mt-0.5 flex items-center justify-end gap-1">
                <span className="text-[9px] font-bold tracking-wider text-acid">x{hud.multiplier}</span>
                <div className="h-0.5 w-8 overflow-hidden bg-white/10">
                  <div
                    className="h-full bg-acid"
                    style={{ width: `${hud.comboTimer * 100}%` }}
                  />
                </div>
              </div>
            )}
          </div>
          <div className="flex flex-col gap-1.5">
            <IconButton onClick={onPause} label="Pause game">
              <PauseIcon />
            </IconButton>
            <IconButton onClick={onToggleMute} label={muted ? "Unmute" : "Mute"}>
              <SoundIcon muted={muted} />
            </IconButton>
          </div>
        </div>

        {/* kill feed */}
        <div className="hud-feed hidden w-[228px] flex-col items-end gap-1 sm:flex">
          {hud.feed.map((item) => (
            <div
              key={item.id}
              className={cn(
                "animate-fade-in flex items-center gap-1.5 border-r-2 bg-ink/55 py-0.5 pl-2 pr-1.5 text-[9px] font-semibold uppercase tracking-[0.1em] backdrop-blur-sm",
                item.tone === "kill" && "border-flame text-flame-2",
                item.tone === "zone" && "border-zone text-zone",
                item.tone === "warn" && "border-danger text-danger",
                item.tone === "loot" && "border-acid text-acid",
                item.tone === "info" && "border-sage/40 text-sage/80"
              )}
            >
              <span className="truncate">{item.text}</span>
            </div>
          ))}
        </div>
      </div>

      {/* BOTTOM LEFT — weapon (desktop) */}
      <div className="hud-desktop absolute bottom-4 left-4 hidden w-[268px] md:block">
        <div className="panel clip-corner relative px-3 py-2.5">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-[8px] font-semibold uppercase tracking-[0.24em] text-sage/55">
                Equipped · {hud.activeWeapon + 1}
              </div>
              <div className="mt-0.5 font-display text-[23px] leading-none text-bone">
                {active?.name}
              </div>
            </div>
            <div className="text-right">
              <div className="font-num text-[24px] font-bold leading-none" style={{ color: active?.color }}>
                {hud.reloading > 0 ? "--" : active?.mag}
              </div>
              <div className="font-num text-[10px] text-sage/50">/ {active?.reserve}</div>
            </div>
          </div>
          <div className="mt-2 h-1 bar-track">
            <div
              className="bar-fill h-full"
              style={{
                width: `${hud.reloading > 0 ? reloadPct * 100 : ((active?.mag ?? 0) / (active?.magSize || 1)) * 100}%`,
                backgroundColor: hud.reloading > 0 ? "#ffb15c" : active?.color,
              }}
            />
          </div>
          <div className="mt-2 grid grid-cols-4 gap-1">
            {hud.weapons.map((w, i) => (
              <div
                key={w.id}
                className={cn(
                  "border px-1 py-0.5 text-center transition",
                  i === hud.activeWeapon
                    ? "border-flame/60 bg-flame/10"
                    : "border-white/10 bg-black/20"
                )}
              >
                <div className={cn("text-[7px] font-bold tracking-wider", i === hud.activeWeapon ? "text-flame-2" : "text-sage/60")}>
                  {i + 1} {w.short}
                </div>
                <div className="font-num text-[9px] text-sage/40">{w.mag}</div>
              </div>
            ))}
          </div>
          <div className="mt-2 flex items-center justify-between border-t border-white/10 pt-1.5 text-[8px] uppercase tracking-widest text-sage/40">
            <span>R reload · Q swap</span>
            <span className={hud.ammoEmpty ? "text-danger" : ""}>{hud.ammoEmpty ? "no ammo" : "ready"}</span>
          </div>
        </div>
      </div>

      {/* MOBILE — compact weapon + combo */}
      <div className="hud-mobile absolute bottom-2 left-1/2 w-[112px] -translate-x-1/2 md:hidden">
        <div className="panel clip-corner-sm px-2 py-1.5">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[8px] font-bold uppercase tracking-wider" style={{ color: active?.color }}>
              {active?.short}
            </span>
            <span className="font-num text-[13px] font-bold leading-none text-bone">
              {hud.reloading > 0 ? "RELOAD" : `${active?.mag}`}
              <span className="text-[8px] text-sage/45">/{active?.reserve}</span>
            </span>
          </div>
          <div className="mt-1 h-0.5 bar-track">
            <div
              className="bar-fill h-full"
              style={{
                width: `${hud.reloading > 0 ? reloadPct * 100 : ((active?.mag ?? 0) / (active?.magSize || 1)) * 100}%`,
                backgroundColor: hud.reloading > 0 ? "#ffb15c" : active?.color,
              }}
            />
          </div>
          <div className="mt-1 flex items-center justify-between">
            <span className="text-[7px] uppercase tracking-widest text-sage/40">{hud.medkits} med · {hud.armor} arm</span>
            {hud.multiplier > 1 && (
              <span className="text-[8px] font-bold text-acid">x{hud.multiplier}</span>
            )}
          </div>
        </div>
      </div>

      {/* BOTTOM CENTER — abilities (desktop) */}
      <div className="hud-desktop absolute bottom-4 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 md:flex">
        <div className="flex items-center gap-3">
          <div className="panel clip-corner-sm flex items-center gap-2 px-3 py-1.5">
            <CrossIcon />
            <div>
              <div className="text-[8px] uppercase tracking-[0.18em] text-sage/50">Dash</div>
              <div className="mt-1 h-1 w-20 bar-track">
                <div
                  className={cn("bar-fill h-full", hud.dash >= 1 ? "bg-acid" : "bg-sage/50")}
                  style={{ width: `${hud.dash * 100}%` }}
                />
              </div>
            </div>
            <span className="font-num text-[11px] text-bone/80">{hud.dash >= 1 ? "READY" : "SHIFT"}</span>
          </div>
          <div className="panel clip-corner-sm flex items-center gap-2 px-3 py-1.5">
            <span className="text-[10px] text-[#7dffa8]">✚</span>
            <span className="text-[9px] uppercase tracking-widest text-sage/60">Medkit</span>
            <span className="font-num text-[14px] font-bold text-bone">{hud.medkits}</span>
            <span className="text-[8px] uppercase tracking-wider text-sage/40">E</span>
          </div>
        </div>
        <div className="text-[8px] uppercase tracking-[0.18em] text-sage/30">
          WASD move · mouse aim & fire · shift dash · r reload
        </div>
      </div>

      {/* timer small */}
      <div className="absolute right-2.5 top-[84px] hidden sm:block">
        <span className="font-num text-[10px] tracking-widest text-sage/30">{formatTime(hud.time)}</span>
      </div>
    </div>
  );
}
