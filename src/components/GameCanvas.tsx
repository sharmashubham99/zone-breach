import { useEffect, useRef, useState } from "react";
import { ZoneBreachEngine } from "../game/engine";
import { GameResult, HudState } from "../game/types";
import { TouchControls } from "./TouchControls";

interface Props {
  paused: boolean;
  onHud: (hud: HudState) => void;
  onGameOver: (result: GameResult) => void;
  onPause: () => void;
}

const isCoarse = () =>
  typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;

export function GameCanvas({ paused, onHud, onGameOver, onPause }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<ZoneBreachEngine | null>(null);
  const cbRef = useRef({ onHud, onGameOver, onPause });
  cbRef.current = { onHud, onGameOver, onPause };
  const [showTouch, setShowTouch] = useState(isCoarse);
  const tapId = useRef<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new ZoneBreachEngine(canvas, {
      onHud: (hud) => cbRef.current.onHud(hud),
      onGameOver: (result) => cbRef.current.onGameOver(result),
    });
    engineRef.current = engine;

    const onResize = () => engine.resize();
    window.addEventListener("resize", onResize);
    const ro = new ResizeObserver(onResize);
    ro.observe(canvas);
    const onBlur = () => {
      engine.keys.clear();
      engine.setFiring(false);
      engine.setMoveVector(0, 0, false);
    };
    window.addEventListener("blur", onBlur);

    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("blur", onBlur);
      ro.disconnect();
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.setPaused(paused);
    if (paused) {
      engineRef.current?.setFiring(false);
      engineRef.current?.setMoveVector(0, 0, false);
      engineRef.current?.setTouchAim(0, 0, 0, false);
    }
  }, [paused]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const engine = engineRef.current;
      if (!engine) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const key = e.key.toLowerCase();
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", " ", "tab"].includes(key)) {
        e.preventDefault();
      }
      if (key === "escape" || key === "p") {
        cbRef.current.onPause();
        return;
      }
      engine.keys.add(key);
      if (key === "r") engine.reload();
      if (key === "shift" || key === " ") engine.triggerDash();
      if (key === "e") engine.useMedkit();
      if (key === "q") engine.cycleWeapon();
      if (["1", "2", "3", "4"].includes(key)) engine.selectWeapon(Number(key) - 1);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      engineRef.current?.keys.delete(e.key.toLowerCase());
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    engineRef.current?.setAimScreen(e.clientX - rect.left, e.clientY - rect.top);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === "touch") {
      setShowTouch(true);
      tapId.current = e.pointerId;
      e.currentTarget.setPointerCapture(e.pointerId);
      const rect = e.currentTarget.getBoundingClientRect();
      engineRef.current?.aimTouchScreen(e.clientX - rect.left, e.clientY - rect.top, true);
    } else if (e.button === 0) {
      const rect = e.currentTarget.getBoundingClientRect();
      engineRef.current?.setAimScreen(e.clientX - rect.left, e.clientY - rect.top);
      engineRef.current?.setFiring(true);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    if (e.pointerType === "touch") {
      if (tapId.current !== e.pointerId) return;
      engineRef.current?.aimTouchScreen(x, y, true);
    } else {
      engineRef.current?.setAimScreen(x, y);
    }
  };

  const endPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === "touch") {
      if (tapId.current === e.pointerId) {
        tapId.current = null;
        engineRef.current?.aimTouchScreen(e.clientX, e.clientY, false);
      }
    } else if (e.button === 0) {
      engineRef.current?.setFiring(false);
    }
  };

  return (
    <div className="absolute inset-0 select-none">
      <canvas
        ref={canvasRef}
        className="game-canvas"
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endPointer}
        onPointerCancel={endPointer}
        onPointerLeave={(e) => {
          if (e.pointerType === "mouse") engineRef.current?.setFiring(false);
        }}
        onMouseMove={handleMouseMove}
        onMouseDown={(e) => {
          if (e.button === 0) engineRef.current?.setFiring(true);
        }}
        onMouseUp={() => engineRef.current?.setFiring(false)}
        onMouseLeave={() => engineRef.current?.setFiring(false)}
      />
      {showTouch && <TouchControls engineRef={engineRef} />}
    </div>
  );
}
