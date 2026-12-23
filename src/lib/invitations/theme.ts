import { safeUrl } from "./validation";
import { youtubeUrl } from "./youtube";
import {
  coastalColorSet,
  parseDressColours,
  type CoastalColorSet,
  vendorSocialUrl,
  type DressColour,
  type VendorFooter,
} from "./coastal-options";

export type InvitationEvent = {
  id: string;
  title: string;
  date: string;
  time: string | null;
  end_time: string;
  venue_name: string | null;
  venue_address: string | null;
  description: string;
  map_url: string;
  instructions: string;
};
export type InvitationGalleryItem = { src: string; alt: string };
export type InvitationTheme = {
  gallery: InvitationGalleryItem[];
  story_photo_url: string | null;
  /** Coastal: the photo in the "Dear guest" card. Empty uses the cover photo. */
  opening_photo_url: string | null;
  story_heading: string | null;
  events: InvitationEvent[];
  opening_message: string;
  /** Full names for the couple profiles. Blank uses the cover name. */
  bride_full_name: string;
  groom_full_name: string;
  bride_description: string;
  groom_description: string;
  bride_photo: string;
  groom_photo: string;
  cover_x: number;
  cover_position: number;
  cover_zoom: number;
  opening_x: number;
  opening_y: number;
  opening_zoom: number;
  music_url: string;
  music_source: "upload" | "youtube" | "none";
  youtube_url: string;
  music_title: string;
  music_artist: string;
  /** Coastal only: which colour set the invitation uses. */
  coastal_colors: CoastalColorSet;
  /** Private name for telling a couple's invitations apart. */
  invitation_label: string;
  rsvp_closed: boolean;
  rsvp_events_enabled: boolean;
  rsvp_deadline: string;
  wishes_enabled: boolean;
  public_wishes_visible: boolean;
  /** QR check-in at the venue. "" means the couple has not chosen yet (treated as on). */
  checkin: "qr" | "none" | "";
  /** The couple's own WhatsApp words. Empty uses the standard message. */
  whatsapp_message: string;
  whatsapp_reminder: string;
  /** The picture shown when the invitation link is shared. Empty uses the cover photo. */
  share_image_url: string;
  /** The general address shows the invitation to anyone. Off: only guests' own links do. */
  open_link: boolean;
  dress_code: {
    enabled: boolean;
    title: string;
    note: string;
    colors: DressColour[];
  };
  footer: VendorFooter;
  gift: {
    enabled: boolean;
    bank: string;
    account_holder: string;
    account_number: string;
  };
  details: { title: string; body: string; url: string }[];
  milestones: { date: string; title: string; description: string }[];
};
const str = (value: unknown, max = 3000) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";
const obj = (value: unknown): Record<string, unknown> =>
  value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
const list = (value: unknown) =>
  Array.isArray(value) ? value.slice(0, 30) : [];
const within = (value: unknown, min: number, max: number, fallback: number) =>
  typeof value === "number" && Number.isFinite(value)
    ? Math.max(min, Math.min(max, value))
    : fallback;
