import type { Product, SkillChainStep, UiStrings } from "@/content/types";

/**
 * Team Agent Skills as "the merge line": a ticket token travels through the
 * skill chain and only turns signal-orange at the human merge. With motion the
 * stage is pinned and scrolled sideways over three depth layers.
 */
export function MergeLine({
  product,
  steps,
  ui,
}: {
  product: Product;
  steps: SkillChainStep[];
  ui: UiStrings;
}) {
  return (
    <section className="mergeline" aria-labelledby="tas-title" data-scene="mergeline">
      <div className="mergeline__pin">
        <div className="mergeline__stage">
          <div className="mergeline__floor" aria-hidden="true">
            <div className="mergeline__grid" data-layer="ml-grid" />
          </div>
          <span
            className="mergeline__ghost ghost"
            data-layer="ml-ghost"
            data-ghost={steps.map((step) => step.label).join(" → ")}
            aria-hidden="true"
          />
          <div className="mergeline__head">
            <p className="mergeline__kicker pixel">{ui.mergeLineKicker}</p>
            <h2 id="tas-title" className="mergeline__title">
              {product.name}
            </h2>
            <p className="mergeline__dek">{product.dek}</p>
          </div>
          <p className="mergeline__token pixel" data-ml-token aria-hidden="true">
            <span className="mergeline__token-dot" />
            <span data-ml-token-label>{steps[0]?.label}</span>
          </p>
          <ol className="mergeline__track" data-layer="ml-track">
            {steps.map((step, index) => (
              <li key={step.id} className={`station${step.terminal ? " station--human" : ""}`}>
                <span className="station__node" aria-hidden="true" />
                <p className="station__index pixel">{String(index + 1).padStart(2, "0")}</p>
                <h3 className="station__label">{step.label}</h3>
                <p className="station__detail">{step.detail}</p>
              </li>
            ))}
          </ol>
          <div className="mergeline__progress" aria-hidden="true">
            <span className="mergeline__progress-fill" data-ml-progress />
          </div>
          {/* Shown only when the pinned scene runs on a narrow screen (see globals.css). */}
          <p className="mergeline__hint pixel" data-ml-hint aria-hidden="true">
            <span aria-hidden="true">←</span> {ui.mergeLineSwipeHint} <span aria-hidden="true">→</span>
          </p>
          <div className="mergeline__nav" role="group" aria-label={ui.mergeLineNavLabel}>
            <button type="button" className="mergeline__step" data-ml-prev aria-label={ui.mergeLinePrevLabel}>
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
                <path d="M15 4 7 12l8 8" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="square" />
              </svg>
            </button>
            <span className="mergeline__status pixel" data-ml-status aria-live="polite" />
            <button type="button" className="mergeline__step" data-ml-next aria-label={ui.mergeLineNextLabel}>
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
                <path d="m9 4 8 8-8 8" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="square" />
              </svg>
            </button>
          </div>
        </div>
      </div>
      <div className="mergeline__readme">
        {product.body.map((paragraph) => (
          <p key={paragraph.slice(0, 32)}>{paragraph}</p>
        ))}
        <a className="mergeline__link" href={product.href}>
          {product.linkLabel} →
        </a>
      </div>
    </section>
  );
}
