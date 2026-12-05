export { parseSiteContent, isSiteContent, SiteContentError } from "@/content/parse-site";
export {
  site,
  features,
  hero,
  about,
  careerRoots,
  careerBranches,
  products,
  skillChain,
  contact,
  whatsapp,
  socials,
  footer,
  uiStrings,
  testimonials,
  VIA_TIKAL_IDS,
  careerNewestFirst,
} from "@/content/site";
export { formatLevel, formatYears } from "@/content/format-ui";
export { visibleSocials } from "@/content/socials";
export { whatsappHref, isPlaceholderWhatsAppNumber } from "@/content/whatsapp";
export type {
  SiteContent,
  SiteFeatures,
  HeroContent,
  AboutContent,
  CareerBranch,
  CareerRoot,
  CareerYears,
  Product,
  ProductId,
  Engineering,
  EngineeringDecision,
  EngineeringFact,
  SkillChainStep,
  ContactContent,
  FooterContent,
  SocialLink,
  SocialId,
  UiStrings,
  Testimonial,
  WhatsAppContent,
} from "@/content/types";
