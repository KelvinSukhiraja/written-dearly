"use server";

import { revalidatePath } from "next/cache";
import { requireInvitation } from "@/lib/dashboard/session";
import { mergeInvitationTheme, parseInvitationTheme } from "@/lib/invitations/theme";

export type LiveResult =
  | { ok: true }
  | { ok: false; error: string; missing?: "details" | "checkin" };

export type LiveDetails = {
  checkin?: "qr" | "none";
  bride_name?: string;
  groom_name?: string;
  /** YYYY-MM-DD, as the editor's date field sends it. */
  wedding_date?: string;
};

/**
 * Makes the current invitation live, so guests can open their personal links.
 * There is no separate publish step: the couple's first send does this. Any
 * detail it still needs (names, date, how guests arrive) can be answered in
 * the same place; only missing ones are filled in, never overwritten.
 */
export async function goLive(details: LiveDetails = {}): Promise<LiveResult> {
  const { supabase, invitation } = await requireInvitation();
  if (invitation.published) return { ok: true };
  const bride = invitation.bride_name?.trim() || details.bride_name?.trim().slice(0, 120) || "";
  const groom = invitation.groom_name?.trim() || details.groom_name?.trim().slice(0, 120) || "";
  let date = invitation.wedding_date;
  if (!date && details.wedding_date) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(details.wedding_date) || Number.isNaN(Date.parse(details.wedding_date)))
      return { ok: false, missing: "details", error: "Please enter a valid wedding date." };
    date = new Date(details.wedding_date).toISOString();
  }
  if (!bride || !groom || !date)
    return {
      ok: false,
      missing: "details",
      error: "Add both names and the wedding date first.",
    };
  const theme = parseInvitationTheme(invitation.theme);
  const arrival = theme.checkin || details.checkin;
  if (arrival !== "qr" && arrival !== "none")
    return {
      ok: false,
      missing: "checkin",
      error: "Choose how guests will arrive.",
    };
  const { error } = await supabase
    .from("invitations")
    .update({
      published: true,
      ...(invitation.bride_name?.trim() ? {} : { bride_name: bride }),
      ...(invitation.groom_name?.trim() ? {} : { groom_name: groom }),
      ...(invitation.wedding_date ? {} : { wedding_date: date }),
      ...(theme.checkin
        ? {}
        : { theme: mergeInvitationTheme(invitation.theme, { checkin: arrival }) }),
    })
    .eq("id", invitation.id);
  if (error)
    return {
      ok: false,
      error: "Your invitation could not go live. Please try again.",
    };
  revalidatePath("/dashboard", "layout");
  revalidatePath(`/i/${invitation.slug}`);
  return { ok: true };
}

/** Hides the invitation again (for example, a postponed wedding), or brings it back. */
export async function setInvitationLive(live: boolean): Promise<LiveResult> {
  if (live) return goLive();
  const { supabase, invitation } = await requireInvitation();
  const { error } = await supabase
    .from("invitations")
    .update({ published: false })
    .eq("id", invitation.id);
  if (error)
    return {
      ok: false,
      error: "Your invitation could not be taken offline. Please try again.",
    };
  revalidatePath("/dashboard", "layout");
  revalidatePath(`/i/${invitation.slug}`);
  return { ok: true };
}

/**
 * Whether the general address (/i/<slug>) shows the invitation to anyone, or
 * only guests' personal links do.
 */
export async function setOpenLink(open: boolean): Promise<LiveResult> {
  const { supabase, invitation } = await requireInvitation();
  const { error } = await supabase
    .from("invitations")
    .update({ theme: mergeInvitationTheme(invitation.theme, { open_link: open === true }) })
    .eq("id", invitation.id);
  if (error)
    return { ok: false, error: "Your choice could not be saved. Please try again." };
  revalidatePath("/dashboard", "layout");
  revalidatePath(`/i/${invitation.slug}`);
  return { ok: true };
}
