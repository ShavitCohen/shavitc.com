import { expect, test } from "vitest";
import raw from "../../content/site.json";
import {
  careerNewestFirst,
  formatLevel,
  VIA_TIKAL_IDS,
  skillChain,
  formatYears,
  careerBranches,
  careerRoots,
  contact,
  whatsapp,
  features,
  hero,
  isSiteContent,
  parseSiteContent,
  products,
  site,
  testimonials,
  uiStrings,
} from "@/content";
import { SiteContentError } from "@/content/parse-site";
import { WORDMARK_FALLBACK_IDS, careerLogos } from "@/content/logos";
import { visibleSocials } from "@/content/socials";

test("content/site.json passes the schema check", () => {
  expect(isSiteContent(raw)).toBe(true);
  expect(parseSiteContent(raw)).toEqual(site);
});

test("the schema check rejects a malformed payload", () => {
  expect(isSiteContent({ ...raw, features: { testimonials: "yes" } })).toBe(
    false,
  );
  expect(() =>
    parseSiteContent({ ...raw, features: { testimonials: "yes" } }),
  ).toThrow(SiteContentError);
});

test("testimonials feature switch is off and the data array is empty", () => {
  expect(features.testimonials).toBe(false);
  expect(site.features.testimonials).toBe(false);
  expect(testimonials).toEqual([]);
});

test("education roots use the frozen labels and have no years", () => {
  expect(careerRoots.map((root) => root.label)).toEqual([
    "MSc, Computer Science: Social Media and Web Technology, Linnaeus University (Sweden)",
    "BA, Instructional Technologies, Holon Institute of Technology",
  ]);
});

test("the JSON keeps 12 branches in the frozen chronological order", () => {
  expect(careerBranches.map((branch) => branch.id)).toEqual([
    "my6sense",
    "fortscale",
    "hp-sitescope",
    "playbuzz",
    "guesty",
    "align",
    "bigid",
    "visitorg",
    "elementor",
    "conifers",
    "velora",
    "tikal",
  ]);
  expect(careerBranches).toHaveLength(12);
  expect(careerBranches.at(-1)).toMatchObject({
    id: "tikal",
    org: "Tikal",
    role: "Agentic Platform Tech Lead",
    current: true,
  });
  expect(careerBranches.at(-1)?.years).toBeUndefined();
  expect(careerBranches.at(-1)?.viaTikal).toBeFalsy();
});

test("via Tikal appears on exactly seven entries, including Velora", () => {
  const flagged = careerBranches.filter((branch) => branch.viaTikal);
  expect(flagged.map((branch) => branch.id)).toEqual([
    "playbuzz",
    "guesty",
    "align",
    "bigid",
    "elementor",
    "conifers",
    "velora",
  ]);
  expect(VIA_TIKAL_IDS).toHaveLength(7);
  expect(VIA_TIKAL_IDS).toEqual(flagged.map((branch) => branch.id));
  expect(
    careerBranches.find((branch) => branch.id === "visitorg")?.viaTikal,
  ).toBeFalsy();
  expect(
    careerBranches.find((branch) => branch.id === "tikal")?.viaTikal,
  ).toBeFalsy();
  expect(
    careerBranches.find((branch) => branch.id === "velora")?.viaTikal,
  ).toBe(true);
});

test("frozen and confirmed titles win; undated and current roles omit years", () => {
  const byId = Object.fromEntries(
    careerBranches.map((branch) => [branch.id, branch]),
  );
  expect(byId.my6sense).toMatchObject({
    role: "FE Developer",
    years: { from: 2013, to: 2014 },
    detail: "My6Sense used machine learning to match people with content and suggest relevant ads across blogs and mobile apps. I built its back office end to end: Angular on the front, with roles and permissions, and Node.js with MySQL behind it, including OAuth sign-in, REST APIs and the build pipeline.",
  });
  expect(byId.fortscale).toMatchObject({
    role: "FE Developer",
    years: { from: 2014, to: 2015 },
    detail: "Fortscale was a security start-up that detected insider threats such as data theft, brute-force attacks and unauthorized access. I built its Angular product interface with interactive d3.js visualizations, configurable JSON-driven modules, and the client-side test infrastructure in Karma, alongside Java server tests.",
  });
  expect(byId["hp-sitescope"]).toMatchObject({
    role: "FE Developer",
    years: { from: 2015, to: 2017 },
  });
  expect(byId.playbuzz).toMatchObject({
    role: "FE Developer",
    years: { from: 2017, to: 2018 },
  });
  expect(byId.guesty).toMatchObject({
    role: "Fullstack Architect & Consultant",
    years: { from: 2018, to: 2019 },
  });
  expect(byId.align).toMatchObject({
    org: "Align Technologies",
    role: "Frontend Developer",
    years: { from: 2019, to: 2020 },
    detail: "I helped Align's dev team work through hard problems in their customer-facing application, and migrated their 3D model viewer from a Java application to JavaScript, rebuilt in React and three.js.",
  });
  expect(byId.bigid).toMatchObject({
    role: "Full Stack Tech Lead & Consultant",
    years: { from: 2020, to: 2022 },
  });
  expect(byId.visitorg).toMatchObject({
    org: "Visit.Org",
    role: "Full Stack Architect",
    years: { from: 2022, to: 2024 },
    detail: "I joined Visit.org's development team, where we built the platform its non-profit partner organizations work in. Node.js on the backend, Svelte on the frontend.",
  });
  expect(byId.elementor).toMatchObject({
    role: "Full-Stack Tech Lead",
    viaTikal: true,
  });
  expect(byId.conifers).toMatchObject({
    role: "Frontend Architect",
    viaTikal: true,
  });
  expect(byId.velora).toMatchObject({
    role: "AI Engineering Tech Lead, Mission Assistant",
    current: true,
    viaTikal: true,
  });
  expect(byId.elementor.years).toBeUndefined();
  expect(byId.conifers.years).toBeUndefined();
  expect(byId.velora.years).toBeUndefined();
  expect(byId.tikal.years).toBeUndefined();
  expect(careerBranches.every((branch) => Boolean(branch.role))).toBe(true);
});

