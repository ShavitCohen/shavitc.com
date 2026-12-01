import { about } from "@/content";

export function About() {
  return (
    <section className="section" aria-labelledby="about-heading" data-rail="ink">
      <div className="rail-seg" aria-hidden="true" />
      <div className="about-grid">
        <div>
          <h2 id="about-heading" className="type-h2">
            {about.heading}
          </h2>
          <div className="about-body">
            <p className="type-dek">{about.dek}</p>
            {about.aboutParagraphs.map((paragraph) => (
              <p className="type-body" key={paragraph.slice(0, 24)}>
                {paragraph}
              </p>
            ))}
            <div className="about-gap" aria-hidden="true" />
            {about.howIWorkParagraphs.map((paragraph) => (
              <p className="type-body" key={paragraph.slice(0, 24)}>
                {paragraph}
              </p>
            ))}
          </div>
        </div>
        <aside className="about-facts">
          {about.sideFacts.map((fact) => (
            <p className="type-meta" key={fact}>
              {fact}
            </p>
          ))}
        </aside>
      </div>
    </section>
  );
}
