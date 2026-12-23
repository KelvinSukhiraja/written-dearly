import type { Metadata, Viewport } from "next";
import { InvitationView, invitationMetadata, invitationViewport } from "./invitation-view";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ guest?: string; opened?: string }>;
};

export async function generateViewport({ params }: Props): Promise<Viewport> {
  return invitationViewport((await params).slug);
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  return invitationMetadata((await params).slug, !!(await searchParams).guest);
}

export default async function PublicInvitationPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { guest, opened } = await searchParams;
  return <InvitationView slug={slug} token={guest} opened={opened} />;
}
