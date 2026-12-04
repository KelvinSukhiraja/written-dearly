import s from "./brand.module.css";

/** Written Dearly's supplied logo artwork, tinted with the current text colour.
 *  Decorative: the surrounding link or heading supplies the accessible name. */
export function BrandLogo({
  variant = "wordmark",
  className = "",
}: {
  variant?: "wordmark" | "mark";
  className?: string;
}) {
  return <span aria-hidden="true" className={`${s.logo} ${s[variant]} ${className}`} />;
}
