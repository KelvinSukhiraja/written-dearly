# Vercel deployment

## Per-event RSVP — 23 October 2026

Owner approved the reviewed database update, deployment and enabling the setting. Supabase migration `event_rsvp_per_party` succeeded. Scoped release `9da143a4cef75446ac9c1430ccd3860eb7653599` and compatibility follow-up `32ea0f76fecdc553857972ef2c440e28f7e3c0c3` deployed successfully; final [Vercel deployment](https://vercel.com/kelvinsukhirajas-projects/written-dearly/CsoxWUH6zdBFEV9cNHNcSTrtXaNG). Event attendance is enabled on the owner's existing published invitation. Other theme content and guest replies are preserved.

Built the exact staged release in an ignored copy, excluding unrelated local gallery/sidebar/session work. Hosted anonymous RPC checks used synthetic rows inside a rolled-back transaction; no real response or message was sent. Fresh owner preview shows all three choices, and live invitation access still requires a personal link for replies. Original editor tab's unsaved music edits were preserved; older editor payloads cannot silently clear the newly enabled flag. Details and evidence: `docs/event-rsvp-2026-10-23.md` and `design-review/coastal-content/event-rsvp-*.png`.

## Arrow icons deployed — 22 October 2026

Pushed commit `cc246b2e006ccaedbc27165fa5545de3e79c3a32` through the existing main-branch Git integration. Vercel reports success for deployment [23YjvH9KE861nLhYTAJHkpoSv3AJ](https://vercel.com/kelvinsukhirajas-projects/written-dearly/23YjvH9KE861nLhYTAJHkpoSv3AJ). Production: https://written-dearly.vercel.app. Only the arrow icons, their scoped replacements/spacing and the arrow checkpoint were committed; unrelated local work was preserved.


## Editorial landing release — 22 October 2026

Deployed the owner-requested studio landing page from commit `6e18ab7` through the existing main-branch Git integration. Vercel reports success for deployment [EoGovMfnELTSK7kWVQxmezWLGG5e](https://vercel.com/kelvinsukhirajas-projects/written-dearly/EoGovMfnELTSK7kWVQxmezWLGG5e). Public production URL: https://written-dearly.vercel.app.

Live anonymous browser verification confirms the new headline, imagery, monogram seal and account links render. The primary signup link opens the existing signup form, and the login route remains available. Only the homepage, its scoped landing component/styles and its design record were committed. Existing unrelated dashboard and configuration edits remain local. No credentials submitted, messages sent, live data or environment configuration changed. Earlier notes describing the intentionally blank homepage are superseded by this release.


## Login height correction — 22 October 2026

Deployed commit `93ffe68` through the existing Git integration. Vercel reports success for deployment `7Qv4FN2Dc9iyffDEbWQvP3i2yAko`. Live login height checks pass at 1440×900, 1366×768, 1280×600, 1024×600, 768×600, 390×667, 375×667, 390×844 and 320×568. Both primary form actions stay in view; short landscape login/signup can still scroll to every control. See `docs/auth-height-2026-10-22.md` and `design-review/auth-2026-10-21/height-live-*.png`. Production build and targeted verification-script lint pass. No auth/data/environment changes.

## Login and favicon release — 22 October 2026

At the owner's request, pushed commit `677ad04cdc4748346ab0d6126bf08e5dee4a836f` to `main` through the existing Git integration. Vercel reports success for deployment [GDN5VTMfKXA1PPx5DUvFNcTwmmbE](https://vercel.com/kelvinsukhirajas-projects/written-dearly/GDN5VTMfKXA1PPx5DUvFNcTwmmbE). The current production login is https://written-dearly.vercel.app/login.

Live anonymous Edge checks pass login/signup at 1440px and 390px: supplied C/M marks, dashboard palette, no horizontal overflow and no page errors. Favicon, app icon and Apple touch icon return 200 and their SHA-256 hashes exactly match the committed assets. Anonymous dashboard access still redirects to login; `/dev/review` returns 404. Evidence: `design-review/auth-2026-10-21/production-login-1440.png` and `production-login-390.png`; runner: `scripts/verify-auth-production.mjs`. No credentials were entered, live guest records changed, messages sent, or schema/auth/environment configuration altered.

## Original hosting — 21 October 2026

Requested: host the existing Written Dearly application on Vercel so guests can open public HTTPS invitation links and owners can use manual WhatsApp sharing.

## Scope

Deploy the current Next.js application with existing Supabase backend. No database migrations, template registrations, SMTP setup or WhatsApp Business activation are part of this hosting step. Preserve the intentionally blank homepage; use `/login` or `/dashboard` to enter the management application.

## Project settings

- Repository: `KelvinSukhiraja/written-dearly` (for Git-based deployment).
- Framework: Next.js. Root: repository root.
- Install: `npm ci`. Build: `npm run build`. Output: framework default; do not use static export or `out`.
- Use the normal server-capable Vercel deployment: authentication, RSVP, owner actions and webhooks require the Next.js server runtime.
- `.vercelignore` excludes local secrets, dependencies, build caches, reference archives, review artifacts, SQL proposals and verification scripts from CLI uploads. It does not replace Git ignore rules or remove files from Git history.
- Current hosting and WhatsApp validation changes were committed and pushed before deployment. Production is built from `main`, commit `77f62f57db94edeab80713f6970b2c9f4e49adc4`.

## Initial environment

Set the existing values through Vercel environment settings before the build:

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Existing hosted Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Existing browser-safe publishable/anon key |
| `APP_URL` | Final public HTTPS production origin |
| `WHATSAPP_ENABLED` | `false` |
| `WHATSAPP_TEMPLATE_APPROVED` | `false` |

Do not upload `.env.local` or copy unrelated SMTP/WhatsApp/backend secrets as part of initial hosting. The manual sharing flow needs no WhatsApp API credentials. Public-prefixed Supabase values are embedded at build time, so set them before building and redeploy after changing them.

## Auth and access

After the domain exists, review Supabase Auth Site URL and redirect allowlist for the exact production origin and `/auth/callback`. Preserve localhost entries used for development. Changes to hosted auth configuration are a separate security checkpoint under AGENTS.md; do not silently expand wildcard access. Email confirmation/auth callback paths need verification against the hosted origin.

Guest invitation routes must be accessible without a Vercel account. Verify deployment protection behavior before sharing a guest link; use the intended public production domain. Review any protection changes before applying them.

## Verification before announcing the hosted site

1. Successful Vercel build and deployment with final environment values.
2. `/` remains intentionally blank; `/login` renders and anonymous `/dashboard` redirects to login.
3. Owner login works against the intended Supabase project; inspect existing data without creating guests or sending messages.
4. Published invitation opens on the public HTTPS domain and draft/private pages remain protected.
5. Guests → Invite → Open WhatsApp becomes available for a published invitation with a valid international guest phone and token. Inspect the prepared link without sending a real message.
6. Personal RSVP, QR display and media URLs use the hosted site as intended. Real RSVP writes/check-ins or test messages require a controlled test scope.

## Current checkpoint

Deployed successfully to **https://written-dearly.vercel.app** in `kelvinsukhirajas-projects/written-dearly` after owner sign-in. Deployment `dpl_4BrNKajekGKK68QqfWEKt7JCGRE9` is Ready, Production, Current. The owner-facing entry is https://written-dearly.vercel.app/login; the homepage remains intentionally blank.

Configured the existing browser-safe Supabase URL/key, `APP_URL=https://written-dearly.vercel.app`, and both WhatsApp activation switches as false for Production and Preview. No backend secret, SMTP setup, Meta connection, live schema or Supabase Auth setting was changed. The Git integration is connected to the existing repository; pushes to `main` now trigger production deployments.

The first cloud build failed because an unanchored `supabase` exclusion also removed `src/lib/supabase`. Commit `77f62f5` anchors directory exclusions to the repository root. An ignore-pattern check confirms application helpers/assets are retained while root secrets, SQL and reference projects are excluded. The corrected Vercel build passed in 48 seconds.

Anonymous hosted checks passed: `/`, `/login`, `/signup` return 200; `/dashboard` returns 307 to the application login; `/dev/review` and an invalid invitation slug return 404; an invalid webhook verification returns 403. The login page renders in the browser without a Vercel account gate. Screenshot: `design-review/vercel-deployment/production-ready.png`.

Authenticated owner login, a valid hosted personal invitation, RSVP writes and real WhatsApp sending were not exercised in this hosting pass. Supabase email-confirmation Site URL/redirect configuration retains its separate review checkpoint. No test guests or messages were created.

The current local production build passed on 21 October 2026, including compilation, TypeScript, page-data collection and static generation. Existing `.env.local` is ignored by Git and explicitly excluded from CLI uploads. No application source changes were needed for hosting preparation.

References: [Next.js on Vercel](https://vercel.com/docs/frameworks/full-stack/nextjs), [Vercel environment variables](https://vercel.com/docs/environment-variables), [CLI upload exclusions](https://vercel.com/docs/deployments/vercel-ignore).

## Coastal viewport release — 22 October 2026

Deployed commit `346ebab52a565ab19340c5cc67138efe410cbf7c` through the existing main-branch Git integration. Vercel reports success for deployment https://vercel.com/kelvinsukhirajas-projects/written-dearly/131jnYrnhyCU7eWqpGjrDbyjZGcW. Production homepage returns HTTP 200. Only coastal.css was committed: viewport-height opening/hero and the larger, solid opening button. Other local work remains uncommitted. Local responsive checks are recorded in the Coastal design notes; no valid live personal invitation was used for a post-deployment visual check.

## Coastal button and animation follow-up — 23 October 2026

Vercel reports successful production deployment for commit c656121: https://vercel.com/kelvinsukhirajas-projects/written-dearly/2WZGwsdCWYZMFzNMjZUWx8mTaEkE. Restores the original transparent button with a 1px border, stabilizes hero height, clips the hero section, and removes overlapping frame-scale/portrait-crop animations. Only coastal.css and coastal-motion.ts were committed. Local motion-enabled browser checks and scoped lint/format checks passed; real phone verification remains outstanding.

## Coastal music and countdown release — 23 October 2026

Vercel reports successful production deployment for commit `7b454d4`: https://vercel.com/kelvinsukhirajas-projects/written-dearly/FEV7jQP4aUFgkg6eaqgxnEfHbBh7. Production homepage/login return 200; the dev-only Coastal route and a nonexistent invitation return 404. Responsive layout/audio checks were local; physical iPhone Safari remains unverified. Only the two Coastal source files were committed; other local work was preserved. Exact scoped production Webpack build including TypeScript passes.

## Coastal options and mobile fixes — 23 October 2026

Owner explicitly requested deployment. Released commit `0a63b52b18d89a3bd2365249ae6786efcd833374` through the existing main-branch Vercel integration. [Vercel reports successful production deployment](https://vercel.com/kelvinsukhirajas-projects/written-dearly/B4cSxFMvUytcd6pfYPx2eUDq7s45). Includes the textbox CSS underlines, selectable/custom dress-code palettes, bounded scrollable wishes, optional vendor/footer/logo/WA/IG settings and static centred QR pass layout. The exact scoped snapshot passed the production build including TypeScript, save/RSVP regressions and recorded responsive browser/QR screenshot-decoding checks. Public homepage/login return 200; development-only options/QR pages and a nonexistent invitation return 404; anonymous invitation editor access redirects to login. No live invitation settings, uploads, guest responses, arrivals, schema or infrastructure configuration were changed. Unrelated working changes remain local. Physical iPhone Safari confirmation remains outstanding.
