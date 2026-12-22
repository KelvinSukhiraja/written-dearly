"use server";

import { revalidatePath } from "next/cache";
import { requireInvitation } from "@/lib/dashboard/session";
import { seatCount, receptionToken } from "@/lib/invitations/validation";
import type { Guest } from "@/lib/supabase/types";
import { guestDatabaseError } from "@/lib/guests/errors";
import { isGuestSide } from "@/lib/guests/side";
import { normalizeGuestPhone, PHONE_ERROR } from "@/lib/guests/contact";
import { mergeInvitationTheme, parseInvitationTheme } from "@/lib/invitations/theme";
import { eventAccessFromForm, eventChoices, permittedEvents } from "@/lib/invitations/event-rsvp";
import type { EventResponses } from "@/lib/supabase/types";

export async function saveGuest(id: string, form: FormData) {
  const { supabase, invitation } = await requireInvitation();
  const text = (key: string, max = 500) =>
    String(form.get(key) ?? "")
      .trim()
      .slice(0, max);
  const invited = seatCount(form.get("invited_count"));
  const status = text("rsvp_status");
  const count =
    status === "attending" ? seatCount(form.get("rsvp_attending_count"), 1) : 0;
  if (
    !text("name") ||
    !invited ||
    !["pending", "attending", "declined"].includes(status) ||
    count === null ||
    count > invited ||
    (status === "attending" && count < 1)
  )
    return {
      ok: false,
      error: "Check the party name, seats and attending count.",
    };
  const email = text("email");
  const phone = normalizeGuestPhone(text("phone"));
  if (!phone) return { ok: false, error: PHONE_ERROR };
  const side = text("side");
  if (!isGuestSide(side))
    return { ok: false, error: "Choose who invited this guest." };
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return { ok: false, error: "Enter a valid email address." };
  const theme = parseInvitationTheme(invitation.theme);
  const chosen = eventAccessFromForm(form, theme.events);
  if ("error" in chosen) return { ok: false, error: chosen.error };
  const access = chosen.ids;
  let eventUpdate: { event_responses?: EventResponses } = {};
  if (theme.rsvp_events_enabled) {
    const { data: current, error: readError } = await supabase
      .from("guests")
      .select("*")
      .eq("id", id)
      .eq("invitation_id", invitation.id)
      .maybeSingle();
    if (readError || !current)
      return {
        ok: false,
        error: "Could not load this guest. Refresh and try again.",
      };
    if (!("event_responses" in current))
      return {
        ok: false,
        error:
          "Per-event RSVP needs its database update before replies can be edited.",
      };
    if (
      form.get("event_reply_edited") === "on" ||
      current.rsvp_status !== status ||
      (status === "attending" && current.rsvp_attending_count !== count)
    ) {
      const allowed = permittedEvents(theme.events, access).map((e) => e.id);
      const selected =
        status === "attending"
          ? form.getAll("selected_events").map(String)
          : [];
      if (
        selected.some((id) => !allowed.includes(id)) ||
        (status === "attending" && !selected.length)
      )
        return {
          ok: false,
          error: "Choose at least one invited event for an attending guest.",
        };
      eventUpdate = {
        event_responses:
          status === "pending"
            ? {}
            : eventChoices(allowed, selected, status === "attending"),
      };
    }
  }
  const { data, error } = await supabase
    .from("guests")
    .update({
      name: text("name", 200),
      side,
      email: email || null,
      phone,
      group: text("group", 100) || null,
      table_name: text("table_name", 100) || null,
      notes: text("notes", 1000) || null,
      dietary: text("dietary") || null,
      invited_count: invited,
      rsvp_status: status,
      rsvp_attending_count:
        status === "attending" ? count : status === "declined" ? 0 : null,
      responded_at: status === "pending" ? null : new Date().toISOString(),
      event_ids: access,
      ...eventUpdate,
      version: Number(form.get("version")) + 1,
    })
    .eq("id", id)
    .eq("invitation_id", invitation.id)
    .eq("version", Number(form.get("version")))
    .select("*")
    .maybeSingle();
  if (error || !data)
    return {
      ok: false,
      error: error
        ? guestDatabaseError(error)
        : "This party changed in another session. Refresh before editing.",
    };
  revalidatePath("/dashboard", "layout");
  return { ok: true, guest: data as Guest };
}

export async function markInvitationSent(
  id: string,
  expectedVersion: number,
  sent: boolean,
) {
  const { supabase, invitation } = await requireInvitation();
  if (
    !Number.isSafeInteger(expectedVersion) ||
    expectedVersion < 0 ||
    typeof sent !== "boolean"
  )
    return {
      ok: false,
      error: "Refresh this guest before updating their invitation status.",
    };
  const { data, error } = await supabase
    .from("guests")
    .update({
      invitation_sent_at: sent ? new Date().toISOString() : null,
      version: expectedVersion + 1,
    })
    .eq("id", id)
    .eq("invitation_id", invitation.id)
    .eq("version", expectedVersion)
    .select("*")
    .maybeSingle();
  if (error || !data)
    return {
      ok: false,
      error: error
        ? guestDatabaseError(error)
        : "This guest changed in another session. Refresh before trying again.",
    };
  revalidatePath("/dashboard", "layout");
  return { ok: true, guest: data as Guest };
}

/**
 * Turns a guest's private invitation on or off, or (unlock) lets it be opened
 * again on new devices. Replies are kept either way.
 */
