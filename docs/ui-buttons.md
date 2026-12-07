# UI: buttons, links and labels

One rule keeps the site readable: **a filled or outlined square with a label is a button, an underline is a link, and plain text, a dot, a rule or a bullet is only a label.** Nothing that is not clickable may use a button's box.

The CSS lives at the end of `src/app/globals.css` ("Interactive system"). Colours stay in `src/app/theme.css` (the only colour file); the system reads `--ui-fg`, `--ui-ground`, `--ui-primary-bg`, `--ui-primary-fg` and `--ui-press-shadow`. Dark surfaces are the default. `.contact`, `.game__end`, `.game__detail` and `.bonus` switch the variables to ink on a light ground.

## Buttons

| Kind | Class | Look | Hover (fine pointer only) | Press |
| --- | --- | --- | --- | --- |
| Primary | `.btn.btn--primary` (also `.play__button--primary`, `.game__btn--primary`, `.game__btn--ink`, `.winner__btn--acid`) | filled: acid on dark, ink on light | gains a 4px hard shadow (6px on the hero action) | shadow drops, slightly dimmer |
| Secondary | `.btn.btn--secondary` (also `.play__button`, `.game__btn`, `.winner__btn`, `.motion-toggle`) | 2px outline | fills with the text colour, text takes the ground colour | nudges 1px |
| Icon | `.btn--icon` (`.levels__step`, `.mergeline__step`, `.game__close`) | 44px square outline | same as secondary | same as secondary |
| Hero action | add `.btn--xl` to a primary | 64px high, display type | 6px shadow | same |

Rules: minimum 44px target, square corners, 2px border, pixel type for UI buttons. Disabled buttons drop to 45% and ignore hover. Use `.btn__arrow` for a trailing arrow that slides on hover. New buttons use these classes, or join the grouped selectors; do not write a one-off button.

## Links

Text links are underlined (or, for icon plus label socials, underline on hover/focus). On hover the underline thickens and tightens; on dark grounds the text also turns acid. Hover on a social icon turns it acid on dark grounds. Links never get a border box.

## Labels (not clickable)

Section kickers, step numbers, the pipeline token ("Pull request", "Review"), the career facts and the "01 / 02 / 03" decision numbers are labels: plain mono or small type, a leading rule/dot/bullet, no border box, no fill, `cursor: default`, no hover. E2E (`labels that are not clickable do not look like buttons`) guards this.

## States and accessibility

- Focus: the global 3px `:focus-visible` ring (ink on light, acid on dark). Never remove it.
- Hover lives inside `@media (hover: hover) and (pointer: fine)`, so touch never gets a stuck hover; `:active` works everywhere.
- `prefers-reduced-motion: reduce` removes transitions (global rule) and the arrow slide.
