"use server";

import { revalidatePath } from "next/cache";
import { requireInvitation } from "@/lib/dashboard/session";
import { mergeInvitationTheme, parseInvitationTheme } from "@/lib/invitations/theme";

export type LiveResult =
  | { ok: true }
  | { ok: false; error: string; missing?: "details" | "checkin" };

/**
 * Makes the current invitation live, so guests can open their personal links.
 * There is no separate publish step: the couple's first send does this, after
 * one confirmation. `checkin` lets them answer how guests arrive in the same
 * place, if they haven't yet.
 */
export async function goLive(checkin?: "qr" | "none"): Promise<LiveResult> {
  const { supabase, invitation } = await requireInvitation();
  if (invitation.published) return { ok: true };
  if (
    !invitation.bride_name?.trim() ||
    !invitation.groom_name?.trim() ||
    !invitation.wedding_date
  )
    return {
      ok: false,
      missing: "details",
      error: "Add both names and the wedding date first.",
    };
  const theme = parseInvitationTheme(invitation.theme);
  const arrival = theme.checkin || checkin;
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
