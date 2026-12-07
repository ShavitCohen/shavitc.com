"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  STEP,
  createGame,
  displayDistance,
  jump,
  releaseJump,
  pause,
  resetGame,
  grantInvuln,
  resume,
  resumeFromCheckpoint,
  setViewWidth,
  step,
  type Engine,
} from "@/game/engine";
import { FactsStore, setSoundEnabled, soundEnabled } from "@/game/facts-store";
import { formatRunTime, markJustWon, readWinner, saveWinner } from "@/game/winner-store";
import { winnerWhatsAppHref } from "@/game/winner-data";
import { endScreenWhatsAppHref } from "@/game/whatsapp-prefill";
import { preloadGameLogos } from "@/game/logo-cache";
import { GameLevelBanner } from "@/components/game/GameLevelBanner";
import { MOTION_EVENT, motionAllowed } from "@/lib/motion-pref";
import { readFont, readPalette, render, type Palette } from "@/game/render";
import { burst, createFx, markHit, resetFx, updateFx } from "@/game/fx";
import { Sound } from "@/game/sound";
import { setScrollLocked } from "@/lib/scroll-lock";
import type { GameFact, GameLevel } from "@/game/types";
import { gameFacts } from "@/game/facts-data";
import { FactMedia } from "@/components/game/FactMedia";
import { ShareIntents } from "@/components/game/ShareIntents";
import { SHARE_COPIED, endScreenSharePayload, shareOrCopy } from "@/lib/share";
import { END_INPUT_LOCK_MS, HIT_BEAT_MS, FACT_CARD_GRACE_MS, FACT_RESUME_INVULN_MS, inputLocked } from "@/game/input-lock";

type View = "title" | "play" | "paused" | "end";

