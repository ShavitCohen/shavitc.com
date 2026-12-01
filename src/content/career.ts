/**
 * Career facts for the Selected work rail.
 *
 * FROZEN Clarity titles, years, and "via Tikal" flags, plus later
 * orchestrator confirmations (1 Dec 2026): My6Sense, Fortscale and
 * HP SiteScope are "FE Developer"; Elementor (via Tikal) is
 * "Full-Stack Tech Lead"; Conifers (via Tikal) is "Frontend Architect".
 * Site-copy detail paragraphs are used where they exist, with conflicting
 * dates stripped. Four short facts-only lines (Visit.Org, Align,
 * Fortscale, My6Sense) were drafted from a private 2024 CV reference
 * and are not quotations of that file. Do not invent dates. Undated and
 * current roles omit `years` entirely.
 */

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
  /** Approved copy only; the entry still works without it. */
  detail?: string;
};

/** Education roots, not mergeable. Frozen labels, verbatim, no years. */
export const careerRoots: CareerRoot[] = [
  {
    id: "msc",
    label:
      "MSc, Computer Science: Social Media and Web Technology, Linnaeus University (Sweden)",
  },
  {
    id: "ba",
    label:
      "BA, Instructional Technologies, Holon Institute of Technology",
  },
];

/**
 * Mergeable branches, chronological from the roots to the present.
 * The current Tikal role is the head of the rail (last). Exactly 12.
 */
export const careerBranches: CareerBranch[] = [
  {
    id: "my6sense",
    org: "My6Sense",
    role: "FE Developer",
    years: { from: 2013, to: 2014 },
    detail: "Frontend for an ads-bidding app.",
  },
  {
    id: "fortscale",
    org: "Fortscale",
    role: "FE Developer",
    years: { from: 2014, to: 2015 },
    detail: "Frontend for a security analytics product.",
  },
  {
    id: "hp-sitescope",
    org: "HP SiteScope",
    role: "FE Developer",
    years: { from: 2015, to: 2017 },
    // Detail from site-copy "Earlier work" (HP SiteScope clause only).
    detail:
      "Led the move of the core UI from a Java applet to an Angular 1.x web application and trained the web-UI team.",
  },
  {
    id: "playbuzz",
    org: "Playbuzz",
    role: "FE Developer",
    years: { from: 2017, to: 2018 },
    viaTikal: true,
    detail:
      "I designed and built a flexible video creator that let publishers produce viral videos quickly, with an architecture that allowed the creative team to work independently of engineering. I also designed infrastructure that was used across the product, with Node.js, Amazon SQS, Angular 1.x, SundaySky, and Cloudinary.",
  },
  {
    id: "guesty",
    org: "Guesty",
    role: "Fullstack Architect & Consultant",
    years: { from: 2018, to: 2019 },
    viaTikal: true,
    detail:
      "As the product grew, scale became the main problem. I helped move a large monolith toward distributed microservices: I designed and built the Webhooks service, a queue mechanism with RabbitMQ and RxJS, and the Availability service, which required a data migration and an algorithm rewrite. I also took end-to-end work across AngularJS and React.",
  },
  {
    id: "align",
    org: "Align Technologies",
    role: "FE Architect & Consultant",
    years: { from: 2019, to: 2020 },
    viaTikal: true,
    detail: "A web 3D viewer in React and Three.js.",
  },
  {
    id: "bigid",
    org: "BigID",
    role: "Full Stack Tech Lead & Consultant",
    years: { from: 2020, to: 2022 },
    viaTikal: true,
    detail:
      "I built enterprise-scale features in React and Node.js on a Kubernetes-based microservices architecture. A central contribution was a dashboard framework that let customers compose their own views from BigID data and from external sources, so they could see the information that mattered in one place.",
  },
  {
    id: "visitorg",
    org: "Visit.Org",
    role: "Full Stack Architect",
    years: { from: 2022, to: 2024 },
    detail: "Backend architecture in Node.",
  },
  {
    id: "elementor",
    org: "Elementor",
    role: "Full-Stack Tech Lead",
    viaTikal: true,
    detail:
      "I worked across three engineering teams. On the Store team I helped shape the purchasing experience, including the platform's shopping cart. On the Platform team I designed infrastructure, reusable services, and architectural foundations used by other teams. On the Sticklight team I focused on developer experience through agentic AI: development tools and agent workflows that speed delivery without lowering engineering quality. The stack I used there includes React and TypeScript on the front end, and Node.js with NestJS on the back end.",
  },
  {
    id: "conifers",
    org: "Conifers",
    role: "Frontend Architect",
    viaTikal: true,
    detail:
      "I led the design of a scalable front-end architecture, including a flexible dashboard framework, multi-tenant support, and reusable patterns for the team. The stack was Next.js, React, TypeScript, and Tailwind CSS, with Server Actions for client-server work, and a component library documented in Storybook.",
  },
  {
    id: "velora",
    org: "Velora",
    role: "AI Engineering Tech Lead, Mission Assistant",
    current: true,
    detail:
      "I lead full-stack engineering work on Mission Assistant, with a focus on secure, organization-specific AI answers that use complex customer data. That includes data-layer convergence, SQL access controls, and answer validation with Product, QA, and engineering. I designed an agentic development workflow that uses orchestrated cloud agents for implementation, self-review, and QA, under human oversight.",
  },
  {
    id: "tikal",
    org: "Tikal",
    role: "Agentic Platform Tech Lead",
    current: true,
    detail:
      "I lead agentic platform work: the tools, workflows, and architecture that let engineers and agents build together. I have been with Tikal since 2013, first as a JavaScript consultant to startups and enterprise teams, later as a group lead responsible for how the organization learned and applied new technology, and now in this role.",
  },
];

export const VIA_TIKAL_IDS = [
  "playbuzz",
  "guesty",
  "align",
  "bigid",
  "elementor",
  "conifers",
] as const;

export const MERGEABLE_BRANCH_COUNT = careerBranches.length;
