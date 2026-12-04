# Coastal invitation — Figma implementation

## Viewport and opening button correction — 22 October 2026

User requested a clearer mobile opening button and one-screen heights for the closed invitation and revealed hero. Both now use 100dvh (100vh fallback), replacing the fixed 874px height. The opening button has a solid brown background, cream text, 13px type and a 44px touch target. Compact screens use smaller portrait spacing; the decorative frame follows the card height. Overflow remains scrollable for unusually long greetings or short screens.

Verified locally in Edge at 320×568, 390×844, 402×874 and 1280×900 with the production-preview fixture: opening and hero match viewport height, opening button is visible without scrolling, opening transition works with reduced motion, and no page errors occurred. Reviewed mobile screenshots in design-review/coastal-figma/viewport-*.png. CSS formatting passed. No deployment performed.

Source: https://www.figma.com/design/3C0yYAlzF44FnaevtIemRP/Wedding-Invitation?node-id=0-1

Figma MCP context and screenshots retrieved for opening (1:2), home (17:43), couple (18:91), countdown (18:123), details (19:166), RSVP (22:308), gallery (23:481), gift (23:520), wishes (24:669), footer (24:701), menu (24:713). Original 402px mobile composition; desktop keeps a centred invitation column.

Implement as a second renderer named Coastal, preserving Classic. Reuse existing RSVP submission, guest allowance, event visibility and QR pass components. Opening, navigation, photo lightbox and gift copy controls are interactive. Names/photos/events stay dynamic. Figma's account information and example wishes belong only in an isolated design reference, not as defaults for couples.

Initial font gap resolved: the user supplied Awesome Serif and Gotham in public/fonts. The renderer loads AwesomeSerif-Regular, AwesomeSerifItalic-Regular and Gotham Book. Per-event attendance and public wishes are not supported by the approved live data/privacy model. Do not silently publish private messages or pretend to save per-event attendance. Live template catalog registration requires a separate checkpoint; the insert is prepared without applying it.

Artwork downloaded using Figma-provided URLs and curl; manifest in design-review/coastal-figma/assets.json. Do not reference temporary URLs at runtime. No schema, policy or published invitation changes authorized here.

## Implementation and verification

- New scoped Coastal renderer and design metadata; Classic remains available. Owner-only preview now resolves the selected renderer and accepts a supported design override without saving it. Design picker exposes a Coastal preview while catalog registration is pending.
- Reference page: `/dev/coastal` (development only). Uses the supplied design's names/photos, fictional guest wishes and a dummy bank account. `?mode=preview` exercises production preview with three gallery images; `?mode=empty` exercises incomplete details. These routes do not submit responses.
- Production reuses ClassicRsvp (private guest response, allowance/deadline/closed handling), YouTube playback and reception pass. The Figma per-event response fields, bank copy card and public wish wall are reference-only pending data model/consent work. Existing generic gift/detail text remains visible in production without guessing account numbers. Social links without supplied destinations are replaced by Written Dearly and Back to top.
- Downloaded original SVG dimensions preserved; photos use next/image optimization. Gallery height fits fewer than ten photos. Photo assets and three local font faces loaded in browser.
- Browser checked at 320×740, 402×874 and 1280×900: portrait column, no horizontal document overflow, opening/menu, anchor navigation, local RSVP yes/no and party count, safe preview message, lightbox next/Escape, gift copy success, empty details. No browser console errors observed. No real RSVP submitted or invitation shared.
- Production build passed after retrying outside the Windows filesystem sandbox. TypeScript passed after final renderer/fixture changes; targeted ESLint passed. No live database change or catalog insertion performed.

## GSAP motion pass

User requested animations suited to the design. Added a 1.15-second opening-card reveal, a quiet 0.8-second opening dissolve, slow 4% photo settling, gently staggered names, one-time scroll entrances (18px, 0.95 seconds), portrait reveals and a short stagger in the menu. No looping motion, scroll pinning or scroll interception. Native scrolling, form behavior and the original composition remain intact.

The motion hook uses scoped useGSAP cleanup and gsap.matchMedia. Reduced-motion mode leaves all content visible and removes the opening immediately; switching preferences reverts active motion. Focusing a control completes its enclosing reveal. Resize/font changes refresh section positions; route changes clean up observers, listeners and ScrollTriggers. Reference: https://gsap.com/docs/v3/GSAP/gsap.matchMedia()/

## Expanded motion and parallax

At the user's request, added scroll-linked photo parallax to the cover, portraits and gallery: clipped images overscan by 12–14% and travel from -3% to +3%, with eased scrub catch-up. The hero title moves independently by 36px; the botanical illustration drifts 48px and rotates four degrees through its section. Added a countdown entrance and subtle pointer-only hover shadows. All new effects participate in reduced-motion cleanup; no scroll pinning, hijacking or infinite loops. Browser checks confirmed changing hero/portrait transforms, independent title movement, completed opening removal, and no console warnings/errors. Existing data behavior and live activation status are unchanged.

## Gallery viewer redesign

Replaced the generic cream dialog with a dedicated full-screen charcoal photo viewer. The image uses contain sizing with a restrained editorial header, discreet caption, counter, circular navigation and a close control. Mobile controls stay below the image and within safe areas. Supports arrow keys, Escape, horizontal touch swipes, loading/error messages and reduced-motion-aware image reveals. Native modal focus containment, scroll locking and focus restoration remain intact. Browser checks covered desktop and 390×844 layout, next/previous keyboard controls, Escape/focus restoration and viewport bounds. No console errors observed. Shared application dialogs are unchanged.

## Catalog registration (completed 22 October 2026)

