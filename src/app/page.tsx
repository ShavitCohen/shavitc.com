import { BonusLevel } from "@/components/BonusLevel";
import { Contact } from "@/components/Contact";
import { HeroPlayEntry } from "@/components/HeroPlayEntry";
import { HeroScene } from "@/components/HeroScene";
import { Hud } from "@/components/Hud";
import { Levels } from "@/components/Levels";
import { MergeLine } from "@/components/MergeLine";
import { PlaySection } from "@/components/PlaySection";
import { SceneMotion } from "@/components/SceneMotion";
import { SiteFooter } from "@/components/SiteFooter";
import { Stats } from "@/components/Stats";
import { Testimonials } from "@/components/Testimonials";
import { WinnerModeRoot } from "@/components/game/WinnerModeRoot";
import {
  about,
  careerNewestFirst,
  careerRoots,
  contact,
  whatsapp,
  footer,
  hero,
  socials,
  products,
  skillChain,
  uiStrings,
} from "@/content";

const orbitTicket = products.find((product) => product.id === "orbit-ticket");
const teamAgentSkills = products.find((product) => product.id === "team-agent-skills");

export default function Home() {
  return (
    <div className="site">
      <a className="skip-link" href="#main">
        {uiStrings.skipLink}
      </a>
      <Hud name={hero.name} ui={uiStrings} socials={socials} />
      <main id="main">
        <HeroScene hero={hero} ui={uiStrings}>
          <HeroPlayEntry />
        </HeroScene>
        <div id="winner-root" />
        <PlaySection />
        <Stats about={about} />
        <Levels levels={careerNewestFirst} roots={careerRoots} ui={uiStrings} heading={uiStrings.levelsHeading} />
        {orbitTicket ? <BonusLevel product={orbitTicket} ui={uiStrings} /> : null}
        {teamAgentSkills ? <MergeLine product={teamAgentSkills} steps={skillChain} ui={uiStrings} /> : null}
        <Testimonials />
        <Contact contact={contact} whatsapp={whatsapp} ui={uiStrings} socials={socials} />
      </main>
      <SiteFooter footer={footer} ui={uiStrings} socials={socials} />
      <SceneMotion />
      <WinnerModeRoot />
    </div>
  );
}
