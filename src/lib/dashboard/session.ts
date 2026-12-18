import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Guest, Invitation, Profile } from "@/lib/supabase/types";

// Wrapped in React `cache` so the layout, the page and getGuests share one
// answer while a page is drawn, instead of each asking the database again.
// The memory lasts for a single request only, so saved changes are never stale.
export const requireCouple = cache(async function requireCouple() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email) {
    redirect("/login");
  }

  const { data: existing } = await supabase
    .from("users")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  let profile = existing as Profile | null;

  if (!profile) {
    const name =
      (typeof user.user_metadata?.name === "string" && user.user_metadata.name) ||
      user.email.split("@")[0];

    const { data: created, error } = await supabase
      .from("users")
      .insert({ id: user.id, email: user.email, name })
      .select("*")
      .single();

    if (error || !created) {
      redirect("/login?error=profile");
    }

    profile = created as Profile;
  }

  return { supabase, user, profile };
});

/** Cookie holding the invitation the couple is working on, when they have several. */
export const CURRENT_INVITATION_COOKIE = "wd_invitation";

export const requireInvitation = cache(async function requireInvitation() {
  const ctx = await requireCouple();
  const { supabase, user } = ctx;

  // The chosen invitation, but only if it belongs to this account.
  const chosen = (await cookies()).get(CURRENT_INVITATION_COOKIE)?.value;
  if (chosen && /^[0-9a-f-]{36}$/i.test(chosen)) {
    const { data } = await supabase
      .from("invitations")
      .select("*")
      .eq("user_id", user.id)
      .eq("id", chosen)
      .maybeSingle();
    if (data) return { ...ctx, invitation: data as Invitation };
  }

  const { data: existing } = await supabase
    .from("invitations")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (existing) {
    return { ...ctx, invitation: existing as Invitation };
  }

  const { data: template } = await supabase
    .from("templates")
    .select("id")
    .eq("component_key", "classic")
    .eq("is_active", true)
    .maybeSingle();

  if (!template) {
    throw new Error("No active invitation template was found.");
  }

  const slug = `invite-${user.id.replaceAll("-", "").slice(0, 10)}`;
  const { data: created, error } = await supabase
    .from("invitations")
    .insert({
      id: crypto.randomUUID(),
      user_id: user.id,
      slug,
      template_id: template.id,
    })
    .select("*")
    .single();

  if (error || !created) {
    throw new Error(error?.message ?? "Could not create an invitation.");
  }

  return { ...ctx, invitation: created as Invitation };
});

export async function getGuests(invitationId: string) {
  const { supabase } = await requireCouple();
  const guests: Guest[]=[];
  for(let offset=0;;offset+=500) {
    const {data,error}=await supabase.from('guests').select('*').eq('invitation_id',invitationId).order('name').order('id').range(offset,offset+499);
    if(error) throw new Error(error.message);
    guests.push(...(data??[]) as Guest[]);
    if(!data || data.length<500) break;
  }
  return guests;
}

export type InvitationSummary = Pick<
  Invitation,
  "id" | "slug" | "bride_name" | "groom_name" | "wedding_date" | "published" | "created_at"
> & { label: string; guests: number };

/** Every invitation this account owns, oldest first, with a name to tell them apart. */
export const listInvitations = cache(async function listInvitations() {
  const { supabase, user } = await requireCouple();
  const { data, error } = await supabase
    .from("invitations")
    .select("id, slug, bride_name, groom_name, wedding_date, published, created_at, theme, guests(count)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []).map((row, index): InvitationSummary => {
    const { theme, guests, ...rest } = row as typeof row & {
      theme: Record<string, unknown> | null;
      guests: { count: number }[] | null;
    };
    return {
      ...rest,
      label: invitationLabel(theme, index),
      guests: guests?.[0]?.count ?? 0,
    };
  });
});

/** The private name a couple gave an invitation, or a sensible stand-in. */
export function invitationLabel(theme: Record<string, unknown> | null, index = 0) {
  const label = typeof theme?.invitation_label === "string" ? theme.invitation_label.trim() : "";
  if (label) return label;
  return index === 0 ? "Wedding invitation" : `Invitation ${index + 1}`;
}

export type InvitationCard = InvitationSummary & {
  cover: string | null;
  design: "classic" | "coastal";
  sent: number;
  replied: number;
};

/**
 * The Invitations page only: each invitation with its cover, design and how
 * far sending has got. Heavier than listInvitations, so not used in the layout.
 */
export async function listInvitationCards(): Promise<InvitationCard[]> {
  const { supabase, user } = await requireCouple();
  const { data, error } = await supabase
    .from("invitations")
    .select(
      "id, slug, bride_name, groom_name, wedding_date, published, created_at, theme, cover_photo_url, templates(component_key), guests(invitation_sent_at, rsvp_status)",
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []).map((row, index) => {
    const { theme, guests, templates, cover_photo_url, ...rest } = row as unknown as Omit<
      InvitationSummary,
      "label" | "guests"
    > & {
      theme: Record<string, unknown> | null;
      cover_photo_url: string | null;
      templates: { component_key: string } | { component_key: string }[] | null;
      guests: { invitation_sent_at: string | null; rsvp_status: string }[] | null;
    };
    const template = Array.isArray(templates) ? templates[0] : templates;
    const list = guests ?? [];
    return {
      ...rest,
      label: invitationLabel(theme, index),
      guests: list.length,
      sent: list.filter((g) => !!g.invitation_sent_at).length,
      replied: list.filter((g) => g.rsvp_status !== "pending").length,
      cover: cover_photo_url,
      design: template?.component_key === "coastal" ? "coastal" : "classic",
    };
  });
}
