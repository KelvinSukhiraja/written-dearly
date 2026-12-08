export type LandingHero = "blooms" | "embossed";

/**
 * Which landing page the public site uses. Both are kept; change this one word to switch.
 *   "blooms"   striped lilies, curtained doorway, logo typeface
 *   "embossed" embossed tulip hero in the original serif, then calm cream sections
 * Compare them in development at /dev/hero.
 */
export const landingHero: LandingHero = "embossed";