export function parseInvitationTheme(
  theme: Record<string, unknown> | null | undefined,
): InvitationTheme {
  const s = theme ?? {};
  const dress = obj(s.dress_code),
    gift = obj(s.gift),
    footer = obj(s.footer);
  // Dress codes used to be entered on each event as well. The dress-code
  // section is now the only place, so carry over anything saved on events.
  const eventDress = [
    ...new Set(
      list(s.events)
        .map((e) => str(obj(e).dress_code, 300))
        .filter(Boolean),
    ),
  ]
    .join(" · ")
    .slice(0, 300);
  return {
    gallery: list(s.gallery).flatMap((value) => {
      const v = obj(value);
      const src = safeUrl(
        typeof value === "string"
          ? value
          : Array.isArray(value)
            ? value[0]
            : v.src,
      );
      return src ? [{ src, alt: str(v.alt, 200) }] : [];
    }),
    story_photo_url: safeUrl(s.story_photo_url ?? s.storyImage),
    opening_photo_url: safeUrl(s.opening_photo_url),
    story_heading: str(s.story_heading, 100) || null,
    events: list(s.events)
      .map((value, index) => {
        const v = obj(value);
        return {
          id: str(v.id, 80) || `event-${index}`,
          title: str(v.title ?? v.label, 100),
          date: str(v.date, 10),
          time: str(v.time, 100) || null,
          end_time: str(v.end_time, 20),
          venue_name: str(v.venue_name ?? v.venue, 200) || null,
          venue_address: str(v.venue_address ?? v.address, 500) || null,
          description: str(v.description),
          map_url: safeUrl(v.map_url) || "",
          instructions: str(v.instructions),
        };
      })
      .filter((v) => v.title),
    opening_message:
      str(s.opening_message, 300) || "Together with our families",
    bride_full_name: str(s.bride_full_name, 200),
    groom_full_name: str(s.groom_full_name, 200),
    bride_description: str(s.bride_description),
    groom_description: str(s.groom_description),
    bride_photo: safeUrl(s.bride_photo) || "",
    groom_photo: safeUrl(s.groom_photo) || "",
    cover_x: within(s.cover_x, 0, 100, 50),
    cover_position: within(s.cover_position, 0, 100, 50),
    cover_zoom: within(s.cover_zoom, 1, 3, 1),
    opening_x: within(s.opening_x, 0, 100, 50),
    opening_y: within(s.opening_y, 0, 100, 50),
    opening_zoom: within(s.opening_zoom, 1, 3, 1),
    music_url: safeUrl(s.music_url) || "",
    music_source:
      s.music_source === "youtube" || s.music_source === "none"
        ? s.music_source
        : "upload",
    youtube_url: youtubeUrl(s.youtube_url),
    music_title: str(s.music_title, 100) || "Our soundtrack",
    music_artist: str(s.music_artist, 100),
    coastal_colors: coastalColorSet(s.coastal_colors),
    invitation_label: str(s.invitation_label, 80),
    rsvp_closed: s.rsvp_closed === true,
    rsvp_events_enabled: s.rsvp_events_enabled === true,
    rsvp_deadline:
      typeof s.rsvp_deadline === "string" &&
      !Number.isNaN(Date.parse(s.rsvp_deadline))
        ? new Date(s.rsvp_deadline).toISOString()
        : "",
    wishes_enabled: s.wishes_enabled !== false,
    public_wishes_visible: s.public_wishes_visible !== false,
    checkin: s.checkin === "qr" || s.checkin === "none" ? s.checkin : "",
    whatsapp_message: str(s.whatsapp_message, 2000),
    whatsapp_reminder: str(s.whatsapp_reminder, 2000),
    share_image_url: safeUrl(s.share_image_url) || "",
    open_link: s.open_link === true,
    dress_code: {
      colors: parseDressColours(dress.colors),
      enabled:
        typeof dress.enabled === "boolean" ? dress.enabled : !!eventDress,
      title: str(dress.title, 300) || eventDress,
      note:
        typeof dress.note === "string"
          ? str(dress.note, 500)
          : !s.dress_code
            ? ""
            : "OR BLACK SUIT FOR MEN\n\nWe invite you to incorporate our\nwedding colors into your attire",
    },
    gift: {
      enabled: gift.enabled === true,
      bank: str(gift.bank, 100),
      account_holder: str(gift.account_holder, 200),
      account_number: str(gift.account_number, 100),
    },
    footer: {
      enabled: footer.enabled === true,
      vendor_name: str(footer.vendor_name, 100),
      logo_url: safeUrl(footer.logo_url) || "",
      whatsapp_url: vendorSocialUrl(footer.whatsapp_url, "whatsapp"),
      instagram_url: vendorSocialUrl(footer.instagram_url, "instagram"),
    },
    details: list(s.details)
      .map((value) => {
        const v = obj(value);
        return {
          title: str(v.title, 100),
          body: str(v.body),
          url: safeUrl(v.url) || "",
        };
      })
      .filter((v) => v.title && v.body),
    milestones: list(s.milestones)
      .map((value) => {
        const v = obj(value);
        return {
          date: str(v.date, 100),
          title: str(v.title, 100),
          description: str(v.description),
        };
      })
      .filter((v) => v.title),
  };
}

// Older open editors omit new nested settings; preserve those on save.
export function mergeInvitationTheme(
  current: Record<string, unknown> | null,
  incoming: Record<string, unknown>,
) {
  return parseInvitationTheme({
    ...current,
    ...incoming,
    dress_code: { ...obj(current?.dress_code), ...obj(incoming.dress_code) },
    footer: { ...obj(current?.footer), ...obj(incoming.footer) },
    // An editor opened before the couple chose keeps their later choice.
    checkin: incoming.checkin || current?.checkin,
  });
}

/** QR passes and venue check-in are on unless the couple chose to go without. */
export function usesQrCheckin(theme: { checkin?: string } | null | undefined) {
  return theme?.checkin !== "none";
}
