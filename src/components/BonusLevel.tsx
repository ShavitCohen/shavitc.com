import Image from "next/image";
import type { OrbitTicketReceipt, Product, UiStrings } from "@/content/types";

/** Orbit Ticket as a bonus level: the receipt floats over a ghost price. */
export function BonusLevel({
  product,
  receipt,
  ui,
}: {
  product: Product;
  receipt: OrbitTicketReceipt;
  ui: UiStrings;
}) {
  return (
    <section className="bonus" aria-labelledby="orbit-ticket-title" data-scene="bonus">
      {/* Decorative ghost text is drawn from data-ghost by CSS (::before), so it is not page text. */}
      <span className="bonus__ghost ghost" data-layer="bonus-ghost" data-ghost={receipt.youReceive} aria-hidden="true" />
      <div className="bonus__copy">
        <p className="bonus__kicker pixel">{ui.bonusKicker}</p>
        <h2 id="orbit-ticket-title" className="bonus__title">
          {product.logoSrc ? (
            <Image className="bonus__logo" src={product.logoSrc} alt={product.logoAlt ?? ""} width={72} height={48} />
          ) : null}
          {product.name}
        </h2>
        <p className="bonus__dek">{product.dek}</p>
        {product.body.map((paragraph) => (
          <p key={paragraph.slice(0, 32)} className="bonus__body">
            {paragraph}
          </p>
        ))}
        <a className="bonus__link" href={product.href}>
          {product.linkLabel} →
        </a>
      </div>
      <figure className="receipt" data-layer="receipt">
        <figcaption className="receipt__caption pixel">{product.name}</figcaption>
        <dl className="receipt__rows">
          <div className="receipt__row">
            <dt>Ticket price</dt>
            <dd>{receipt.ticketPrice}</dd>
          </div>
          <div className="receipt__row">
            <dt>Buyer fee</dt>
            <dd>{receipt.buyerFee}</dd>
          </div>
          <div className="receipt__row receipt__row--total">
            <dt>You receive</dt>
            <dd>{receipt.youReceive}</dd>
          </div>
        </dl>
      </figure>
    </section>
  );
}
