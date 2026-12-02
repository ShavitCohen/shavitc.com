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
import { MergeProvider, type MergeUiStrings } from "@/context/MergeProgress";
import {
  careerBranches,
  careerRoots,
  contact,
  footer,
  orbitTicketReceipt,
  products,
  skillChain,
  uiStrings,
} from "@/content";

const BRANCH_IDS = careerBranches.map((branch) => branch.id);
const ORG_BY_ID = Object.fromEntries(
  careerBranches.map((branch) => [branch.id, branch.org]),
);
const MERGE_UI: MergeUiStrings = {
  mergeCounter: uiStrings.mergeCounter,
  mergeComplete: uiStrings.mergeComplete,
  mergeLiveMerged: uiStrings.mergeLiveMerged,
  mergeLiveComplete: uiStrings.mergeLiveComplete,
  mergeReset: uiStrings.mergeReset,
  mergeHintPointer: uiStrings.mergeHintPointer,
  mergeHintTouch: uiStrings.mergeHintTouch,
  mergeKeyboardHint: uiStrings.mergeKeyboardHint,
  mergeRoles: uiStrings.mergeRoles,
};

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
        <MergeProvider ids={BRANCH_IDS} orgById={ORG_BY_ID} ui={MERGE_UI}>
          <CompleteFlag />
          <SelectedWork roots={careerRoots} branches={careerBranches} />
          <Products
            products={products}
            receipt={orbitTicketReceipt}
            skillChain={skillChain}
          />
          <Testimonials />
          <ContactBlock contact={contact} />
          <SiteFooter footer={footer} />
          <MergeCounter />
          <MergeLiveRegion />
        </MergeProvider>
      </main>
    </div>
  );
}
