"use server";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  canOpen,
  deviceAccess,
  DEVICE_COOKIE,
  DEVICE_PATTERN,
} from "@/lib/invitations/device";
import { linkCode } from "@/lib/guests/link";
import { eventResponseMap } from "@/lib/invitations/event-rsvp";
import type { EventResponses } from "@/lib/supabase/types";
export type RsvpResult =
  | {
      ok: true;
      preview?: boolean;
      version?: number;
      eventResponses?: EventResponses;
    }
  | { ok: false; error: string };

export async function submitRsvp(
  _prev: RsvpResult | null,
  form: FormData,
): Promise<RsvpResult> {
  const slug = String(form.get("slug") ?? ""),
    token = String(form.get("token") ?? "");
  const status = String(form.get("attending"));
  const count = status === "no" ? 0 : Number(form.get("attending_count"));
  if (
    !/^[a-f0-9]{64}$/.test(token) ||
    !["yes", "no"].includes(status) ||
    !Number.isInteger(count) ||
    count < 0 ||
    count > 100 ||
    (status === "yes" && count === 0)
  )
    return {
      ok: false,
      error:
        "Please use your personal invitation link and select your attendance.",
    };
  const message = String(form.get("message") ?? ""),
    dietary = status === "no" ? "" : String(form.get("dietary") ?? "");
  if (message.length > 1000 || dietary.length > 500)
    return { ok: false, error: "Please shorten your message." };
  try {
    const supabase = await createClient();
    const device = (await cookies()).get(DEVICE_COOKIE)?.value;
    if (!canOpen(await deviceAccess(supabase, slug, token, device)))
      return {
        ok: false,
        error:
          "This private invitation is open on its guest's own devices. Please contact the couple if it was meant for you.",
      };
    const params = {
      p_slug: slug,
      p_token: token,
      p_attending: count,
      p_message: message,
      p_dietary: dietary,
    };
    let result;
    if (form.get("event_mode") === "on") {
      let ids: unknown;
      try {
        ids = JSON.parse(String(form.get("event_ids") ?? ""));
      } catch {
        ids = null;
      }
      const selected =
        status === "no" ? [] : form.getAll("selected_events").map(String);
      const rawVersion = String(form.get("version") ?? "");
      const version = Number(rawVersion);
      if (
        !Array.isArray(ids) ||
        ids.length < 1 ||
        ids.length > 30 ||
        ids.some((id) => typeof id !== "string" || !id || id.length > 80) ||
        new Set(ids).size !== ids.length ||
        selected.length > 30 ||
        selected.some((id) => !(ids as string[]).includes(id)) ||
        new Set(selected).size !== selected.length ||
        !/^\d+$/.test(rawVersion) ||
        !Number.isSafeInteger(version)
      )
        return {
          ok: false,
          error:
            "Reload your personal invitation to check the latest events and reply.",
        };
      if (count > 0 && !selected.length)
        return {
          ok: false,
          error: "Choose at least one event, or select that you cannot attend.",
        };
      const { data, error } = await supabase.rpc(
        form.get("public_wish") === "on"
          ? "respond_to_invitation_with_wish"
          : "respond_to_invitation_events",
        {
          ...params,
          p_selected_events: selected,
          p_event_ids: ids,
          p_version: version,
          ...(form.get("public_wish") === "on" ? { p_event_mode: true } : {}),
        },
      );
      if (error)
        return {
          ok: false,
          error: ["PGRST202", "42883", "42703"].includes(error.code)
            ? "Event RSVP is being prepared. Please contact the couple."
            : error.message,
        };
      if (!data || !Number.isSafeInteger(data.version))
        return {
          ok: false,
          error:
            "Your save could not be confirmed. Reload before trying again.",
        };
      result = {
        ok: true as const,
        version: data.version as number,
        eventResponses: eventResponseMap(data.event_responses),
      };
    } else {
      const { error } = await supabase.rpc(
        form.get("public_wish") === "on"
          ? "respond_to_invitation_with_wish"
          : "respond_to_invitation",
        {
          ...params,
          ...(form.get("public_wish") === "on"
            ? {
                p_event_mode: false,
                p_selected_events: [],
                p_event_ids: [],
                p_version: 0,
              }
            : {}),
        },
      );
      if (error)
        return {
          ok: false,
          error: ["PGRST202", "42883"].includes(error.code)
            ? "RSVP is being prepared. Please contact the couple."
            : error.message,
        };
      result = { ok: true as const };
    }
    revalidatePath("/dashboard", "layout");
    revalidatePath("/i/" + slug);
    return result;
  } catch {
    return {
      ok: false,
      error:
        "Your response could not be saved. Check your connection and try again.",
    };
  }
}

/**
 * The guest taps "Open my invitation": this browser takes one of the link's
 * places, so it can open the invitation again later.
 */
export async function openPrivateInvitation(form: FormData) {
  const slug = String(form.get("slug") ?? "");
  const token = String(form.get("token") ?? "");
  if (!/^[a-z0-9-]{1,100}$/i.test(slug) || !DEVICE_PATTERN.test(token))
    redirect("/");
  const jar = await cookies();
  let device = jar.get(DEVICE_COOKIE)?.value;
  if (!device || !DEVICE_PATTERN.test(device)) {
    device = Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString("hex");
    jar.set(DEVICE_COOKIE, device, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 400,
    });
  }
  await deviceAccess(await createClient(), slug, token, device, true);
  // `opened` stops the page sending the form again if this browser keeps no cookies.
  const link = String(form.get("link") ?? "");
  if (linkCode(link))
    redirect(`/i/${encodeURIComponent(slug)}/${encodeURIComponent(link)}?opened=1`);
  redirect(`/i/${encodeURIComponent(slug)}?guest=${token}&opened=1`);
}

/**
 * The guest's page has loaded in a browser: note the first time this link was
 * opened. Called from the page, so link previews never count. The couple
 * checking their own guest's link while signed in does not count either.
 */
export async function recordGuestOpen(slug: string, token: string) {
  if (!/^[a-z0-9-]{1,100}$/i.test(slug) || !/^[a-f0-9]{64}$/.test(token)) return;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) {
    const { data: own } = await supabase
      .from("invitations")
      .select("id")
      .eq("slug", slug)
      .eq("user_id", user.id)
      .maybeSingle();
    if (own) return;
  }
  // Before the database update the function doesn't exist; nothing to record then.
  await supabase.rpc("guest_opened", { p_slug: slug, p_token: token });
}
