import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { linkCode } from "@/lib/guests/link";
import {
  guestToken,
  InvitationView,
  invitationMetadata,
  invitationViewport,
} from "../invitation-view";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ slug: string; guest: string }>;
  searchParams: Promise<{ opened?: string }>;
};

export async function generateViewport({ params }: Props): Promise<Viewport> {
  return invitationViewport((await params).slug);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return invitationMetadata((await params).slug, true);
}

/** A guest's own link. The name in it is never checked; only the code is. */
export default async function GuestInvitationPage({ params, searchParams }: Props) {
  const { slug, guest } = await params;
  const code = linkCode(guest);
  const token = code && (await guestToken(slug, code));
  if (!token) notFound();
  return (
    <InvitationView
      slug={slug}
      token={token}
      link={guest}
      opened={(await searchParams).opened}
    />
  );
}
