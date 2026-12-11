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
  className,
}: {
  bride: string;
  groom: string;
  artist?: string;
  className?: string;
}) {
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
      {artist ? <p>Song by {artist}</p> : null}
      <p>
        © {new Date().getFullYear()} {bride} &amp; {groom}. All Rights Reserved.
      </p>
    </div>
  );
}
