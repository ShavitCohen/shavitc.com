"use client";

import { useEffect, useRef, useState } from "react";
import { formatRunTime, type WinnerState } from "@/game/winner-store";
import { winnerShareLine } from "@/game/winner-data";

const W = 1200;
const H = 630;

function cssVar(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

const stack = (family: string, fallback: string) => (family ? `${family}, ${fallback}` : fallback);

/** Loads the page's pixel and display faces for canvas text; resolves quickly if they are already in. */
async function loadFaces() {
  const pixel = stack(cssVar("--font-pixel"), "ui-monospace, monospace");
  const display = stack(cssVar("--font-display"), "system-ui, sans-serif");
  try {
    await Promise.all([document.fonts.load(`24px ${pixel}`), document.fonts.load(`800 60px ${display}`)]);
  } catch {
    // Fall back to the system faces already in the stack.
  }
  return { pixel, display };
}

function drawCard(canvas: HTMLCanvasElement, name: string, time: number, faces: { pixel: string; display: string }) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const ink = cssVar("--ink");
  const acid = cssVar("--acid");
  const paper = cssVar("--paper");
  const muted = cssVar("--grey-500");
  if (!ink || !acid || !paper) return;

  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = ink;
  ctx.fillRect(0, 0, W, H);

  // Stepped acid frame with pixel corners.
  ctx.strokeStyle = acid;
  ctx.lineWidth = 12;
  ctx.strokeRect(30, 30, W - 60, H - 60);
  ctx.fillStyle = ink;
  for (const [x, y] of [
    [30, 30],
    [W - 30, 30],
    [30, H - 30],
    [W - 30, H - 30],
  ] as const) {
    ctx.fillRect(x - 24, y - 24, 48, 48);
  }
  ctx.fillStyle = acid;
  for (const [x, y] of [
    [30, 30],
    [W - 30, 30],
    [30, H - 30],
    [W - 30, H - 30],
  ] as const) {
    ctx.fillRect(x - 12, y - 12, 24, 24);
  }

  // Twelve fact squares, all lit.
  ctx.fillStyle = acid;
  for (let i = 0; i < 12; i++) ctx.fillRect(90 + i * 34, 96, 22, 22);

  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = acid;
  ctx.font = `28px ${faces.pixel}`;
  ctx.fillText("PLAYER 1  ·  SHAVITC.COM", 90, 190);

  // The name, as large as fits on up to two lines.
  const label = name.trim() || "Player 1";
  ctx.fillStyle = paper;
  let size = 96;
  ctx.font = `800 ${size}px ${faces.display}`;
  while (size > 56 && ctx.measureText(label).width > W - 180) {
    size -= 4;
    ctx.font = `800 ${size}px ${faces.display}`;
  }
  wrapText(ctx, label, 90, 300, W - 180, size + 8, 2);

  ctx.fillStyle = acid;
  ctx.font = `64px ${faces.pixel}`;
  ctx.fillText(formatRunTime(time), 90, 450);

  ctx.fillStyle = paper;
  ctx.font = `700 38px ${faces.display}`;
  wrapText(ctx, winnerShareLine, 90, 522, W - 180, 46, 2);

  ctx.fillStyle = muted;
  ctx.font = `20px ${faces.pixel}`;
  ctx.textAlign = "right";
  ctx.fillText("A RUN THROUGH SHAVITC.COM", W - 90, H - 62);
  ctx.textAlign = "left";
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, lineH: number, maxLines = 3) {
  const words = text.split(" ");
  let line = "";
  let yy = y;
  let lines = 1;
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > max && line && lines < maxLines) {
      lines++;
      ctx.fillText(line, x, yy);
      line = word;
      yy += lineH;
    } else {
      line = next;
    }
  }
  if (line) ctx.fillText(line, x, yy);
}

export function WinnerShareCard({ winner, onName }: { winner: WinnerState; onName: (name: string) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [name, setName] = useState(winner.name ?? "");
  const [note, setNote] = useState("");

  const faces = useRef<{ pixel: string; display: string } | null>(null);

  useEffect(() => {
    let live = true;
    const paint = (f: { pixel: string; display: string }) => {
      if (live && ref.current) drawCard(ref.current, name, winner.time, f);
    };
    if (faces.current) paint(faces.current);
    else
      void loadFaces().then((f) => {
        faces.current = f;
        paint(f);
      });
    return () => {
      live = false;
    };
  }, [name, winner.time]);

  const fileName = "player-1-shavitc.png";

  const toBlob = () =>
    new Promise<Blob>((resolve, reject) => {
      ref.current?.toBlob((b) => (b ? resolve(b) : reject(new Error("no image"))), "image/png");
    });

  const download = async () => {
    const blob = await toBlob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
  };

  const share = async () => {
    const text = `${name.trim() || "Player 1"} · ${formatRunTime(winner.time)} · ${winnerShareLine}`;
    try {
      const blob = await toBlob();
      const file = new File([blob], fileName, { type: "image/png" });
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ text, files: [file], title: "Player 1 · shavitc.com" });
        return;
      }
      if (navigator.share) {
        await navigator.share({ text, url: "https://www.shavitc.com/#play" });
        return;
      }
      await navigator.clipboard.writeText(`${text} https://www.shavitc.com`);
      setNote("Copied");
    } catch {
      setNote("");
    }
  };

  return (
    <div className="winner__share">
      <label className="winner__name">
        <span className="pixel">Your name (optional)</span>
        <input
          type="text"
          maxLength={48}
          value={name}
          autoComplete="nickname"
          onChange={(e) => setName(e.target.value)}
          onBlur={() => onName(name)}
        />
      </label>
      <canvas ref={ref} className="winner__card" width={W} height={H} aria-label={`Share card: ${name.trim() || "Player 1"}, ${formatRunTime(winner.time)}, ${winnerShareLine}`} />
      <div className="winner__share-actions">
        <button type="button" className="winner__btn winner__btn--acid pixel" onClick={share}>
          Share
        </button>
        <button type="button" className="winner__btn pixel" onClick={download}>
          Download
        </button>
        {note ? <span className="pixel">{note}</span> : null}
      </div>
    </div>
  );
}