export function GameOverlay({
  levels,
  onClose,
  whatsappHref,
  whatsappLabel,
  emailHref,
  emailLabel,
}: {
  levels: GameLevel[];
  onClose: () => void;
  whatsappHref: string;
  whatsappLabel: string;
  emailHref: string;
  emailLabel: string;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<Engine | null>(null);
  const paletteRef = useRef<Palette | null>(null);
  const storeRef = useRef<FactsStore | null>(null);
  const motionRef = useRef(true);
  const soundRef = useRef<Sound | null>(null);
  const factCardRef = useRef<GameFact | null>(null);
  const viewRef = useRef<View>("title");
  const resumeAtRef = useRef(0);
  const endInputUntilRef = useRef(0);
  const fxRef = useRef(createFx());
  const hitTimerRef = useRef(0);
  const checkpointCueAtRef = useRef(0);
  const checkpointCueFlagRef = useRef(0);

  const [view, setView] = useState<View>("title");
  const [hud, setHud] = useState<{ facts: number; time: number; level: number; distance: number; dbg?: string }>({ facts: 0, time: 0, level: 0, distance: 0 });
  const [factCard, setFactCard] = useState<GameFact | null>(null);
  const [endLocked, setEndLocked] = useState(false);
  const [hasCheckpoint, setHasCheckpoint] = useState(false);
  const [collected, setCollected] = useState<string[]>([]);
  const [best, setBest] = useState(0);
  const [sound, setSound] = useState(false);
  const [detail, setDetail] = useState<GameFact | null>(null);
  const [shareNote, setShareNote] = useState("");
  const [celebrate, setCelebrate] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [live, setLive] = useState("");
  const [rotateDismissed, setRotateDismissed] = useState(false);

  useEffect(() => {
    factCardRef.current = factCard;
    viewRef.current = view;
  }, [factCard, view]);

  const facts = gameFacts;
  const total = facts.length;
  const factIds = useMemo(() => facts.map((f) => f.id), [facts]);

  const store = useMemo(() => new FactsStore(factIds), [factIds]);
  const levelCount = levels.length;
  useEffect(() => {
    gameRef.current = createGame({ factIds, levelCount });
  }, [factIds, levelCount]);
  useEffect(() => {
    preloadGameLogos(levels);
  }, [levels]);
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

  const persistWin = useCallback((game: Engine) => {
    // Save as soon as all 12 are collected so a stray tap cannot lose the win.
    const prev = readWinner();
    saveWinner({
      v: 1,
      time: prev ? Math.min(prev.time, game.time) : game.time,
      completedAt: prev?.completedAt ?? new Date().toISOString(),
      name: prev?.name,
    });
    markJustWon();
  }, []);

  const endRun = useCallback(() => {
    const game = gameRef.current;
    if (!game) return;
    store.recordDistance(displayDistance(game));
    setBest(store.getBest());
    setCollected(store.collectedIds());
    setCompleted(game.phase === "complete");
    setFactCard(null);
    resumeAtRef.current = 0;
    endInputUntilRef.current = performance.now() + END_INPUT_LOCK_MS;
    setEndLocked(true);
    window.setTimeout(() => setEndLocked(false), END_INPUT_LOCK_MS);
    if (game.phase === "complete") {
      persistWin(game);
      setCelebrate(true);
      setLive("You collected all 12 facts. Welcome back, Player 1.");
    } else {
      setLive(`Game over. You collected ${store.count()} of ${total} facts about Shavit.`);
    }
    setView("end");
  }, [store, total, persistWin]);

  const backToSite = useCallback(() => {
    if (inputLocked(performance.now(), endInputUntilRef.current)) return;
    onClose();
    const go = () => {
      const el = document.getElementById("player-1") || document.getElementById("winner-root");
      if (!el) return false;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      document.getElementById("player-1-title")?.focus({ preventScroll: true });
      return true;
    };
    if (go()) return;
    let n = 0;
    const id = window.setInterval(() => {
      if (go() || ++n > 40) window.clearInterval(id);
    }, 50);
  }, [onClose]);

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

    const fx = fxRef.current;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const game = gameRef.current;
      if (!game) return;
      setViewWidth(game, viewW); // objects enter at the visible right edge, in any orientation
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      updateFx(fx, dt);
      if (game.phase === "running") {
        acc += dt;
        while (acc >= STEP) {
          const ev = step(game);
          acc -= STEP;
          if (ev.jumped) soundRef.current?.play("jump");
          for (const c of ev.collectedAt) burst(fx, c.x, c.y, Math.random);
          if (ev.levelChanged) {
            soundRef.current?.play("flag");
            checkpointCueAtRef.current = now;
            checkpointCueFlagRef.current = game.levelIndex;
            setHasCheckpoint(true);
          }
          const newly: string[] = [];
          for (const id of ev.collected) if (store.collect(id)) newly.push(id);
          if (newly.length) {
            soundRef.current?.play("coin");
            setCollected(store.collectedIds());
          }
          if (newly.length && !ev.hit) {
            const fact = facts.find((f) => f.id === newly[newly.length - 1]);
            if (fact) {
              // Phase may already be "complete" for the 12th fact; pause is a no-op then,
              // and the loop stops stepping, so the panel can be read before the win screen.
              if (game.phase === "running") pause(game);
              acc = 0;
              setFactCard(fact);
              setLive(`Fact ${facts.indexOf(fact) + 1} of ${total} unlocked: ${fact.text}`);
            }
            if (ev.completed) {
              soundRef.current?.play("win");
              persistWin(game);
              if (!fact) {
                endRun();
                break;
              }
            }
          } else if (ev.completed) {
            soundRef.current?.play("win");
            persistWin(game);
            endRun();
            break;
          }
          if (ev.hit) {
            // Let the shake and flash land for a beat before the end screen covers the stage.
            soundRef.current?.play("hit");
            markHit(fx, now);
            burst(fx, 52, game.playerY + 12, Math.random, 12);
            window.clearTimeout(hitTimerRef.current);
            hitTimerRef.current = window.setTimeout(endRun, motionRef.current ? HIT_BEAT_MS : 0);
            break;
          }
        }
      } else {
        acc = 0;
        if (
          game.phase === "paused" &&
          viewRef.current === "play" &&
          !factCardRef.current &&
          resumeAtRef.current &&
          now >= resumeAtRef.current
        ) {
          resume(game);
          resumeAtRef.current = 0;
        }
      }
      render(ctx, game, pal, {
        motion: motionRef.current,
        scale,
        viewH,
        viewW,
        dpr,
        font,
        levels,
        fx,
        now,
        checkpointCueAt: checkpointCueAtRef.current,
        checkpointCueFlag: checkpointCueFlagRef.current,
      });
      if (++hudTick % 6 === 0) {
        setHud({ facts: store.count(), time: game.time, level: game.levelIndex, distance: displayDistance(game) });
      }
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(hitTimerRef.current);
      window.removeEventListener("resize", resize);
    };
  }, [facts, store, total, endRun, persistWin, levels]);

  const dismissFactCard = useCallback(() => {
    if (!factCardRef.current) return;
    setFactCard(null);
    const game = gameRef.current;
    if (game?.phase === "complete") {
      // The 12th fact has been read: show the win screen. Do not resume the run.
      endRun();
      return;
    }
    // The dismiss input itself does not jump. The world resumes at once, jump
    // input stays locked briefly, and a short invulnerability window covers
    // any obstacle that would otherwise end the run before the player can react.
    resumeAtRef.current = performance.now() + FACT_CARD_GRACE_MS;
    if (game) {
      grantInvuln(game, FACT_RESUME_INVULN_MS / 1000);
      resume(game);
    }
  }, [endRun]);

  const doJump = useCallback(() => {
    if (factCardRef.current) {
      dismissFactCard();
      return;
    }
    if (inputLocked(performance.now(), resumeAtRef.current) || inputLocked(performance.now(), endInputUntilRef.current)) {
      return;
    }
    if (view === "title") {
      const g = gameRef.current;
      if (!g) return;
      store.resetRun();
      setCollected([]);
      setHasCheckpoint(false);
      checkpointCueAtRef.current = 0;
      resetGame(g, Date.now() % 100000);
      resetFx(fxRef.current);
      setFactCard(null);
      resumeAtRef.current = 0;
      soundRef.current?.setEnabled(sound); // a user gesture: allowed to start audio
      jump(g);
      soundRef.current?.play("jump");
      setView("play");
      return;
    }
    const game = gameRef.current;
    if (view === "play" && game) {
      if (jump(game)) soundRef.current?.play("jump");
    }
  }, [view, sound, dismissFactCard, store]);

  const togglePause = useCallback(() => {
    const game = gameRef.current;
    if (!game) return;
    if (factCardRef.current) return;
    if (view === "play") {
      pause(game);
      resumeAtRef.current = 0;
      setView("paused");
    } else if (view === "paused") {
      resume(game);
      setView("play");
    }
  }, [view]);

  const resumeRun = useCallback(() => {
    if (inputLocked(performance.now(), endInputUntilRef.current)) return;
    const g = gameRef.current;
    if (!g || g.phase === "complete") return;
    if (!resumeFromCheckpoint(g)) return;
    resetFx(fxRef.current);
    store.restoreRun(g.runFacts);
    setCollected(store.collectedIds());
    setFactCard(null);
    resumeAtRef.current = 0;
    soundRef.current?.setEnabled(sound);
    setView("play");
  }, [store, sound]);

  const startOver = useCallback(() => {
    if (inputLocked(performance.now(), endInputUntilRef.current)) return;
    const g = gameRef.current;
    if (!g) return;
    store.resetRun();
    setCollected([]);
    setHasCheckpoint(false);
    checkpointCueAtRef.current = 0;
    resetGame(g, Date.now() % 100000);
    resetFx(fxRef.current);
    setFactCard(null);
    resumeAtRef.current = 0;
    soundRef.current?.setEnabled(sound);
    setView("play");
  }, [store, sound]);

  // Pointer release (touch or mouse): letting go early shortens the jump.
  useEffect(() => {
    const up = () => {
      const g = gameRef.current;
      if (g) releaseJump(g);
    };
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, []);

  // Keyboard
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Tab" || e.metaKey || e.ctrlKey || e.altKey) return;
      if (factCardRef.current && view === "play") {
        e.preventDefault();
        dismissFactCard();
        return;
      }
      if (view === "end") {
        // Jump keys must not restart the run. Enter continues from the checkpoint after the lock.
        if (e.key === " " || e.key === "ArrowUp" || e.key === "w" || e.key === "W") e.preventDefault();
        else if (e.key === "Enter") {
          e.preventDefault();
          resumeRun();
        }
        return;
      }
      if (e.key === " " || e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
        if (view === "play" || view === "title") {
          e.preventDefault();
          if (!e.repeat) doJump(); // holding the key keeps the jump going; it does not re-trigger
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
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === " " || e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
        const g = gameRef.current;
        if (g) releaseJump(g);
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [view, doJump, togglePause, onClose, detail, dismissFactCard, resumeRun]);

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

  const sharePayload = endScreenSharePayload({
    completed,
    collected: store.count(),
    total,
    timeLabel: formatRunTime(hud.time),
  });
  const endWhatsAppHref = endScreenWhatsAppHref({
    completed,
    siteHref: whatsappHref,
    winnerHref: winnerWhatsAppHref,
  });


  const share = async () => {
    setShareNote("");
    try {
      const result = await shareOrCopy(sharePayload);
      if (result === "copied") setShareNote(SHARE_COPIED);
    } catch {
      setShareNote("");
    }
  };

  const level = levels[hud.level];
  const mm = String(Math.floor(hud.time / 60)).padStart(2, "0");
  const ss = String(Math.floor(hud.time % 60)).padStart(2, "0");
  const pad = (n: number) => String(n).padStart(2, "0");
  const collectedCount = collected.length;
  const savedWin = readWinner();

  return (
    <dialog
      ref={dialogRef}
      className={`game${view === "end" ? " game--light" : ""}${view === "play" ? " game--live" : ""}`}
      aria-labelledby="game-title"
      onCancel={(e) => {
        e.preventDefault();
        if (view === "end") return;
        if (view === "play") togglePause();
        else onClose();
      }}
    >
      <h2 id="game-title" className="sr-only">
        Player 1 Run
      </h2>
      <header className="game__hud pixel">
        <p className="game__hud-left" data-testid="run-time" data-seconds={hud.time}>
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
          {view !== "end" ? (
            <button type="button" className="game__btn game__close pixel" onClick={onClose} aria-label="Close game">
              ✕
            </button>
          ) : null}
        </div>
      </header>

      <div
        className="game__stage"
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest("button, a")) return;
          if (factCard && view === "play") {
            e.preventDefault();
            dismissFactCard();
            return;
          }
          if (view !== "play" && view !== "title") return;
          doJump();
        }}
      >
        <canvas ref={canvasRef} className="game__canvas" aria-hidden="true" />

        {view === "play" || view === "paused" ? level ? <GameLevelBanner level={level} /> : null : null}

        {factCard && view === "play" ? (
          <div
            className="game__fact-card"
            data-testid="fact-card"
            role="dialog"
            aria-modal="false"
            aria-labelledby="fact-card-title"
            aria-describedby="fact-card-text"
          >
            <p id="fact-card-title" className="pixel game__fact-card-kicker">
              Fact {pad(facts.indexOf(factCard) + 1)}/{pad(total)} unlocked
            </p>
            {factCard.media ? <FactMedia fact={factCard} size="thumb" /> : null}
            <p id="fact-card-text" className="game__fact-card-text">
              {factCard.text}
            </p>
            <p className="pixel game__fact-card-hint">Tap the stage, or press Space, to continue</p>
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
              {levels[0]?.org} → {levels[levels.length - 1]?.org} · Flags are checkpoints
            </p>
            {savedWin ? (
              <p className="pixel play-complete" data-testid="title-play-complete">
                {`${pad(total)}/${pad(total)} · Completed · ${formatRunTime(savedWin.time)}`}
              </p>
            ) : (
              <p className="pixel">
                Facts {pad(collectedCount)}/{pad(total)} · Best {pad(best)}
              </p>
            )}
            <div className="game__panel-actions">
              <button type="button" className="game__btn game__btn--primary pixel" onClick={doJump}>
                {savedWin ? "▶ Play again" : "▶ Start"}
              </button>
            </div>
            {savedWin ? null : <FactList facts={facts} collected={collected} onOpen={setDetail} />}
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
              {celebrate ? <p className="pixel game__meta">You collected all 12 facts.</p> : null}
            </div>
            <div className="game__end-actions">
              <button
                type="button"
                className="game__btn game__btn--primary pixel"
                data-testid="back-to-site"
                onClick={backToSite}
                disabled={endLocked}
              >
                Back to the site
              </button>
              {!completed ? (
                <button
                  type="button"
                  className="game__btn game__btn--ink pixel"
                  onClick={resumeRun}
                  disabled={endLocked || !hasCheckpoint}
                >
                  Continue from checkpoint
                </button>
              ) : null}
              <button type="button" className="game__btn pixel" onClick={startOver} disabled={endLocked}>
                {completed ? "▶ Play again" : "▶ Start over"}
              </button>
              <button type="button" className="game__btn pixel" onClick={share}>
                ↗ Share
              </button>
              <a className="game__hire" href={endWhatsAppHref} target="_blank" rel="noopener noreferrer">
                {whatsappLabel} →
              </a>
              <a className="game__hire-email" href={emailHref}>
                {emailLabel}
              </a>
              {shareNote ? <span className="pixel" data-testid="share-copied">{shareNote}</span> : null}
              <ShareIntents payload={sharePayload} />
            </div>
            <FactList facts={facts} collected={collected} onOpen={setDetail} />
          </div>
        ) : null}


        {detail?.media ? (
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
              {f.media ? (
                <button type="button" className="game__list-media pixel" onClick={() => onOpen(f)} aria-label="Open photo or video">
                  {f.media.type === "video" ? "Video" : "Photo"}
                </button>
              ) : null}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
