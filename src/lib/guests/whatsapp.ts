import { normalizeGuestPhone } from "./contact.ts";
// Never guess a country code for a local number.
export function whatsappPhone(value: string | null | undefined) {
  return normalizeGuestPhone(value)?.slice(1) ?? null;
}

export function invitationLink(
  origin: string,
  slug: string,
  token: string,
  pass = false,
) {
  const url = new URL(`/i/${encodeURIComponent(slug)}`, origin);
  url.searchParams.set("guest", token);
  if (pass) url.hash = "reception-pass";
  return url.toString();
}

export function publicShareOrigin(origin: string) {
  const url = new URL(origin);
  const host = url.hostname.toLowerCase();
  return (
    url.protocol === "https:" &&
    !(
      host === "localhost" ||
      host.endsWith(".localhost") ||
      host.endsWith(".local") ||
      host === "[::1]" ||
      /^127\./.test(host) ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    )
  );
}

/** The live website, for links made while testing on a computer. */
export const SITE_ORIGIN =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") || "https://www.writtendearly.com";

/**
 * Where guests' links point. The current address when it's the real site;
 * otherwise (localhost while testing) the live site, which shares the same
 * database, so the link still opens on a guest's phone.
 */
export function shareOrigin(current: string) {
  return current && publicShareOrigin(current) ? current : SITE_ORIGIN;
}

export function whatsappUrl(phone: string, message: string) {
  const number = whatsappPhone(phone);
  return number
    ? `https://wa.me/${number}?text=${encodeURIComponent(message)}`
    : null;
}

type MessageGuest = {
  name: string;
  invited_count: number;
  rsvp_attending_count?: number | null;
  private_link?: boolean;
};

/** The WhatsApp invitation text, used by the send window and the "Send all" queue. */
export function invitationMessage(guest: MessageGuest, coupleName: string, link: string, privateNote = "") {
  const keep = guest.private_link && privateNote ? `\n\n${privateNote}` : "";
  return `Hi ${guest.name}, we'd love you to celebrate our wedding with us!\n\n${coupleName}\nWe've reserved ${guest.invited_count} ${guest.invited_count === 1 ? "place" : "places"} for your invitation. Please open your personal link for the details and RSVP:\n${link}\n\nWe hope to see you there!${keep}`;
}

/** The wedding-day message that carries a guest's QR pass link. */
export function passMessage(guest: MessageGuest, coupleName: string, link: string, privateNote = "") {
  const keep = guest.private_link && privateNote ? `\n\n${privateNote}` : "";
  const count = guest.rsvp_attending_count ?? 0;
  return `Hi ${guest.name}, we're looking forward to seeing you at our wedding!\n\n${coupleName}\nYour RSVP is for ${count} ${count === 1 ? "person" : "people"}. Open your QR pass below and show it when you arrive. If your plans have changed, you can update your RSVP using the same invitation.\n${link}${keep}`;
}
