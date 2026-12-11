import { BrandLogo } from "@/components/brand";

/**
 * The credit lines every invitation ends with, whatever the design: the Written Dearly
 * logo (drawn in the footer's own text colour), the song when one is playing, and the
 * couple's copyright. Always shown; there is no setting for it.
 */
export function InvitationCredits({
  bride,
  groom,
  artist,
  song,
  className,
}: {
  bride: string;
  groom: string;
  artist?: string;
  /** The song's title; the editor's placeholder title is not shown. */
  song?: string;
  className?: string;
}) {
  const title = song && song !== "Our soundtrack" ? song.trim() : "";
  const songLine =
    title && artist
      ? `Song: “${title}” by ${artist}`
      : artist
        ? `Song by ${artist}`
        : title
          ? `Song: “${title}”`
          : "";
  return (
    <div className={`invitation-credits ${className ?? ""}`}>
      <a
        className="invitation-credits-maker"
        href="https://www.writtendearly.com"
        target="_blank"
        rel="noreferrer"
        aria-label="Made by Written Dearly"
      >
        <span>Made by</span>
        <BrandLogo className="invitation-credits-logo" />
      </a>
      {songLine ? <p>{songLine}</p> : null}
      <p>
        © {new Date().getFullYear()} {bride} &amp; {groom}. All Rights Reserved.
      </p>
    </div>
  );
}