test("hero, contact, and products follow frozen and scoped rules", () => {
  expect(hero.headline).toBe(
    "I design the architecture that lets engineers and AI agents build software together.",
  );
  expect(hero.location).toBe("Based in Thailand");
  expect(contact.intro).toMatch(/whatsapp/i);
  expect(contact.email).toBe("hello@shavitc.com");
  expect(contact.mailto).toBe("mailto:hello@shavitc.com");
  expect(contact.location).toBe("Based in Thailand");
  expect(contact.links.map((link) => link.label)).toEqual([
    "Tikal profile",
  ]);
  expect(whatsapp.number).toBe("972545801898");
  expect(whatsapp.ctaLabel).toBe("Message me on WhatsApp");
  expect(whatsapp.ariaLabel).toBe("Message Shavit on WhatsApp");
  expect(whatsapp.siteHref).toBe("https://wa.me/972545801898?text=Hi%20Shavit%2C%20I%20found%20you%20on%20shavitc.com");
  expect(whatsapp.winnerHref).toBe("https://wa.me/972545801898?text=Hey%20Shavit%2C%20I%20completed%20the%20game%20on%20your%20website%2C%20you%20are%20awesome!!!");
  expect(visibleSocials(site.socials).map((link) => ({ id: link.id, href: link.href }))).toEqual([
    { id: "whatsapp", href: "https://wa.me/972545801898?text=Hi%20Shavit%2C%20I%20found%20you%20on%20shavitc.com" },
    { id: "github", href: "https://github.com/ShavitCohen" },
    { id: "instagram", href: "https://www.instagram.com/shavit_i_am/" },
    { id: "facebook", href: "https://www.facebook.com/shavit.cohen" },
    { id: "linkedin", href: "https://www.linkedin.com/in/shavit-cohen-358b62320/" },
  ]);
  expect(products.map((product) => product.id)).toEqual([
    "orbit-ticket",
    "team-agent-skills",
  ]);
  const tas = products.find((product) => product.id === "team-agent-skills");
  const tasText = JSON.stringify(tas);
  expect(tasText).not.toMatch(/\b(eleven|ten|11|10)\b/i);
  expect(tasText).not.toMatch(/\bship\b/i);
  expect(JSON.stringify(products)).not.toMatch(/Entry\.today|Trade4me/i);
});

test("the Orbit Ticket logo has an empty alt so the name is not read twice", () => {
  const orbit = products.find((product) => product.id === "orbit-ticket");
  expect(orbit?.logoAlt).toBe("");
});

test("the current Tikal detail does not include a year", () => {
  const tikal = careerBranches.find((branch) => branch.id === "tikal");
  expect(tikal?.detail).toBeTruthy();
  expect(tikal?.detail).not.toMatch(/\b(2013|2014|2015|2016|2017|2018|2019|2020|2021|2022|2023|2024|2025|2026)\b/);
});

test("game UI strings are present and the level label has a placeholder", () => {
  expect(uiStrings.hudPlayer).toBe("Player 1");
  expect(uiStrings.levelLabel).toContain("{n}");
  expect(uiStrings.levelsSwipeHint).toMatch(/swipe/i);
  for (const key of ["levelsNavLabel", "levelsPrevLabel", "levelsNextLabel"] as const) {
    expect(uiStrings[key].length).toBeGreaterThan(0);
  }
  expect(uiStrings.mergeLineSwipeHint).toMatch(/swipe/i);
  for (const key of ["mergeLineNavLabel", "mergeLinePrevLabel", "mergeLineNextLabel"] as const) {
    expect(uiStrings[key].length).toBeGreaterThan(0);
  }
  expect(JSON.stringify(uiStrings)).not.toMatch(/Entry\.today|Trade4me|BANGKOK/i);
});

test("years are formatted with an en dash and omitted when missing", () => {
  expect(formatYears({ from: 2018, to: 2019 })).toBe("2018–2019");
  expect(formatYears({ from: 2013 })).toBe("2013");
  expect(formatYears(undefined)).toBeUndefined();
});

