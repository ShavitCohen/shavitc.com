import { Testimonials } from "@/components/Testimonials";

const HEADLINE =
  "I design the architecture that lets engineers and AI agents build software together.";

export default function Home() {
  return (
    <>
      <header>
        <p>Shavit Cohen</p>
      </header>
      <main>
        <section aria-labelledby="hero-heading">
          <h1 id="hero-heading">Shavit Cohen</h1>
          <p>{HEADLINE}</p>
        </section>
        <section aria-labelledby="about-heading">
          <h2 id="about-heading">About</h2>
        </section>
        <section aria-labelledby="work-heading">
          <h2 id="work-heading">Selected work</h2>
        </section>
        <section aria-labelledby="products-heading">
          <h2 id="products-heading">Products</h2>
        </section>
        <section aria-labelledby="contact-heading">
          <h2 id="contact-heading">Contact</h2>
          <p>
            <a href="mailto:hello@shavitc.com">hello@shavitc.com</a>
          </p>
        </section>
        <Testimonials />
      </main>
    </>
  );
}
