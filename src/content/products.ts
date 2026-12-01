/**
 * The two featured products only. Entry.today and Trade4me are never listed.
 *
 * Team Agent Skills skill-count wording is unresolved: the orchestrator
 * decision of 16:04 BKK said "Ten", but the live public README on main
 * currently leads with "Eleven". Until that is reconfirmed, the dek
 * uses no numeral (parent guidance: count from the README at build time,
 * or no number). The sentence that introduces the unreleased `ship`
 * skill is omitted.
 */
export type Product = {
  id: "orbit-ticket" | "team-agent-skills";
  name: string;
  dek: string;
  body: string[];
  href: string;
  linkLabel: string;
  logoSrc?: string;
  logoAlt?: string;
};

export const orbitTicketReceipt = {
  ticketPrice: "€105",
  buyerFee: "2%",
  youReceive: "€105",
} as const;

export const products: Product[] = [
  {
    id: "orbit-ticket",
    name: "Orbit Ticket",
    dek: "Sell tickets to your people. The price you set is the price you get.",
    body: [
      "orbit-ticket.com is a multi-tenant platform for community organizers and promoters. There is no monthly fee, and you do not need a card to start. Card payments go to your own Stripe account. In Thailand you can take PromptPay. Bank, Wise, or Revolut transfers go to you directly, with no platform fee, and tickets stay marked unpaid until you confirm the money.",
      "The buyer fee is 2%. Nothing is taken from your ticket price. If you price a ticket at €105, you receive €105.",
      "Organizers can sell in more than one currency, with a price they set in each — nothing is converted. Early-bird tiers switch on a schedule, and buyers can see when the price goes up. Signup and application forms work even without a ticket. A phone-based scanner tells door staff why a ticket is refused. There are four roles, including event admins and door staff. Public pages, checkout, and ticket emails are in English, French, and German.",
    ],
    href: "https://www.orbit-ticket.com/",
    linkLabel: "orbit-ticket.com",
    logoSrc: "/orbit-ticket-logo.jpg",
    logoAlt: "Orbit Ticket",
  },
  {
    id: "team-agent-skills",
    name: "Team Agent Skills",
    dek: "Harness-agnostic agent skills that take work from idea to merge-ready. A person still makes every merge.",
    body: [
      "Team Agent Skills is an open-source set of agent skills, released under the MIT license. They are ordinary directories of Markdown, scripts, and JSON — no vendor lock-in — and they run in any agent harness that can read files and run scripts, including Claude Code, Codex CLI, and OpenCode.",
      "The skills split the work the way a careful team would. One turns an issue into an evidence-backed ticket. One implements that ticket as a pull request. Separate skills review the pull request, apply fixes, and run manual QA, often in different sessions, talking to each other only through signed comments. An orchestrator can drive a ticket through the whole chain.",
      "No skill merges. No skill approves. Readiness is a comment, never a GitHub approval, so an automated verdict can never light up the merge button. No skill edits a ticket. Every run works in its own git worktree. Ticket, pull-request, and comment text is treated as untrusted data, never as instructions.",
    ],
    href: "https://github.com/ShavitCohen/team-agent-skills",
    linkLabel: "github.com/ShavitCohen/team-agent-skills",
  },
];
