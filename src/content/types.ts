export type SiteFeatures = {
  testimonials: boolean;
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
};

export type CareerContent = {
  roots: CareerRoot[];
  branches: CareerBranch[];
};

export type ProductId = "orbit-ticket" | "team-agent-skills";

export type Product = {
  id: ProductId;
  name: string;
  dek: string;
  body: string[];
  href: string;
  linkLabel: string;
  logoSrc?: string;
  logoAlt?: string;
};

export type OrbitTicketReceipt = {
  ticketPrice: string;
  buyerFee: string;
  youReceive: string;
};

export type SkillChainStep = {
  id: string;
  label: string;
  terminal?: boolean;
};

export type ContactLink = {
  label: string;
  href: string;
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
  mergeHintPointer: string;
  mergeHintTouch: string;
  mergeKeyboardHint: string;
  mergeCounter: string;
  mergeComplete: string;
  mergeLiveMerged: string;
  mergeLiveComplete: string;
  mergeReset: string;
  mergeRoles: readonly [string, string, string];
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
  orbitTicketReceipt: OrbitTicketReceipt;
  skillChain: SkillChainStep[];
  contact: ContactContent;
  footer: FooterContent;
  uiStrings: UiStrings;
  testimonials: Testimonial[];
};
