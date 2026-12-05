import "server-only";

import type {
  AboutContent,
  CareerBranch,
  CareerContent,
  CareerRoot,
  CareerYears,
  ContactContent,
  ContactLink,
  FooterContent,
  SocialId,
  SocialLink,
  HeroContent,
  Engineering,
  Product,
  SkillChainStep,
  ProductId,
  SiteContent,
  SiteFeatures,
  Testimonial,
  UiStrings,
  WhatsAppContent,
} from "@/content/types";
import { isPlaceholderWhatsAppNumber, whatsappHref } from "@/content/whatsapp";

export class SiteContentError extends Error {
  constructor(
    readonly path: string,
    message: string,
  ) {
    super(`${path}: ${message}`);
    this.name = "SiteContentError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function fail(path: string, message: string): never {
  throw new SiteContentError(path, message);
}

function record(value: unknown, path: string): Record<string, unknown> {
  if (!isRecord(value)) fail(path, "expected an object");
  return value;
}

function str(value: unknown, path: string): string {
  if (typeof value !== "string" || value.length === 0) {
    fail(path, "expected a non-empty string");
  }
  return value;
}

function optionalStr(
  value: unknown,
  path: string,
  { allowEmpty = false }: { allowEmpty?: boolean } = {},
): string | undefined {
  if (value === undefined) return undefined;
  if (allowEmpty && value === "") return "";
  return str(value, path);
}

function bool(value: unknown, path: string): boolean {
  if (typeof value !== "boolean") fail(path, "expected a boolean");
  return value;
}

function optionalBool(value: unknown, path: string): boolean | undefined {
  if (value === undefined) return undefined;
  return bool(value, path);
}

function num(value: unknown, path: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    fail(path, "expected a finite number");
  }
  return value;
}

function strList(value: unknown, path: string): string[] {
  if (!Array.isArray(value) || value.some((item) => typeof item !== "string")) {
    fail(path, "expected an array of strings");
  }
  return value;
}

function features(value: unknown, path: string): SiteFeatures {
  const obj = record(value, path);
  return {
    testimonials: bool(obj.testimonials, `${path}.testimonials`),
    game: bool(obj.game, `${path}.game`),
  };
}

function hero(value: unknown, path: string): HeroContent {
  const obj = record(value, path);
  return {
    name: str(obj.name, `${path}.name`),
    title: str(obj.title, `${path}.title`),
    headline: str(obj.headline, `${path}.headline`),
    supportingLine: str(obj.supportingLine, `${path}.supportingLine`),
    location: str(obj.location, `${path}.location`),
  };
}

function about(value: unknown, path: string): AboutContent {
  const obj = record(value, path);
  return {
    heading: str(obj.heading, `${path}.heading`),
    dek: str(obj.dek, `${path}.dek`),
    aboutParagraphs: strList(obj.aboutParagraphs, `${path}.aboutParagraphs`),
    howIWorkParagraphs: strList(
      obj.howIWorkParagraphs,
      `${path}.howIWorkParagraphs`,
    ),
    sideFacts: strList(obj.sideFacts, `${path}.sideFacts`),
  };
}

function years(value: unknown, path: string): CareerYears | undefined {
  if (value === undefined) return undefined;
  const obj = record(value, path);
  const parsed: CareerYears = { from: num(obj.from, `${path}.from`) };
  if (obj.to !== undefined) parsed.to = num(obj.to, `${path}.to`);
  const extra = Object.keys(obj).filter((key) => key !== "from" && key !== "to");
  if (extra.length > 0) fail(path, `unexpected keys: ${extra.join(", ")}`);
  return parsed;
}

function root(value: unknown, path: string): CareerRoot {
  const obj = record(value, path);
  return {
    id: str(obj.id, `${path}.id`),
    label: str(obj.label, `${path}.label`),
  };
}


function optionalWebsite(value: unknown, path: string): string | undefined {
  if (value === undefined || value === null || value === "") return undefined;
  if (typeof value !== "string") fail(path, "expected a string");
  if (!/^https:\/\/[^\s]+$/.test(value)) fail(path, "expected an https URL");
  return value;
}

function branch(value: unknown, path: string): CareerBranch {
  const obj = record(value, path);
  const parsed: CareerBranch = {
    id: str(obj.id, `${path}.id`),
    org: str(obj.org, `${path}.org`),
    role: str(obj.role, `${path}.role`),
  };
  const parsedYears = years(obj.years, `${path}.years`);
  if (parsedYears) parsed.years = parsedYears;
  const viaTikal = optionalBool(obj.viaTikal, `${path}.viaTikal`);
  if (viaTikal !== undefined) parsed.viaTikal = viaTikal;
  const current = optionalBool(obj.current, `${path}.current`);
  if (current !== undefined) parsed.current = current;
  const detail = optionalStr(obj.detail, `${path}.detail`);
  if (detail !== undefined) parsed.detail = detail;
  const website = optionalWebsite(obj.website, `${path}.website`);
  if (website !== undefined) parsed.website = website;
  return parsed;
}

