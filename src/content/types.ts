export type SiteFeatures = {
  testimonials: boolean;
  /** Player 1 Run game. OFF until Shavit sends the real personal facts. */
  game: boolean;
};

export type HeroContent = {
  name: string;
  title: string;
  headline: string;
  supportingLine: string;
  location: string;
};

export type AboutContent = {
  heading: string;
  dek: string;
  aboutParagraphs: string[];
  howIWorkParagraphs: string[];
  sideFacts: string[];
};

export type CareerYears = {
  from: number;
  to?: number;
};

export type CareerRoot = {
  id: string;
  label: string;
};

export type CareerBranch = {
  id: string;
  org: string;
  role: string;
  years?: CareerYears;
  viaTikal?: boolean;
  current?: boolean;
  detail?: string;
  /** Live company homepage; omitted when the site is dead, parked, or no longer the same company. */
  website?: string;
};

export type CareerContent = {
  roots: CareerRoot[];
  branches: CareerBranch[];
};

export type ProductId = "orbit-ticket" | "team-agent-skills";

export type EngineeringDecision = {
  title: string;
  body: string;
};

export type EngineeringFact = {
  label: string;
  value: string;
};

/** Stack and architecture decisions shown on the product section. */
export type Engineering = {
  stackHeading: string;
  decisionsHeading: string;
  stack: EngineeringFact[];
  decisions: EngineeringDecision[];
};

export type Product = {
  id: ProductId;
  name: string;
  dek: string;
  body: string[];
  href: string;
  linkLabel: string;
  logoSrc?: string;
  logoAlt?: string;
  engineering?: Engineering;
};

export type SkillChainStep = {
  id: string;
  label: string;
  /** One truthful line, paraphrasing the Team Agent Skills product copy. */
  detail: string;
  terminal?: boolean;
};

export type ContactLink = {
  label: string;
  href: string;
};

export type SocialId = "whatsapp" | "github" | "instagram" | "facebook" | "linkedin";

/** A social profile. An empty href means the link is not shown yet. */
export type SocialLink = {
  id: SocialId;
  label: string;
  href: string;
  /** Accessible name, when it should differ from the visible label. */
  ariaLabel?: string;
};

/** Shared WhatsApp number and derived chat links (footer, contact, game, winners). */
export type WhatsAppContent = {
  number: string;
  siteHref: string;
  winnerHref: string;
  ctaLabel: string;
  ariaLabel: string;
};

export type ContactContent = {
  heading: string;
  intro: string;
  email: string;
  mailto: string;
  location: string;
  links: ContactLink[];
};

export type FooterContent = {
  copyright: string;
};

export type UiStrings = {
  skipLink: string;
  hudPlayer: string;
  hudContact: string;
  scrollToStart: string;
  levelsHeading: string;
  levelsKicker: string;
  /** Mobile hint under the Career heading; fades after the first interaction. */
  levelsSwipeHint: string;
  levelsNavLabel: string;
  levelsPrevLabel: string;
  levelsNextLabel: string;
  /** Contains `{n}`, the two-digit level number. */
  levelLabel: string;
  nowLabel: string;
  viaTikalLabel: string;
  originsLabel: string;
  bonusKicker: string;
  mergeLineKicker: string;
  mergeLineSwipeHint: string;
  mergeLineNavLabel: string;
  mergeLinePrevLabel: string;
  mergeLineNextLabel: string;
  contactKicker: string;
  contactPrompt: string;
  motionLabel: string;
};

export type Testimonial = {
  quote: string;
  name: string;
  role?: string;
  organisation?: string;
};

export type SiteContent = {
  features: SiteFeatures;
  hero: HeroContent;
  about: AboutContent;
  career: CareerContent;
  products: Product[];
  skillChain: SkillChainStep[];
  contact: ContactContent;
  whatsapp: WhatsAppContent;
  socials: SocialLink[];
  footer: FooterContent;
  uiStrings: UiStrings;
  testimonials: Testimonial[];
};
