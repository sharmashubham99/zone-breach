import { useRef, useState } from "react";
import type { RefObject } from "react";
import type { ZoneBreachEngine } from "../game/engine";

interface Props {
  engineRef: RefObject<ZoneBreachEngine | null>;
}

function useStick(onChange: (x: number, y: number, mag: number, active: boolean) => void) {
  const [active, setActive] = useState(false);
  const knobRef = useRef<HTMLDivElement | null>(null);
  const pointer = useRef<number | null>(null);
  const baseRef = useRef<HTMLDivElement | null>(null);

  const update = (clientX: number, clientY: number) => {
    const base = baseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const max = rect.width / 2 - 14;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const m = Math.hypot(dx, dy);
    if (m > max) {
      dx = (dx / m) * max;
      dy = (dy / m) * max;
    }
    if (knobRef.current) {
      knobRef.current.style.transform = `translate(${dx}px, ${dy}px)`;
    }
    onChange(dx / max, dy / max, Math.min(1, m / max), true);
  };

  const stop = () => {
    pointer.current = null;
    setActive(false);
    if (knobRef.current) knobRef.current.style.transform = "translate(0px, 0px)";
    onChange(0, 0, 0, false);
  };

  const handlers = {
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      e.stopPropagation();
      pointer.current = e.pointerId;
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      setActive(true);
      update(e.clientX, e.clientY);
    },
    onPointerMove: (e: React.PointerEvent) => {
      if (pointer.current !== e.pointerId) return;
      e.preventDefault();
      update(e.clientX, e.clientY);
    },
    onPointerUp: (e: React.PointerEvent) => {
      if (pointer.current !== e.pointerId) return;
      e.preventDefault();
      stop();
    },
    onPointerCancel: stop,
  };

  return { active, knobRef, baseRef, handlers };
}

function Stick({
  side,
  label,
  accent,
  onChange,
}: {
  side: "left" | "right";
  label: string;
  accent: string;
  onChange: (x: number, y: number, mag: number, active: boolean) => void;
}) {
  const { active, knobRef, baseRef, handlers } = useStick(onChange);
  return (
    <div
      className={`tc-stick-wrap pointer-events-auto absolute bottom-3 ${side === "left" ? "left-3" : "right-3"} touch-none`}
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div
        ref={baseRef}
        {...handlers}
        className="tc-stick relative flex h-[104px] w-[104px] items-center justify-center rounded-full border transition-colors duration-150 sm:h-28 sm:w-28"
        style={{
          borderColor: active ? `${accent}88` : "rgba(201,242,107,0.22)",
          background:
            "radial-gradient(circle at 50% 45%, rgba(31,45,38,0.72), rgba(8,13,11,0.58))",
          boxShadow: active ? `0 0 26px -6px ${accent}66, inset 0 0 24px rgba(0,0,0,0.5)` : "inset 0 0 24px rgba(0,0,0,0.45)",
        }}
      >
        <div className="pointer-events-none absolute inset-3 rounded-full border border-dashed border-white/10" />
        <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-white/10" />
        <div className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-white/10" />
        <div
          ref={knobRef}
          className="pointer-events-none flex h-11 w-11 items-center justify-center rounded-full border text-[9px] font-semibold tracking-widest transition-transform duration-75"
          style={{
            borderColor: `${accent}aa`,
            color: accent,
            background: "radial-gradient(circle at 40% 35%, #2b3a32, #121b16)",
            boxShadow: `0 0 18px -4px ${accent}88`,
            transitionProperty: active ? "none" : "transform",
          }}
        >
          <span className="opacity-80">{label}</span>
        </div>
      </div>
    </div>
  );
}

function ActionButton({
  label,
  sub,
  onClick,
  accent = "#c9f26b",
}: {
  label: string;
  sub?: string;
  onClick: () => void;
  accent?: string;
}) {
  return (
    <button
      type="button"
      onPointerDown={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onClick();
      }}
      className="pointer-events-auto flex h-[52px] w-[52px] flex-col items-center justify-center rounded-full border bg-ink/75 backdrop-blur-sm active:scale-95"
      style={{ borderColor: `${accent}55`, boxShadow: `0 0 18px -8px ${accent}` }}
    >
      <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: accent }}>
        {label}
      </span>
      {sub && <span className="mt-0.5 text-[8px] uppercase tracking-widest text-sage/50">{sub}</span>}
    </button>
  );
}

export function TouchControls({ engineRef }: Props) {
  return (
    <>
      <Stick
        side="left"
        label="MOVE"
        accent="#c9f26b"
        onChange={(x, y, _m, active) => engineRef.current?.setMoveVector(x, y, active)}
      />
      <Stick
        side="right"
        label="AIM"
        accent="#ff9a4d"
        onChange={(x, y, mag, active) => engineRef.current?.setTouchAim(x, y, mag, active)}
      />
      <div
        className="tc-actions pointer-events-none absolute right-3 top-[152px] z-10 flex flex-col gap-2"
        style={{ paddingTop: "env(safe-area-inset-top)" }}
      >
        <ActionButton label="DASH" accent="#c9f26b" onClick={() => engineRef.current?.triggerDash()} />
        <ActionButton label="RELOAD" accent="#ffd377" onClick={() => engineRef.current?.reload()} />
        <ActionButton label="MED" accent="#7dffa8" onClick={() => engineRef.current?.useMedkit()} />
      </div>
      <div className="pointer-events-none absolute bottom-1 left-1/2 z-10 -translate-x-1/2 text-center">
        <span className="whitespace-nowrap text-[7px] uppercase tracking-[0.16em] text-sage/35">hold anywhere to fire</span>
      </div>
    </>
  );
}
