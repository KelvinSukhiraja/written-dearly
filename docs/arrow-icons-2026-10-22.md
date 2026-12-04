# Consistent arrow icons — 22 October 2026

Owner reported emoji-like arrows in the landing navbar/footer login links, invitation previews and invitations. All navigation/action arrow glyphs in application React components now use a shared decorative SVG, inheriting text size and color without platform emoji/font substitution. Existing custom landing CTA SVGs remain intact.

Covered controls: navbar/footer login, back to top, invitation open/skip, map/detail links, RSVP submit/update, gallery previous/next, pass download, owner preview/full-page links and related dashboard navigation. Labels, destinations and pending behavior are preserved. Preview back-link spacing and responsive navbar icon dimensions are explicit.

Verification: TypeScript passes; targeted ESLint has zero errors and eight existing image warnings. Headless Edge checked landing, fictional invitation and editor at 1440px and 390px: no visible text arrow glyphs, SVG icons present and no horizontal overflow. Screenshots are in `design-review/arrow-icons-2026-10-22/`; desktop footer and mobile invitation opening were visually inspected. Local implementation only; no deployment performed. Historical design prototypes and the separate email template were preserved.

## Arrow icons deployed — 22 October 2026

Pushed commit `cc246b2e006ccaedbc27165fa5545de3e79c3a32` through the existing main-branch Git integration. Vercel reports success for deployment [23YjvH9KE861nLhYTAJHkpoSv3AJ](https://vercel.com/kelvinsukhirajas-projects/written-dearly/23YjvH9KE861nLhYTAJHkpoSv3AJ). Production: https://written-dearly.vercel.app. Only the arrow icons, their scoped replacements/spacing and the arrow checkpoint were committed; unrelated local work was preserved.

Live anonymous Edge checks pass at 1440px and 390px: both navbar/footer login arrows are SVGs, no visible text arrows or horizontal overflow, and login navigation reaches the sign-in form. Evidence: `design-review/arrow-icons-2026-10-22/live-header-*.png` and `live-footer-*.png`. Invitation/owner controls were verified with local fictional fixtures; no live guest data was accessed.