export async function setInvitationPrivacy(
  id: string,
  expectedVersion: number,
  change: { private: boolean } | { unlock: true },
) {
  const { supabase, invitation } = await requireInvitation();
  if (!Number.isSafeInteger(expectedVersion) || expectedVersion < 0)
    return { ok: false, error: "Refresh this guest before changing their link." };
  const { data, error } = await supabase
    .from("guests")
    .update({
      ...("unlock" in change
        ? { device_keys: [] }
        : { private_link: change.private === true }),
      version: expectedVersion + 1,
    })
    .eq("id", id)
    .eq("invitation_id", invitation.id)
    .eq("version", expectedVersion)
    .select("*")
    .maybeSingle();
  if (error || !data)
    return {
      ok: false,
      error: error
        ? /private_link|device_keys/.test(error.message ?? "") || error.code === "42703"
          ? "Private invitations need a database update before they can be used."
          : guestDatabaseError(error)
        : "This guest changed in another session. Refresh before trying again.",
    };
  revalidatePath("/dashboard", "layout");
  return { ok: true, guest: data as Guest };
}

export async function confirmArrival(
  id: string,
  expectedVersion: number,
  count: number,
  extra: number,
  note: string,
) {
  const { supabase, invitation } = await requireInvitation();
  if (
    seatCount(count, 0, 200) === null ||
    seatCount(extra, 0, 100) === null ||
    (extra > 0 && !note.trim())
  )
    return {
      ok: false,
      error: "Enter a valid arrival count and a note for additional guests.",
    };
  const { data: guest } = await supabase
    .from("guests")
    .select("*")
    .eq("id", id)
    .eq("invitation_id", invitation.id)
    .maybeSingle();
  if (!guest || count > guest.invited_count + extra)
    return {
      ok: false,
      error: "Arrivals exceed the seats allocated to this party.",
    };
  const { data, error } = await supabase
    .from("guests")
    .update({
      checked_in_count: count,
      extra_seats: extra,
      checked_in: count > 0,
      checked_in_at:
        count > 0 ? guest.checked_in_at || new Date().toISOString() : null,
      staff_notes: note.trim().slice(0, 1000),
      version: expectedVersion + 1,
    })
    .eq("id", id)
    .eq("invitation_id", invitation.id)
    .eq("version", expectedVersion)
    .select("*")
    .maybeSingle();
  if (error || !data)
    return {
      ok: false,
      error:
        error?.message ??
        "Another staff member updated this party. Refresh and check the latest arrival count.",
    };
  revalidatePath("/dashboard", "layout");
  return { ok: true, guest: data as Guest };
}

export async function findReceptionGuest(value: string) {
  const token = receptionToken(value);
  if (!token)
    return { ok: false, error: "That is not a Written Dearly reception code." };
  const { supabase, invitation } = await requireInvitation();
  const { data, error } = await supabase
    .from("guests")
    .select("*")
    .eq("checkin_token", token)
    .eq("invitation_id", invitation.id)
    .maybeSingle();
  if (error || !data)
    return {
      ok: false,
      error: "This code is invalid or belongs to another wedding.",
    };
  return { ok: true, guest: data as Guest };
}

/**
 * Invite many parties to the same events at once. Ticking every event stores an empty
 * list ("all events"). Each row's version is bumped so an edit form left open elsewhere
 * cannot quietly put the old events back.
 */
export async function setGuestEvents(guestIds: string[], eventIds: string[]) {
  const { supabase, invitation } = await requireInvitation();
  const ids = [...new Set(guestIds.map(String))];
  const chosen = [...new Set(eventIds.map(String))];
  if (!ids.length || ids.length > 2000)
    return { ok: false, error: "Choose the guests to update." };
  const events = parseInvitationTheme(invitation.theme).events;
  if (chosen.some((id) => !events.some((e) => e.id === id)))
    return {
      ok: false,
      error: "The invitation events changed. Reload before trying again.",
    };
  if (!chosen.length)
    return { ok: false, error: "Choose at least one event." };
  const access = chosen.length >= events.length ? [] : chosen;
  const { data: rows, error: readError } = await supabase
    .from("guests")
    .select("id, version")
    .eq("invitation_id", invitation.id)
    .in("id", ids);
  if (readError || !rows || rows.length !== ids.length)
    return {
      ok: false,
      error: "Some of these guests changed. Refresh and try again.",
    };
  const byVersion = new Map<number, string[]>();
  for (const row of rows as { id: string; version: number }[])
    byVersion.set(row.version, [...(byVersion.get(row.version) ?? []), row.id]);
  let updated = 0;
  for (const [version, group] of byVersion) {
    const { data, error } = await supabase
      .from("guests")
      .update({ event_ids: access, version: version + 1 })
      .eq("invitation_id", invitation.id)
      .eq("version", version)
      .in("id", group)
      .select("id");
    if (error)
      return { ok: false, error: guestDatabaseError(error), updated };
    updated += data?.length ?? 0;
  }
  revalidatePath("/dashboard", "layout");
  if (updated !== ids.length)
    return {
      ok: false,
      error: `Updated ${updated} of ${ids.length}. The rest changed in another session; refresh and try them again.`,
    };
  return { ok: true, updated };
}

/**
 * The couple's own WhatsApp words for every guest. Empty text goes back to
 * the standard message. Kept in the invitation's settings.
 */
export async function saveWhatsAppMessages(messages: {
  invitation: string;
  reminder: string;
}) {
  const clean = (v: unknown) => (typeof v === "string" ? v.trim().slice(0, 2000) : "");
  const invitationText = clean(messages?.invitation);
  const reminderText = clean(messages?.reminder);
  const { supabase, invitation } = await requireInvitation();
  const { error } = await supabase
    .from("invitations")
    .update({
      theme: {
        ...mergeInvitationTheme(invitation.theme, {}),
        whatsapp_message: invitationText,
        whatsapp_reminder: reminderText,
      },
    })
    .eq("id", invitation.id);
  if (error)
    return { ok: false as const, error: "Your message could not be saved. Please try again." };
  revalidatePath("/dashboard/guests");
  return { ok: true as const };
}
