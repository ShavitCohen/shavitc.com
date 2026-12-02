import type { AboutContent } from "@/content/types";

/** "Character sheet": the about dek plus the three side facts as stats. */
export function Stats({ about }: { about: AboutContent }) {
  return (
    <section className="stats" aria-labelledby="about-title">
      <h2 id="about-title" className="stats__title pixel">
        {about.heading}
      </h2>
      <p className="stats__dek">{about.dek}</p>
      <ul className="stats__facts">
        {about.sideFacts.map((fact) => (
          <li key={fact} className="stats__fact">
            {fact}
          </li>
        ))}
      </ul>
    </section>
  );
}
