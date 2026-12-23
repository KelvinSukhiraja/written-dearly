import type { Metadata, Viewport } from "next";
import { cache } from "react";
import { invitationChrome } from "@/lib/invitations/chrome";
import { cookies, headers } from "next/headers";
import { notFound } from "next/navigation";
import { LinkNeeded } from "@/components/invitation/link-needed";
import { PrivateInvitation } from "@/components/invitation/private-invitation";
import { OpenedPing } from "@/components/invitation/opened-ping";
import { deviceAccess, DEVICE_COOKIE } from "@/lib/invitations/device";
import { PageReveal } from "@/components/motion/page-reveal";
import { InvitationTemplate } from "@/components/templates";
import { coupleNames } from "@/lib/invitations/display";
import { parseInvitationTheme } from "@/lib/invitations/theme";
import { createClient } from "@/lib/supabase/server";
import type { Invitation, GuestContext } from "@/lib/supabase/types";
import { loadInvitationWishes } from "@/lib/invitations/wishes";

// Shared by /i/<slug> (with the older ?guest= links) and /i/<slug>/<name>-<code>.

const loadInvitation = cache(async function loadInvitation(slug: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("invitations")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (!data) return null;

  const invitation = data as Invitation;
  const { data: template } = await supabase
    .from("templates")
    .select("component_key")
    .eq("id", invitation.template_id)
    .maybeSingle();

  return {
    invitation,
    componentKey: (template?.component_key as string | undefined) ?? "classic",
  };
});

/** Phone browsers colour their bars to match the invitation, not plain white. */
export async function invitationViewport(slug: string): Promise<Viewport> {
  const loaded = await loadInvitation(slug);
  return loaded
    ? { themeColor: invitationChrome(loaded.componentKey, loaded.invitation.theme) }
    : {};
}

const coupleList = (invitation: Invitation) =>
  [invitation.bride_name, invitation.groom_name]
    .map((name) => name?.trim())
    .filter((name): name is string => !!name);

/** The general address of an invitation the couple keeps to guests' own links. */
const needsLink = (invitation: Invitation) =>
  !parseInvitationTheme(invitation.theme).open_link;

/** `personal`: the page was opened with a guest's own link. */
export async function invitationMetadata(slug: string, personal: boolean): Promise<Metadata> {
  const loaded = await loadInvitation(slug);
  if (!loaded) {
    return { title: "Invitation" };
  }
  const names = coupleNames(loaded.invitation);
  if (!personal && needsLink(loaded.invitation))
    return {
      title: names ? `${names} · Written Dearly` : "Invitation · Written Dearly",
      description: "Please open the personal link you were sent.",
      robots: { index: false, follow: false },
      referrer: "no-referrer",
    };
  const title = names ? `${names} · Written Dearly` : "Invitation · Written Dearly";
  const description = names
    ? `You are invited to the wedding of ${names}.`
    : "A wedding invitation.";
  // The picture WhatsApp and other apps show with the link: the couple's
  // chosen one, otherwise their cover photo.
  const picture =
    parseInvitationTheme(loaded.invitation.theme).share_image_url ||
    loaded.invitation.cover_photo_url ||
    "";
  // Served as a small JPEG by /api/share-image, with a version so a new
  // picture gets a new address and apps fetch it again.
  let version = 0;
  for (const c of picture) version = (version * 31 + c.charCodeAt(0)) | 0;
  const head = await headers();
  const host = head.get("x-forwarded-host") ?? head.get("host");
  const proto = head.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
  const image =
    picture && loaded.invitation.published && host
      ? `${proto}://${host}/api/share-image/${encodeURIComponent(slug)}?v=${(version >>> 0).toString(36)}`
      : "";
  const images = image
    ? [{ url: image, width: 1200, height: 630, alt: names || "Wedding invitation" }]
    : undefined;
  return {
    title,
    robots: { index: false, follow: false },
    referrer: "no-referrer",
    description,
    openGraph: { type: "website", siteName: "Written Dearly", title, description, images },
    twitter: { card: image ? "summary_large_image" : "summary", title, description, images: image ? [image] : undefined },
  };
}

/** The guest's secret for a short link's code, or null when it opens nothing. */
export async function guestToken(slug: string, code: string): Promise<string | null> {
  const { data, error } = await (await createClient()).rpc("guest_link", {
    p_slug: slug,
    p_code: code,
  });
  if (error) {
    // Before the database update there are no codes, so no link has one.
    if (["PGRST202", "42883"].includes(error.code)) return null;
    throw new Error("Personal invitations are temporarily unavailable.");
  }
  return typeof data === "string" ? data : null;
}

export async function InvitationView({
  slug,
  token,
  link,
  opened,
}: {
  slug: string;
  token?: string;
  /** The last part of a short link, so opening a private one returns to it. */
  link?: string;
  opened?: string;
}) {
  const loaded = await loadInvitation(slug);

  if (!loaded) {
    notFound();
  }
  // Stop here, before any wedding details are sent to the browser.
  if (!token && needsLink(loaded.invitation))
    return <LinkNeeded names={coupleList(loaded.invitation)} />;
  let guest: GuestContext | null = null;
  if (token) {
    if (!/^[a-f0-9]{64}$/.test(token)) notFound();
    const supabase = await createClient();
    // A private link opens only on the devices that claimed it.
    const access = await deviceAccess(
      supabase,
      slug,
      token,
      (await cookies()).get(DEVICE_COOKIE)?.value,
    );
    if (!access) notFound();
    if (access === "unclaimed" || access === "full")
      return (
        <PrivateInvitation
          state={access === "unclaimed" && opened ? "retry" : access}
          names={coupleList(loaded.invitation)}
          slug={slug}
          token={token}
          link={link}
        />
      );
    const { data, error } = await supabase.rpc("guest_context", {
      p_slug: slug,
      p_token: token,
    });
    if (error)
      throw new Error("Personal invitations are temporarily unavailable.");
    if (!data) notFound();
    guest = data as GuestContext;
  }

  return (
    <main>
      {guest && token && <OpenedPing slug={slug} token={token} />}
      <PageReveal>
        <InvitationTemplate
          invitation={loaded.invitation}
          componentKey={loaded.componentKey}
          guest={guest}
          token={token}
          publicWishes={await loadInvitationWishes(
            await createClient(),
            slug,
            token,
          )}
        />
      </PageReveal>
    </main>
  );
}
