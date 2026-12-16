"use client";

import { useEffect } from "react";

/**
 * Keeps open dashboard tabs on the same invitation. When the couple opens
 * another invitation in one tab, the others reload, so a stale tab never
 * saves changes to the wrong invitation.
 */
export function InvitationSync({ id }: { id: string }) {
  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const channel = new BroadcastChannel("wd-invitation");
    channel.postMessage(id);
    channel.onmessage = (event) => {
      if (typeof event.data === "string" && event.data !== id) window.location.reload();
    };
    return () => channel.close();
  }, [id]);
  return null;
}
