import { hero } from "@/content";
import { HeroRailDraw } from "@/components/HeroRailDraw";
import { PhotoSlot } from "@/components/PhotoSlot";

export function Hero() {
  return (
    <section className="section section--hero" aria-labelledby="hero-heading">
      <div className="rail-seg" aria-hidden="true" />
      <HeroRailDraw />
      <div className="hero-grid">
        <div className="hero-copy">
          <div className="hero-kicker">
            <p className="type-meta">{hero.name}</p>
            <p className="type-meta">{hero.title}</p>
          </div>
          <h1 id="hero-heading" className="type-display-xl">
            <span className="rail-dot rail-dot--hero" aria-hidden="true" />
            {hero.headline}
          </h1>
          <p className="type-dek">{hero.supportingLine}</p>
          <p className="type-meta">{hero.location}</p>
        </div>
        <PhotoSlot />
      </div>
    </section>
  );
}
