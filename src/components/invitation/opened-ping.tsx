"use client";
import { useEffect } from "react";
import { recordGuestOpen } from "@/app/i/[slug]/actions";

const sent = new Set<string>();

/** Tells the couple's guest list that this guest has opened their invitation. */
export function OpenedPing({ slug, token }: { slug: string; token: string }) {
  useEffect(() => {
    if (sent.has(token)) return;
    sent.add(token);
    void recordGuestOpen(slug, token).catch(() => {});
  }, [slug, token]);
  return null;
}
