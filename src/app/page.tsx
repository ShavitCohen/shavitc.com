import { About } from "@/components/About";
import { CompleteFlag } from "@/components/CompleteFlag";
import { ContactBlock } from "@/components/ContactBlock";
import { Hero } from "@/components/Hero";
import { MergeCounter } from "@/components/MergeCounter";
import { MergeLiveRegion } from "@/components/MergeLiveRegion";
import { Products } from "@/components/Products";
import { SelectedWork } from "@/components/SelectedWork";
import { SiteFooter } from "@/components/SiteFooter";
import { Testimonials } from "@/components/Testimonials";
import { TopBar } from "@/components/TopBar";
import { MergeProvider } from "@/context/MergeProgress";
import { careerBranches } from "@/content";

const BRANCH_IDS = careerBranches.map((branch) => branch.id);

export default function Home() {
  return (
    <div className="site">
      <a className="skip-link type-small" href="#main">
        Skip to content
      </a>
      <TopBar />
      <main id="main">
        <Hero />
        <About />
        <MergeProvider ids={BRANCH_IDS}>
          <CompleteFlag />
          <SelectedWork />
          <Products />
          <Testimonials />
          <ContactBlock />
          <SiteFooter />
          <MergeCounter />
          <MergeLiveRegion />
        </MergeProvider>
      </main>
    </div>
  );
}
