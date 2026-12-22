import type { GuestSide } from "@/lib/supabase/types";

/** Who invited the guest, in the order the choices are shown. */
export const GUEST_SIDES: Record<GuestSide, string> = {
  bride: "Bride",
  groom: "Groom",
  both: "Bride & Groom",
};

export const isGuestSide = (value: unknown): value is GuestSide =>
  typeof value === "string" && Object.hasOwn(GUEST_SIDES, value);

export const sideGuest = (side: GuestSide) => `${GUEST_SIDES[side]}’s guest`;

/** Reads a side as people type it in a spreadsheet, such as "Bride and Groom". */
export function readGuestSide(value: string): GuestSide | null {
  const text = value.trim().toLowerCase();
  if (isGuestSide(text)) return text;
  return /^(bride\s*(&|and|\+|\/)\s*groom|groom\s*(&|and|\+|\/)\s*bride)$/.test(text) ? "both" : null;
}
