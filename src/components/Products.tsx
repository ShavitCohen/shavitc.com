import type {
  OrbitTicketReceipt,
  Product,
  SkillChainStep,
} from "@/content/types";
import { ReceiptFigure } from "@/components/ReceiptFigure";
import { SkillChain } from "@/components/SkillChain";

export function Products({
  products,
  receipt,
  skillChain,
}: {
  products: readonly Product[];
  receipt: OrbitTicketReceipt;
  skillChain: readonly SkillChainStep[];
}) {
  return (
    <section
      className="section"
      aria-labelledby="products-heading"
      id="products"
      data-hud="products"
    >
      <div className="rail-seg" aria-hidden="true" />
      <h2 id="products-heading" className="type-h2">
        Products
      </h2>
      {products.map((product) => {
        const isOrbit = product.id === "orbit-ticket";
        return (
          <article
            className={isOrbit ? "product" : "product product--mirror"}
            key={product.id}
          >
            <span className="release-node" aria-hidden="true" />
            <div className="product__copy">
              <div className="product__name">
                {product.logoSrc ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={product.logoSrc}
                    alt={product.logoAlt ?? ""}
                    height={48}
                    width={72}
                    className="product__logo"
                    loading="lazy"
                    fetchPriority="low"
                  />
                ) : null}
                <h3 className="type-display-l">{product.name}</h3>
              </div>
              <p className="type-dek">{product.dek}</p>
              {product.body.map((paragraph) => (
                <p className="type-body" key={paragraph.slice(0, 32)}>
                  {paragraph}
                </p>
              ))}
              <p>
                <a
                  className="product__link type-meta"
                  href={product.href}
                  rel="noreferrer"
                >
                  {product.linkLabel}
                </a>
              </p>
            </div>
            <div className="product__figure">
              {isOrbit ? <ReceiptFigure receipt={receipt} /> : <SkillChain steps={skillChain} />}
            </div>
          </article>
        );
      })}
    </section>
  );
}
