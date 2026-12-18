"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setInvitationLive } from "@/app/dashboard/live-actions";

/** Settings: whether guests can open the invitation. Taking it offline asks once. */
export function InvitationVisibility({ live }: { live: boolean }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  function change(next: boolean) {
    setError("");
    start(async () => {
      const result = await setInvitationLive(next).catch(() => ({
        ok: false as const,
        error: "That didn’t work. Please try again.",
      }));
      if (!result.ok) return setError(result.error);
      setConfirming(false);
      router.refresh();
    });
  }

  return (
    <section id="visibility" className="card p-6" data-hover="card" aria-labelledby="visibility-title">
      <h2 id="visibility-title" className="text-xl font-semibold tracking-tight">
        Who can see your invitation
      </h2>
      <p className="mt-1 text-sm text-muted">
        {live
          ? "Live. Each guest can open it with their personal link."
          : "Private. Only you can see it. It goes live when you send your first invitation from Guests."}
      </p>
      {error && (
        <p className="notice notice-error mt-4" role="alert">
          {error}
        </p>
      )}
      {live && !confirming && (
        <button
          type="button"
          className="btn btn-secondary mt-4"
          onClick={() => setConfirming(true)}
        >
          Take invitation offline
        </button>
      )}
      {live && confirming && (
        <div className="notice mt-4" role="group" aria-label="Confirm taking the invitation offline">
          <p>
            Guests who open their link will see that it isn’t available. Their
            replies and your guest list are kept, and you can bring it back
            here any time.
          </p>
          <div className="mt-3 flex flex-wrap gap-3">
            <button type="button" className="btn btn-primary" disabled={pending} onClick={() => change(false)}>
              {pending ? "Taking offline…" : "Take offline"}
            </button>
            <button type="button" className="btn btn-secondary" disabled={pending} onClick={() => setConfirming(false)}>
              Keep it live
            </button>
          </div>
        </div>
      )}
      {!live && (
        <button
          type="button"
          className="btn btn-secondary mt-4"
          disabled={pending}
          onClick={() => change(true)}
        >
          {pending ? "Going live…" : "Make it live now"}
        </button>
      )}
    </section>
  );
}
