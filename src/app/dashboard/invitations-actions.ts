"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  CURRENT_INVITATION_COOKIE,
  requireCouple,
  requireInvitation,
} from "@/lib/dashboard/session";
import { parseInvitationTheme } from "@/lib/invitations/theme";
import { guestDatabaseError } from "@/lib/guests/errors";
import type { Guest } from "@/lib/supabase/types";

type Result = { ok: true; message?: string } | { ok: false; error: string };

const ID = /^[0-9a-f-]{36}$/i;

async function remember(id: string) {
  (await cookies()).set(CURRENT_INVITATION_COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
}

/** Work on another of the couple's invitations. */
export async function switchInvitation(form: FormData) {
  const id = String(form.get("id") ?? "");
  const { supabase, user } = await requireCouple();
  if (!ID.test(id)) redirect("/dashboard/invitations");
  const { data } = await supabase
    .from("invitations")
    .select("id")
    .eq("user_id", user.id)
    .eq("id", id)
    .maybeSingle();
  if (!data) redirect("/dashboard/invitations?error=missing");
  await remember(id);
  revalidatePath("/dashboard", "layout");
  redirect("/dashboard");
}

/** Give an invitation a private name. */
export async function renameInvitation(
  _prev: Result | null,
  form: FormData,
): Promise<Result> {
  const id = String(form.get("id") ?? "");
  const label = String(form.get("label") ?? "").trim().slice(0, 80);
  if (!ID.test(id)) return { ok: false, error: "This invitation could not be found." };
  if (!label) return { ok: false, error: "Give the invitation a name." };
  const { supabase, user } = await requireCouple();
  const { data: row, error: readError } = await supabase
    .from("invitations")
    .select("theme")
    .eq("user_id", user.id)
    .eq("id", id)
    .maybeSingle();
  if (readError || !row) return { ok: false, error: "This invitation could not be found." };
  const { error } = await supabase
    .from("invitations")
    .update({ theme: { ...(row.theme ?? {}), invitation_label: label } })
    .eq("user_id", user.id)
    .eq("id", id);
  if (error) return { ok: false, error: "The name could not be saved. Please try again." };
  revalidatePath("/dashboard", "layout");
  return { ok: true, message: "Name saved." };
}

/** A new invitation for another of the couple's events. */
export async function createInvitation(
  _prev: Result | null,
  form: FormData,
): Promise<Result> {
  const label = String(form.get("label") ?? "").trim().slice(0, 80);
  const start = String(form.get("start") ?? "copy");
  if (!label) return { ok: false, error: "Give the new invitation a name, such as “Jakarta reception”." };
  const { supabase, user, invitation: current } = await requireInvitation();

  let fields: Record<string, unknown>;
  if (start === "blank") {
    const { data: template } = await supabase
      .from("templates")
      .select("id")
      .eq("component_key", "classic")
      .eq("is_active", true)
      .maybeSingle();
    if (!template) return { ok: false, error: "No invitation design is available right now." };
    fields = { template_id: template.id, theme: { invitation_label: label } };
  } else {
    // The same couple: keep who they are and how it looks, not this event's details.
    const theme = parseInvitationTheme(current.theme);
    fields = {
      template_id: current.template_id,
      bride_name: current.bride_name,
      groom_name: current.groom_name,
      story: current.story,
      cover_photo_url: current.cover_photo_url,
      theme: {
        ...theme,
        invitation_label: label,
        events: [],
        rsvp_closed: false,
        rsvp_deadline: "",
        rsvp_events_enabled: false,
      },
    };
  }

  const base = `invite-${user.id.replaceAll("-", "").slice(0, 10)}`;
  for (let attempt = 0; attempt < 4; attempt++) {
    const id = crypto.randomUUID();
    const slug = `${base}-${crypto.randomUUID().slice(0, 4)}`;
    const { error } = await supabase
      .from("invitations")
      .insert({ id, user_id: user.id, slug, published: false, ...fields });
    if (!error) {
      await remember(id);
      revalidatePath("/dashboard", "layout");
      redirect("/dashboard/invitation");
    }
    if (!error.message.includes("invitations_slug_key"))
      return { ok: false, error: "The invitation could not be created. Please try again." };
  }
  return { ok: false, error: "The invitation could not be created. Please try again." };
}

// Families sometimes share one WhatsApp number, so a party is "already here"
// only when both its name and its number match.
const sameParty = (name: string, phone: string | null) =>
  `${name.trim().toLowerCase()}|${phone ?? ""}`;

/** Copy every party from another of the couple's invitations onto this one. */
export async function copyGuestsFrom(sourceId: string): Promise<Result> {
  const { supabase, user, invitation } = await requireInvitation();
  if (!ID.test(sourceId) || sourceId === invitation.id)
    return { ok: false, error: "Choose another invitation to copy from." };
  const { data: source } = await supabase
    .from("invitations")
    .select("id")
    .eq("user_id", user.id)
    .eq("id", sourceId)
    .maybeSingle();
  if (!source) return { ok: false, error: "That invitation could not be found." };

  const load = async (invitationId: string) => {
    const rows: Guest[] = [];
    for (let offset = 0; ; offset += 500) {
      const { data, error } = await supabase
        .from("guests")
        .select("*")
        .eq("invitation_id", invitationId)
        .order("name")
        .order("id")
        .range(offset, offset + 499);
      if (error) throw new Error(error.message);
      rows.push(...((data ?? []) as Guest[]));
      if (!data || data.length < 500) return rows;
    }
  };

  let from: Guest[], here: Guest[];
  try {
    [from, here] = await Promise.all([load(sourceId), load(invitation.id)]);
  } catch {
    return { ok: false, error: "The guest lists could not be loaded. Please try again." };
  }
  const known = new Set(here.map((g) => sameParty(g.name, g.phone)));
  const copies = [];
  for (const g of from) {
    const key = sameParty(g.name, g.phone);
    if (known.has(key)) continue;
    known.add(key);
    copies.push({
      id: crypto.randomUUID(),
      invitation_id: invitation.id,
      name: g.name,
      side: g.side,
      group: g.group,
      invited_count: g.invited_count,
      email: g.email,
      phone: g.phone,
      notes: g.notes,
      // Only sent where the database has the private-link setting.
      ...("private_link" in g ? { private_link: g.private_link } : {}),
    });
  }
  const skipped = from.length - copies.length;
  if (!from.length) return { ok: false, error: "That invitation has no guests yet." };
  if (!copies.length)
    return { ok: true, message: `Every party from that invitation is already on this list.` };

  for (let i = 0; i < copies.length; i += 500) {
    const { error } = await supabase.from("guests").insert(copies.slice(i, i + 500));
    if (error) {
      revalidatePath("/dashboard", "layout");
      return {
        ok: false,
        error: `${i ? `${i} parties were copied, then: ` : ""}${guestDatabaseError(error)}`,
      };
    }
  }
  revalidatePath("/dashboard", "layout");
  const n = (count: number) => `${count} ${count === 1 ? "party" : "parties"}`;
  return {
    ok: true,
    message: `Copied ${n(copies.length)}.${skipped ? ` ${n(skipped)} already on this list ${skipped === 1 ? "was" : "were"} skipped.` : ""}`,
  };
}

/**
 * Deletes one of the couple's invitations with its guests, replies and wishes
 * (the database removes those with it) and its uploaded photos and music.
 * One with guests or that is live needs "delete" typed to confirm.
 */
export async function deleteInvitation(
  _prev: Result | null,
  form: FormData,
): Promise<Result> {
  const id = String(form.get("id") ?? "");
  if (!ID.test(id)) return { ok: false, error: "That invitation could not be found." };
  const { supabase, user } = await requireCouple();
  const { data: invitation } = await supabase
    .from("invitations")
    .select("id, published, guests(count)")
    .eq("user_id", user.id)
    .eq("id", id)
    .maybeSingle();
  if (!invitation) return { ok: false, error: "That invitation could not be found." };
  const guests =
    (invitation.guests as unknown as { count: number }[] | null)?.[0]?.count ?? 0;
  const typed = String(form.get("confirm") ?? "").trim().toLowerCase();
  if ((invitation.published || guests > 0) && typed !== "delete")
    return { ok: false, error: "Type delete to confirm." };

  const { error } = await supabase
    .from("invitations")
    .delete()
    .eq("user_id", user.id)
    .eq("id", id);
  if (error)
    return { ok: false, error: "The invitation could not be deleted. Please try again." };

  // Its uploads live under <user>/<invitation>/. Best effort: the invitation is already gone.
  try {
    const folder = `${user.id}/${id}`;
    const { data: files } = await supabase.storage
      .from("invitation-media")
      .list(folder, { limit: 1000 });
    if (files?.length)
      await supabase.storage
        .from("invitation-media")
        .remove(files.map((f) => `${folder}/${f.name}`));
  } catch {}

  const jar = await cookies();
  if (jar.get(CURRENT_INVITATION_COOKIE)?.value === id)
    jar.delete(CURRENT_INVITATION_COOKIE);
  revalidatePath("/dashboard", "layout");
  redirect("/dashboard/invitations?deleted=1");
}
