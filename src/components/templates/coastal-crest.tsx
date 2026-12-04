const ART = "/invitation-art/coastal/";

function initial(name: string | null) {
  // Array.from keeps letters outside the basic plane whole; NFC keeps accents on.
  return (Array.from(name?.normalize("NFC").trim() ?? "")[0] ?? "").toUpperCase();
}

/** The Coastal crest with the couple's own initials, groom first as on the cover. */
export function CoastalCrest({
  groom,
  bride,
  light,
}: {
  groom: string | null;
  bride: string | null;
  light: boolean;
}) {
  const letters = [initial(groom), initial(bride)].filter(Boolean);
  // Keeps the menu button on the right before names are added.
  if (!letters.length) return <span />;
  // The original interlocked artwork spells C and M, so only they can use it.
  const interlocked = letters.join("") === "CM";
  const size = letters.length === 1 ? 250 : 190;
  return (
    <span
      className="coastal-crest"
      role="img"
      aria-label={`${letters.join(" and ")} wedding monogram`}
    >
      {interlocked ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`${ART}${light ? "logo-light.png" : "logo-dark.png"}`} alt="" />
      ) : (
        <>
          <span className="coastal-crest-frame" />
          <svg viewBox="0 0 405 500" aria-hidden="true">
            <text x="202" y={250 + size * 0.35} fontSize={size} textAnchor="middle">
              {letters.join("")}
            </text>
          </svg>
        </>
      )}
    </span>
  );
}
