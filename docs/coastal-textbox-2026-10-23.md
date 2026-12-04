# Coastal textbox underlines — 23 October 2026

Owner reports textbox lines missing on iPhone but visible on desktop. The Coastal RSVP overrides its native bottom border with an external SVG background measuring only 0.5px high. The same decoration is used on full name, dietary notes and wishes fields in both the reference and live forms.

Replaced image underlines with 1px CSS bottom borders and explicit appearance resets. Removed the decorative SVG textarea resize handle; native desktop resizing remains available. Existing layout, input labels, select styling, checkbox choices, focus styling and submission behavior are preserved. This removes external image loading and fractional SVG height from the field underline; the original failure was not reproduced on a physical iPhone.

Verification: CSS formatting and scoped diff whitespace checks pass. Edge checks pass at 320px/DPR2, 390px/DPR3, 402px/DPR3 and 1280px/DPR1. All three fields have solid 1px CSS borders, no background image and no native appearance. Blocked old SVG requests do not affect the lines. Dietary/wishes text entry and focus pass; no page errors or horizontal overflow. Screenshots: `design-review/coastal-textbox-2026-10-23/`. Visually inspected the 390px screenshot. Sample preview only; no real replies saved.

WebKit runtime is unavailable locally. Physical iPhone Safari remains unverified. The scoped production build and deployment results follow below.

## Release checkpoint

The exact CSS-only snapshot at `.next/coastal-textbox-release` passes a production Webpack build, including TypeScript and all generated routes. Only `src/components/templates/coastal.css` is staged. Automatic approval review rejected the attempted commit/push command before execution because the previous deployment authorization was for the preceding controls release and explicit approval is required for this new production push. No follow-up commit or deployment occurred. Awaiting the owner's explicit deployment approval; no workaround attempted.

## Deployed — 23 October 2026

Owner explicitly requested deployment. Released commit `0a63b52b18d89a3bd2365249ae6786efcd833374` through the existing main-branch Vercel integration. [Vercel reports successful production deployment](https://vercel.com/kelvinsukhirajas-projects/written-dearly/B4cSxFMvUytcd6pfYPx2eUDq7s45). Includes the textbox CSS underlines, selectable/custom dress-code palettes, bounded scrollable wishes, optional vendor/footer/logo/WA/IG settings and static centred QR pass layout. The exact scoped snapshot passed the production build including TypeScript, save/RSVP regressions and recorded responsive browser/QR screenshot-decoding checks. Public homepage/login return 200; development-only options/QR pages and a nonexistent invitation return 404; anonymous invitation editor access redirects to login. No live invitation settings, uploads, guest responses, arrivals, schema or infrastructure configuration were changed. Unrelated working changes remain local. Physical iPhone Safari confirmation remains outstanding.