function career(value: unknown, path: string): CareerContent {
  const obj = record(value, path);
  if (!Array.isArray(obj.roots)) fail(`${path}.roots`, "expected an array");
  if (!Array.isArray(obj.branches)) fail(`${path}.branches`, "expected an array");
  return {
    roots: obj.roots.map((item, index) => root(item, `${path}.roots[${index}]`)),
    branches: obj.branches.map((item, index) =>
      branch(item, `${path}.branches[${index}]`),
    ),
  };
}

const PRODUCT_IDS: ReadonlySet<string> = new Set([
  "orbit-ticket",
  "team-agent-skills",
]);

function product(value: unknown, path: string): Product {
  const obj = record(value, path);
  const id = str(obj.id, `${path}.id`);
  if (!PRODUCT_IDS.has(id)) fail(`${path}.id`, `unknown product id "${id}"`);
  const parsed: Product = {
    id: id as ProductId,
    name: str(obj.name, `${path}.name`),
    dek: str(obj.dek, `${path}.dek`),
    body: strList(obj.body, `${path}.body`),
    href: str(obj.href, `${path}.href`),
    linkLabel: str(obj.linkLabel, `${path}.linkLabel`),
  };
  const logoSrc = optionalStr(obj.logoSrc, `${path}.logoSrc`);
  if (logoSrc !== undefined) parsed.logoSrc = logoSrc;
  const logoAlt = optionalStr(obj.logoAlt, `${path}.logoAlt`, { allowEmpty: true });
  if (logoAlt !== undefined) parsed.logoAlt = logoAlt;
  if (obj.engineering !== undefined) parsed.engineering = engineering(obj.engineering, `${path}.engineering`);
  return parsed;
}

function engineering(value: unknown, path: string): Engineering {
  const obj = record(value, path);
  const list = <T,>(raw: unknown, key: string, each: (item: Record<string, unknown>, p: string) => T): T[] => {
    if (!Array.isArray(raw) || raw.length === 0) fail(`${path}.${key}`, "expected a non-empty array");
    return (raw as unknown[]).map((item, i) => each(record(item, `${path}.${key}[${i}]`), `${path}.${key}[${i}]`));
  };
  return {
    stackHeading: str(obj.stackHeading, `${path}.stackHeading`),
    decisionsHeading: str(obj.decisionsHeading, `${path}.decisionsHeading`),
    stack: list(obj.stack, "stack", (item, p) => ({
      label: str(item.label, `${p}.label`),
      value: str(item.value, `${p}.value`),
    })),
    decisions: list(obj.decisions, "decisions", (item, p) => ({
      title: str(item.title, `${p}.title`),
      body: str(item.body, `${p}.body`),
    })),
  };
}

function skillChainStep(value: unknown, path: string): SkillChainStep {
  const obj = record(value, path);
  const parsed: SkillChainStep = {
    id: str(obj.id, `${path}.id`),
    label: str(obj.label, `${path}.label`),
    detail: str(obj.detail, `${path}.detail`),
  };
  const terminal = optionalBool(obj.terminal, `${path}.terminal`);
  if (terminal !== undefined) parsed.terminal = terminal;
  return parsed;
}


const SOCIAL_IDS: ReadonlySet<string> = new Set(["whatsapp", "github", "instagram", "facebook", "linkedin"]);

function socialHref(value: unknown, path: string): string {
  if (value === undefined || value === null) return "";
  if (typeof value !== "string") fail(path, "expected a string");
  return value;
}

function socialLink(value: unknown, path: string): SocialLink {
  const obj = record(value, path);
  const id = str(obj.id, `${path}.id`);
  if (!SOCIAL_IDS.has(id)) fail(`${path}.id`, "expected whatsapp, github, instagram, facebook, or linkedin");
  const label = str(obj.label, `${path}.label`);
  const parsed: SocialLink = { id: id as SocialId, label, href: socialHref(obj.href, `${path}.href`) };
  const ariaLabel = optionalStr(obj.ariaLabel, `${path}.ariaLabel`);
  if (ariaLabel !== undefined) parsed.ariaLabel = ariaLabel;
  return parsed;
}

function contactLink(value: unknown, path: string): ContactLink {
  const obj = record(value, path);
  return {
    label: str(obj.label, `${path}.label`),
    href: str(obj.href, `${path}.href`),
  };
}

function contact(value: unknown, path: string): ContactContent {
  const obj = record(value, path);
  if (!Array.isArray(obj.links)) fail(`${path}.links`, "expected an array");
  return {
    heading: str(obj.heading, `${path}.heading`),
    intro: str(obj.intro, `${path}.intro`),
    email: str(obj.email, `${path}.email`),
    mailto: str(obj.mailto, `${path}.mailto`),
    location: str(obj.location, `${path}.location`),
    links: obj.links.map((item, index) =>
      contactLink(item, `${path}.links[${index}]`),
    ),
  };
}

