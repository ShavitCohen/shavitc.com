"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  STEP,
  createGame,
  displayDistance,
  jump,
  pause,
  resetGame,
  resume,
  setViewWidth,
  step,
  type Engine,
} from "@/game/engine";
import { FactsStore, setSoundEnabled, soundEnabled } from "@/game/facts-store";
import { readWinner, saveWinner } from "@/game/winner-store";
import { MOTION_EVENT, motionAllowed } from "@/lib/motion-pref";
import { readFont, readPalette, render, type Palette } from "@/game/render";
import { Sound } from "@/game/sound";
import { setScrollLocked } from "@/lib/scroll-lock";
import type { GameFact, GameLevel } from "@/game/types";
import { gameFacts } from "@/game/facts-data";
import { FactMedia } from "@/components/game/FactMedia";

type View = "title" | "play" | "paused" | "end";

const TOAST_MS = 2500;

export function GameOverlay({
  levels,
  onClose,
}: {
  levels: GameLevel[];
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<Engine | null>(null);
  const paletteRef = useRef<Palette | null>(null);
  const storeRef = useRef<FactsStore | null>(null);
  const motionRef = useRef(true);
  const soundRef = useRef<Sound | null>(null);
  
  const [view, setView] = useState<View>("title");
  const [hud, setHud] = useState<{ facts: number; time: number; level: number; distance: number; dbg?: string }>({ facts: 0, time: 0, level: 0, distance: 0 });
  const [toast, setToast] = useState<GameFact | null>(null);
  const [collected, setCollected] = useState<string[]>([]);
  const [best, setBest] = useState(0);
  const [sound, setSound] = useState(false);
  const [detail, setDetail] = useState<GameFact | null>(null);
  const [shareNote, setShareNote] = useState("");
  const [celebrate, setCelebrate] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [live, setLive] = useState("");
  const [rotateDismissed, setRotateDismissed] = useState(false);

  const facts = gameFacts;
  const total = facts.length;
  const factIds = useMemo(() => facts.map((f) => f.id), [facts]);

  const store = useMemo(() => new FactsStore(factIds), [factIds]);
  const levelCount = levels.length;
  useEffect(() => {
    gameRef.current = createGame({ factIds, levelCount });
  }, [factIds, levelCount]);
  useEffect(() => {
    storeRef.current = store;
  }, [store]);

  // Modal dialog: open on mount, trap focus, lock page scroll.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    setScrollLocked(true); // pause Lenis smooth scrolling while the overlay is open
    const audio = new Sound();
    soundRef.current = audio;
    setCollected(store.collectedIds());
    setBest(store.getBest());
    setSound(soundEnabled());
    motionRef.current = motionAllowed();
    const onMotion = () => {
      motionRef.current = motionAllowed();
    };
    window.addEventListener(MOTION_EVENT, onMotion);
    return () => {
      document.documentElement.style.overflow = prev;
      setScrollLocked(false);
      audio.close();
      soundRef.current = null;
      window.removeEventListener(MOTION_EVENT, onMotion);
    };
  }, [store]);

  const endRun = useCallback(() => {
    const game = gameRef.current;
    if (!game) return;
    store.recordDistance(displayDistance(game));
    setBest(store.getBest());
    setCollected(store.collectedIds());
    setCompleted(game.phase === "complete");
    const allCollected = store.count() === total;
    const firstWin = allCollected && !readWinner();
    if (firstWin) {
      saveWinner({ v: 1, time: game.time, completedAt: new Date().toISOString() });
      setCelebrate(true);
      setLive("You collected all 12 facts. Welcome back, Player 1.");
    } else {
      setLive(`Game over. You collected ${store.count()} of ${total} facts about Shavit.`);
    }
    setView("end");
  }, [store, total]);


  // First time all 12 facts are collected, close the overlay so the homepage
  // can switch into Player 1 mode for this visitor.
  useEffect(() => {
    if (!celebrate || view !== "end") return;
    const t = window.setTimeout(() => onClose(), 1800);
    return () => window.clearTimeout(t);
  }, [celebrate, view, onClose]);

  // Game loop (fixed timestep).
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    if (!paletteRef.current) paletteRef.current = readPalette();
    const pal = paletteRef.current;

    let raf = 0;
    let last = performance.now();
    let acc = 0;
    let hudTick = 0;
    let viewH = 180;
    let viewW = 320;

    // Pixel scale: aim for ~340 logical px across the stage (a bit wider on short screens),
    // and keep the full jump arc (~150 logical px with ground) inside the height. The backing store is
    // in device pixels; drawing happens in logical units.
    let scale = 1;
    let dpr = 1;
    const font = readFont(canvas);
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 3);
      const css = Math.max(1.5, Math.min(5, rect.width / 340, rect.height / 150));
      scale = css * dpr;
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      viewH = canvas.height / scale;
      viewW = canvas.width / scale;
    };
    resize();
    window.addEventListener("resize", resize);

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const game = gameRef.current;
      if (!game) return;
      setViewWidth(game, viewW); // objects enter at the visible right edge, in any orientation
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (game.phase === "running") {
        acc += dt;
        while (acc >= STEP) {
          const ev = step(game);
          acc -= STEP;
          if (ev.levelChanged) soundRef.current?.play("flag");
          if (ev.collected.length) {
            soundRef.current?.play("coin");
            for (const id of ev.collected) store.collect(id);
            setCollected(store.collectedIds());
            const fact = facts.find((f) => f.id === ev.collected[ev.collected.length - 1]);
            if (fact) {
              setToast(fact);
              setLive(`Fact ${facts.indexOf(fact) + 1} of ${total} unlocked: ${fact.toast ?? fact.text}`);
            }
          }
          if (ev.hit || ev.completed) {
            soundRef.current?.play(ev.completed ? "win" : "hit");
            endRun();
            break;
          }
        }
      } else {
        acc = 0;
      }
      render(ctx, game, pal, { motion: motionRef.current, scale, viewH, viewW, dpr, font, levels });
      if (++hudTick % 6 === 0) {
        setHud({ facts: store.count(), time: game.time, level: game.levelIndex, distance: displayDistance(game) });
      }
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [facts, store, total, endRun, levels]);

  // Toast lifetime
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), TOAST_MS);
    return () => window.clearTimeout(t);
  }, [toast]);

  const doJump = useCallback(() => {
    if (view === "title") {
      const g = gameRef.current;
      if (!g) return;
      resetGame(g, Date.now() % 100000);
      setToast(null);
      soundRef.current?.setEnabled(sound); // a user gesture: allowed to start audio
      jump(g);
      soundRef.current?.play("jump");
      setView("play");
      return;
    }
    const game = gameRef.current;
    if (view === "play" && game) {
      const wasOnGround = game.onGround;
      jump(game);
      if (wasOnGround) soundRef.current?.play("jump");
    }
  }, [view, sound]);

  const togglePause = useCallback(() => {
    const game = gameRef.current;
    if (!game) return;
    setToast(null);
    if (view === "play") {
      pause(game);
      setView("paused");
    } else if (view === "paused") {
      resume(game);
      setView("play");
    }
  }, [view]);

  // Keyboard
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === " " || e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
        if (view === "play" || view === "title") {
          e.preventDefault();
          doJump();
        }
      } else if (e.key === "p" || e.key === "P") {
        togglePause();
      } else if (e.key === "Escape") {
        e.preventDefault();
        if (detail) setDetail(null);
        else if (view === "play") togglePause();
        else onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [view, doJump, togglePause, onClose, detail]);

  // Auto-pause when the tab is hidden
  useEffect(() => {
    const onHide = () => {
      if (document.hidden && view === "play") togglePause();
    };
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [view, togglePause]);

  // A phone turned upright while running: pause behind the rotate hint.
  useEffect(() => {
    const mq = window.matchMedia("(orientation: portrait) and (max-width: 700px)");
    const onChange = () => {
      if (mq.matches && view === "play" && !rotateDismissed) togglePause();
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [view, rotateDismissed, togglePause]);

  const playAgain = () => {
    const g = gameRef.current;
    if (!g) return;
    resetGame(g, Date.now() % 100000);
    setToast(null);
    soundRef.current?.setEnabled(sound);
    setView("play");
  };

  const share = async () => {
    const text = `I collected ${store.count()} of ${total} facts about Shavit Cohen. Can you beat me?`;
    const url = `${window.location.origin}/#play`;
    try {
      if (navigator.share) {
        await navigator.share({ text, url });
        return;
      }
      await navigator.clipboard.writeText(`${text} ${url}`);
      setShareNote("Copied");
    } catch {
      setShareNote("");
    }
  };

  const level = levels[hud.level];
  const mm = String(Math.floor(hud.time / 60)).padStart(2, "0");
  const ss = String(Math.floor(hud.time % 60)).padStart(2, "0");
  const pad = (n: number) => String(n).padStart(2, "0");
  const collectedCount = collected.length;

  return (
    <dialog
      ref={dialogRef}
      className={`game${view === "end" ? " game--light" : ""}${view === "play" ? " game--live" : ""}`}
      aria-labelledby="game-title"
      onCancel={(e) => {
        e.preventDefault();
        if (view === "play") togglePause();
        else onClose();
      }}
    >
      <h2 id="game-title" className="sr-only">
        Player 1 Run
      </h2>
      <header className="game__hud pixel">
        <p className="game__hud-left">
          Player 1 · Run · {mm}:{ss}
        </p>
        <div className="game__hud-right">
          <p className="game__facts">
            Facts {pad(collectedCount)}/{pad(total)}
            <span className="game__pips" aria-hidden="true">
              {facts.map((f) => (
                <i key={f.id} className={collected.includes(f.id) ? "on" : ""} />
              ))}
            </span>
          </p>
          {view === "play" || view === "paused" ? (
            <button type="button" className="game__btn pixel" onClick={togglePause}>
              {view === "paused" ? "▶ Resume" : "❚❚ Pause"}
            </button>
          ) : null}
          <button
            type="button"
            className="game__btn pixel"
            aria-pressed={sound}
            onClick={() => {
              const on = !sound;
              setSoundEnabled(on);
              setSound(on);
              soundRef.current?.setEnabled(on); // click is the gesture that unlocks audio
              if (on) soundRef.current?.play("coin");
            }}
          >
            Sound {sound ? "on" : "off"}
          </button>
          <button type="button" className="game__btn game__close pixel" onClick={onClose} aria-label="Close game">
            ✕
          </button>
        </div>
      </header>

      <div
        className="game__stage"
        onPointerDown={(e) => {
          if (view !== "play" && view !== "title") return;
          if ((e.target as HTMLElement).closest("button, a")) return;
          doJump();
        }}
      >
        {view === "end" ? (
          <button type="button" className="game__btn game__btn--ink game__x pixel" onClick={onClose} aria-label="Close game">
            ✕
          </button>
        ) : null}
        <canvas ref={canvasRef} className="game__canvas" aria-hidden="true" />

        {view === "play" || view === "paused" ? (
          <div className="game__banner">
            <p className="pixel game__banner-tag">{level?.tag}</p>
            <p className="game__banner-org">{level?.org}</p>
          </div>
        ) : null}

        {toast && view === "play" ? (
          <div className="game__toast" role="status">
            <FactMedia fact={toast} size="thumb" />
            <div>
              <p className="pixel game__toast-kicker">
                Fact {pad(facts.indexOf(toast) + 1)}/{pad(total)} unlocked
              </p>
              <p className="game__toast-text">{toast.toast ?? toast.text}</p>
            </div>
          </div>
        ) : null}

        {!rotateDismissed && (view === "title" || view === "play" || view === "paused") ? (
          <div className="game__rotate" data-testid="rotate-hint">
            <p className="game__rotate-icon" aria-hidden="true">
              ↻
            </p>
            <p className="game__panel-title">Rotate your phone</p>
            <p className="pixel">Player 1 runs best sideways</p>
            <button type="button" className="game__btn game__btn--primary pixel" onClick={() => setRotateDismissed(true)}>
              Play anyway
            </button>
          </div>
        ) : null}

        {view === "title" ? (
          <div className="game__panel">
            <p className="pixel game__kicker">Player 1 Run</p>
            <p className="game__panel-title">Press Space or tap to start</p>
            <p className="pixel">
              {levels[0]?.org} → {levels[levels.length - 1]?.org} · One life
            </p>
            <p className="pixel">
              Facts {pad(collectedCount)}/{pad(total)} · Best {pad(best)}
            </p>
            <div className="game__panel-actions">
              <button type="button" className="game__btn game__btn--primary pixel" onClick={doJump}>
                ▶ Start
              </button>
            </div>
          </div>
        ) : null}

        {view === "paused" ? (
          <div className="game__panel">
            <p className="game__panel-title">Paused</p>
            <div className="game__panel-actions">
              <button type="button" className="game__btn game__btn--primary pixel" onClick={togglePause}>
                ▶ Resume
              </button>
              <button type="button" className="game__btn pixel" onClick={onClose}>
                Exit
              </button>
            </div>
          </div>
        ) : null}

        {view === "end" ? (
          <div
            className="game__end"
            data-testid="game-end"
            data-lenis-prevent
            tabIndex={0}
            role="region"
            aria-label="Run results"
          >
            <div className="game__end-left">
              <p className="pixel game__kick">
                <span>
                  {completed ? "Run complete" : "Game over"} · Run {mm}:{ss}
                </span>
                {level ? (
                  <span className="game__nowrap">
                    Level {pad(level.level)} · {level.org}
                  </span>
                ) : null}
              </p>
              <p className="game__score">
                {pad(collectedCount)}
                <small>/{pad(total)}</small>
              </p>
              <p className="game__score-label">facts about Shavit collected</p>
              <p className="pixel game__meta">
                Distance {pad(hud.distance)} · Best {pad(best)}
              </p>
              {celebrate ? <p className="pixel game__meta">Entering Player 1 mode…</p> : null}
            </div>
            <div className="game__end-actions">
              <button type="button" className="game__btn game__btn--ink pixel" onClick={playAgain}>
                ▶ Play again
              </button>
              <button type="button" className="game__btn pixel" onClick={share}>
                ↗ Share
              </button>
              <a className="game__hire" href="mailto:hello@shavitc.com">
                Hire Player 1 →
              </a>
              {shareNote ? <span className="pixel">{shareNote}</span> : null}
            </div>
            <FactList facts={facts} collected={collected} onOpen={setDetail} />
          </div>
        ) : null}


        {detail ? (
          <div className="game__detail" role="dialog" aria-label={detail.text}>
            <FactMedia fact={detail} size="large" />
            <p className="game__detail-text">{detail.text}</p>
            <button type="button" className="game__btn pixel" onClick={() => setDetail(null)}>
              Close
            </button>
          </div>
        ) : null}
      </div>

      <footer className="game__foot pixel">
        <span className="game__keys-desktop">Space jump · P pause · Esc pause / exit</span>
        <span className="game__keys-touch">Tap anywhere to jump</span>
        <span>
          Distance {pad(hud.distance)} · Hi {pad(best)}
        </span>
      </footer>
      <p className="sr-only" aria-live="polite">
        {live}
      </p>
    </dialog>
  );
}

function FactList({
  facts,
  collected,
  onOpen,
}: {
  facts: GameFact[];
  collected: string[];
  onOpen: (fact: GameFact) => void;
}) {
  const pad = (n: number) => String(n).padStart(2, "0");
  const allCollected = collected.length === facts.length;
  return (
    <div className="game__list">
      <h3 className="pixel">
        {allCollected ? "All facts about Shavit" : `Your facts · ${pad(collected.length)} of ${pad(facts.length)}`}
      </h3>
      <ol>
        {facts.map((f, i) => {
          const got = collected.includes(f.id);
          if (!got) {
            // Locked slot: no fact text in the DOM, aria, or labels.
            return (
              <li key={f.id} className="is-locked" aria-label="Locked">
                <span className="pixel game__list-n">{pad(i + 1)}</span>
                <span className="game__list-coin" aria-hidden="true" />
                <span className="game__list-text" aria-hidden="true" />
                <span className="pixel game__locked">Locked</span>
              </li>
            );
          }
          return (
            <li key={f.id}>
              <span className="pixel game__list-n">{pad(i + 1)}</span>
              <span className="game__list-coin" aria-hidden="true" />
              <span className="game__list-text">{f.text}</span>
              <button type="button" className="game__list-media pixel" onClick={() => onOpen(f)} aria-label="Open photo or video">
                {f.media?.type === "video" ? "Video" : "Photo"}
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
