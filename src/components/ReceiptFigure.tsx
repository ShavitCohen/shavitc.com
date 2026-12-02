"use client";

import { useEffect, useRef, useState } from "react";
import type { OrbitTicketReceipt } from "@/content/types";

export function ReceiptFigure({ receipt }: { receipt: OrbitTicketReceipt }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry && entry.intersectionRatio >= 0.4) setShown(true);
      },
      { threshold: [0.4] },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const rows = [
    ["Ticket price", receipt.ticketPrice],
    ["Buyer fee", receipt.buyerFee],
    ["You receive", receipt.youReceive],
  ];

  return (
    <div
      className="receipt type-meta"
      ref={ref}
      data-shown={shown ? "true" : "false"}
    >
      {rows.map(([label, value]) => (
        <p className="receipt__row" key={label}>
          <span>{label}</span>
          <span>{value}</span>
        </p>
      ))}
    </div>
  );
}
