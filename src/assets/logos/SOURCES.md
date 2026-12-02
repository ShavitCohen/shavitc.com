# Career logo sources

Official artwork only: each company's own site, press kit, or Wikimedia (itself sourced from the company). Stored as downloaded, with light preparation (trim, transparent background, crop of a tagline). Monochrome treatment is applied at render time via `--logo-filter` in `src/app/theme.css`.

| id | Company | File | Source |
|---|---|---|---|
| tikal | Tikal | tikal.png | Official logo embedded in https://www.tikalk.com/_next/static/media/logo.0cc9df56.svg |
| velora | Velora | velora.svg | Official site https://www.joinvelora.com/ (`logo-gradient1.svg` on the Webflow CDN) |
| conifers | Conifers | conifers.png | Official site https://www.conifers.ai/wp-content/themes/conifers-v2/assets/img/conifers-logo.png |
| elementor | Elementor | elementor.svg | Official brand page https://elementor.com/logos/ (`Elementor-Pink-400x70-1.svg`) |
| visitorg | Visit.Org | visit-org.png | Official site logo on https://visit.org/ |
| bigid | BigID | bigid.png | Official site https://bigid.com/wp-content/uploads/2023/06/BigID-horizontal-white-header-300x156.png (also listed on https://bigid.com/pr-resources/) |
| align | Align Technologies | align.svg | Wikimedia File:Align_Technology_logo.svg, sourced from https://www.aligntech.com/. ViewBox cropped to the wordmark (tagline omitted at small size). |
| guesty | Guesty | guesty.png | Wikimedia File:Guesty_Website_Logo.jpg, sourced from https://www.guesty.com/. Navy background keyed out so the monochrome filter can tint the mark. |
| playbuzz | Playbuzz | playbuzz.svg | Wikimedia File:Playbuzz_Logo_(2016).svg, sourced from the official press kit https://publishers.playbuzz.com/press-kit/ (the 2016 mark, contemporary with the role). Current playbuzz.com appears to be a different property and was not used. |
| hp-sitescope | HP SiteScope | hp-sitescope.svg | Wikimedia File:HP_logo_2012.svg, the 2012 HP mark in use while SiteScope was an HP product; source cited on Commons is an official HP document. No separate official SiteScope wordmark was found. |
| my6sense | My6Sense | my6sense.png | Official site https://my6sense.com/templates/frontend/images/logo/logo-white.png |
| fortscale | Fortscale | — | No reliable official logo: fortscale.com is a parked domain, and there is no Wikimedia file. The site uses a typographic wordmark fallback. |

## Website links

Each logo is a link to the company's live homepage only when that URL was verified (WebFetch and Chromium) to still belong to the same company. Unlinked marks stay visible; they are just not anchors.

| id | Company | Link | Decision |
|---|---|---|---|
| tikal | Tikal | https://www.tikalk.com/ | Live Tikal site (title: “Tikal \| Your Agentic Engineering Partner”). |
| velora | Velora | https://www.joinvelora.com/ | Live Velora nonprofit-operations site. |
| conifers | Conifers | https://www.conifers.ai/ | Live Conifers AI SOC platform. |
| elementor | Elementor | https://elementor.com/ | Live Elementor site (`www.elementor.com` 301s here). |
| visitorg | Visit.Org | https://www.visit.org/ | Live Visit.org employee-engagement site (`visit.org` 301s here). |
| bigid | BigID | https://bigid.com/ | Live BigID site (WebFetch). Chromium from this environment hit Cloudflare; `www.bigid.com` 301s to the apex. |
| align | Align Technologies | https://www.aligntech.com/ | Live Align Technology corporate site. |
| guesty | Guesty | https://www.guesty.com/ | Live Guesty vacation-rental platform. |
| playbuzz | Playbuzz | — | No link. Current playbuzz.com is a quiz/personality-test property (Ex.co CDN), not the publisher platform from the role. |
| hp-sitescope | HP SiteScope | — | No link. There is no standalone SiteScope product URL (`/products/sitescope` does not resolve). The closest public page is OpenText Core Infrastructure Observability (https://www.opentext.com/products/core-infrastructure-observability), which mentions SiteScope as an integration. The mark on this site is the 2012 HP logo, so sending people to a different company's successor SaaS page would be misleading. |
| my6sense | My6Sense | https://my6sense.com/ | Live my6sense native-advertising DSP (`www.my6sense.com` 302s here). |
| fortscale | Fortscale | — | No link. fortscale.com / www.fortscale.com are parked (JS redirect to `/lander`, empty page). |


## Product logos

Official product artwork, stored as downloaded, with light preparation noted below. Brand colours stay in the asset; they are not CSS tokens.

| id | Product | File | Source |
|---|---|---|---|
| orbit-ticket | Orbit Ticket | orbit-ticket-logo.svg | Official logo pack https://www.orbit-ticket.com/brand, file `orbit-ticket-logo-color-on-light.svg` (mark + wordmark, color on light). The full-bleed white preview rectangle was removed so the artwork sits on this site's light `--bonus-bg` without a boxed plate. The dark wordmark and gold mark are otherwise unchanged. |