function footer(value: unknown, path: string): FooterContent {
  const obj = record(value, path);
  return { copyright: str(obj.copyright, `${path}.copyright`) };
}

const UI_STRING_KEYS = [
  "skipLink",
  "hudPlayer",
  "hudContact",
  "scrollToStart",
  "levelsHeading",
  "levelsKicker",
  "levelsSwipeHint",
  "levelsNavLabel",
  "levelsPrevLabel",
  "levelsNextLabel",
  "levelLabel",
  "nowLabel",
  "viaTikalLabel",
  "originsLabel",
  "bonusKicker",
  "mergeLineKicker",
  "mergeLineSwipeHint",
  "mergeLineNavLabel",
  "mergeLinePrevLabel",
  "mergeLineNextLabel",
  "contactKicker",
  "contactPrompt",
  "motionLabel",
] as const satisfies readonly (keyof UiStrings)[];

function uiStrings(value: unknown, path: string): UiStrings {
  const obj = record(value, path);
  const parsed = {} as UiStrings;
  for (const key of UI_STRING_KEYS) parsed[key] = str(obj[key], `${path}.${key}`);
  if (!parsed.levelLabel.includes("{n}")) {
    fail(`${path}.levelLabel`, "expected a {n} placeholder");
  }
  return parsed;
}

function testimonial(value: unknown, path: string): Testimonial {
  const obj = record(value, path);
  const parsed: Testimonial = {
    quote: str(obj.quote, `${path}.quote`),
    name: str(obj.name, `${path}.name`),
  };
  const role = optionalStr(obj.role, `${path}.role`);
  if (role !== undefined) parsed.role = role;
  const organisation = optionalStr(obj.organisation, `${path}.organisation`);
  if (organisation !== undefined) parsed.organisation = organisation;
  return parsed;
}

/** Validates raw JSON and returns a typed `SiteContent` value, or throws. */

function whatsapp(value: unknown, path: string): WhatsAppContent {
  const obj = record(value, path);
  const number = str(obj.number, `${path}.number`).replace(/\s+/g, "").replace(/^\+/, "");
  if (isPlaceholderWhatsAppNumber(number)) {
    fail(`${path}.number`, "expected a real international WhatsApp number (digits only)");
  }
  const siteMessage = str(obj.siteMessage, `${path}.siteMessage`);
  const winnerMessage = str(obj.winnerMessage, `${path}.winnerMessage`);
  return {
    number,
    siteHref: whatsappHref(number, siteMessage),
    winnerHref: whatsappHref(number, winnerMessage),
    ctaLabel: str(obj.ctaLabel, `${path}.ctaLabel`),
    ariaLabel: str(obj.ariaLabel, `${path}.ariaLabel`),
  };
}

export function parseSiteContent(raw: unknown): SiteContent {
  const obj = record(raw, "site");
  if (!Array.isArray(obj.products)) fail("site.products", "expected an array");
  if (!Array.isArray(obj.skillChain)) fail("site.skillChain", "expected an array");
  if (!Array.isArray(obj.testimonials)) {
    fail("site.testimonials", "expected an array");
  }
  const whatsappContent = whatsapp(obj.whatsapp, "site.whatsapp");
  const socials: SocialLink[] = (Array.isArray(obj.socials) ? obj.socials : fail("site.socials", "expected an array")).map((item, index) =>
    socialLink(item, `site.socials[${index}]`),
  );
  if (!socials.some((link) => link.id === "whatsapp")) {
    socials.unshift({
      id: "whatsapp",
      label: "WhatsApp",
      href: whatsappContent.siteHref,
      ariaLabel: whatsappContent.ariaLabel,
    });
  }
  return {
    features: features(obj.features, "site.features"),
    hero: hero(obj.hero, "site.hero"),
    about: about(obj.about, "site.about"),
    career: career(obj.career, "site.career"),
    products: obj.products.map((item, index) =>
      product(item, `site.products[${index}]`),
    ),
    skillChain: obj.skillChain.map((item, index) =>
      skillChainStep(item, `site.skillChain[${index}]`),
    ),
    contact: contact(obj.contact, "site.contact"),
    whatsapp: whatsappContent,
    socials,
    footer: footer(obj.footer, "site.footer"),
    uiStrings: uiStrings(obj.uiStrings, "site.uiStrings"),
    testimonials: obj.testimonials.map((item, index) =>
      testimonial(item, `site.testimonials[${index}]`),
    ),
  };
}

export function isSiteContent(raw: unknown): raw is SiteContent {
  try {
    parseSiteContent(raw);
    return true;
  } catch {
    return false;
  }
}