Applied `supabase/proposals/register-coastal-template.sql` live with explicit user approval. A follow-up query under the authenticated role confirmed Classic and Coastal are active and visible. No existing invitation selection, guest data, schema or policy changed. Browser selection/save was not exercised in this checkpoint. Full public wishes/per-event attendance/gift account editing remain separate feature decisions.

Deployment: the viewport/button correction was released on 22 October 2026 as commit `346ebab52a565ab19340c5cc67138efe410cbf7c`. Vercel reported success and the production homepage returned HTTP 200. Responsive visual verification was local; no live personal invitation was inspected.

## Button and scroll follow-up — 22 October 2026

The user requested the original opening button with only a slightly thicker border. Restored its transparent background, small type, padding, radius and invisible expanded touch target; border increases from 0.5px to 1px. This supersedes the solid-button treatment above.

The main hero uses 100svh so browser toolbar collapse does not resize it mid-scroll and shift the second section. The closed opening retains 100dvh. Hero photo animation is clipped at its section boundary. A browser viewport-resize inspection of the previous version showed a 100px height change shifting the next section by 100px at the same scroll offset. Actual mobile address-bar behavior cannot be fully reproduced by desktop viewport resizing and still needs phone confirmation.

Verification: Edge checks passed at 320×568, 390×844 and 1280×900 with motion enabled: original button styles plus 1px border, opening dismissal, repeated forward/backward scrolling, viewport-height hero, visible couple section and no page errors. CSS formatting and diff whitespace checks passed. Evidence: outlined-opening-*.png and scroll-fixed-*.png in design-review/coastal-figma. Changes remain local pending deployment.

## Flicker/overlap correction — 23 October 2026

User clarified that photos/text flicker or overlap when entering the second section. Removed scaling from the hero clipping frame, retained parallax on the image inside it, and removed the redundant animated portrait clip-path while preserving article entrances. Together with section clipping, this keeps moving imagery within fixed boundaries. Restored outlined button and stable hero sizing remain included.

Final verification and release: motion-enabled Edge checks passed at 320×568, 390×844 and 1280×900; no page errors. Scoped ESLint, CSS formatting and diff whitespace checks passed. Commit c656121 was deployed successfully through Vercel on 23 October 2026: https://vercel.com/kelvinsukhirajas-projects/written-dearly/2WZGwsdCWYZMFzNMjZUWx8mTaEkE. Real-phone rendering remains unverified.

## Music and countdown correction — 23 October 2026

Implemented the owner-requested bottom-left icon-only play/pause control with safe-area spacing and replaced countdown divider images with CSS borders. Edge checks pass at 320/390/402/1280px, including audio playback, pause and denied-playback fallback. Scoped lint/formatting pass. Full TypeScript check has unrelated saved-editor-copy errors. Local only; physical iPhone Safari remains unverified. See [verification checkpoint](coastal-controls-2026-10-23.md).

Deployment follow-up: Vercel reports successful production deployment for commit `7b454d4`: https://vercel.com/kelvinsukhirajas-projects/written-dearly/FEV7jQP4aUFgkg6eaqgxnEfHbBh7. Production homepage/login return 200; the dev-only Coastal route and a nonexistent invitation return 404. Responsive layout/audio checks were local; physical iPhone Safari remains unverified.

## RSVP textbox underlines — 23 October 2026

Replaced half-pixel SVG background underlines with 1px CSS borders and explicit native appearance resets. Mobile/high-density and desktop Edge checks, CSS formatting and exact production build including TypeScript pass. CSS-only correction is staged, not deployed: automatic approval review requires explicit deployment approval for this follow-up. Physical iPhone Safari remains unverified. See [checkpoint](coastal-textbox-2026-10-23.md).

## Palette, scrollable wishes and vendor footer — 23 October 2026

Implemented configurable dress-code swatches, bounded accessible wishes scrolling and the Figma-style optional vendor/logo/WA/IG footer. Four palette presets and custom colours are editable; existing settings/save/upload workflows are preserved, with logo-specific sizing. Exact scoped build, save-boundary regressions and responsive/motion/browser checks pass. Local only, no live saves or deployment. See [checkpoint](coastal-options-2026-10-23.md).

## Reception QR layout — 23 October 2026

Added a dedicated static QR pass section, centred card, full-width square image and clear title/image/copy spacing. Removes the pass from generic section reveals; existing payload and quiet zone remain intact. Motion-enabled checks at 320×568, 390×667, 390×844, 402×874 and 1280×900 pass, with rendered QR screenshots decoded correctly. Local only; physical iPhone Safari remains unverified. See [checkpoint](coastal-qr-2026-10-23.md).

## Pending fixes deployed — 23 October 2026

Owner explicitly requested deployment. Released commit `0a63b52b18d89a3bd2365249ae6786efcd833374` through the existing main-branch Vercel integration. [Vercel reports successful production deployment](https://vercel.com/kelvinsukhirajas-projects/written-dearly/B4cSxFMvUytcd6pfYPx2eUDq7s45). Includes the textbox CSS underlines, selectable/custom dress-code palettes, bounded scrollable wishes, optional vendor/footer/logo/WA/IG settings and static centred QR pass layout. The exact scoped snapshot passed the production build including TypeScript, save/RSVP regressions and recorded responsive browser/QR screenshot-decoding checks. Public homepage/login return 200; development-only options/QR pages and a nonexistent invitation return 404; anonymous invitation editor access redirects to login. No live invitation settings, uploads, guest responses, arrivals, schema or infrastructure configuration were changed. Unrelated working changes remain local. Physical iPhone Safari confirmation remains outstanding.
