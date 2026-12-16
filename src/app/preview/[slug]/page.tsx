import { notFound } from "next/navigation";
import type { Invitation } from "@/lib/supabase/types";
import { requireInvitation } from "@/lib/dashboard/session";
import { InvitationTemplate } from "@/components/templates";
import { supportedDesign } from "@/lib/invitations/designs";
import { loadInvitationWishes } from "@/lib/invitations/wishes";
export const dynamic = "force-dynamic";
export default async function Preview({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ design?: string }>;
}) {
  const { slug } = await params;
  const { invitation: current, supabase, user } = await requireInvitation();
  // Any of the couple's own invitations can be previewed, not only the open one.
  let invitation = current;
  if (slug !== current.slug) {
    const { data } = await supabase
      .from("invitations")
      .select("*")
      .eq("user_id", user.id)
      .eq("slug", slug)
      .maybeSingle();
    if (!data) notFound();
    invitation = data as Invitation;
  }
  const { design } = await searchParams;
  if (design && !supportedDesign(design)) notFound();
  const { data: template, error } = await supabase
    .from("templates")
    .select("component_key")
    .eq("id", invitation.template_id)
    .maybeSingle();
  if (error)
    throw new Error(
      "Your invitation design could not be loaded. Please try again.",
    );
  return (
    <InvitationTemplate
      invitation={invitation}
      componentKey={design || template?.component_key || "classic"}
      preview
      publicWishes={await loadInvitationWishes(supabase, slug)}
    />
  );
}
