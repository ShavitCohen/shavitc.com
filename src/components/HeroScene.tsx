import Image from "next/image";
import { Ridge } from "@/components/Ridges";
import { playerPhoto } from "@/content/photo";
import type { HeroContent, UiStrings } from "@/content/types";
import type { ReactNode } from "react";

/**
 * Firewatch-style layered dusk. Layers (back to front): sky, dusk overlay,
 * sun, ridge 1, ridge 2, the name, Player 1 (the portrait), ridge 3, ridge 4.
 * Without motion it is one static scene; with motion each layer drifts at its
 * own speed so the name sinks behind the hills (see SceneMotion).
 */
export function HeroScene({ hero, ui, children }: { hero: HeroContent; ui: UiStrings; children?: ReactNode }) {
  const [first, ...rest] = hero.name.split(" ");
  return (
    <section className="hero" id="top" aria-labelledby="hero-title" data-scene="hero">
      <div className="hero__scene">
      <div className="hero__dusk" data-layer="dusk" aria-hidden="true" />
      <div className="hero__sun" data-layer="sun" aria-hidden="true" />
      <Ridge depth={1} />
      <Ridge depth={2} />
      <p className="hero__name" data-layer="name">
        <span>{first}</span> <span>{rest.join(" ")}</span>
      </p>
      <figure className="player" data-layer="player">
        <span className="player__tag pixel" aria-hidden="true">
          {ui.hudPlayer}
        </span>
        <Image
          className="player__photo"
          src={playerPhoto.src}
          alt={playerPhoto.alt}
          sizes="(max-width: 700px) 62vw, 30vw"
          loading="eager"
        />
      </figure>
      <Ridge depth={3} />
      <Ridge depth={4} />
      </div>
      <div className="hero__copy">
        <p className="hero__role">
          {hero.title} · {hero.location}
        </p>
        <h1 id="hero-title" className="hero__headline">
          {hero.headline}
        </h1>
        <p className="hero__support">{hero.supportingLine}</p>
        {children}
        <p className="hero__start pixel" aria-hidden="true">
          {ui.scrollToStart} ↓
        </p>
      </div>
    </section>
  );
}
