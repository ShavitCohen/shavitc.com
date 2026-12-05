"use client";

import { useEffect, useRef, useState } from "react";
import { formatRunTime, type WinnerState } from "@/game/winner-store";
import { winnerShareLine } from "@/game/winner-data";

const W = 1200;
const H = 630;

function cssColor(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function drawCard(canvas: HTMLCanvasElement, name: string, time: number) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const ink = cssColor("--ink");
  const acid = cssColor("--acid");
  const paper = cssColor("--paper");
  const muted = cssColor("--grey-500");
  if (!ink || !acid || !paper) return;

  ctx.fillStyle = ink;
  ctx.fillRect(0, 0, W, H);

  // Pixel-style acid frame
  ctx.strokeStyle = acid;
  ctx.lineWidth = 16;
  ctx.strokeRect(24, 24, W - 48, H - 48);
  ctx.lineWidth = 4;
  ctx.strokeRect(40, 40, W - 80, H - 80);

  // Corner ticks
  ctx.fillStyle = acid;
  for (const [x, y] of [
    [24, 24],
    [W - 56, 24],
    [24, H - 56],
    [W - 56, H - 56],
  ] as const) {
    ctx.fillRect(x, y, 32, 8);
    ctx.fillRect(x, y, 8, 32);
  }

  ctx.fillStyle = acid;
  ctx.font = "600 28px ui-monospace, monospace";
  ctx.letterSpacing = "0.14em";
  ctx.fillText("PLAYER 1  ·  SHAVITC.COM", 80, 130);

  const label = name.trim() || "Player 1";
  ctx.fillStyle = paper;
  ctx.letterSpacing = "0";
  ctx.font = "800 72px system-ui, sans-serif";
  wrapText(ctx, label, 80, 250, W - 160, 80);

  ctx.fillStyle = acid;
  ctx.font = "800 56px system-ui, sans-serif";
  ctx.fillText(formatRunTime(time), 80, 430);

  ctx.fillStyle = paper;
  ctx.font = "700 36px system-ui, sans-serif";
  wrapText(ctx, winnerShareLine, 80, 510, W - 160, 46);

  ctx.fillStyle = muted;
  ctx.font = "500 20px ui-monospace, monospace";
  ctx.fillText("A run through shavitc.com", 80, 580);
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, lineH: number) {
  const words = text.split(" ");
  let line = "";
  let yy = y;
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > max && line) {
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

  useEffect(() => {
    if (ref.current) drawCard(ref.current, name, winner.time);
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
