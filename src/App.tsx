import { useCallback, useEffect, useState } from "react";
import { GameCanvas } from "./components/GameCanvas";
import { Hud } from "./components/Hud";
import { GameOverScreen, PauseScreen, StartScreen } from "./components/Screens";
import { initAudio, sfx } from "./game/audio";
import { getHighScores, getSavedTag, isTopScore, saveHighScore } from "./game/highscores";
import type { GameResult, HighScore, HudState, Screen } from "./game/types";

export default function App() {
  const [screen, setScreen] = useState<Screen>("menu");
  const [hud, setHud] = useState<HudState | null>(null);
  const [result, setResult] = useState<GameResult | null>(null);
  const [runId, setRunId] = useState(0);
  const [scores, setScores] = useState<HighScore[]>(() => getHighScores());
  const [muted, setMuted] = useState<boolean>(() => sfx.isMuted);
  const [saved, setSaved] = useState(false);
  const [recordFlag, setRecordFlag] = useState(false);
  const [highlightId, setHighlightId] = useState<string | null>(null);

  const startMatch = useCallback(() => {
    initAudio();
    sfx.play("click");
    setHud(null);
    setResult(null);
    setSaved(false);
    setRecordFlag(false);
    setHighlightId(null);
    setRunId((n) => n + 1);
    setScreen("playing");
  }, []);

  const togglePause = useCallback(() => {
    setScreen((s) => {
      if (s === "playing") return "paused";
      if (s === "paused") return "playing";
      return s;
    });
  }, []);

  const goMenu = useCallback(() => {
    sfx.play("click");
    setScreen("menu");
    setHud(null);
    setResult(null);
    setScores(getHighScores());
  }, []);

  const toggleMute = useCallback(() => {
    const next = !muted;
    if (!next) initAudio();
    sfx.setMuted(next);
    setMuted(next);
    if (!next) sfx.play("click");
  }, [muted]);

  const handleGameOver = useCallback((r: GameResult) => {
    setResult(r);
    setRecordFlag(isTopScore(r.score));
    setSaved(false);
    setHighlightId(null);
    setScreen("over");
  }, []);

  const handleSave = useCallback(
    (tag: string) => {
      if (!result || saved) return;
      const before = new Set(scores.map((s) => s.id));
      const next = saveHighScore(result, tag);
      const newEntry = next.find((s) => !before.has(s.id));
      setScores(next);
      setHighlightId(newEntry?.id ?? null);
      setSaved(true);
      sfx.play("pickup");
    },
    [result, saved, scores]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const k = e.key.toLowerCase();
      if ((k === "enter" || k === " ") && e.target instanceof HTMLElement && e.target.closest("button")) return;
      if (screen === "menu" && (k === "enter" || k === " ")) {
        e.preventDefault();
        startMatch();
      } else if (screen === "over" && (k === "r" || k === "enter")) {
        e.preventDefault();
        startMatch();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [screen, startMatch]);

  const inMatch = screen !== "menu";

  return (
    <div className="relative h-full w-full overflow-hidden bg-ink">
      {inMatch && (
        <GameCanvas
          key={runId}
          paused={screen === "paused"}
          onHud={setHud}
          onGameOver={handleGameOver}
          onPause={togglePause}
        />
      )}

      {inMatch && hud && (screen === "playing" || screen === "paused") && (
        <Hud hud={hud} muted={muted} onPause={togglePause} onToggleMute={toggleMute} />
      )}

      {screen === "menu" && (
        <StartScreen
          onStart={startMatch}
          scores={scores}
          muted={muted}
          onToggleMute={toggleMute}
        />
      )}

      {screen === "paused" && (
        <PauseScreen
          hud={hud}
          onResume={togglePause}
          onMenu={goMenu}
          muted={muted}
          onToggleMute={toggleMute}
        />
      )}

      {screen === "over" && result && (
        <GameOverScreen
          result={result}
          scores={scores}
          saved={saved}
          highlightId={highlightId}
          isRecord={recordFlag}
          initialTag={getSavedTag()}
          onSave={handleSave}
          onRestart={startMatch}
          onMenu={goMenu}
          muted={muted}
          onToggleMute={toggleMute}
        />
      )}
    </div>
  );
}
