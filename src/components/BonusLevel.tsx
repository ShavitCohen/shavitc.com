import orbitTicketLogo from "@/assets/logos/orbit-ticket-logo.svg";
import type { Product, UiStrings } from "@/content/types";

/**
 * Orbit Ticket as the bonus level, told through its engineering: the stack,
 * then the architecture decisions. Every claim comes from content/site.json.
 */
export function BonusLevel({ product, ui }: { product: Product; ui: UiStrings }) {
  const engineering = product.engineering;
  return (
    <section className="bonus" aria-labelledby="orbit-ticket-title" data-scene="bonus">
      {/* Decorative ghost text is drawn from data-ghost by CSS (::before), so it is not page text. */}
      <span className="bonus__ghost ghost" data-layer="bonus-ghost" data-ghost={product.name} aria-hidden="true" />
      <div className="bonus__inner">
        <header className="bonus__head">
          <p className="bonus__kicker pixel">{ui.bonusKicker}</p>
          <h2 id="orbit-ticket-title" className="bonus__title">
            {product.id === "orbit-ticket" ? (
              <>
                {/* Bundled official mark + wordmark; the name stays for the accessible heading and SEO.
                    SVGs go through <img> (same as career marks) so Next/Image is not required. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  className="bonus__logo"
                  src={orbitTicketLogo}
                  alt={product.logoAlt ?? ""}
                  width={1281}
                  height={313}
                />
                <span className="visually-hidden">{product.name}</span>
              </>
            ) : (
              product.name
            )}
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
        </header>
        {engineering ? (
          <div className="bonus__engineering">
            <section className="stack" aria-labelledby="orbit-stack-title" data-layer="stack">
              <h3 id="orbit-stack-title" className="bonus__subtitle">
                {engineering.stackHeading}
              </h3>
              <dl className="stack__list">
                {engineering.stack.map((fact) => (
                  <div key={fact.label} className="stack__row">
                    <dt>{fact.label}</dt>
                    <dd>{fact.value}</dd>
                  </div>
                ))}
              </dl>
            </section>
            <section className="decisions" aria-labelledby="orbit-decisions-title">
              <h3 id="orbit-decisions-title" className="bonus__subtitle">
                {engineering.decisionsHeading}
              </h3>
              <ol className="decisions__list">
                {engineering.decisions.map((decision, index) => (
                  <li key={decision.title} className={`decision${index === 0 ? " decision--lead" : ""}`}>
                    <p className="decision__index pixel" aria-hidden="true">
                      {String(index + 1).padStart(2, "0")}
                    </p>
                    <h4 className="decision__title">{decision.title}</h4>
                    <p className="decision__body">{decision.body}</p>
                  </li>
                ))}
              </ol>
            </section>
          </div>
        ) : null}
      </div>
    </section>
  );
}
