# Coastal reception QR layout — 23 October 2026

Owner reports a messy QR with its top cut off and clarified it is inside the Coastal invitation.

The generated sample QR itself was complete. Coastal had no dedicated pass styles: the image was left-aligned in a generic 40px-padded extra section, with cramped surrounding text, and the section inherited the general scroll reveal. At 320px, that padding also forces a 280px code to shrink. The exact reported iPhone failure was not independently reproduced.

Added a dedicated static `coastal-pass-section`, with the existing reception-pass link anchor, a centred light card, wrapped heading, explicit spacing, a square 280px contained image and a wrapping download button. A 20px section inset retains the full code width at 320px. The pass no longer participates in the generic extra-section animation. QR data, quiet zone, generator and shared dashboard/Classic pass remain unchanged.

Verified in motion-enabled Edge at 320×568, 390×667, 390×844, 402×874 and 1280×900, including DPR3/mobile/touch emulation. The QR renders 280×280 at every size with at least 24px separation from the heading, no section transform/opacity animation, no horizontal overflow or page errors. ZXing decoded screenshots of the actual rendered code at every size to the exact fictional token. This checks visible output, not just the original generated image. Scoped lint/formatting and whitespace checks pass. Evidence: `design-review/qr-pass-2026-10-23/`. Visually inspected the 390×667 screenshot. Isolated development fixture: `/dev/qr-pass`; no real guest response or arrival was written.

Physical iPhone Safari remains unverified. Local only; preserve the earlier pending textbox and invitation-options changes. Production build verification follows below.

Final verification: the isolated production Webpack build including TypeScript and generated routes passes with this correction and the prior pending invitation changes. No deployment performed.

## Deployed — 23 October 2026

Owner explicitly requested deployment. Released commit `0a63b52b18d89a3bd2365249ae6786efcd833374` through the existing main-branch Vercel integration. [Vercel reports successful production deployment](https://vercel.com/kelvinsukhirajas-projects/written-dearly/B4cSxFMvUytcd6pfYPx2eUDq7s45). Includes the textbox CSS underlines, selectable/custom dress-code palettes, bounded scrollable wishes, optional vendor/footer/logo/WA/IG settings and static centred QR pass layout. The exact scoped snapshot passed the production build including TypeScript, save/RSVP regressions and recorded responsive browser/QR screenshot-decoding checks. Public homepage/login return 200; development-only options/QR pages and a nonexistent invitation return 404; anonymous invitation editor access redirects to login. No live invitation settings, uploads, guest responses, arrivals, schema or infrastructure configuration were changed. Unrelated working changes remain local. Physical iPhone Safari confirmation remains outstanding.
