import type { Metadata, Viewport } from "next";
import { cache } from "react";
import { invitationChrome } from "@/lib/invitations/chrome";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { PrivateInvitation } from "@/components/invitation/private-invitation";
import { OpenedPing } from "@/components/invitation/opened-ping";
import { deviceAccess, DEVICE_COOKIE } from "@/lib/invitations/device";
import { PageReveal } from "@/components/motion/page-reveal";
import { InvitationTemplate } from "@/components/templates";
import { coupleNames } from "@/lib/invitations/display";
import { createClient } from "@/lib/supabase/server";
import type { Invitation, GuestContext } from "@/lib/supabase/types";
import { loadInvitationWishes } from "@/lib/invitations/wishes";

export const dynamic = "force-dynamic";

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
export async function generateViewport({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Viewport> {
  const loaded = await loadInvitation((await params).slug);
  return loaded
    ? { themeColor: invitationChrome(loaded.componentKey, loaded.invitation.theme) }
    : {};
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const loaded = await loadInvitation(slug);
  if (!loaded) {
    return { title: "Invitation" };
  }
  const names = coupleNames(loaded.invitation);
  return {
    title: names ? `${names} · Written Dearly` : "Invitation · Written Dearly",
    robots: { index: false, follow: false },
    referrer: "no-referrer",
    description: names
      ? `You are invited to the wedding of ${names}.`
      : "A wedding invitation.",
  };
}

export default async function PublicInvitationPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ guest?: string; opened?: string }>;
}) {
  const { slug } = await params;
  const loaded = await loadInvitation(slug);

  if (!loaded) {
    notFound();
  }
  const { guest: token, opened } = await searchParams;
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
          names={[loaded.invitation.bride_name, loaded.invitation.groom_name]
            .map((name) => name?.trim())
            .filter((name): name is string => !!name)}
          slug={slug}
          token={token}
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
