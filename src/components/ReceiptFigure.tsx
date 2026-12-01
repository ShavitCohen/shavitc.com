"use client";

import { useEffect, useRef, useState } from "react";
import { orbitTicketReceipt } from "@/content";

export function ReceiptFigure() {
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
    ["Ticket price", orbitTicketReceipt.ticketPrice],
    ["Buyer fee", orbitTicketReceipt.buyerFee],
    ["You receive", orbitTicketReceipt.youReceive],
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
