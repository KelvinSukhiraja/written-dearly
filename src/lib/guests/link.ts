/** The secret end of a short personal link. See supabase/proposals/guest-link-codes.sql. */
const CODE = /(?:^|-)([2-9a-hjkm-z]{10})$/;

/** A guest's name as it reads in a link: "Daniel & Sofía" becomes "daniel-sofia". */
export function linkName(name: string) {
  const words = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f'’]/g, "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  let text = "";
  for (const word of words) {
    const next = text ? `${text}-${word}` : word;
    if (next.length > 32) break;
    text = next;
  }
  return text || words[0]?.slice(0, 32) || "";
}

/**
 * The last part of a guest's link, such as "tan-family-k7m4q2xp9r". Only the
 * code opens the invitation; the name is there to read, so it can change.
 */
export function guestSegment(name: string, code: string) {
  return [linkName(name), code].filter(Boolean).join("-");
}

/** The code at the end of a link, or null when there is none. */
export function linkCode(segment: string) {
  return segment.length <= 100 ? (CODE.exec(segment.toLowerCase())?.[1] ?? null) : null;
}
