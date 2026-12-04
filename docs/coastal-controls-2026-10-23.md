# Coastal music control and countdown — 23 October 2026

Owner requested an icon-only play/pause button at the bottom left and reported question-mark image placeholders between countdown values on iPhone.

Implemented locally in `src/components/templates/coastal.tsx` and `coastal.css`: round 48px fixed bottom-left control with inline SVG play/pause icons, accessible action labels and safe-area spacing. Existing playback and rejection handling remain. Replaced the three external countdown SVG images with CSS borders attached to the last three countdown columns, removing image loading and fractional SVG sizing from these decorations. Empty/expired countdowns no longer retain orphan separator images.

Verification: scoped ESLint, CSS formatting and diff whitespace checks pass. Edge browser checks pass at widths 320, 390, 402 and 1280: all three divider borders, no separator image elements, no horizontal overflow, 48px bottom-left control, actual generated sample audio play/pause and rejected-playback fallback; no page errors. Screenshots are in `design-review/coastal-controls-2026-10-23/`. Visually inspected the 390px screenshot. Verification used an isolated temporary development fixture and intercepted generated WAV audio, removed afterward. Next.js's development-only toolbar was hidden because it overlaps this corner.

The full TypeScript check is blocked by unrelated errors in `design-review/coastal-content/release-editor.tsx`: unresolved `./media-upload` import and an implicit-any callback parameter. Preserved concurrent/unrelated work. No physical iPhone Safari test or deployment performed. The original iPhone-specific failure was not independently reproduced; removing external separator images addresses the reported broken-image symptom.

## Production release

At the owner's request, committed only coastal.tsx and coastal.css as `7b454d4aaec53644bcc40e1a527019bd1e18f034` and pushed to main. The exact release snapshot passes a production Webpack build, including TypeScript and generated routes. Initial Turbopack verification stalled in the nested snapshot; no production build configuration was changed. Unrelated local changes remain preserved. Vercel reports successful production deployment for commit `7b454d4`: https://vercel.com/kelvinsukhirajas-projects/written-dearly/FEV7jQP4aUFgkg6eaqgxnEfHbBh7. Production homepage/login return 200; the dev-only Coastal route and a nonexistent invitation return 404. Responsive layout/audio checks were local; physical iPhone Safari remains unverified.