test("the skill chain figure uses nouns from the product copy and ends on No skill merges", () => {
  expect(skillChain.map((step) => step.label)).toEqual([
    "ticket",
    "pull request",
    "review",
    "fixes",
    "QA",
    "No skill merges.",
  ]);
  expect(skillChain.at(-1)?.terminal).toBe(true);
});

test("the site shows experience newest first: Tikal at level 12, My6Sense at level 1", () => {
  expect(careerNewestFirst.map((branch) => branch.id)).toEqual([
    "tikal",
    "velora",
    "conifers",
    "elementor",
    "visitorg",
    "bigid",
    "align",
    "guesty",
    "playbuzz",
    "hp-sitescope",
    "fortscale",
    "my6sense",
  ]);
  expect(careerNewestFirst[0].level).toBe(12);
  expect(careerNewestFirst.at(-1)?.level).toBe(1);
  expect(formatLevel(7)).toBe("Level 07");
});

test("every skill-chain step has a detail line and only the last is terminal", () => {
  expect(skillChain.every((step) => step.detail.length > 0)).toBe(true);
  expect(skillChain.filter((step) => step.terminal).map((step) => step.id)).toEqual([
    "no-merge",
  ]);
  expect(JSON.stringify(skillChain)).not.toMatch(/#\d|PR #|BANGKOK/i);
});

test("Orbit Ticket is told through its engineering, led by AI as a first-class citizen", () => {
  const orbit = products.find((product) => product.id === "orbit-ticket");
  expect(orbit?.engineering?.decisions[0]?.title).toBe("AI as a first-class citizen");
  expect(orbit?.engineering?.stack.map((fact) => fact.label)).toEqual(
    expect.arrayContaining(["App", "Data", "Payments"]),
  );
  // Engineering copy only: no price, fee or feature-marketing claims.
  expect(JSON.stringify(orbit)).not.toMatch(/€|\bfee\b|no monthly|PromptPay/i);
});

test("Orbit Ticket links only to the public product site and never cites a private repo", () => {
  const orbit = products.find((product) => product.id === "orbit-ticket");
  expect(orbit?.href).toBe("https://orbit-ticket.com");
  expect(orbit?.body[0]).toMatch(/live in production with real organizers/);
  expect(orbit?.engineering?.decisions.find((d) => d.title === "One HTTP boundary")?.body).toMatch(/289 operations/);
  expect(orbit?.body.join(" ")).not.toMatch(/\b\d+ (organizers?|events?|tickets)\b/i);

  expect(orbit?.linkLabel).toBe("orbit-ticket.com");
  const orbitText = JSON.stringify(orbit);
  expect(orbitText).not.toMatch(/github\.com/i);
  expect(orbitText).not.toMatch(/AGENTS\.md|scripts\/[\w.-]+\.mjs|view code|view source/i);
  const tas = products.find((product) => product.id === "team-agent-skills");
  expect(tas?.href).toBe("https://github.com/ShavitCohen/team-agent-skills");
});

test("every career employer has a logo or a wordmark fallback, and none are forbidden products", () => {
  const ids = careerBranches.map((branch) => branch.id);
  expect(ids).toEqual(expect.arrayContaining(["tikal", "fortscale"]));
  for (const branch of careerBranches) {
    const hasLogo = Boolean(careerLogos[branch.id]);
    const hasWordmark = (WORDMARK_FALLBACK_IDS as readonly string[]).includes(branch.id);
    expect(hasLogo || hasWordmark, `${branch.org} has neither a logo nor a wordmark fallback`).toBe(true);
    expect(hasLogo && hasWordmark, `${branch.org} should not have both`).toBe(false);
  }
  expect(Object.keys(careerLogos)).not.toEqual(expect.arrayContaining(["fortscale"]));
  const blob = JSON.stringify({ career: careerBranches, logos: Object.keys(careerLogos) });
  expect(blob).not.toMatch(/Entry\.today|Trade4me/i);
});

test("logos link only to verified live company websites", () => {
  const websites: Record<string, string> = {
    tikal: "https://www.tikalk.com/",
    velora: "https://www.joinvelora.com/",
    conifers: "https://www.conifers.ai/",
    elementor: "https://elementor.com/",
    visitorg: "https://www.visit.org/",
    bigid: "https://bigid.com/",
    align: "https://www.aligntech.com/",
    guesty: "https://www.guesty.com/",
    my6sense: "https://my6sense.com/",
  };
  const unlinked = ["fortscale", "playbuzz", "hp-sitescope"];
  for (const branch of careerBranches) {
    if (unlinked.includes(branch.id)) {
      expect(branch.website, `${branch.org} should not have a website link`).toBeUndefined();
    } else {
      expect(branch.website, `${branch.org} is missing its website`).toBe(websites[branch.id]);
    }
  }
  expect(Object.keys(websites)).toHaveLength(careerBranches.length - unlinked.length);
});
