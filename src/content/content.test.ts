import { expect, test } from "vitest";
import { features } from "@/config/features";
import { site } from "@/config/site";
import {
  VIA_TIKAL_IDS,
  careerBranches,
  careerRoots,
} from "@/content/career";
import { contact } from "@/content/contact";
import { hero } from "@/content/hero";
import { products } from "@/content/products";
import { testimonials } from "@/content/testimonials";
import { formatMergeCounter, uiStrings } from "@/content/ui-strings";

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

test("the rail has 12 mergeable branches in the frozen chronological order", () => {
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
});

test("via Tikal appears only on the confirmed placements, not Visit.Org", () => {
  const flagged = careerBranches.filter((branch) => branch.viaTikal);
  expect(flagged.map((branch) => branch.id)).toEqual([...VIA_TIKAL_IDS]);
  expect(VIA_TIKAL_IDS).toEqual([
    "playbuzz",
    "guesty",
    "align",
    "bigid",
    "elementor",
    "conifers",
  ]);
  expect(careerBranches.find((branch) => branch.id === "visitorg")?.viaTikal).toBeFalsy();
});

test("frozen titles and years win; undated and current roles omit years", () => {
  const byId = Object.fromEntries(
    careerBranches.map((branch) => [branch.id, branch]),
  );
  expect(byId.my6sense).toMatchObject({
    role: "FE Developer",
    years: { from: 2013, to: 2014 },
    detail: "Frontend for an ads-bidding app.",
  });
  expect(byId.fortscale).toMatchObject({
    role: "FE Developer",
    years: { from: 2014, to: 2015 },
    detail: "Frontend for a security analytics product.",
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
    role: "FE Architect & Consultant",
    years: { from: 2019, to: 2020 },
    detail: "A web 3D viewer in React and Three.js.",
  });
  expect(byId.bigid).toMatchObject({
    role: "Full Stack Tech Lead & Consultant",
    years: { from: 2020, to: 2022 },
  });
  expect(byId.visitorg).toMatchObject({
    org: "Visit.Org",
    role: "Full Stack Architect",
    years: { from: 2022, to: 2024 },
    detail: "Backend architecture in Node.",
  });
  expect(byId.elementor).toMatchObject({
    role: "Full-Stack Tech Lead",
    viaTikal: true,
  });
  expect(byId.conifers).toMatchObject({
    role: "Frontend Architect",
    viaTikal: true,
  });
  expect(byId.elementor.years).toBeUndefined();
  expect(byId.conifers.years).toBeUndefined();
  expect(byId.velora.years).toBeUndefined();
  expect(byId.tikal.years).toBeUndefined();
  expect(byId.velora.current).toBe(true);
});

test("hero, contact, and products follow frozen and scoped rules", () => {
  expect(hero.headline).toBe(
    "I design the architecture that lets engineers and AI agents build software together.",
  );
  expect(hero.location).toBe("Based in Thailand");
  expect(contact.email).toBe("hello@shavitc.com");
  expect(contact.mailto).toBe("mailto:hello@shavitc.com");
  expect(contact.location).toBe("Based in Thailand");
  expect(contact.links.map((link) => link.label)).toEqual([
    "GitHub",
    "Tikal profile",
  ]);
  expect(products.map((product) => product.id)).toEqual([
    "orbit-ticket",
    "team-agent-skills",
  ]);
  const tas = products.find((product) => product.id === "team-agent-skills");
  const tasText = JSON.stringify(tas);
  expect(tasText).not.toMatch(/\b(eleven|ten|11|10)\b/i);
  expect(JSON.stringify(products)).not.toMatch(/Entry\.today|Trade4me|LinkedIn/i);
  expect(tasText).toMatch(/\b[Ss]hip\b/);
  expect(careerBranches.every((branch) => Boolean(branch.role))).toBe(true);
});

test("merge counter copy takes its total from the data length", () => {
  expect(formatMergeCounter(3, careerBranches.length)).toBe("3 of 12 merged");
  expect(uiStrings.mergeHintPointer).toBe("Click to merge");
  expect(uiStrings.mergeRoles).toEqual(["Developer", "Reviewer", "QA"]);
});
